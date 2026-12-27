import test from "node:test";
import assert from "node:assert/strict";
import worker from "./index.js";

const assets = { fetch: async () => new Response("static asset") };
const env = {
  ASSETS: assets,
  SUPABASE_URL: "https://example-project.supabase.co",
  SUPABASE_PUBLISHABLE_KEY: "test-publishable-key",
};

test("proxies API calls through Cloudflare and replaces the upstream API key", async () => {
  const originalFetch = globalThis.fetch;
  let captured;
  globalThis.fetch = async (request) => {
    captured = request;
    return new Response('{"ok":true}', {
      status: 200,
      headers: {
        "content-type": "application/json",
        "x-supabase-api-version": "private-upstream-header",
      },
    });
  };
  try {
    const request = new Request(
      "https://plu.pprms.workers.dev/api/supabase/rest/v1/members?select=id",
      { headers: { apikey: "plu-cloudflare-proxy", authorization: "Bearer user-session" } },
    );
    const response = await worker.fetch(request, env);
    assert.equal(response.status, 200);
    assert.equal(await response.text(), '{"ok":true}');
    assert.equal(new URL(captured.url).origin, env.SUPABASE_URL);
    assert.equal(new URL(captured.url).pathname, "/rest/v1/members");
    assert.equal(new URL(captured.url).search, "?select=id");
    assert.equal(captured.headers.get("apikey"), env.SUPABASE_PUBLISHABLE_KEY);
    assert.equal(captured.headers.get("authorization"), "Bearer user-session");
    assert.equal(response.headers.get("x-supabase-api-version"), null);
    assert.equal(response.headers.get("cache-control"), "no-store");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("passes non-API requests to the static asset binding", async () => {
  const response = await worker.fetch(new Request("https://plu.pprms.workers.dev/"), env);
  assert.equal(await response.text(), "static asset");
});

test("fails closed when Cloudflare backend secrets are missing", async () => {
  const response = await worker.fetch(
    new Request("https://plu.pprms.workers.dev/api/supabase/auth/v1/token"),
    { ASSETS: assets },
  );
  assert.equal(response.status, 503);
  assert.match(await response.text(), /temporarily unavailable/);
});

test("rejects cross-origin browser requests", async () => {
  const response = await worker.fetch(
    new Request("https://plu.pprms.workers.dev/api/supabase/rest/v1/members", {
      headers: { origin: "https://attacker.example" },
    }),
    env,
  );
  assert.equal(response.status, 403);
});

test("replaces the frontend placeholder bearer token for anonymous requests", async () => {
  const originalFetch = globalThis.fetch;
  let captured;
  globalThis.fetch = async (request) => {
    captured = request;
    return new Response(null, { status: 204 });
  };
  try {
    const request = new Request(
      "https://plu.pprms.workers.dev/api/supabase/rest/v1/org_units",
      { headers: { apikey: "plu-cloudflare-proxy", authorization: "Bearer plu-cloudflare-proxy" } },
    );
    const response = await worker.fetch(request, env);
    assert.equal(response.status, 204);
    assert.equal(captured.headers.get("authorization"), "Bearer test-publishable-key");
    assert.equal(captured.headers.get("apikey"), "test-publishable-key");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("returns a provider-neutral error without logging credentials", async () => {
  const originalFetch = globalThis.fetch;
  const originalError = console.error;
  let logged = "";
  globalThis.fetch = async () => { throw new Error("sensitive upstream detail"); };
  console.error = (message) => { logged += String(message); };
  try {
    const response = await worker.fetch(
      new Request("https://plu.pprms.workers.dev/api/supabase/rest/v1/private_table", {
        headers: { authorization: "Bearer sensitive-user-token" },
      }),
      env,
    );
    const body = await response.text();
    assert.equal(response.status, 502);
    assert.match(body, /temporarily unavailable/);
    assert.doesNotMatch(body, /sensitive upstream detail|supabase/i);
    assert.doesNotMatch(logged, /sensitive upstream detail|sensitive-user-token|publishable-key/i);
  } finally {
    globalThis.fetch = originalFetch;
    console.error = originalError;
  }
});
