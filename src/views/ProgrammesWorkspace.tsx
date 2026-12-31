import React,{useCallback,useEffect,useMemo,useState} from 'react';
import {CalendarDays,CheckCircle2,ClipboardList,Loader2,Plus,RefreshCw,Users} from 'lucide-react';
import {useAuth} from '../context/AuthContext';
import {supabase} from '../lib/supabase';

type Unit={id:string;name:string;unit_type:string};
type EventRow={id:string;title:string;description:string|null;event_type:string|null;status:string;starts_at:string|null;ends_at:string|null;venue:string|null;unit_id:string|null;publication_status:string;registration_open:boolean;capacity:number|null;organizer_user_id:string|null};
type Registration={id:string;event_id:string;member_id:string;attendee_user_id:string;registration_status:string;registered_at:string;checked_in_at:string|null};
type Programme={id:string;unit_id:string;title:string;description:string|null;programme_type:string;status:string;start_date:string|null;end_date:string|null;budget:number|null;currency:string};
type Milestone={id:string;programme_id:string;title:string;due_date:string|null;status:string;assigned_to:string|null};
type Kpi={id:string;programme_id:string;metric_name:string;target_value:number;actual_value:number;unit_label:string};
type Meeting={id:string;title:string;meeting_type:string|null;starts_at:string|null;venue:string|null;minutes:string|null;decisions:unknown;unit_id:string|null;meeting_status:string};
type Tab='events'|'programmes'|'meetings';

