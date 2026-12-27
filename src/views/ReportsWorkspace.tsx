import React,{useCallback,useEffect,useMemo,useState} from 'react';
import {BarChart3,Download,Loader2,RefreshCw} from 'lucide-react';
import {useAuth} from '../context/AuthContext';
import {supabase} from '../lib/supabase';

type FinanceRow={amount:number;currency:string;transaction_type:string;status:string;created_at:string};
type LeadRow={status:string;created_at:string};
type EventRow={status:string;starts_at:string|null};
type MilestoneRow={status:string;due_date:string|null};
const csvCell=(value:unknown)=>{
  const text=String(value??'');
  const safe=/^[\\u0000-\\u0020]*[=+\\-@]/.test(text)?\x27\x27+text:text;
  return '"'+safe.replaceAll('"','""')+'"';
};
const downloadCsv=(filename:string,rows:unknown[][])=>{
  const content='\\uFEFF'+rows.map((row)=>row.map(csvCell).join(',')).join('\\r\\n');
  const url=URL.createObjectURL(new Blob([content],{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a');
  link.href=url;link.download=filename;link.style.display='none';
  document.body.appendChild(link);link.click();link.remove();
  window.setTimeout(()=>URL.revokeObjectURL(url),1000);
};
const fetchAllPages=async <T,>(query:{range:(from:number,to:number)=>PromiseLike<{data:T[]|null;error:unknown|null}>}):Promise<T[]>=>{
  const rows:T[]=[];
  for(let offset=0;;offset+=1000){
    const {data,error}=await query.range(offset,offset+999);
    if(error)throw error;
    const page=data??[];
    rows.push(...page);
    if(page.length<1000)return rows;
  }
};

export const ReportsWorkspace:React.FC=()=>{
  const {hasPermission}=useAuth();
  const enabled=import.meta.env.VITE_ENABLE_REPORTS==='true';
  const canView=enabled&&hasPermission('view_reports');
  const canExport=canView&&hasPermission('export_data');
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [members,setMembers]=useState(0);
  const [pendingApplications,setPendingApplications]=useState(0);
  const [applications,setApplications]=useState(0);
  const [finance,setFinance]=useState<FinanceRow[]>([]);
  const [leads,setLeads]=useState<LeadRow[]>([]);
  const [events,setEvents]=useState<EventRow[]>([]);
  const [milestones,setMilestones]=useState<MilestoneRow[]>([]);
  const [fromDate,setFromDate]=useState('');
  const [toDate,setToDate]=useState('');

  const load=useCallback(async()=>{
    if(!supabase){setError('Reporting services are temporarily unavailable.');setLoading(false);return;}
    setLoading(true);setError('');
    const [m,a,pending,f,l,e,ms]=await Promise.all([
      supabase.from('members').select('id',{count:'exact',head:true}).eq('status','active'),
      supabase.from('membership_applications').select('id',{count:'exact',head:true}),
      supabase.from('membership_applications').select('id',{count:'exact',head:true}).in('status',['submitted','under_review']),
      supabase.from('finance_transactions').select('amount,currency,transaction_type,status,created_at').order('created_at',{ascending:false}).limit(1000),
      supabase.from('recruitment_leads').select('status,created_at').order('created_at',{ascending:false}).limit(1000),
      supabase.from('programme_events').select('status,starts_at').order('starts_at',{ascending:true}).limit(500),
      supabase.from('programme_milestones').select('status,due_date').limit(1000),
    ]);
    if(m.error||a.error||pending.error||f.error||l.error||e.error||ms.error)setError('Some report data could not be loaded in your assigned scope.');
    setMembers(m.count??0);
    setApplications(a.count??0);
    setPendingApplications(pending.count??0);
    setFinance((f.data??[]) as FinanceRow[]);
    setLeads((l.data??[]) as LeadRow[]);
    setEvents((e.data??[]) as EventRow[]);
    setMilestones((ms.data??[]) as MilestoneRow[]);
    setLoading(false);
  },[]);
  useEffect(()=>{void load();},[load]);

  const totals=useMemo(()=>{
    const posted=finance.filter((t)=>t.status==='posted');
    const income=posted.filter((t)=>t.transaction_type==='income'&&t.currency==='UGX').reduce((s,t)=>s+Number(t.amount),0);
    const expenses=posted.filter((t)=>t.transaction_type==='expense'&&t.currency==='UGX').reduce((s,t)=>s+Number(t.amount),0);
    return {income,expenses,net:income-expenses};
  },[finance]);
  const overdueMilestones=milestones.filter((m)=>m.status!=='completed'&&m.status!=='cancelled'&&m.due_date&&new Date(m.due_date+'T23:59:59')<new Date()).length;
  const upcomingEvents=events.filter((e)=>e.status!=='cancelled'&&e.starts_at&&new Date(e.starts_at)>=new Date()).length;
  const leadCounts=useMemo(()=>({
    total:leads.length,new:leads.filter((l)=>l.status==='new').length,
    contacted:leads.filter((l)=>l.status==='contacted').length,
    duplicate:leads.filter((l)=>l.status==='duplicate_review').length,
  }),[leads]);

  const exportMembers=async()=>{
    if(!supabase||!canExport)return;
    setBusy(true);setError('');
    let query=supabase.from('members').select('membership_number,region,district,status,created_at,people(full_name)').order('created_at',{ascending:false});
    if(fromDate)query=query.gte('created_at',fromDate);
    if(toDate)query=query.lte('created_at',toDate+'T23:59:59');
    try{
      const data=await fetchAllPages(query);
      downloadCsv('plu-membership-report.csv',[['Membership number','Full name','Region','District','Status','Created'],...data.map((r)=>[r.membership_number,(r.people as {full_name?:string}|null)?.full_name??'',r.region,r.district,r.status,r.created_at])]);
    }catch{setError('The membership report could not be exported.');}
    finally{setBusy(false);}
  };

  const exportFinance=async()=>{
    if(!supabase||!canExport)return;
    setBusy(true);setError('');
    let query=supabase.from('finance_transactions').select('transaction_number,transaction_type,amount,currency,description,reference,status,created_at').order('created_at',{ascending:false});
    if(fromDate)query=query.gte('created_at',fromDate);
    if(toDate)query=query.lte('created_at',toDate+'T23:59:59');
    try{
      const data=await fetchAllPages(query);
      downloadCsv('plu-financial-report.csv',[['Transaction number','Type','Amount','Currency','Description','Reference','Status','Created'],...data.map((r)=>[r.transaction_number,r.transaction_type,r.amount,r.currency,r.description,r.reference,r.status,r.created_at])]);
    }catch{setError('The financial report could not be exported.');}
    finally{setBusy(false);}
  };

  const exportRecruitment=async()=>{
    if(!supabase||!canExport)return;
    setBusy(true);setError('');
    let query=supabase.from('recruitment_leads').select('full_name,phone,email,status,lead_source,created_at').order('created_at',{ascending:false});
    if(fromDate)query=query.gte('created_at',fromDate);
    if(toDate)query=query.lte('created_at',toDate+'T23:59:59');
    try{
      const data=await fetchAllPages(query);
      downloadCsv('plu-recruitment-report.csv',[['Full name','Phone','Email','Status','Source','Created'],...data.map((r)=>[r.full_name,r.phone,r.email,r.status,r.lead_source,r.created_at])]);
    }catch{setError('The recruitment report could not be exported.');}
    finally{setBusy(false);}
  };

  const exportProgrammes=async()=>{
    if(!supabase||!canExport)return;
    setBusy(true);setError('');
    let query=supabase.from('programme_events').select('title,event_type,status,starts_at,ends_at,venue,publication_status,registration_open').order('starts_at',{ascending:false});
    if(fromDate)query=query.gte('starts_at',fromDate);
    if(toDate)query=query.lte('starts_at',toDate+'T23:59:59');
    try{
      const data=await fetchAllPages(query);
      downloadCsv('plu-programmes-report.csv',[['Title','Event type','Status','Starts','Ends','Venue','Publication','Registration open'],...data.map((r)=>[r.title,r.event_type,r.status,r.starts_at,r.ends_at,r.venue,r.publication_status,r.registration_open])]);
    }catch{setError('The programmes and events report could not be exported.');}
    finally{setBusy(false);}
  };

  const currency=(value:number)=>new Intl.NumberFormat('en-UG',{style:'currency',currency:'UGX',maximumFractionDigits:0}).format(value);

  return(
    <main className="min-h-screen bg-slate-50 px-4 py-6 text-slate-900 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-700">PLU PPRMS · Insights</p><h1 className="mt-1 flex items-center gap-2 text-2xl font-bold"><BarChart3 size={24}/> Reports & performance</h1><p className="mt-1 text-sm text-slate-500">Live operational indicators based on your assigned access.</p></div><button type="button" onClick={()=>void load()} disabled={loading||busy} className="inline-flex items-center gap-2 self-start rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"><RefreshCw size={16}/> Refresh</button></header>
        {!enabled&&<p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Reports are not enabled for this release.</p>}
        {error&&<p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        {loading?<div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500"><Loader2 className="mx-auto mb-2 animate-spin"/>Preparing reports…</div>:<div className="space-y-6">
          <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <article className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">Active members</p><p className="mt-1 text-2xl font-bold">{members.toLocaleString()}</p></article>
            <article className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">Applications pending review</p><p className="mt-1 text-2xl font-bold text-amber-700">{pendingApplications.toLocaleString()}</p><p className="mt-1 text-xs text-slate-500">{applications.toLocaleString()} applications visible</p></article>
            <article className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">Recent posted income · UGX</p><p className="mt-1 text-xl font-bold text-emerald-700">{currency(totals.income)}</p></article>
            <article className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">Recent posted expenses · UGX</p><p className="mt-1 text-xl font-bold">{currency(totals.expenses)}</p><p className="mt-1 text-xs text-slate-500">Net: {currency(totals.net)}</p></article>
          </section>
          <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <article className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">Recruitment prospects · recent records</p><p className="mt-1 text-2xl font-bold">{leadCounts.total}</p><p className="mt-1 text-xs text-slate-500">{leadCounts.new} new · {leadCounts.contacted} contacted</p></article>
            <article className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">Possible duplicate prospects</p><p className="mt-1 text-2xl font-bold text-amber-700">{leadCounts.duplicate}</p></article>
            <article className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">Upcoming events · visible scope</p><p className="mt-1 text-2xl font-bold">{upcomingEvents}</p></article>
            <article className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">Overdue milestones · visible scope</p><p className="mt-1 text-2xl font-bold text-amber-700">{overdueMilestones}</p></article>
          </section>
          {canExport&&<section className="rounded-2xl border border-slate-200 bg-white p-5"><h2 className="font-semibold">Export reports</h2><p className="mt-1 text-xs text-slate-500">Exports include only records returned by your access permissions. Sensitive identity numbers are never included. Dashboard finance totals use the latest 1,000 visible transactions.</p><div className="mt-3 grid gap-3 sm:grid-cols-2"><label className="space-y-1 text-sm font-medium">From date<input type="date" value={fromDate} onChange={(e)=>setFromDate(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2"/></label><label className="space-y-1 text-sm font-medium">To date<input type="date" value={toDate} onChange={(e)=>setToDate(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2"/></label></div><div className="mt-4 flex flex-wrap gap-2"><button type="button" disabled={busy} onClick={()=>void exportMembers()} className="inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-4 py-2 text-sm font-semibold text-white"><Download size={15}/> Membership CSV</button><button type="button" disabled={busy} onClick={()=>void exportFinance()} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold"><Download size={15}/> Finance CSV</button><button type="button" disabled={busy} onClick={()=>void exportRecruitment()} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold"><Download size={15}/> Recruitment CSV</button><button type="button" disabled={busy} onClick={()=>void exportProgrammes()} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold"><Download size={15}/> Programmes CSV</button></div></section>}
        </div>}
      </div>
    </main>
  );
};
