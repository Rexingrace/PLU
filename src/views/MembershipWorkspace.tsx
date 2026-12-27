import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, ClipboardList, Loader2, LogOut, RefreshCw, ShieldCheck, UserPlus, XCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';

type ApplicationRow = {
  id: string;
  application_number: string | null;
  status: string;
  region: string | null;
  district: string | null;
  submitted_at: string | null;
  created_at: string;
  reviewer_notes: string | null;
  person?: {
    full_name: string;
    phone: string | null;
    email: string | null;
    nin_last4: string | null;
  } | null;
};

const hashNin = async (value: string): Promise<string> => {
  if (!globalThis.crypto?.subtle) throw new Error('Secure browser cryptography is unavailable. Update your browser and try again.');
  const bytes = new TextEncoder().encode(value.replace(/\s+/g, '').toUpperCase());
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
};

export const MembershipWorkspace: React.FC = () => {
  const { user, hasPermission, logout } = useAuth();
  const canRegister = hasPermission('register_members');
  const canReview = hasPermission('approve_members') || user?.role === 'Admin';
  const [rows, setRows] = useState<ApplicationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [duplicate, setDuplicate] = useState('');
  const [fullName, setFullName] = useState('');
  const [nin, setNin] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('Male');
  const [address, setAddress] = useState('');
  const [region, setRegion] = useState(user?.scopeType === 'region' ? user.scopeId || '' : 'Central');
  const [district, setDistrict] = useState(user?.scopeType === 'district' ? user.scopeId || '' : '');
  const [source, setSource] = useState('Office Walk-in');

  const refresh = useCallback(async () => {
    if (!supabase) {
      setError('Supabase is not configured for this deployment.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    const select = canReview
      ? 'id,application_number,status,region,district,submitted_at,created_at,reviewer_notes,person:people!membership_applications_person_id_fkey(full_name,phone,email,nin_last4)'
      : 'id,application_number,status,region,district,submitted_at,created_at,reviewer_notes';
    const { data, error: queryError } = await supabase
      .from('membership_applications')
      .select(select)
      .order('created_at', { ascending: false })
      .limit(100);
    if (queryError) setError(queryError.message);
    else setRows((data || []) as unknown as ApplicationRow[]);
    setLoading(false);
  }, [canReview]);

  useEffect(() => { void refresh(); }, [refresh]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!supabase) return;
    setError(''); setNotice(''); setDuplicate('');
    if (nin.trim().length !== 14) {
      setError('Enter the 14-character Ugandan NIN. It is fingerprinted in this browser and is not sent in plain text.');
      return;
    }
    if (!fullName.trim() || !phone.trim() || !district.trim()) {
      setError('Full name, phone number and district are required.');
      return;
    }
    setBusy(true);
    try {
      const normalizedNin = nin.replace(/\s+/g, '').toUpperCase();
      const ninHash = await hashNin(normalizedNin);
      const { data, error: rpcError } = await supabase.rpc('submit_membership_application', {
        p_full_name: fullName.trim(),
        p_nin_hash: ninHash,
        p_nin_last4: normalizedNin.slice(-4),
        p_phone: phone.trim(),
        p_email: email.trim() || null,
        p_date_of_birth: dob || null,
        p_gender: gender,
        p_address: address.trim() || null,
        p_region: region.trim(),
        p_district: district.trim(),
        p_source: source,
        p_idempotency_key: crypto.randomUUID(),
      });
      if (rpcError) throw rpcError;
      const result = Array.isArray(data) ? data[0] : data;
      if (!result) throw new Error('The server returned an empty registration response.');
      if (result.duplicate_status === 'Exact Match') {
        setDuplicate('An exact identity match already exists. No new application was created. Refer this case to an authorized registrar.');
      } else {
        setNotice(`Application submitted: ${result.application_number || result.application_id}. Status: ${result.duplicate_status === 'Possible Match' ? 'Under review — phone collision detected' : 'Submitted'}.`);
        setNin('');
        setFullName(''); setPhone(''); setEmail(''); setDob(''); setAddress('');
        await refresh();
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Registration could not be submitted.');
    } finally {
      setBusy(false);
    }
  };

  const decide = async (row: ApplicationRow, decision: 'approve' | 'reject' | 'under_review') => {
    if (!supabase) return;
    const note = decision === 'reject' ? window.prompt('Enter the reason for rejection (minimum 5 characters):') : '';
    if (decision === 'reject' && (!note || note.trim().length < 5)) return;
    if (decision === 'under_review' && !window.confirm('Move this application into the review queue?')) return;
    if (decision === 'approve' && !window.confirm(`Approve ${row.application_number || row.id}? This creates the official member record.`)) return;
    setBusy(true); setError(''); setNotice('');
    try {
      if (decision === 'approve') {
        const { data, error: rpcError } = await supabase.rpc('approve_membership_application', {
          p_application_id: row.id,
          p_reviewer_notes: null,
        });
        if (rpcError) throw rpcError;
        const member = Array.isArray(data) ? data[0] : data;
        setNotice(`Approved. Membership number: ${member?.membership_number || 'created'}.`);
      } else {
        const { error: rpcError } = await supabase.rpc('review_membership_application', {
          p_application_id: row.id,
          p_decision: decision,
          p_reviewer_notes: note || 'Moved to manual review by authorized reviewer.',
        });
        if (rpcError) throw rpcError;
        setNotice(decision === 'reject' ? 'Application rejected and audit event recorded.' : 'Application moved to review.');
      }
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The review action failed.');
    } finally {
      setBusy(false);
    }
  };

  const signOut = async () => {
    const result = await logout();
    if (!result.success) setError(result.error || 'Unable to sign out.');
  };

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900 px-4 py-4 sm:px-8 flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-amber-400">PLU PPRMS</p>
          <h1 className="text-xl font-bold">Membership Operations</h1>
          <p className="text-xs text-slate-400">{user?.name} · {user?.role} · {user?.scopeType || 'Assigned scope'}</p>
        </div>
        <button onClick={() => void signOut()} className="flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-sm hover:bg-slate-800">
          <LogOut size={16} /> Sign out
        </button>
      </header>

      <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-8">
        <div className="rounded-xl border border-amber-900/60 bg-amber-950/30 p-4 text-sm text-amber-100">
          Membership is the only operational module enabled in this release. Finance, communications, verification and other modules remain disabled pending their own implementation and security review.
        </div>

        {error && <div role="alert" className="rounded-lg border border-red-800 bg-red-950/50 p-3 text-sm text-red-200">{error}</div>}
        {notice && <div role="status" className="rounded-lg border border-emerald-800 bg-emerald-950/40 p-3 text-sm text-emerald-200">{notice}</div>}
        {duplicate && <div role="alert" className="rounded-lg border border-amber-700 bg-amber-950/50 p-3 text-sm text-amber-200">{duplicate}</div>}

        {canRegister && (
          <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6">
            <div className="mb-5 flex items-center gap-3">
              <UserPlus className="text-amber-400" />
              <div><h2 className="font-semibold">Register a member</h2><p className="text-xs text-slate-400">Identity numbers are hashed in the browser before submission.</p></div>
            </div>
            <form onSubmit={(event) => void submit(event)} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="text-sm">Full legal name<input required maxLength={160} value={fullName} onChange={(e) => setFullName(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2" /></label>
              <label className="text-sm">National ID number (NIN)<input required minLength={14} maxLength={14} autoComplete="off" value={nin} onChange={(e) => setNin(e.target.value.toUpperCase())} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2" /></label>
              <label className="text-sm">Phone<input required type="tel" maxLength={30} value={phone} onChange={(e) => setPhone(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2" /></label>
              <label className="text-sm">Email (optional)<input type="email" maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2" /></label>
              <label className="text-sm">Date of birth<input type="date" value={dob} onChange={(e) => setDob(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2" /></label>
              <label className="text-sm">Gender<select value={gender} onChange={(e) => setGender(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2"><option>Male</option><option>Female</option><option>Other</option></select></label>
              <label className="text-sm">Region<input required value={region} onChange={(e) => setRegion(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2" /></label>
              <label className="text-sm">District<input required value={district} onChange={(e) => setDistrict(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2" /></label>
              <label className="text-sm sm:col-span-2">Residential address (optional)<input maxLength={500} value={address} onChange={(e) => setAddress(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2" /></label>
              <label className="text-sm">Registration source<select value={source} onChange={(e) => setSource(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2"><option>Office Walk-in</option><option>Mobilizer Field</option><option>Community Meeting</option><option>Online Portal</option><option>Diaspora Chapter</option></select></label>
              <div className="flex items-end"><button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-lg bg-amber-400 px-4 py-2.5 font-semibold text-slate-950 disabled:opacity-50">{busy ? <Loader2 className="animate-spin" size={16} /> : <UserPlus size={16} />} Submit application</button></div>
            </form>
          </section>
        )}

        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3"><ClipboardList className="text-amber-400" /><div><h2 className="font-semibold">{canReview ? 'Reviewer queue' : 'My applications'}</h2><p className="text-xs text-slate-400">Server-backed records · maximum 100 most recent</p></div></div>
            <button onClick={() => void refresh()} disabled={loading || busy} className="rounded-lg border border-slate-700 p-2 hover:bg-slate-800" aria-label="Refresh applications"><RefreshCw size={16} /></button>
          </div>
          {loading ? <p className="py-8 text-center text-sm text-slate-400">Loading applications…</p> :
            rows.length === 0 ? <p className="py-8 text-center text-sm text-slate-400">No membership applications found.</p> :
            <div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left text-sm"><thead className="text-xs uppercase text-slate-400"><tr><th className="p-2">Application</th><th className="p-2">Applicant</th><th className="p-2">District</th><th className="p-2">Submitted</th><th className="p-2">Status</th>{canReview && <th className="p-2">Actions</th>}</tr></thead><tbody className="divide-y divide-slate-800">{rows.map((row) => <tr key={row.id}><td className="p-2 font-mono text-amber-300">{row.application_number || row.id.slice(0,8)}</td><td className="p-2">{row.person?.full_name || 'Applicant'}{row.person?.nin_last4 && <span className="block text-xs text-slate-500">NIN •••• {row.person.nin_last4}</span>}</td><td className="p-2">{row.district || '—'}</td><td className="p-2">{row.submitted_at ? new Date(row.submitted_at).toLocaleDateString() : new Date(row.created_at).toLocaleDateString()}</td><td className="p-2"><span className="rounded-full border border-slate-700 px-2 py-1 text-xs">{row.status}</span></td>{canReview && <td className="p-2"><div className="flex flex-wrap gap-2">{row.status !== 'approved' && row.status !== 'rejected' && <><button disabled={busy} onClick={() => void decide(row,'approve')} title="Approve application" className="rounded-md bg-emerald-800 px-2 py-1 text-xs hover:bg-emerald-700"><CheckCircle2 size={14} /></button><button disabled={busy} onClick={() => void decide(row,'under_review')} title="Move to review" className="rounded-md bg-amber-800 px-2 py-1 text-xs hover:bg-amber-700"><ShieldCheck size={14} /></button><button disabled={busy} onClick={() => void decide(row,'reject')} title="Reject application" className="rounded-md bg-red-900 px-2 py-1 text-xs hover:bg-red-800"><XCircle size={14} /></button></>}</div></td>}</tr>)}</tbody></table></div>}
        </section>
        <p className="text-xs text-slate-500">A membership number is issued only after an authorized reviewer approves an application. Duplicate identity matches are blocked; phone collisions are routed to manual review.</p>
      </div>
    </main>
  );
};