export const ProgrammesWorkspace:React.FC=()=>{
  const {user}=useAuth();
  const enabled=import.meta.env.VITE_ENABLE_PROGRAMMES==='true';
  const canManage=enabled&&['Admin','Super Admin','Secretary','District Officer'].includes(user?.role??'');
  const [tab,setTab]=useState<Tab>('events');
  const [units,setUnits]=useState<Unit[]>([]);
  const [events,setEvents]=useState<EventRow[]>([]);
  const [registrations,setRegistrations]=useState<Registration[]>([]);
  const [programmes,setProgrammes]=useState<Programme[]>([]);
  const [milestones,setMilestones]=useState<Milestone[]>([]);
  const [kpis,setKpis]=useState<Kpi[]>([]);
  const [meetings,setMeetings]=useState<Meeting[]>([]);
  const [members,setMembers]=useState<{id:string;membership_number:string|null}[]>([]);
  const [myMemberId,setMyMemberId]=useState('');
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [showEvent,setShowEvent]=useState(false);
  const [showProgramme,setShowProgramme]=useState(false);
  const [showMeeting,setShowMeeting]=useState(false);
  const [eventTitle,setEventTitle]=useState('');
  const [eventUnit,setEventUnit]=useState('');
  const [eventType,setEventType]=useState('community_forum');
  const [eventDate,setEventDate]=useState('');
  const [eventVenue,setEventVenue]=useState('');
  const [eventCapacity,setEventCapacity]=useState('');
  const [eventPublished,setEventPublished]=useState(true);
  const [eventRegistration,setEventRegistration]=useState(true);
  const [programmeTitle,setProgrammeTitle]=useState('');
  const [programmeUnit,setProgrammeUnit]=useState('');
  const [programmeType,setProgrammeType]=useState('community_development');
  const [programmeBudget,setProgrammeBudget]=useState('');
  const [meetingTitle,setMeetingTitle]=useState('');
  const [meetingUnit,setMeetingUnit]=useState('');
  const [meetingType,setMeetingType]=useState('executive');
  const [meetingDate,setMeetingDate]=useState('');
  const [meetingVenue,setMeetingVenue]=useState('');
  const [selectedProgramme,setSelectedProgramme]=useState('');
  const [milestoneTitle,setMilestoneTitle]=useState('');
  const [milestoneDate,setMilestoneDate]=useState('');
  const [selectedMeeting,setSelectedMeeting]=useState('');
  const [attendeeMember,setAttendeeMember]=useState('');

  const load=useCallback(async()=>{
    if(!supabase){setError('Programme services are temporarily unavailable.');setLoading(false);return;}
    setLoading(true);setError('');
    const [u,e,r,p,m,k,mt,mb,my]=await Promise.all([
      supabase.from('org_units').select('id,name,unit_type').eq('is_active',true).order('name'),
      supabase.from('programme_events').select('id,title,description,event_type,status,starts_at,ends_at,venue,unit_id,publication_status,registration_open,capacity,organizer_user_id').order('starts_at',{ascending:false}).limit(200),
      supabase.from('programme_event_registrations').select('id,event_id,member_id,attendee_user_id,registration_status,registered_at,checked_in_at').order('registered_at',{ascending:false}).limit(300),
      supabase.from('programmes').select('id,unit_id,title,description,programme_type,status,start_date,end_date,budget,currency').order('created_at',{ascending:false}).limit(200),
      supabase.from('programme_milestones').select('id,programme_id,title,due_date,status,assigned_to').order('due_date'),
      supabase.from('programme_kpis').select('id,programme_id,metric_name,target_value,actual_value,unit_label').order('metric_name'),
      supabase.from('meeting_records').select('id,title,meeting_type,starts_at,venue,minutes,decisions,unit_id,meeting_status').order('starts_at',{ascending:false}).limit(200),
      supabase.from('members').select('id,membership_number').eq('status','active').limit(500),
      user?.id?supabase.from('members').select('id').eq('owner_user_id',user.id).eq('status','active').limit(1).maybeSingle():Promise.resolve({data:null,error:null}),
    ]);
    if(u.error||e.error||r.error||p.error||m.error||k.error||mt.error)setError('Some programme records could not be loaded in your access scope.');
    setUnits((u.data??[]) as Unit[]);setEvents((e.data??[]) as EventRow[]);setRegistrations((r.data??[]) as Registration[]);
    setProgrammes((p.data??[]) as Programme[]);setMilestones((m.data??[]) as Milestone[]);setKpis((k.data??[]) as Kpi[]);
    setMeetings((mt.data??[]) as Meeting[]);setMembers((mb.data??[]) as {id:string;membership_number:string|null}[]);
    setMyMemberId(my.data?.id??'');setLoading(false);
  },[user?.id]);
  useEffect(()=>{void load();},[load]);
  const unitNames=useMemo(()=>new Map(units.map((u)=>[u.id,u.name])),[units]);

  const createEvent=async(e:React.FormEvent)=>{
    e.preventDefault();if(!supabase||!user?.id||!canManage||!eventUnit)return;
    setBusy(true);setError('');setNotice('');
    const starts=eventDate?new Date(eventDate):null;
    const {error:e2}=await supabase.from('programme_events').insert({
      title:eventTitle.trim(),event_type:eventType,status:'planned',starts_at:starts?.toISOString()||null,
      venue:eventVenue.trim()||null,unit_id:eventUnit,organizer_user_id:user.id,created_by:user.id,
      publication_status:eventPublished?'published':'draft',registration_open:eventRegistration,
      capacity:eventCapacity?Number(eventCapacity):null,
    });
    if(e2)setError('The event could not be saved. Check the unit, dates and permissions.');
    else{setNotice('Event saved.');setEventTitle('');setEventUnit('');setEventDate('');setEventVenue('');setEventCapacity('');setShowEvent(false);await load();}
    setBusy(false);
  };

  const register=async(event:EventRow)=>{
    if(!supabase||!myMemberId){setError('An active membership record is required to register for an event.');return;}
    setBusy(true);setError('');setNotice('');
    const {error:e2}=await supabase.rpc('register_for_programme_event',{p_event_id:event.id,p_member_id:myMemberId});
    if(e2)setError('Event registration could not be completed. Registration may be closed or full.');
    else{setNotice('You are registered for this event.');await load();}
    setBusy(false);
  };

  const checkIn=async(registration:Registration)=>{
    if(!supabase)return;setBusy(true);setError('');setNotice('');
    const {error:e2}=await supabase.rpc('check_in_programme_event',{p_registration_id:registration.id});
    if(e2)setError('Attendee check-in could not be completed.');
    else{setNotice('Attendee checked in.');await load();}
    setBusy(false);
  };

  const createProgramme=async(e:React.FormEvent)=>{
    e.preventDefault();if(!supabase||!user?.id||!canManage||!programmeUnit)return;
    setBusy(true);setError('');setNotice('');
    const {error:e2}=await supabase.from('programmes').insert({
      title:programmeTitle.trim(),unit_id:programmeUnit,programme_type:programmeType,status:'active',
      budget:programmeBudget?Number(programmeBudget):null,currency:'UGX',owner_user_id:user.id,created_by:user.id,
    });
    if(e2)setError('The programme could not be created in this organizational unit.');
    else{setNotice('Programme created.');setProgrammeTitle('');setProgrammeUnit('');setProgrammeBudget('');setShowProgramme(false);await load();}
    setBusy(false);
  };

  const addMilestone=async(e:React.FormEvent)=>{
    e.preventDefault();if(!supabase||!user?.id||!canManage||!selectedProgramme)return;
    setBusy(true);setError('');setNotice('');
    const {error:e2}=await supabase.from('programme_milestones').insert({
      programme_id:selectedProgramme,title:milestoneTitle.trim(),due_date:milestoneDate||null,
      created_by:user.id,status:'pending',
    });
    if(e2)setError('The milestone could not be added.');
    else{setNotice('Milestone added.');setMilestoneTitle('');setMilestoneDate('');await load();}
    setBusy(false);
  };

  const createMeeting=async(e:React.FormEvent)=>{
    e.preventDefault();if(!supabase||!user?.id||!canManage||!meetingUnit)return;
    setBusy(true);setError('');setNotice('');
    const {error:e2}=await supabase.from('meeting_records').insert({
      title:meetingTitle.trim(),meeting_type:meetingType,starts_at:meetingDate?new Date(meetingDate).toISOString():null,
      venue:meetingVenue.trim()||null,unit_id:meetingUnit,created_by:user.id,chair_user_id:user.id,meeting_status:'scheduled',
    });
    if(e2)setError('The meeting could not be scheduled.');
    else{setNotice('Meeting scheduled.');setMeetingTitle('');setMeetingUnit('');setMeetingDate('');setMeetingVenue('');setShowMeeting(false);await load();}
    setBusy(false);
  };

  const addAttendee=async(e:React.FormEvent)=>{
    e.preventDefault();if(!supabase||!user?.id||!selectedMeeting||!attendeeMember)return;
    setBusy(true);setError('');setNotice('');
    const {error:e2}=await supabase.from('meeting_attendees').insert({
      meeting_id:selectedMeeting,member_id:attendeeMember,attendance_status:'present',recorded_by:user.id,
    });
    if(e2)setError('Meeting attendance could not be recorded. Confirm the member is in this unit.');
    else{setNotice('Meeting attendance recorded.');setAttendeeMember('');await load();}
    setBusy(false);
  };

  return(
    <main className="min-h-screen bg-slate-50 px-4 py-6 text-slate-900 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-700">PLU PPRMS · Programmes</p><h1 className="mt-1 text-2xl font-bold">Programmes, events & meetings</h1><p className="mt-1 text-sm text-slate-500">Plan work, publish events and keep formal meeting records.</p></div><button type="button" onClick={()=>void load()} disabled={loading||busy} className="inline-flex items-center gap-2 self-start rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"><RefreshCw size={16}/> Refresh</button></header>
        {!enabled&&<p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Programme tools are not enabled for this release.</p>}
        {error&&<p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        {notice&&<p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
          <button type="button" onClick={()=>setTab('events')} className={tab==='events'?'rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white':'rounded-lg px-3 py-2 text-sm text-slate-600'}><CalendarDays size={14} className="mr-1 inline"/> Events</button>
          <button type="button" onClick={()=>setTab('programmes')} className={tab==='programmes'?'rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white':'rounded-lg px-3 py-2 text-sm text-slate-600'}><ClipboardList size={14} className="mr-1 inline"/> Programmes</button>
          <button type="button" onClick={()=>setTab('meetings')} className={tab==='meetings'?'rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white':'rounded-lg px-3 py-2 text-sm text-slate-600'}><Users size={14} className="mr-1 inline"/> Meetings</button>
        </div>

        {tab==='events'&&<section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">Events</h2>{canManage&&<button type="button" onClick={()=>setShowEvent(!showEvent)} className="inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-3 py-2 text-sm font-semibold text-white"><Plus size={15}/> Create event</button>}</div>
          {showEvent&&<form onSubmit={(e)=>void createEvent(e)} className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="space-y-1 text-sm font-medium">Event title<input required value={eventTitle} onChange={(e)=>setEventTitle(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2"/></label>
            <label className="space-y-1 text-sm font-medium">Event type<select value={eventType} onChange={(e)=>setEventType(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"><option value="community_forum">Community forum</option><option value="training">Training</option><option value="rally">Rally</option><option value="meeting">Meeting</option><option value="outreach">Outreach</option><option value="other">Other</option></select></label>
            <label className="space-y-1 text-sm font-medium">Organizational unit<select required value={eventUnit} onChange={(e)=>setEventUnit(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"><option value="">Choose unit</option>{units.map((u)=><option key={u.id} value={u.id}>{u.name}</option>)}</select></label>
            <label className="space-y-1 text-sm font-medium">Start date<input type="datetime-local" value={eventDate} onChange={(e)=>setEventDate(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2"/></label>
            <label className="space-y-1 text-sm font-medium">Venue<input value={eventVenue} onChange={(e)=>setEventVenue(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2"/></label>
            <label className="space-y-1 text-sm font-medium">Capacity (optional)<input type="number" min="1" value={eventCapacity} onChange={(e)=>setEventCapacity(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2"/></label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={eventPublished} onChange={(e)=>setEventPublished(e.target.checked)}/> Publish publicly</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={eventRegistration} onChange={(e)=>setEventRegistration(e.target.checked)}/> Allow member registration</label>
            <div className="flex gap-2 sm:col-span-2 lg:col-span-3"><button disabled={busy} className="rounded-lg bg-indigo-700 px-4 py-2 text-sm font-semibold text-white">Save event</button><button type="button" onClick={()=>setShowEvent(false)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm">Cancel</button></div>
          </form>}
          <div className="grid gap-3 lg:grid-cols-2">{events.map((event)=><article key={event.id} className="space-y-3 rounded-xl border border-slate-200 bg-white p-4"><div className="flex items-start justify-between gap-2"><div><h3 className="font-semibold">{event.title}</h3><p className="mt-1 text-xs text-slate-500">{unitNames.get(event.unit_id||'')||event.venue||'Public event'} · {event.event_type||'Event'}</p></div><span className="rounded-full bg-slate-100 px-2 py-1 text-xs capitalize">{event.publication_status}</span></div><p className="text-sm text-slate-600">{event.venue||'Venue to be confirmed'} · {event.starts_at?new Date(event.starts_at).toLocaleString():'Date to be confirmed'}</p><p className="text-xs text-slate-500">{registrations.filter((r)=>r.event_id===event.id&&r.registration_status!=='cancelled').length} registered{event.capacity?' / '+event.capacity+' places':''}</p><div className="flex flex-wrap gap-2">{myMemberId&&event.publication_status==='published'&&event.registration_open&&<button type="button" disabled={busy} onClick={()=>void register(event)} className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white">Register</button>}{canManage&&registrations.filter((r)=>r.event_id===event.id&&r.registration_status==='registered').map((r)=><button key={r.id} type="button" disabled={busy} onClick={()=>void checkIn(r)} className="rounded-lg border border-emerald-300 px-3 py-2 text-xs text-emerald-800">Check in attendee</button>)}</div></article>)}</div>
          {!loading&&events.length===0&&<p className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">No events are currently available.</p>}
        </section>}

        {tab==='programmes'&&<section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">Programmes and workplans</h2>{canManage&&<button type="button" onClick={()=>setShowProgramme(!showProgramme)} className="inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-3 py-2 text-sm font-semibold text-white"><Plus size={15}/> Create programme</button>}</div>
          {showProgramme&&<form onSubmit={(e)=>void createProgramme(e)} className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-3"><label className="space-y-1 text-sm font-medium">Programme title<input required value={programmeTitle} onChange={(e)=>setProgrammeTitle(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2"/></label><label className="space-y-1 text-sm font-medium">Unit<select required value={programmeUnit} onChange={(e)=>setProgrammeUnit(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"><option value="">Choose unit</option>{units.map((u)=><option key={u.id} value={u.id}>{u.name}</option>)}</select></label><label className="space-y-1 text-sm font-medium">Programme type<input value={programmeType} onChange={(e)=>setProgrammeType(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2"/></label><label className="space-y-1 text-sm font-medium">Budget (UGX)<input type="number" min="0" value={programmeBudget} onChange={(e)=>setProgrammeBudget(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2"/></label><div className="flex gap-2 sm:col-span-3"><button disabled={busy} className="rounded-lg bg-indigo-700 px-4 py-2 text-sm font-semibold text-white">Create programme</button><button type="button" onClick={()=>setShowProgramme(false)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm">Cancel</button></div></form>}
          <div className="grid gap-3 lg:grid-cols-2">{programmes.map((p)=><article key={p.id} className="space-y-3 rounded-xl border border-slate-200 bg-white p-4"><div className="flex items-start justify-between gap-2"><div><h3 className="font-semibold">{p.title}</h3><p className="mt-1 text-xs text-slate-500">{unitNames.get(p.unit_id)||'Unit'} · {p.programme_type}</p></div><span className="rounded-full bg-slate-100 px-2 py-1 text-xs capitalize">{p.status}</span></div>{p.budget!==null&&<p className="text-sm font-semibold">{new Intl.NumberFormat('en-UG',{style:'currency',currency:p.currency||'UGX',maximumFractionDigits:0}).format(Number(p.budget))}</p>}<div className="space-y-1">{milestones.filter((m)=>m.programme_id===p.id).map((m)=><p key={m.id} className="flex justify-between gap-2 text-xs text-slate-600"><span>{m.title}</span><span className="capitalize">{m.status}</span></p>)}{kpis.filter((k)=>k.programme_id===p.id).map((k)=><p key={k.id} className="text-xs text-slate-500">{k.metric_name}: {k.actual_value} / {k.target_value} {k.unit_label}</p>)}</div><div className="flex flex-wrap items-center gap-2"><select value={selectedProgramme===p.id?selectedProgramme:''} onChange={()=>setSelectedProgramme(p.id)} className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs"><option value="">Select programme for milestone</option><option value={p.id}>{p.title}</option></select></div></article>)}</div>
          {canManage&&selectedProgramme&&<form onSubmit={(e)=>void addMilestone(e)} className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-3"><h3 className="font-semibold sm:col-span-3">Add milestone</h3><label className="space-y-1 text-sm font-medium">Milestone<input required value={milestoneTitle} onChange={(e)=>setMilestoneTitle(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2"/></label><label className="space-y-1 text-sm font-medium">Due date<input type="date" value={milestoneDate} onChange={(e)=>setMilestoneDate(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2"/></label><div className="flex items-end"><button disabled={busy} className="rounded-lg bg-indigo-700 px-4 py-2 text-sm font-semibold text-white">Add milestone</button></div></form>}
        </section>}

        {tab==='meetings'&&<section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">Meeting records and minutes</h2>{canManage&&<button type="button" onClick={()=>setShowMeeting(!showMeeting)} className="inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-3 py-2 text-sm font-semibold text-white"><Plus size={15}/> Schedule meeting</button>}</div>
          {showMeeting&&<form onSubmit={(e)=>void createMeeting(e)} className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2"><label className="space-y-1 text-sm font-medium">Meeting title<input required value={meetingTitle} onChange={(e)=>setMeetingTitle(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2"/></label><label className="space-y-1 text-sm font-medium">Meeting type<select value={meetingType} onChange={(e)=>setMeetingType(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"><option value="executive">Executive</option><option value="committee">Committee</option><option value="general">General</option><option value="planning">Planning</option></select></label><label className="space-y-1 text-sm font-medium">Unit<select required value={meetingUnit} onChange={(e)=>setMeetingUnit(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"><option value="">Choose unit</option>{units.map((u)=><option key={u.id} value={u.id}>{u.name}</option>)}</select></label><label className="space-y-1 text-sm font-medium">Date and time<input type="datetime-local" value={meetingDate} onChange={(e)=>setMeetingDate(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2"/></label><label className="space-y-1 text-sm font-medium sm:col-span-2">Venue<input value={meetingVenue} onChange={(e)=>setMeetingVenue(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2"/></label><div className="flex gap-2 sm:col-span-2"><button disabled={busy} className="rounded-lg bg-indigo-700 px-4 py-2 text-sm font-semibold text-white">Save meeting</button><button type="button" onClick={()=>setShowMeeting(false)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm">Cancel</button></div></form>}
          <div className="grid gap-3 lg:grid-cols-2">{meetings.map((m)=><article key={m.id} className="space-y-2 rounded-xl border border-slate-200 bg-white p-4"><div className="flex items-start justify-between gap-2"><h3 className="font-semibold">{m.title}</h3><span className="rounded-full bg-slate-100 px-2 py-1 text-xs capitalize">{m.meeting_status}</span></div><p className="text-xs text-slate-500">{unitNames.get(m.unit_id||'')||'Unit'} · {m.meeting_type||'Meeting'} · {m.starts_at?new Date(m.starts_at).toLocaleString():'Date not set'}</p><p className="text-sm text-slate-600">{m.venue||'Venue not set'}</p>{m.minutes&&<p className="whitespace-pre-wrap text-sm text-slate-600">{m.minutes}</p>}<button type="button" onClick={()=>setSelectedMeeting(m.id)} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs">Record attendee</button></article>)}</div>
          {canManage&&selectedMeeting&&<form onSubmit={(e)=>void addAttendee(e)} className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-3"><h3 className="font-semibold sm:col-span-3">Record meeting attendance</h3><label className="space-y-1 text-sm font-medium">Member<select required value={attendeeMember} onChange={(e)=>setAttendeeMember(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"><option value="">Choose member</option>{members.map((m)=><option key={m.id} value={m.id}>{m.membership_number||m.id}</option>)}</select></label><div className="flex items-end"><button disabled={busy} className="rounded-lg bg-indigo-700 px-4 py-2 text-sm font-semibold text-white">Record attendance</button></div><button type="button" onClick={()=>setSelectedMeeting('')} className="self-end rounded-lg border border-slate-300 px-4 py-2 text-sm">Cancel</button></form>}
        </section>}
      </div>
    </main>
  );
};
