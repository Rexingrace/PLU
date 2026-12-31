import React,{useCallback,useEffect,useState} from 'react';
import {Activity,ArrowUpRight,CalendarDays,Clock3,Users,UserCheck,UserPlus,TrendingUp} from 'lucide-react';
import {supabase} from '../lib/supabase';

type EventRow={id:string;title:string;starts_at:string|null;venue:string|null;status:string;publication_status:string};
export const OverviewWorkspace:React.FC=()=>{
 const [members,setMembers]=useState<number|null>(null);
 const [pending,setPending]=useState<number|null>(null);
 const [leads,setLeads]=useState<number|null>(null);
 const [events,setEvents]=useState<EventRow[]>([]);
 const [recent,setRecent]=useState<EventRow[]>([]);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState('');
 const load=useCallback(async()=>{
  if(!supabase){setError('Overview data is currently unavailable.');setLoading(false);return;}
  setLoading(true);setError('');
  const [m,a,l,e]=await Promise.all([
   supabase.from('members').select('id',{count:'exact',head:true}),
   supabase.from('membership_applications').select('id',{count:'exact',head:true}).in('status',['pending','submitted','under_review']),
   supabase.from('recruitment_leads').select('id',{count:'exact',head:true}),
   supabase.from('programme_events').select('id,title,starts_at,venue,status,publication_status').eq('publication_status','published').order('starts_at',{ascending:true}).limit(100),
  ]);
  if(m.error||a.error||l.error||e.error)setError('Some overview figures are unavailable in your current access scope.');
  setMembers(m.count??null);setPending(a.count??null);setLeads(l.count??null);
  const rows=(e.data??[]) as EventRow[];
  const now=Date.now();
  setEvents(rows.filter(x=>!x.starts_at||new Date(x.starts_at).getTime()>=now).slice(0,5));
  setRecent([...rows].sort((x,y)=>new Date(y.starts_at||0).getTime()-new Date(x.starts_at||0).getTime()).slice(0,5));
  setLoading(false);
 },[]);
 useEffect(()=>{void load();},[load]);
 const metrics=[{label:'Registered members',value:members,icon:Users,note:'Membership records visible to your role'},{label:'Pending applications',value:pending,icon:Clock3,note:'Awaiting review in your scope'},{label:'Recruitment leads',value:leads,icon:UserPlus,note:'Accessible recruitment records'}];
 const fmt=(v:string|null)=>v?new Date(v).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'}):'Date to be announced';
 return <div className="mx-auto max-w-7xl space-y-6">
  <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-700">PLU PPRMS · Overview</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Good day. Here is your organisation at a glance.</h1><p className="mt-1 text-sm text-slate-500">Operational information available within your assigned access scope.</p></div><button type="button" onClick={()=>void load()} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700">Refresh overview</button></div>
  {error&&<p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{error}</p>}
  <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{metrics.map(({label,value,icon:Icon,note})=><article key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><p className="text-sm font-medium text-slate-500">{label}</p><span className="rounded-xl bg-blue-50 p-2.5 text-blue-800"><Icon size={19}/></span></div><p className="mt-4 text-3xl font-bold tabular-nums text-slate-950">{loading?'—':value===null?'—':value.toLocaleString()}</p><p className="mt-1 text-xs text-slate-500">{note}</p></article>)}</section>
  <section className="grid gap-5 xl:grid-cols-[1.15fr_.85fr]">
   <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><div><h2 className="font-semibold text-slate-900">Upcoming Events & Programmes</h2><p className="mt-0.5 text-xs text-slate-500">Published activities in your permitted scope</p></div><CalendarDays className="text-blue-800" size={19}/></div>{loading?<p className="p-6 text-sm text-slate-500">Loading events…</p>:events.length===0?<p className="p-6 text-sm text-slate-500">No upcoming published events are available.</p>:<div className="divide-y divide-slate-100">{events.map(event=><div key={event.id} className="flex gap-3 px-5 py-4"><span className="mt-1 rounded-lg bg-blue-50 p-2 text-blue-800"><CalendarDays size={16}/></span><div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-800">{event.title}</p><p className="mt-1 text-xs text-slate-500">{fmt(event.starts_at)}{event.venue?' · '+event.venue:''}</p></div></div>)}</div>}</article>
   <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><div><h2 className="font-semibold text-slate-900">Recent Events & Programmes</h2><p className="mt-0.5 text-xs text-slate-500">Latest published activity records</p></div><Activity className="text-blue-800" size={19}/></div>{loading?<p className="p-6 text-sm text-slate-500">Loading activity…</p>:recent.length===0?<p className="p-6 text-sm text-slate-500">No recent activity records are available.</p>:<div className="divide-y divide-slate-100">{recent.map(event=><div key={event.id} className="flex items-center gap-3 px-5 py-4"><span className="rounded-lg bg-amber-50 p-2 text-amber-800"><TrendingUp size={16}/></span><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-slate-800">{event.title}</p><p className="mt-1 text-xs text-slate-500">{fmt(event.starts_at)}</p></div><ArrowUpRight size={15} className="text-slate-400"/></div>)}</div>}</article>
  </section>
  <p className="text-xs text-slate-500">Dashboard counts are live database counts filtered by the access rules assigned to your account.</p>
 </div>;
};
