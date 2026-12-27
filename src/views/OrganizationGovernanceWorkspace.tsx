import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BriefcaseBusiness, CalendarDays, CheckCircle2, ClipboardList, Loader2, Plus, RefreshCw, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';

type Unit = { id: string; name: string; unit_type: string; is_active: boolean };
type Vacancy = { id: string; title: string; description: string | null; unit_id: string | null; status: string; opens_at: string | null; closes_at: string | null };
type RoleApplication = { id: string; vacancy_id: string; member_id: string; applicant_user_id: string; unit_id: string; motivation: string | null; status: string; reviewer_notes: string | null; created_at: string };
type Appointment = { id: string; member_id: string; unit_id: string; title: string; start_date: string; end_date: string | null; status: string; appointment_reference: string | null };
type Committee = { id: string; unit_id: string; name: string; description: string | null; status: string };
type MemberOption = { id: string; membership_number: string | null; status: string; owner_user_id: string | null };
type Tab = 'vacancies' | 'applications' | 'appointments' | 'committees';

export const OrganizationGovernanceWorkspace: React.FC = () => {
  const { user } = useAuth();
  const enabled = import.meta.env.VITE_ENABLE_ORG_MANAGEMENT === 'true';
  const canManage = enabled && ['Admin', 'Super Admin', 'Secretary', 'District Officer'].includes(user?.role ?? '');
  const canReview = canManage;
  const [tab, setTab] = useState<Tab>('vacancies');
  const [units, setUnits] = useState<Unit[]>([]);
  const [vacancies, setVacancies] = useState<Vacancy[]>([]);
  const [applications, setApplications] = useState<RoleApplication[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [committees, setCommittees] = useState<Committee[]>([]);
  const [members, setMembers] = useState<MemberOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [showVacancyForm, setShowVacancyForm] = useState(false);
  const [showAppointmentForm, setShowAppointmentForm] = useState(false);
  const [showCommitteeForm, setShowCommitteeForm] = useState(false);
  const [vacancyTitle, setVacancyTitle] = useState('');
  const [vacancyDescription, setVacancyDescription] = useState('');
  const [vacancyUnit, setVacancyUnit] = useState('');
  const [vacancyOpens, setVacancyOpens] = useState('');
  const [vacancyCloses, setVacancyCloses] = useState('');
  const [appointmentMember, setAppointmentMember] = useState('');
  const [appointmentUnit, setAppointmentUnit] = useState('');
  const [appointmentTitle, setAppointmentTitle] = useState('');
  const [appointmentStart, setAppointmentStart] = useState(new Date().toISOString().slice(0, 10));
  const [appointmentEnd, setAppointmentEnd] = useState('');
  const [appointmentReference, setAppointmentReference] = useState('');
  const [committeeUnit, setCommitteeUnit] = useState('');
  const [committeeName, setCommitteeName] = useState('');
  const [committeeDescription, setCommitteeDescription] = useState('');
  const [applicationNotes, setApplicationNotes] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    if (!supabase) {
      setError('Organizational services are temporarily unavailable.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    const [unitResult, vacancyResult, applicationResult, appointmentResult, committeeResult, memberResult] = await Promise.all([
      supabase.from('org_units').select('id,name,unit_type,is_active').order('name'),
      supabase.from('organizational_vacancies').select('id,title,description,unit_id,status,opens_at,closes_at').order('created_at', { ascending: false }).limit(200),
      supabase.from('organizational_role_applications').select('id,vacancy_id,member_id,applicant_user_id,unit_id,motivation,status,reviewer_notes,created_at').order('created_at', { ascending: false }).limit(200),
      supabase.from('organizational_appointments').select('id,member_id,unit_id,title,start_date,end_date,status,appointment_reference').order('start_date', { ascending: false }).limit(200),
      supabase.from('organizational_committees').select('id,unit_id,name,description,status').order('name'),
      supabase.from('members').select('id,membership_number,status,owner_user_id').order('created_at', { ascending: false }).limit(500),
    ]);
    const firstError = unitResult.error || vacancyResult.error || applicationResult.error || appointmentResult.error || committeeResult.error || memberResult.error;
    if (firstError) setError('Some organizational records could not be loaded. Check your access and try again.');
    setUnits((unitResult.data ?? []) as Unit[]);
    setVacancies((vacancyResult.data ?? []) as Vacancy[]);
    setApplications((applicationResult.data ?? []) as RoleApplication[]);
    setAppointments((appointmentResult.data ?? []) as Appointment[]);
    setCommittees((committeeResult.data ?? []) as Committee[]);
    setMembers((memberResult.data ?? []) as MemberOption[]);
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const unitNames = useMemo(() => new Map(units.map((unit) => [unit.id, unit.name])), [units]);
  const vacancyNames = useMemo(() => new Map(vacancies.map((vacancy) => [vacancy.id, vacancy.title])), [vacancies]);
  const memberOptions = useMemo(() => members.filter((member) => member.status === 'active'), [members]);
  const myMember = useMemo(() => memberOptions.find((member) => member.owner_user_id === user?.id), [memberOptions, user?.id]);

  const saveVacancy = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!supabase || !canManage || !user?.id || !vacancyUnit || !vacancyTitle.trim()) return;
    setBusy(true); setError(''); setNotice('');
    const { error: saveError } = await supabase.from('organizational_vacancies').insert({
      title: vacancyTitle.trim(), description: vacancyDescription.trim() || null,
      unit_id: vacancyUnit, status: 'open', created_by: user.id,
      opens_at: vacancyOpens ? new Date(vacancyOpens).toISOString() : null,
      closes_at: vacancyCloses ? new Date(vacancyCloses).toISOString() : null,
    });
    if (saveError) setError('The vacancy could not be published. Check your organizational scope and try again.');
    else {
      setNotice('The organizational vacancy is now published.');
      setVacancyTitle(''); setVacancyDescription(''); setVacancyUnit(''); setVacancyOpens(''); setVacancyCloses('');
      setShowVacancyForm(false); await load();
    }
    setBusy(false);
  };

  const applyForVacancy = async (vacancy: Vacancy) => {
    if (!supabase || !user?.id || !myMember) {
      setError('An active membership record is required before applying for an organizational role.');
      return;
    }
    setBusy(true); setError(''); setNotice('');
    const { error: applyError } = await supabase.from('organizational_role_applications').insert({
      vacancy_id: vacancy.id, member_id: myMember.id, applicant_user_id: user.id,
      unit_id: vacancy.unit_id, status: 'submitted', motivation: 'Application submitted through the PLU portal.',
    });
    if (applyError) setError('Your application could not be submitted. You may already have an active application for this vacancy.');
    else { setNotice('Your role application has been submitted.'); await load(); }
    setBusy(false);
  };

  const reviewApplication = async (application: RoleApplication, decision: 'approved' | 'rejected' | 'returned') => {
    if (!supabase || !user?.id || !canReview) return;
    setBusy(true); setError(''); setNotice('');
    const { error: reviewError } = await supabase.from('organizational_role_applications').update({
      status: decision, reviewed_by: user.id, reviewed_at: new Date().toISOString(),
      reviewer_notes: applicationNotes[application.id]?.trim() || null,
    }).eq('id', application.id);
    if (reviewError) setError('The role application decision could not be saved. Check your assigned scope.');
    else { setNotice('The role application has been updated.'); await load(); }
    setBusy(false);
  };

  const saveAppointment = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!supabase || !user?.id || !canManage || !appointmentMember || !appointmentUnit || !appointmentTitle.trim()) return;
    setBusy(true); setError(''); setNotice('');
    const { error: saveError } = await supabase.from('organizational_appointments').insert({
      member_id: appointmentMember, unit_id: appointmentUnit, title: appointmentTitle.trim(),
      start_date: appointmentStart, end_date: appointmentEnd || null,
      status: 'active', appointed_by: user.id,
      appointment_reference: appointmentReference.trim() || null,
    });
    if (saveError) setError('The appointment could not be recorded. Check the member, dates and assigned unit.');
    else {
      setNotice('The organizational appointment has been recorded.');
      setAppointmentMember(''); setAppointmentUnit(''); setAppointmentTitle(''); setAppointmentEnd(''); setAppointmentReference('');
      setShowAppointmentForm(false); await load();
    }
    setBusy(false);
  };

  const saveCommittee = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!supabase || !user?.id || !canManage || !committeeUnit || !committeeName.trim()) return;
    setBusy(true); setError(''); setNotice('');
    const { error: saveError } = await supabase.from('organizational_committees').insert({
      unit_id: committeeUnit, name: committeeName.trim(),
      description: committeeDescription.trim() || null, created_by: user.id,
    });
    if (saveError) setError('The committee could not be created. Check the unit and committee name.');
    else {
      setNotice('The committee has been created.');
      setCommitteeUnit(''); setCommitteeName(''); setCommitteeDescription('');
      setShowCommitteeForm(false); await load();
    }
    setBusy(false);
  };

  const closeVacancy = async (vacancy: Vacancy) => {
    if (!supabase || !canManage) return;
    setBusy(true); setError('');
    const { error: updateError } = await supabase.from('organizational_vacancies').update({ status: 'closed' }).eq('id', vacancy.id);
    if (updateError) setError('The vacancy status could not be changed.');
    else { setNotice('The vacancy has been closed.'); await load(); }
    setBusy(false);
  };

  return (
    <section className="space-y-5">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-700">PLU PPRMS · Governance</p><h2 className="mt-1 text-xl font-bold">Offices, appointments and committees</h2><p className="mt-1 text-sm text-slate-500">Manage vacancies, review applications and maintain appointment history.</p></div>
        <button type="button" onClick={() => void load()} disabled={loading || busy} className="inline-flex items-center gap-2 self-start rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium"><RefreshCw size={16} /> Refresh</button>
      </header>
      {!enabled && <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Organizational changes are not yet enabled for this release.</p>}
      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {notice && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {([
          ['vacancies','Vacancies',BriefcaseBusiness],['applications','Role applications',ClipboardList],
          ['appointments','Appointments',CalendarDays],['committees','Committees',Users],
        ] as const).map(([key,label,Icon]) => <button key={key} type="button" onClick={() => setTab(key)} className={tab === key ? 'inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white' : 'inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100'}><Icon size={15}/>{label}</button>)}
      </div>

      {tab === 'vacancies' && <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">Available organizational positions</h3>{canManage && <button type="button" onClick={() => setShowVacancyForm(!showVacancyForm)} className="inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-3 py-2 text-sm font-semibold text-white"><Plus size={15}/> Publish vacancy</button>}</div>
        {showVacancyForm && <form onSubmit={(event) => void saveVacancy(event)} className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2">
          <label className="space-y-1 text-sm font-medium">Position title<input required value={vacancyTitle} onChange={(event) => setVacancyTitle(event.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2"/></label>
          <label className="space-y-1 text-sm font-medium">Organizational unit<select required value={vacancyUnit} onChange={(event) => setVacancyUnit(event.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"><option value="">Choose unit</option>{units.filter((unit) => unit.is_active).map((unit) => <option key={unit.id} value={unit.id}>{unit.name} · {unit.unit_type}</option>)}</select></label>
          <label className="space-y-1 text-sm font-medium">Opens<input type="datetime-local" value={vacancyOpens} onChange={(event) => setVacancyOpens(event.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2"/></label>
          <label className="space-y-1 text-sm font-medium">Closes<input type="datetime-local" value={vacancyCloses} onChange={(event) => setVacancyCloses(event.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2"/></label>
          <label className="space-y-1 text-sm font-medium sm:col-span-2">Description<textarea rows={3} value={vacancyDescription} onChange={(event) => setVacancyDescription(event.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2"/></label>
          <div className="flex gap-2 sm:col-span-2"><button disabled={busy} className="rounded-lg bg-indigo-700 px-4 py-2 text-sm font-semibold text-white">Publish vacancy</button><button type="button" onClick={() => setShowVacancyForm(false)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm">Cancel</button></div>
        </form>}
        <div className="grid gap-3 lg:grid-cols-2">{vacancies.map((vacancy) => <article key={vacancy.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-start justify-between gap-3"><div><h4 className="font-semibold">{vacancy.title}</h4><p className="mt-1 text-xs text-slate-500">{unitNames.get(vacancy.unit_id || '') || 'Organizational unit'}</p></div><span className="rounded-full bg-emerald-50 px-2 py-1 text-xs capitalize text-emerald-700">{vacancy.status}</span></div>
          {vacancy.description && <p className="mt-3 text-sm text-slate-600">{vacancy.description}</p>}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2"><p className="text-xs text-slate-500">{vacancy.closes_at ? 'Closes ' + new Date(vacancy.closes_at).toLocaleString() : 'No closing date set'}</p><div className="flex gap-2">{myMember && vacancy.status === 'open' && <button type="button" disabled={busy} onClick={() => void applyForVacancy(vacancy)} className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white">Apply</button>}{canManage && vacancy.status === 'open' && <button type="button" disabled={busy} onClick={() => void closeVacancy(vacancy)} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs">Close</button>}</div></div>
        </article>)}</div>
        {!loading && vacancies.length === 0 && <p className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">No organizational vacancies are currently available.</p>}
      </div>}

      {tab === 'applications' && <div className="space-y-3"><h3 className="font-semibold">Role applications</h3>{applications.map((application) => <article key={application.id} className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-start justify-between gap-2"><div><h4 className="font-semibold">{vacancyNames.get(application.vacancy_id) || 'Organizational role'}</h4><p className="text-xs text-slate-500">Unit: {unitNames.get(application.unit_id) || '—'} · Submitted {new Date(application.created_at).toLocaleDateString()}</p><p className="mt-1 text-xs text-slate-500">Member reference: {members.find((member) => member.id === application.member_id)?.membership_number || 'Restricted'}</p></div><span className="rounded-full bg-blue-50 px-2 py-1 text-xs capitalize text-blue-700">{application.status.replaceAll('_',' ')}</span></div>
        {application.motivation && <p className="text-sm text-slate-600">{application.motivation}</p>}
        {canReview && ['submitted','under_review','returned'].includes(application.status) && <div className="space-y-2"><textarea rows={2} value={applicationNotes[application.id] || ''} onChange={(event) => setApplicationNotes((current) => ({ ...current,[application.id]:event.target.value }))} placeholder="Reviewer notes (optional)" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"/><div className="flex flex-wrap gap-2"><button type="button" disabled={busy} onClick={() => void reviewApplication(application,'approved')} className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white"><CheckCircle2 size={14}/> Approve</button><button type="button" disabled={busy} onClick={() => void reviewApplication(application,'returned')} className="rounded-lg border border-slate-300 px-3 py-2 text-xs">Return</button><button type="button" disabled={busy} onClick={() => void reviewApplication(application,'rejected')} className="rounded-lg border border-red-200 px-3 py-2 text-xs text-red-700">Reject</button></div></div>}
      </article>)}{!loading && applications.length === 0 && <p className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">No role applications are available in your assigned scope.</p>}</div>}

      {tab === 'appointments' && <div className="space-y-3"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">Appointment register</h3>{canManage && <button type="button" onClick={() => setShowAppointmentForm(!showAppointmentForm)} className="inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-3 py-2 text-sm font-semibold text-white"><Plus size={15}/> Record appointment</button>}</div>
        {showAppointmentForm && <form onSubmit={(event) => void saveAppointment(event)} className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2">
          <label className="space-y-1 text-sm font-medium">Member<select required value={appointmentMember} onChange={(event) => setAppointmentMember(event.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"><option value="">Select active member</option>{memberOptions.map((member) => <option key={member.id} value={member.id}>{member.membership_number || member.id}</option>)}</select></label>
          <label className="space-y-1 text-sm font-medium">Organizational unit<select required value={appointmentUnit} onChange={(event) => setAppointmentUnit(event.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"><option value="">Choose unit</option>{units.filter((unit) => unit.is_active).map((unit) => <option key={unit.id} value={unit.id}>{unit.name}</option>)}</select></label>
          <label className="space-y-1 text-sm font-medium">Office / position<input required value={appointmentTitle} onChange={(event) => setAppointmentTitle(event.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2"/></label>
          <label className="space-y-1 text-sm font-medium">Appointment reference<input value={appointmentReference} onChange={(event) => setAppointmentReference(event.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2"/></label>
          <label className="space-y-1 text-sm font-medium">Start date<input type="date" required value={appointmentStart} onChange={(event) => setAppointmentStart(event.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2"/></label>
          <label className="space-y-1 text-sm font-medium">End date<input type="date" min={appointmentStart} value={appointmentEnd} onChange={(event) => setAppointmentEnd(event.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2"/></label>
          <div className="flex gap-2 sm:col-span-2"><button disabled={busy} className="rounded-lg bg-indigo-700 px-4 py-2 text-sm font-semibold text-white">Save appointment</button><button type="button" onClick={() => setShowAppointmentForm(false)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm">Cancel</button></div>
        </form>}
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white"><table className="w-full min-w-[720px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">Office</th><th className="px-4 py-3">Member</th><th className="px-4 py-3">Unit</th><th className="px-4 py-3">Tenure</th><th className="px-4 py-3">Status</th></tr></thead><tbody className="divide-y divide-slate-100">{appointments.map((appointment) => <tr key={appointment.id}><td className="px-4 py-3 font-medium">{appointment.title}</td><td className="px-4 py-3">{members.find((member) => member.id === appointment.member_id)?.membership_number || 'Restricted'}</td><td className="px-4 py-3">{unitNames.get(appointment.unit_id) || '—'}</td><td className="px-4 py-3 text-xs">{appointment.start_date} – {appointment.end_date || 'Open-ended'}</td><td className="px-4 py-3 capitalize">{appointment.status}</td></tr>)}</tbody></table></div>
      </div>}

      {tab === 'committees' && <div className="space-y-3"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">Committees</h3>{canManage && <button type="button" onClick={() => setShowCommitteeForm(!showCommitteeForm)} className="inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-3 py-2 text-sm font-semibold text-white"><Plus size={15}/> Create committee</button>}</div>
        {showCommitteeForm && <form onSubmit={(event) => void saveCommittee(event)} className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2"><label className="space-y-1 text-sm font-medium">Committee name<input required value={committeeName} onChange={(event) => setCommitteeName(event.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2"/></label><label className="space-y-1 text-sm font-medium">Organizational unit<select required value={committeeUnit} onChange={(event) => setCommitteeUnit(event.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"><option value="">Choose unit</option>{units.filter((unit) => unit.is_active).map((unit) => <option key={unit.id} value={unit.id}>{unit.name}</option>)}</select></label><label className="space-y-1 text-sm font-medium sm:col-span-2">Description<textarea rows={3} value={committeeDescription} onChange={(event) => setCommitteeDescription(event.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2"/></label><div className="flex gap-2 sm:col-span-2"><button disabled={busy} className="rounded-lg bg-indigo-700 px-4 py-2 text-sm font-semibold text-white">Create committee</button><button type="button" onClick={() => setShowCommitteeForm(false)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm">Cancel</button></div></form>}
        <div className="grid gap-3 sm:grid-cols-2">{committees.map((committee) => <article key={committee.id} className="rounded-xl border border-slate-200 bg-white p-4"><div className="flex items-start justify-between gap-2"><h4 className="font-semibold">{committee.name}</h4><span className="text-xs capitalize text-emerald-700">{committee.status}</span></div><p className="mt-1 text-xs text-slate-500">{unitNames.get(committee.unit_id) || '—'}</p>{committee.description && <p className="mt-3 text-sm text-slate-600">{committee.description}</p>}</article>)}</div>
        {!loading && committees.length === 0 && <p className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">No committees are recorded in your organizational scope.</p>}
      </div>}
    </section>
  );
};
