const API_PREFIX = "/api/supabase/";

const jsonError = (status, message) => new Response(JSON.stringify({ error: message }), {
  status,
  headers: {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
  },
});

const HIDDEN_UPSTREAM_HEADERS = [
  "server",
  "via",
  "x-supabase-api-version",
  "x-kong-proxy-latency",
  "x-kong-upstream-latency",
  "x-envoy-upstream-service-time",
];

export default {
  async fetch(request, env) {
    const requestUrl = new URL(request.url);

    if (!requestUrl.pathname.startsWith(API_PREFIX)) {
      return env.ASSETS.fetch(request);
    }

    const origin = request.headers.get("origin");
    if (origin) {
      try {
        if (new URL(origin).origin !== requestUrl.origin) {
          return jsonError(403, "Request origin is not allowed.");
        }
      } catch {
        return jsonError(403, "Request origin is not allowed.");
      }
    }

    if (!env.SUPABASE_URL || !env.SUPABASE_PUBLISHABLE_KEY) {
      return jsonError(503, "Platform services are temporarily unavailable.");
    }

    let upstreamBase;
    try {
      upstreamBase = new URL(env.SUPABASE_URL);
      if (upstreamBase.protocol !== "https:" || upstreamBase.username || upstreamBase.password) {
        return jsonError(503, "Platform services are temporarily unavailable.");
      }
    } catch {
      return jsonError(503, "Platform services are temporarily unavailable.");
    }

    const upstreamPath = requestUrl.pathname.slice("/api/supabase".length);
    const upstreamUrl = new URL(upstreamPath + requestUrl.search, upstreamBase);
    const headers = new Headers(request.headers);
    headers.set("apikey", env.SUPABASE_PUBLISHABLE_KEY);
    if (!headers.has("authorization") || headers.get("authorization") === "Bearer plu-cloudflare-proxy") {
      headers.set("authorization", `Bearer ${env.SUPABASE_PUBLISHABLE_KEY}`);
    }
    headers.delete("host");
    headers.delete("content-length");

    try {
      const upstreamRequest = new Request(upstreamUrl, request);
      const proxyRequest = new Request(upstreamRequest, {
        headers,
        redirect: "manual",
      });
      const upstreamResponse = await fetch(proxyRequest);

      // WebSocket upgrade responses must be returned intact.
      if (upstreamResponse.status === 101) return upstreamResponse;

      const responseHeaders = new Headers(upstreamResponse.headers);
      for (const header of HIDDEN_UPSTREAM_HEADERS) responseHeaders.delete(header);
      responseHeaders.set("cache-control", "no-store");
      responseHeaders.set("x-content-type-options", "nosniff");

      const location = responseHeaders.get("location");
      if (location) {
        try {
          const redirectUrl = new URL(location, upstreamBase);
          if (redirectUrl.origin === upstreamBase.origin && redirectUrl.pathname.startsWith("/auth/")) {
            redirectUrl.pathname = "/api/supabase" + redirectUrl.pathname;
            responseHeaders.set("location", redirectUrl.toString());
          }
        } catch {
          // Preserve non-URL Location values unchanged.
        }
      }

      return new Response(upstreamResponse.body, {
        status: upstreamResponse.status,
        statusText: upstreamResponse.statusText,
        headers: responseHeaders,
      });
    } catch {
      console.error(JSON.stringify({
        event: "supabase_proxy_upstream_failed",
        method: request.method,
        path: requestUrl.pathname,
      }));
      return jsonError(502, "Platform services are temporarily unavailable.");
    }
  },
};
