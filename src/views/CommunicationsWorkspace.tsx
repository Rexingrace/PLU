import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Inbox, Loader2, Mail, MessageSquare, RefreshCw, Send } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';

type Recipient = {
  user_id: string;
  display_name: string;
  role: string;
  scope_type: string | null;
  scope_id: string | null;
};
type MessageRow = {
  id: string;
  sender_user_id: string;
  recipient_user_id: string;
  subject: string | null;
  body: string;
  read_at: string | null;
  created_at: string;
};
type MemoRecipient = { recipient_user_id: string; acknowledged_at: string | null };
type MemoRow = {
  id: string;
  title: string;
  body: string;
  priority: string;
  created_by: string;
  created_at: string;
  memo_recipients: MemoRecipient[];
};

export const CommunicationsWorkspace: React.FC = () => {
  const { user } = useAuth();
  const communicationsEnabled = import.meta.env.VITE_ENABLE_COMMUNICATIONS === 'true';
  const canSend = communicationsEnabled;
  const canIssueMemo = communicationsEnabled && (user?.role === 'Admin' || user?.role === 'Secretary');
  const [tab, setTab] = useState<'messages' | 'memos'>('messages');
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [memos, setMemos] = useState<MemoRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [recipientId, setRecipientId] = useState('');
  const [subject, setSubject] = useState('');
  const [messageBody, setMessageBody] = useState('');
  const [memoTitle, setMemoTitle] = useState('');
  const [memoBody, setMemoBody] = useState('');
  const [memoPriority, setMemoPriority] = useState('normal');
  const [memoRecipients, setMemoRecipients] = useState<string[]>([]);

  const load = useCallback(async () => {
    if (!supabase) {
      setError('Communications services are temporarily unavailable.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    const [recipientResult, messageResult, memoResult] = await Promise.all([
      communicationsEnabled ? supabase.rpc('list_plu_message_recipients') : Promise.resolve({ data: [], error: null }),
      supabase.from('messages')
        .select('id,sender_user_id,recipient_user_id,subject,body,read_at,created_at')
        .order('created_at', { ascending: false }).limit(100),
      supabase.from('internal_memos')
        .select('id,title,body,priority,created_by,created_at,memo_recipients(recipient_user_id,acknowledged_at)')
        .order('created_at', { ascending: false }).limit(100),
    ]);
    const firstError = recipientResult.error || messageResult.error || memoResult.error;
    if (firstError) setError('We could not load communications. Please try again.');
    setRecipients((recipientResult.data ?? []) as Recipient[]);
    setMessages((messageResult.data ?? []) as MessageRow[]);
    setMemos((memoResult.data ?? []) as MemoRow[]);
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);

  // Recipient-scoped database changes refresh the visible inbox and memo list.
  // PostgreSQL change payloads are not trusted as authorization; RLS remains the
  // source of truth and load() re-queries the current user's permitted rows.
  useEffect(() => {
    if (!supabase || !user?.id || !communicationsEnabled) return;
    const channel = supabase
      .channel(`plu-communications-${user.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, () => { void load(); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'internal_memos' }, () => { void load(); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'memo_recipients' }, () => { void load(); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications' }, () => { void load(); })
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [load, user?.id, communicationsEnabled]);

  const recipientMap = useMemo(
    () => new Map(recipients.map((recipient) => [recipient.user_id, recipient.display_name])),
    [recipients]
  );

  const sendMessage = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!supabase || !canSend || !recipientId || !messageBody.trim()) return;
    setBusy(true);
    setError('');
    setNotice('');
    const { error: sendError } = await supabase.rpc('send_plu_message', {
      p_recipient_user_id: recipientId,
      p_subject: subject.trim() || null,
      p_body: messageBody.trim(),
      p_request_id: crypto.randomUUID(),
    });
    if (sendError) {
      setError('The message could not be sent. Check the recipient and try again.');
    } else {
      setNotice('Message sent securely.');
      setRecipientId('');
      setSubject('');
      setMessageBody('');
      await load();
    }
    setBusy(false);
  };

  const markRead = async (messageId: string) => {
    if (!supabase || !canSend) return;
    setBusy(true);
    setError('');
    const { error: updateError } = await supabase.rpc('mark_plu_message_read', { p_message_id: messageId });
    if (updateError) setError('The message status could not be updated. Please try again.');
    else await load();
    setBusy(false);
  };

  const sendMemo = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!supabase || !canIssueMemo || memoRecipients.length === 0) return;
    setBusy(true);
    setError('');
    setNotice('');
    const { error: sendError } = await supabase.rpc('send_plu_memo', {
      p_title: memoTitle.trim(),
      p_body: memoBody.trim(),
      p_priority: memoPriority,
      p_recipient_user_ids: memoRecipients,
      p_request_id: crypto.randomUUID(),
    });
    if (sendError) {
      setError('The message could not be sent. Check the recipient and try again.');
    } else {
      setNotice('Official memo issued and recipients notified.');
      setMemoTitle('');
      setMemoBody('');
      setMemoRecipients([]);
      setMemoPriority('normal');
      await load();
    }
    setBusy(false);
  };

  const acknowledgeMemo = async (memoId: string) => {
    if (!supabase || !canSend) return;
    setBusy(true);
    setError('');
    const { error: ackError } = await supabase.rpc('acknowledge_plu_memo', { p_memo_id: memoId });
    if (ackError) setError('The acknowledgement could not be recorded. Please try again.');
    else {
      setNotice('Memo acknowledgement recorded.');
      await load();
    }
    setBusy(false);
  };

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 text-slate-900 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-700">PLU PPRMS · Secretariat</p>
            <h1 className="mt-1 flex items-center gap-2 text-2xl font-bold"><MessageSquare className="h-6 w-6" /> Communications</h1>
            <p className="mt-1 text-sm text-slate-600">Private messages, official memos and acknowledgement tracking.</p>
          </div>
          <button type="button" onClick={() => void load()} disabled={loading || busy} className="inline-flex items-center gap-2 self-start rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium hover:bg-slate-100 disabled:opacity-50">
            <RefreshCw size={16} /> Refresh
          </button>
        </header>

        {!communicationsEnabled && <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Communications is in read-only preview until the database migration and end-to-end acceptance checks are complete.</div>}
        {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</div>}
        {notice && <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</div>}

        <div className="flex gap-2 border-b border-slate-200">
          <button type="button" onClick={() => setTab('messages')} className={tab === 'messages' ? 'border-b-2 border-indigo-700 px-4 py-3 text-sm font-semibold text-indigo-800' : 'px-4 py-3 text-sm text-slate-600'}>
            <Inbox className="mr-1 inline" size={16} /> Messages
          </button>
          <button type="button" onClick={() => setTab('memos')} className={tab === 'memos' ? 'border-b-2 border-indigo-700 px-4 py-3 text-sm font-semibold text-indigo-800' : 'px-4 py-3 text-sm text-slate-600'}>
            <Mail className="mr-1 inline" size={16} /> Official memos
          </button>
        </div>

        {tab === 'messages' && (
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-200 px-5 py-4"><h2 className="font-semibold">Your messages</h2><p className="text-xs text-slate-500">Only messages sent by or addressed to your account are returned by database access rules.</p></div>
              {loading ? <div className="p-8 text-center text-sm text-slate-500"><Loader2 className="mx-auto mb-2 animate-spin" />Loading messages…</div> : messages.length === 0 ? <p className="p-8 text-center text-sm text-slate-500">No messages yet.</p> : (
                <div className="divide-y divide-slate-100">
                  {messages.map((message) => {
                    const incoming = message.recipient_user_id === user?.id;
                    const otherId = incoming ? message.sender_user_id : message.recipient_user_id;
                    return <article key={message.id} className="space-y-2 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-semibold">{incoming ? 'From' : 'To'}: {recipientMap.get(otherId) || 'PLU user'}</p>
                        <span className="text-xs text-slate-500">{new Date(message.created_at).toLocaleString()}</span>
                      </div>
                      {message.subject && <p className="text-sm font-medium">{message.subject}</p>}
                      <p className="whitespace-pre-wrap text-sm text-slate-700">{message.body}</p>
                      <div className="flex items-center justify-between">
                        <span className={message.read_at ? 'text-xs text-emerald-700' : 'text-xs text-slate-500'}>{incoming ? (message.read_at ? 'Read' : 'Unread') : (message.read_at ? 'Recipient read' : 'Sent')}</span>
                        {incoming && !message.read_at && <button type="button" disabled={busy} onClick={() => void markRead(message.id)} className="rounded-md border border-slate-300 px-2 py-1 text-xs hover:bg-slate-50 disabled:opacity-50">Mark as read</button>}
                      </div>
                    </article>;
                  })}
                </div>
              )}
            </section>

            <form onSubmit={(event) => void sendMessage(event)} className="h-fit space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="font-semibold">Compose message</h2>
              <label className="block space-y-1 text-sm font-medium">Recipient
                <select required value={recipientId} onChange={(event) => setRecipientId(event.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2">
                  <option value="">Select a permitted recipient</option>
                  {recipients.map((recipient) => <option key={recipient.user_id} value={recipient.user_id}>{recipient.display_name} · {recipient.role}</option>)}
                </select>
              </label>
              <label className="block space-y-1 text-sm font-medium">Subject (optional)
                <input value={subject} onChange={(event) => setSubject(event.target.value)} maxLength={160} className="w-full rounded-lg border border-slate-300 px-3 py-2" />
              </label>
              <label className="block space-y-1 text-sm font-medium">Message
                <textarea required value={messageBody} onChange={(event) => setMessageBody(event.target.value)} rows={6} maxLength={5000} className="w-full rounded-lg border border-slate-300 px-3 py-2" />
              </label>
              <button disabled={busy || !recipientId || !messageBody.trim()} type="submit" className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-50">
                {busy ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />} Send securely
              </button>
              <p className="text-xs text-slate-500">Recipients are limited by your assigned organizational scope. The server rechecks access when sending.</p>
            </form>
          </div>
        )}

        {tab === 'memos' && (
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_400px]">
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-200 px-5 py-4"><h2 className="font-semibold">Memos addressed to you or issued by you</h2><p className="text-xs text-slate-500">Recipients can acknowledge receipt; the acknowledgement is audited.</p></div>
              {loading ? <div className="p-8 text-center text-sm text-slate-500"><Loader2 className="mx-auto mb-2 animate-spin" />Loading memos…</div> : memos.length === 0 ? <p className="p-8 text-center text-sm text-slate-500">No official memos available.</p> : (
                <div className="divide-y divide-slate-100">
                  {memos.map((memo) => {
                    const ownRecipient = memo.memo_recipients?.find((r) => r.recipient_user_id === user?.id);
                    const acknowledged = Boolean(ownRecipient?.acknowledged_at);
                    const acknowledgedCount = memo.memo_recipients?.filter((r) => r.acknowledged_at).length ?? 0;
                    return <article key={memo.id} className="space-y-2 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-semibold">{memo.title}</h3>
                        <span className="rounded-full border border-slate-200 px-2 py-1 text-xs capitalize">{memo.priority}</span>
                      </div>
                      <p className="whitespace-pre-wrap text-sm text-slate-700">{memo.body}</p>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                        <span>{new Date(memo.created_at).toLocaleString()}</span>
                        {memo.created_by === user?.id && <span>{acknowledgedCount}/{memo.memo_recipients?.length ?? 0} acknowledged</span>}
                      </div>
                      {ownRecipient && <div className="flex items-center justify-between">
                        <span className={acknowledged ? 'text-xs text-emerald-700' : 'text-xs text-amber-700'}>{acknowledged ? 'Acknowledged' : 'Awaiting your acknowledgement'}</span>
                        {!acknowledged && <button type="button" disabled={busy} onClick={() => void acknowledgeMemo(memo.id)} className="inline-flex items-center gap-1 rounded-md bg-indigo-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-600 disabled:opacity-50"><CheckCircle2 size={14} /> Acknowledge</button>}
                      </div>}
                    </article>;
                  })}
                </div>
              )}
            </section>

            {canIssueMemo ? (
              <form onSubmit={(event) => void sendMemo(event)} className="h-fit space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="font-semibold">Issue official memo</h2>
                <label className="block space-y-1 text-sm font-medium">Title
                  <input required value={memoTitle} onChange={(event) => setMemoTitle(event.target.value)} maxLength={160} className="w-full rounded-lg border border-slate-300 px-3 py-2" />
                </label>
                <label className="block space-y-1 text-sm font-medium">Priority
                  <select value={memoPriority} onChange={(event) => setMemoPriority(event.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2">
                    <option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option><option value="urgent">Urgent</option>
                  </select>
                </label>
                <label className="block space-y-1 text-sm font-medium">Recipients
                  <select multiple required value={memoRecipients} onChange={(event) => setMemoRecipients(Array.from(event.target.selectedOptions, (option) => option.value))} className="h-40 w-full rounded-lg border border-slate-300 bg-white px-3 py-2">
                    {recipients.map((recipient) => <option key={recipient.user_id} value={recipient.user_id}>{recipient.display_name} · {recipient.role}</option>)}
                  </select>
                </label>
                <label className="block space-y-1 text-sm font-medium">Memo
                  <textarea required value={memoBody} onChange={(event) => setMemoBody(event.target.value)} rows={6} maxLength={10000} className="w-full rounded-lg border border-slate-300 px-3 py-2" />
                </label>
                <button disabled={busy || memoRecipients.length === 0 || !memoTitle.trim() || !memoBody.trim()} type="submit" className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-700 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-600 disabled:opacity-50">
                  {busy ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />} Issue memo
                </button>
              </form>
            ) : <div className="h-fit rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-sm text-slate-500">Official memo issuance is restricted to the administrator and secretariat.</div>}
          </div>
        )}
      </div>
    </main>
  );
};
