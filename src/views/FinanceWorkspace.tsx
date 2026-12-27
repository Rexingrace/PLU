import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Coins, FileText, Loader2, Plus, RefreshCw, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';

type Account = { id: string; account_code: string; name: string; currency: string; account_class: string; opening_balance: number; is_active: boolean; current_balance?: number };
type Transaction = { id: string; transaction_number: string | null; account_id: string; counter_account_id: string | null; transaction_type: string; amount: number; currency: string; description: string; reference: string | null; status: string; created_by: string; approved_by: string | null; receipt_number: string | null; rejection_reason: string | null; reversal_of: string | null; created_at: string };
const money = (amount: number, currency: string) => new Intl.NumberFormat('en-UG', { style: 'currency', currency: currency || 'UGX', maximumFractionDigits: 0 }).format(Number(amount || 0));

export const FinanceWorkspace: React.FC = () => {
  const { user, hasPermission } = useAuth();
  const enabled = import.meta.env.VITE_ENABLE_FINANCE === 'true';
  const canSubmit = enabled && hasPermission('manage_finance');
  const canReview = enabled && ['Admin','Secretary'].includes(user?.role ?? '');
  const [accounts,setAccounts] = useState<Account[]>([]);
  const [transactions,setTransactions] = useState<Transaction[]>([]);
  const [loading,setLoading] = useState(true);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [notice,setNotice] = useState('');
  const [showAccountForm,setShowAccountForm] = useState(false);
  const [showTransactionForm,setShowTransactionForm] = useState(false);
  const [accountCode,setAccountCode] = useState('');
  const [accountName,setAccountName] = useState('');
  const [accountClass,setAccountClass] = useState('asset');
  const [accountCurrency,setAccountCurrency] = useState('UGX');
  const [accountId,setAccountId] = useState('');
  const [counterAccountId,setCounterAccountId] = useState('');
  const [transactionType,setTransactionType] = useState('income');
  const [adjustmentDirection,setAdjustmentDirection] = useState('increase');
  const [amount,setAmount] = useState('');
  const [description,setDescription] = useState('');
  const [reference,setReference] = useState('');
  const [statusFilter,setStatusFilter] = useState('all');
  const [reviewReasons,setReviewReasons] = useState<Record<string,string>>({});
  const [reversalReasons,setReversalReasons] = useState<Record<string,string>>({});

  const load = useCallback(async () => {
    if (!supabase) { setError('Financial services are temporarily unavailable.'); setLoading(false); return; }
    setLoading(true); setError('');
    const [a,t,b] = await Promise.all([
      supabase.from('finance_accounts').select('id,account_code,name,currency,account_class,opening_balance,is_active').order('account_code'),
      supabase.from('finance_transactions').select('id,transaction_number,account_id,counter_account_id,transaction_type,amount,currency,description,reference,status,created_by,approved_by,receipt_number,rejection_reason,reversal_of,created_at').order('created_at',{ascending:false}).limit(300),
      supabase.from('finance_account_balances').select('id,current_balance'),
    ]);
    if (a.error || t.error || b.error) setError('Some financial records could not be loaded. Check your finance access and try again.');
    const balances = new Map((b.data ?? []).map((row) => [row.id,row.current_balance]));
    setAccounts(((a.data ?? []) as Account[]).map((x) => ({...x,current_balance:Number(balances.get(x.id) ?? x.opening_balance)})));
    setTransactions((t.data ?? []) as Transaction[]);
    setLoading(false);
  },[]);
  useEffect(() => { void load(); },[load]);

  const accountNames = useMemo(() => new Map(accounts.map((a) => [a.id,a.account_code + ' · ' + a.name])),[accounts]);
  const filtered = useMemo(() => statusFilter === 'all' ? transactions : transactions.filter((t) => t.status === statusFilter),[transactions,statusFilter]);
  const postedIncome = transactions.filter((t) => t.status === 'posted' && t.transaction_type === 'income').reduce((sum,t) => sum + Number(t.amount),0);
  const pending = transactions.filter((t) => t.status === 'submitted').length;

  const createAccount = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!supabase || !user?.id || !canSubmit) return;
    setBusy(true);setError('');setNotice('');
    const {error:e} = await supabase.from('finance_accounts').insert({account_code:accountCode.trim().toUpperCase(),name:accountName.trim(),account_class:accountClass,currency:accountCurrency.toUpperCase(),opening_balance:0,is_active:true,created_by:user.id});
    if (e) setError('The account could not be created. Check that its code is unique.');
    else {setNotice('The account has been created.');setAccountCode('');setAccountName('');setShowAccountForm(false);await load();}
    setBusy(false);
  };

  const submitTransaction = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!supabase || !accountId || !counterAccountId || !amount || !description.trim()) return;
    setBusy(true);setError('');setNotice('');
    const {error:e} = await supabase.rpc('submit_finance_transaction',{p_account_id:accountId,p_counter_account_id:counterAccountId,p_transaction_type:transactionType,p_amount:Number(amount),p_description:description.trim(),p_reference:reference.trim() || null,p_request_id:crypto.randomUUID(),p_adjustment_direction:adjustmentDirection});
    if (e) setError('The transaction could not be submitted. Check the accounts, amount and your access.');
    else {setNotice('The transaction has been submitted for independent approval.');setAccountId('');setCounterAccountId('');setAmount('');setDescription('');setReference('');setShowTransactionForm(false);await load();}
    setBusy(false);
  };

  const review = async (transaction: Transaction, approve: boolean) => {
    if (!supabase || !canReview) return;
    const reason = reviewReasons[transaction.id] || '';
    if (!approve && reason.trim().length < 3) {setError('Enter a reason before rejecting a transaction.');return;}
    setBusy(true);setError('');setNotice('');
    const {error:e} = await supabase.rpc('review_finance_transaction',{p_transaction_id:transaction.id,p_approve:approve,p_reason:reason.trim() || null});
    if (e) setError('The approval decision could not be saved. A creator cannot approve their own transaction.');
    else {setNotice(approve ? 'Transaction approved.' : 'Transaction rejected.');await load();}
    setBusy(false);
  };

  const post = async (transaction: Transaction) => {
    if (!supabase || !canSubmit || transaction.created_by === user?.id) return;
    setBusy(true);setError('');setNotice('');
    const {error:e} = await supabase.rpc('post_finance_transaction',{p_transaction_id:transaction.id});
    if (e) setError('The transaction could not be posted. Confirm approval and independent posting permissions.');
    else {setNotice('Transaction posted to the immutable ledger.');await load();}
    setBusy(false);
  };

  const reverseTransaction = async (transaction: Transaction) => {
    if (!supabase || !canSubmit) return;
    const reason = reversalReasons[transaction.id] || '';
    if (reason.trim().length < 3) { setError('Enter a reason before requesting a reversal.'); return; }
    setBusy(true); setError(''); setNotice('');
    const { error: reversalError } = await supabase.rpc('reverse_finance_transaction', {
      p_transaction_id: transaction.id, p_reason: reason.trim(), p_request_id: crypto.randomUUID(),
    });
    if (reversalError) setError('The reversal request could not be submitted. This transaction may already have a reversal.');
    else { setNotice('Reversal submitted for independent approval.'); await load(); }
    setBusy(false);
  };

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 text-slate-900 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-700">PLU PPRMS · Finance</p><h1 className="mt-1 flex items-center gap-2 text-2xl font-bold"><Coins size={24}/> Finance & accounts</h1><p className="mt-1 text-sm text-slate-500">Controlled receipts, payments, approvals and account balances.</p></div>
          <div className="flex flex-wrap gap-2"><button type="button" onClick={() => void load()} disabled={loading || busy} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"><RefreshCw size={16}/> Refresh</button>{canSubmit && <><button type="button" onClick={() => setShowAccountForm(!showAccountForm)} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"><Plus size={16}/> Account</button><button type="button" onClick={() => setShowTransactionForm(!showTransactionForm)} className="inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-3 py-2 text-sm font-semibold text-white"><Plus size={16}/> New transaction</button></>}</div>
        </header>
        {!enabled && <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">The finance workspace is not enabled for this release.</p>}
        {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        {notice && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <article className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">Chart of accounts</p><p className="mt-1 text-2xl font-bold">{accounts.length}</p></article>
          <article className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">Awaiting approval</p><p className="mt-1 text-2xl font-bold text-amber-700">{pending}</p></article>
          <article className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">Posted income in loaded register</p><p className="mt-1 text-xl font-bold text-emerald-700">{money(postedIncome,'UGX')}</p></article>
          <article className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">Transactions</p><p className="mt-1 text-2xl font-bold">{transactions.length}</p></article>
        </section>
        {showAccountForm && canSubmit && <form onSubmit={(e) => void createAccount(e)} className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="space-y-1 text-sm font-medium">Account code<input required value={accountCode} onChange={(e) => setAccountCode(e.target.value.toUpperCase())} className="w-full rounded-lg border border-slate-300 px-3 py-2"/></label>
          <label className="space-y-1 text-sm font-medium">Account name<input required value={accountName} onChange={(e) => setAccountName(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2"/></label>
          <label className="space-y-1 text-sm font-medium">Classification<select value={accountClass} onChange={(e) => setAccountClass(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"><option value="asset">Asset</option><option value="liability">Liability</option><option value="equity">Equity</option><option value="income">Income</option><option value="expense">Expense</option></select></label>
          <label className="space-y-1 text-sm font-medium">Currency<input required value={accountCurrency} onChange={(e) => setAccountCurrency(e.target.value.toUpperCase())} minLength={3} maxLength={3} className="w-full rounded-lg border border-slate-300 px-3 py-2"/></label>
          <div className="flex gap-2 sm:col-span-2 lg:col-span-4"><button disabled={busy} className="rounded-lg bg-indigo-700 px-4 py-2 text-sm font-semibold text-white">Create account</button><button type="button" onClick={() => setShowAccountForm(false)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm">Cancel</button></div>
        </form>}
        {showTransactionForm && canSubmit && <form onSubmit={(e) => void submitTransaction(e)} className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="space-y-1 text-sm font-medium">Transaction type<select value={transactionType} onChange={(e) => setTransactionType(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"><option value="income">Income / receipt</option><option value="expense">Expense / payment</option><option value="transfer">Account transfer</option><option value="adjustment">Adjustment</option></select></label>
          {transactionType === 'adjustment' && <label className="space-y-1 text-sm font-medium">Adjustment direction<select value={adjustmentDirection} onChange={(e) => setAdjustmentDirection(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"><option value="increase">Increase</option><option value="decrease">Decrease</option></select></label>}
          <label className="space-y-1 text-sm font-medium">Primary account<select required value={accountId} onChange={(e) => setAccountId(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"><option value="">Select account</option>{accounts.filter((a) => a.is_active).map((a) => <option key={a.id} value={a.id}>{a.account_code} · {a.name}</option>)}</select></label>
          <label className="space-y-1 text-sm font-medium">Counter account<select required value={counterAccountId} onChange={(e) => setCounterAccountId(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"><option value="">Select counter account</option>{accounts.filter((a) => a.is_active && a.id !== accountId).map((a) => <option key={a.id} value={a.id}>{a.account_code} · {a.name}</option>)}</select></label>
          <label className="space-y-1 text-sm font-medium">Amount<input type="number" required min="1" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2"/></label>
          <label className="space-y-1 text-sm font-medium">Reference<input value={reference} onChange={(e) => setReference(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2"/></label>
          <label className="space-y-1 text-sm font-medium sm:col-span-2 lg:col-span-3">Description<textarea required minLength={3} maxLength={500} rows={2} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2"/></label>
          <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-3"><button disabled={busy || !accountId || !counterAccountId || accountId === counterAccountId} className="rounded-lg bg-indigo-700 px-4 py-2 text-sm font-semibold text-white">Submit for approval</button><button type="button" onClick={() => setShowTransactionForm(false)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm">Cancel</button></div>
        </form>}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 px-5 py-4"><h2 className="font-semibold">Chart of accounts</h2><p className="text-xs text-slate-500">Balances are calculated from posted double-entry ledger records.</p></div>
          {loading ? <div className="p-8 text-center text-sm text-slate-500"><Loader2 className="mx-auto mb-2 animate-spin"/>Loading accounts…</div> : accounts.length === 0 ? <p className="p-8 text-center text-sm text-slate-500">No accounts are available in your finance scope.</p> : <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">{accounts.map((a) => <article key={a.id} className="rounded-xl border border-slate-200 p-4"><div className="flex items-start justify-between gap-2"><div><p className="font-mono text-xs text-slate-500">{a.account_code}</p><h3 className="mt-1 font-semibold">{a.name}</h3></div><span className="rounded-full bg-slate-100 px-2 py-1 text-xs capitalize">{a.account_class}</span></div><p className="mt-4 text-xl font-bold">{money(Number(a.current_balance ?? a.opening_balance),a.currency)}</p><p className="mt-1 text-xs text-slate-500">{a.is_active ? 'Active account' : 'Inactive account'}</p></article>)}</div>}
        </section>
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="font-semibold">Transaction register</h2><p className="text-xs text-slate-500">Submitted → independently approved → posted to the immutable ledger.</p></div><select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"><option value="all">All statuses</option>{['submitted','approved','rejected','posted','draft','voided'].map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
          {loading ? <p className="p-8 text-center text-sm text-slate-500">Loading transactions…</p> : filtered.length === 0 ? <p className="p-8 text-center text-sm text-slate-500">No transactions match this filter.</p> : <div className="divide-y divide-slate-100">{filtered.map((t) => <article key={t.id} className="space-y-3 p-4">
            <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-mono text-xs text-slate-500">{t.transaction_number || t.id}</p><h3 className="mt-1 font-semibold">{t.description}</h3><p className="mt-1 text-xs text-slate-500">{t.transaction_type} · {accountNames.get(t.account_id) || 'Account'} · {new Date(t.created_at).toLocaleString()}</p></div><div className="text-right"><p className="text-lg font-bold">{money(Number(t.amount),t.currency)}</p><span className="rounded-full bg-slate-100 px-2 py-1 text-xs capitalize">{t.status}</span></div></div>
            {t.receipt_number && <p className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700"><FileText size={14}/> Receipt {t.receipt_number}</p>}
            {t.rejection_reason && <p className="text-xs text-red-700">Reason: {t.rejection_reason}</p>}
            <div className="flex flex-wrap gap-2">
              {canReview && t.status === 'submitted' && t.created_by !== user?.id && <><input value={reviewReasons[t.id] || ''} onChange={(e) => setReviewReasons((old) => ({...old,[t.id]:e.target.value}))} placeholder="Rejection reason (if rejecting)" className="min-w-48 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs"/><button type="button" disabled={busy} onClick={() => void review(t,true)} className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white"><CheckCircle2 size={14}/> Approve</button><button type="button" disabled={busy} onClick={() => void review(t,false)} className="rounded-lg border border-red-200 px-3 py-2 text-xs text-red-700">Reject</button></>}
              {canSubmit && t.status === 'approved' && t.created_by !== user?.id && <button type="button" disabled={busy} onClick={() => void post(t)} className="inline-flex items-center gap-1 rounded-lg bg-indigo-700 px-3 py-2 text-xs font-semibold text-white"><ShieldCheck size={14}/> Post to ledger</button>}
              {canSubmit && t.status === 'posted' && !t.reversal_of && !transactions.some((candidate) => candidate.reversal_of === t.id) && <><input value={reversalReasons[t.id] || ''} onChange={(e) => setReversalReasons((old) => ({...old,[t.id]:e.target.value}))} placeholder="Reason for reversal" className="min-w-48 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs"/><button type="button" disabled={busy} onClick={() => void reverseTransaction(t)} className="rounded-lg border border-amber-300 px-3 py-2 text-xs font-semibold text-amber-800">Request reversal</button></>}
            </div>
          </article>)}</div>}
        </section>
        <p className="text-xs text-slate-500">Financial records require independent approval. Posted ledger entries cannot be edited or deleted; corrections must be recorded as separately approved reversals.</p>
      </div>
    </main>
  );
};
