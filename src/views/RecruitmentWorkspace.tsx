import React,{useCallback,useEffect,useMemo,useState} from 'react';
import {Activity,CloudOff,Loader2,Plus,RefreshCw,Send,Users} from 'lucide-react';
import {useAuth} from '../context/AuthContext';
import {supabase} from '../lib/supabase';
import {deleteEncryptedRecruitmentDraft,readEncryptedRecruitmentDrafts,saveEncryptedRecruitmentDraft,RecruitmentLeadDraft} from '../lib/offlineRecruitment';

type Unit={id:string;name:string;unit_type:string};
type Campaign={id:string;title:string;description:string|null;status:string;unit_id:string|null;target_count:number;start_date:string|null;end_date:string|null};
type ActivityRow={id:string;strategy_id:string|null;title:string;description:string|null;activity_type:string|null;status:string;unit_id:string|null;location:string|null;scheduled_at:string|null;participant_count:number};
type Lead={id:string;request_id:string;recruiter_user_id:string;unit_id:string;campaign_id:string|null;full_name:string;phone:string;email:string|null;status:string;duplicate_of:string|null;lead_source:string|null;created_at:string};
type Tab='campaigns'|'activities'|'leads';

export const RecruitmentWorkspace:React.FC=()=>{
  const {user}=useAuth();
  const enabled=import.meta.env.VITE_ENABLE_RECRUITMENT==='true';
  const role=user?.role??'';
  const canRecruit=enabled&&['Admin','Super Admin','Secretary','District Officer','Mobilizer'].includes(role);
  const canManage=enabled&&['Admin','Super Admin','Secretary','District Officer'].includes(role);
  const [tab,setTab]=useState<Tab>('leads');
  const [units,setUnits]=useState<Unit[]>([]);
  const [campaigns,setCampaigns]=useState<Campaign[]>([]);
  const [activities,setActivities]=useState<ActivityRow[]>([]);
  const [leads,setLeads]=useState<Lead[]>([]);
  const [offlineDrafts,setOfflineDrafts]=useState<RecruitmentLeadDraft[]>([]);
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [showCampaign,setShowCampaign]=useState(false);
  const [showActivity,setShowActivity]=useState(false);
  const [campaignTitle,setCampaignTitle]=useState('');
  const [campaignUnit,setCampaignUnit]=useState('');
  const [campaignTarget,setCampaignTarget]=useState('100');
  const [activityTitle,setActivityTitle]=useState('');
  const [activityUnit,setActivityUnit]=useState('');
  const [activityCampaign,setActivityCampaign]=useState('');
  const [activityType,setActivityType]=useState('community_outreach');
  const [activityLocation,setActivityLocation]=useState('');
  const [activityDate,setActivityDate]=useState('');
  const [leadName,setLeadName]=useState('');
  const [leadPhone,setLeadPhone]=useState('');
  const [leadEmail,setLeadEmail]=useState('');
  const [leadUnit,setLeadUnit]=useState('');
  const [leadCampaign,setLeadCampaign]=useState('');
  const [leadSource,setLeadSource]=useState('field_visit');
  const [consent,setConsent]=useState(false);
  const [attendanceActivity,setAttendanceActivity]=useState('');
  const [attendanceLead,setAttendanceLead]=useState('');

  const load=useCallback(async()=>{
    if(!supabase){setError('Recruitment services are temporarily unavailable.');setLoading(false);return;}
    setLoading(true);setError('');
    const [u,c,a,l]=await Promise.all([
      supabase.from('org_units').select('id,name,unit_type').eq('is_active',true).order('name'),
      supabase.from('recruitment_strategies').select('id,title,description,status,unit_id,target_count,start_date,end_date').order('created_at',{ascending:false}).limit(200),
      supabase.from('recruitment_activities').select('id,strategy_id,title,description,activity_type,status,unit_id,location,scheduled_at,participant_count').order('scheduled_at',{ascending:false}).limit(200),
      supabase.from('recruitment_leads').select('id,request_id,recruiter_user_id,unit_id,campaign_id,full_name,phone,email,status,duplicate_of,lead_source,created_at').order('created_at',{ascending:false}).limit(300),
    ]);
    if(u.error||c.error||a.error||l.error)setError('Some recruitment records could not be loaded in your assigned scope.');
    setUnits((u.data??[]) as Unit[]);
    setCampaigns((c.data??[]) as Campaign[]);
    setActivities((a.data??[]) as ActivityRow[]);
    setLeads((l.data??[]) as Lead[]);
    setLoading(false);
  },[]);
  useEffect(()=>{void load();},[load]);

  const unitNames=useMemo(()=>new Map(units.map((u)=>[u.id,u.name])),[units]);
  const campaignNames=useMemo(()=>new Map(campaigns.map((c)=>[c.id,c.title])),[campaigns]);

  const refreshOfflineDrafts=useCallback(async()=>{
    if(!user?.id)return;
    try{setOfflineDrafts(await readEncryptedRecruitmentDrafts(user.id));}
    catch{setError('Secure offline drafts are unavailable on this device.');}
  },[user?.id]);

  const syncOfflineDrafts=useCallback(async()=>{
    if(!user?.id||!supabase||!navigator.onLine)return;
    try{
      const drafts=await readEncryptedRecruitmentDrafts(user.id);
      for(const draft of drafts){
        const {error:syncError}=await supabase.rpc('submit_recruitment_lead',{
          p_full_name:draft.fullName,p_phone:draft.phone,p_email:draft.email||null,
          p_unit_id:draft.unitId,p_campaign_id:draft.campaignId,
          p_consent_given:draft.consentGiven,p_lead_source:draft.leadSource,p_request_id:draft.requestId,
        });
        if(!syncError)await deleteEncryptedRecruitmentDraft(draft.requestId);
      }
      await refreshOfflineDrafts();
      await load();
    }catch{setError('Some offline drafts could not be synchronized. They remain encrypted on this device.');}
  },[user?.id,refreshOfflineDrafts,load]);

  useEffect(()=>{
    void refreshOfflineDrafts();
    if(navigator.onLine)void syncOfflineDrafts();
    const onOnline=()=>void syncOfflineDrafts();
    window.addEventListener('online',onOnline);
    return()=>window.removeEventListener('online',onOnline);
  },[refreshOfflineDrafts,syncOfflineDrafts]);

  const createCampaign=async(e:React.FormEvent)=>{
    e.preventDefault();
    if(!supabase||!user?.id||!canManage||!campaignUnit)return;
    setBusy(true);setError('');setNotice('');
    const {error:e2}=await supabase.from('recruitment_strategies').insert({
      title:campaignTitle.trim(),status:'active',unit_id:campaignUnit,target_count:Number(campaignTarget)||0,
      created_by:user.id,
    });
    if(e2)setError('The recruitment campaign could not be created. Check your assigned scope.');
    else{setNotice('Recruitment campaign created.');setCampaignTitle('');setCampaignUnit('');setShowCampaign(false);await load();}
    setBusy(false);
  };

  const createActivity=async(e:React.FormEvent)=>{
    e.preventDefault();
    if(!supabase||!user?.id||!canRecruit||!activityUnit)return;
    setBusy(true);setError('');setNotice('');
    const {error:e2}=await supabase.from('recruitment_activities').insert({
      strategy_id:activityCampaign||null,title:activityTitle.trim(),activity_type:activityType,
      status:'planned',location:activityLocation.trim()||null,scheduled_at:activityDate?new Date(activityDate).toISOString():null,
      unit_id:activityUnit,recruiter_user_id:user.id,created_by:user.id,
    });
    if(e2)setError('The field activity could not be scheduled. Check your organizational scope.');
    else{setNotice('Field activity scheduled.');setActivityTitle('');setActivityUnit('');setActivityCampaign('');setActivityLocation('');setActivityDate('');setShowActivity(false);await load();}
    setBusy(false);
  };

  const submitLead=async(e:React.FormEvent)=>{
    e.preventDefault();
    if(!user?.id||!leadUnit||!consent)return;
    const draft:RecruitmentLeadDraft={
      requestId:crypto.randomUUID(),fullName:leadName.trim(),phone:leadPhone.trim(),email:leadEmail.trim(),
      unitId:leadUnit,campaignId:leadCampaign||null,consentGiven:true,leadSource,
    };
    if(!navigator.onLine){
      try{await saveEncryptedRecruitmentDraft(user.id,draft);setNotice('Saved securely on this device. It will synchronize when a connection returns.');setLeadName('');setLeadPhone('');setLeadEmail('');setConsent(false);await refreshOfflineDrafts();}
      catch{setError('The offline draft could not be saved securely on this device.');}
      return;
    }
    setBusy(true);setError('');setNotice('');
    const {error:e2}=await supabase!.rpc('submit_recruitment_lead',{
      p_full_name:draft.fullName,p_phone:draft.phone,p_email:draft.email||null,p_unit_id:draft.unitId,
      p_campaign_id:draft.campaignId,p_consent_given:true,p_lead_source:draft.leadSource,p_request_id:draft.requestId,
    });
    if(e2)setError('The prospect could not be registered. Check the contact details, consent and your assigned area.');
    else{setNotice('Prospect recorded. Possible duplicates are routed for manual review.');setLeadName('');setLeadPhone('');setLeadEmail('');setConsent(false);await load();}
    setBusy(false);
  };

  const updateLead=async(lead:Lead,status:string)=>{
    if(!supabase)return;
    setBusy(true);setError('');setNotice('');
    const {error:e2}=await supabase.rpc('update_recruitment_lead_status',{p_lead_id:lead.id,p_status:status,p_note:'Updated from recruitment workspace'});
    if(e2)setError('The prospect status could not be updated.');
    else{setNotice('Prospect status updated.');await load();}
    setBusy(false);
  };

  const resolveDuplicate=async(lead:Lead,decision:'distinct'|'duplicate')=>{
    if(!supabase)return;
    setBusy(true);setError('');setNotice('');
    const {error:e2}=await supabase.rpc('resolve_recruitment_lead_duplicate',{p_lead_id:lead.id,p_decision:decision,p_note:'Manual duplicate review'});
    if(e2)setError('The duplicate decision could not be saved.');
    else{setNotice('Duplicate review completed.');await load();}
    setBusy(false);
  };

  const recordAttendance=async(e:React.FormEvent)=>{
    e.preventDefault();
    if(!supabase||!user?.id||!attendanceActivity||!attendanceLead)return;
    setBusy(true);setError('');setNotice('');
    const {error:e2}=await supabase.from('recruitment_activity_attendance').insert({
      activity_id:attendanceActivity,lead_id:attendanceLead,attendance_status:'present',recorded_by:user.id,
    });
    if(e2)setError('Attendance could not be recorded. Check that the prospect belongs to this activity area.');
    else{setNotice('Attendance recorded. Activity totals were updated.');setAttendanceLead('');await load();}
    setBusy(false);
  };

  return(
    <main className="min-h-screen bg-slate-50 px-4 py-6 text-slate-900 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-700">PLU PPRMS · Field operations</p><h1 className="mt-1 flex items-center gap-2 text-2xl font-bold"><Users size={24}/> Recruitment & mobilization</h1><p className="mt-1 text-sm text-slate-500">Campaigns, field activities, consent-based prospects and attendance.</p></div>
          <div className="flex flex-wrap gap-2"><button type="button" onClick={()=>void load()} disabled={loading||busy} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"><RefreshCw size={16}/> Refresh</button>{offlineDrafts.length>0&&<button type="button" onClick={()=>void syncOfflineDrafts()} className="inline-flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900"><CloudOff size={16}/>{offlineDrafts.length} offline draft(s)</button>}</div>
        </header>
        {!enabled&&<p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Recruitment tools are not enabled for this release.</p>}
        {error&&<p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        {notice&&<p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
          <button type="button" onClick={()=>setTab('leads')} className={tab==='leads'?'rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white':'rounded-lg px-3 py-2 text-sm text-slate-600'}>Prospects</button>
          <button type="button" onClick={()=>setTab('activities')} className={tab==='activities'?'rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white':'rounded-lg px-3 py-2 text-sm text-slate-600'}>Field activities</button>
          <button type="button" onClick={()=>setTab('campaigns')} className={tab==='campaigns'?'rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white':'rounded-lg px-3 py-2 text-sm text-slate-600'}>Campaigns</button>
        </div>

        {tab==='leads'&&<div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="border-b border-slate-200 px-5 py-4"><h2 className="font-semibold">Prospect register</h2><p className="text-xs text-slate-500">Prospects are not counted as members until the separate membership workflow approves them.</p></div>
            {loading?<p className="p-8 text-center text-sm text-slate-500"><Loader2 className="mx-auto mb-2 animate-spin"/>Loading prospects…</p>:leads.length===0?<p className="p-8 text-center text-sm text-slate-500">No prospects in your assigned scope.</p>:<div className="divide-y divide-slate-100">{leads.map((lead)=><article key={lead.id} className="space-y-2 p-4"><div className="flex flex-wrap items-start justify-between gap-2"><div><h3 className="font-semibold">{lead.full_name}</h3><p className="text-xs text-slate-500">{lead.phone}{lead.email?' · '+lead.email:''}</p><p className="mt-1 text-xs text-slate-500">{unitNames.get(lead.unit_id)||'Unit'} · {campaignNames.get(lead.campaign_id||'')||'No campaign'} · {new Date(lead.created_at).toLocaleString()}</p></div><span className="rounded-full bg-slate-100 px-2 py-1 text-xs capitalize">{lead.status.replaceAll('_',' ')}</span></div>
              {lead.duplicate_of&&<p className="text-xs text-amber-700">Possible duplicate · manual review required</p>}
              <div className="flex flex-wrap gap-2">{lead.status==='duplicate_review'&&canManage&&<><button type="button" disabled={busy} onClick={()=>void resolveDuplicate(lead,'distinct')} className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white">Confirm distinct person</button><button type="button" disabled={busy} onClick={()=>void resolveDuplicate(lead,'duplicate')} className="rounded-lg border border-red-200 px-3 py-1.5 text-xs text-red-700">Mark duplicate</button></>}
                {lead.status==='new'&&<button type="button" disabled={busy} onClick={()=>void updateLead(lead,'contacted')} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs">Mark contacted</button>}
                {lead.status==='contacted'&&<button type="button" disabled={busy} onClick={()=>void updateLead(lead,'application_started')} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs">Application started</button>}
                {['new','contacted'].includes(lead.status)&&<button type="button" disabled={busy} onClick={()=>void updateLead(lead,'not_interested')} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs">Not interested</button>}
              </div></article>)}</div>}
          </section>
          <form onSubmit={(e)=>void submitLead(e)} className="h-fit space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div><h2 className="font-semibold">Record a prospect</h2><p className="text-xs text-slate-500">Consent is required. Contact details are encrypted in offline drafts.</p></div>
            <label className="block space-y-1 text-sm font-medium">Full name<input required minLength={2} maxLength={120} value={leadName} onChange={(e)=>setLeadName(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2"/></label>
            <label className="block space-y-1 text-sm font-medium">Phone number<input required value={leadPhone} onChange={(e)=>setLeadPhone(e.target.value)} autoComplete="tel" className="w-full rounded-lg border border-slate-300 px-3 py-2"/></label>
            <label className="block space-y-1 text-sm font-medium">Email (optional)<input type="email" value={leadEmail} onChange={(e)=>setLeadEmail(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2"/></label>
            <label className="block space-y-1 text-sm font-medium">Organizational unit<select required value={leadUnit} onChange={(e)=>setLeadUnit(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"><option value="">Select assigned unit</option>{units.map((u)=><option key={u.id} value={u.id}>{u.name} · {u.unit_type}</option>)}</select></label>
            <label className="block space-y-1 text-sm font-medium">Campaign<select value={leadCampaign} onChange={(e)=>setLeadCampaign(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"><option value="">No campaign</option>{campaigns.filter((c)=>!leadUnit||c.unit_id===leadUnit||!c.unit_id).map((c)=><option key={c.id} value={c.id}>{c.title}</option>)}</select></label>
            <label className="block space-y-1 text-sm font-medium">Source<select value={leadSource} onChange={(e)=>setLeadSource(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"><option value="field_visit">Field visit</option><option value="community_event">Community event</option><option value="referral">Referral</option><option value="campus">Campus outreach</option><option value="online">Online</option><option value="other">Other</option></select></label>
            <label className="flex items-start gap-2 text-xs text-slate-600"><input type="checkbox" checked={consent} onChange={(e)=>setConsent(e.target.checked)} className="mt-0.5"/>The person has consented to PLU contacting them about membership and related activities.</label>
            <button disabled={busy||!canRecruit||!consent||!leadUnit} className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy?<Loader2 size={16} className="animate-spin"/>:<Send size={16}/>} Record prospect</button>
            {!navigator.onLine&&<p className="text-xs text-amber-700">Offline: submission will be saved encrypted on this device and synchronized later.</p>}
          </form>
        </div>}

        {tab==='activities'&&<section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">Field activities</h2>{canRecruit&&<button type="button" onClick={()=>setShowActivity(!showActivity)} className="inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-3 py-2 text-sm font-semibold text-white"><Plus size={15}/> Schedule activity</button>}</div>
          {showActivity&&<form onSubmit={(e)=>void createActivity(e)} className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2"><label className="space-y-1 text-sm font-medium">Activity title<input required value={activityTitle} onChange={(e)=>setActivityTitle(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2"/></label><label className="space-y-1 text-sm font-medium">Activity type<select value={activityType} onChange={(e)=>setActivityType(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"><option value="community_outreach">Community outreach</option><option value="campus_outreach">Campus outreach</option><option value="door_to_door">Door-to-door</option><option value="public_meeting">Public meeting</option><option value="referral_drive">Referral drive</option><option value="other">Other</option></select></label><label className="space-y-1 text-sm font-medium">Unit<select required value={activityUnit} onChange={(e)=>setActivityUnit(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"><option value="">Choose unit</option>{units.map((u)=><option key={u.id} value={u.id}>{u.name}</option>)}</select></label><label className="space-y-1 text-sm font-medium">Campaign<select value={activityCampaign} onChange={(e)=>setActivityCampaign(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"><option value="">No campaign</option>{campaigns.filter((c)=>!activityUnit||c.unit_id===activityUnit||!c.unit_id).map((c)=><option key={c.id} value={c.id}>{c.title}</option>)}</select></label><label className="space-y-1 text-sm font-medium">Location<input value={activityLocation} onChange={(e)=>setActivityLocation(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2"/></label><label className="space-y-1 text-sm font-medium">Scheduled date<input type="datetime-local" value={activityDate} onChange={(e)=>setActivityDate(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2"/></label><div className="flex gap-2 sm:col-span-2"><button disabled={busy} className="rounded-lg bg-indigo-700 px-4 py-2 text-sm font-semibold text-white">Save activity</button><button type="button" onClick={()=>setShowActivity(false)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm">Cancel</button></div></form>}
          <div className="grid gap-3 lg:grid-cols-2">{activities.map((a)=><article key={a.id} className="rounded-xl border border-slate-200 bg-white p-4"><div className="flex items-start justify-between gap-2"><div><h3 className="font-semibold">{a.title}</h3><p className="mt-1 text-xs text-slate-500">{unitNames.get(a.unit_id||'')||'Unit'} · {a.location||'Location not set'}</p></div><span className="rounded-full bg-slate-100 px-2 py-1 text-xs capitalize">{a.status}</span></div><p className="mt-3 text-sm text-slate-600">{a.activity_type?.replaceAll('_',' ')||'Field activity'} · {a.participant_count} attended</p><p className="mt-1 text-xs text-slate-500">{a.scheduled_at?new Date(a.scheduled_at).toLocaleString():'Date not scheduled'}{a.strategy_id?' · '+(campaignNames.get(a.strategy_id)||'Campaign'):''}</p></article>)}</div>
          <form onSubmit={(e)=>void recordAttendance(e)} className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-3"><div className="sm:col-span-3"><h3 className="font-semibold">Record attendance</h3></div><label className="space-y-1 text-sm font-medium">Activity<select required value={attendanceActivity} onChange={(e)=>setAttendanceActivity(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"><option value="">Choose activity</option>{activities.map((a)=><option key={a.id} value={a.id}>{a.title}</option>)}</select></label><label className="space-y-1 text-sm font-medium">Prospect<select required value={attendanceLead} onChange={(e)=>setAttendanceLead(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"><option value="">Choose prospect</option>{leads.filter((l)=>l.status!=='invalid').map((l)=><option key={l.id} value={l.id}>{l.full_name}</option>)}</select></label><div className="flex items-end"><button disabled={busy||!canRecruit} className="w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white">Record present</button></div></form>
        </section>}

        {tab==='campaigns'&&<section className="space-y-4"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">Recruitment campaigns and strategies</h2>{canManage&&<button type="button" onClick={()=>setShowCampaign(!showCampaign)} className="inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-3 py-2 text-sm font-semibold text-white"><Plus size={15}/> Create campaign</button>}</div>
          {showCampaign&&<form onSubmit={(e)=>void createCampaign(e)} className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-3"><label className="space-y-1 text-sm font-medium">Campaign title<input required value={campaignTitle} onChange={(e)=>setCampaignTitle(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2"/></label><label className="space-y-1 text-sm font-medium">Unit<select required value={campaignUnit} onChange={(e)=>setCampaignUnit(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"><option value="">Choose unit</option>{units.map((u)=><option key={u.id} value={u.id}>{u.name}</option>)}</select></label><label className="space-y-1 text-sm font-medium">Target<input type="number" min="0" value={campaignTarget} onChange={(e)=>setCampaignTarget(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2"/></label><div className="flex gap-2 sm:col-span-3"><button disabled={busy} className="rounded-lg bg-indigo-700 px-4 py-2 text-sm font-semibold text-white">Create campaign</button><button type="button" onClick={()=>setShowCampaign(false)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm">Cancel</button></div></form>}
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{campaigns.map((c)=><article key={c.id} className="rounded-xl border border-slate-200 bg-white p-4"><div className="flex items-start justify-between gap-2"><h3 className="font-semibold">{c.title}</h3><span className="rounded-full bg-slate-100 px-2 py-1 text-xs capitalize">{c.status}</span></div><p className="mt-1 text-xs text-slate-500">{unitNames.get(c.unit_id||'')||'Unit'}</p><p className="mt-4 text-2xl font-bold">{c.target_count}</p><p className="text-xs text-slate-500">Recruitment target</p></article>)}</div>
        </section>}
      </div>
    </main>
  );
};
