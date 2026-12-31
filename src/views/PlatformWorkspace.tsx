import React,{Suspense,lazy,useEffect,useState} from 'react';
import {
 Activity,BarChart3,Bell,BookOpen,Building2,CalendarDays,ChevronDown,ChevronLeft,ChevronRight,
 ClipboardCheck,FileText,FolderLock,Home,LogOut,Mail,MapPin,Menu,MessageSquare,
 Search,Settings,ShieldCheck,Users,UserPlus,UserRoundCog,Wallet,X,
} from 'lucide-react';
import {useAuth} from '../context/AuthContext';
import {ThemePreferenceControl} from '../components/common/ThemePreferenceControl';

const OverviewWorkspace=lazy(()=>import('./OverviewWorkspace').then(m=>({default:m.OverviewWorkspace})));
const MembershipWorkspace=lazy(()=>import('./MembershipWorkspace').then(m=>({default:m.MembershipWorkspace})));
const OrganizationWorkspace=lazy(()=>import('./OrganizationWorkspace').then(m=>({default:m.OrganizationWorkspace})));
const CommunicationsWorkspace=lazy(()=>import('./CommunicationsWorkspace').then(m=>({default:m.CommunicationsWorkspace})));
const FinanceWorkspace=lazy(()=>import('./FinanceWorkspace').then(m=>({default:m.FinanceWorkspace})));
const DocumentsWorkspace=lazy(()=>import('./DocumentsWorkspace').then(m=>({default:m.DocumentsWorkspace})));
const RecruitmentWorkspace=lazy(()=>import('./RecruitmentWorkspace').then(m=>({default:m.RecruitmentWorkspace})));
const ProgrammesWorkspace=lazy(()=>import('./ProgrammesWorkspace').then(m=>({default:m.ProgrammesWorkspace})));
const AdministrationWorkspace=lazy(()=>import('./AdministrationWorkspace').then(m=>({default:m.AdministrationWorkspace})));
const ReportsWorkspace=lazy(()=>import('./ReportsWorkspace').then(m=>({default:m.ReportsWorkspace})));
const LocationWorkspace=lazy(()=>import('./LocationWorkspace').then(m=>({default:m.LocationWorkspace})));

type ModuleKey='overview'|'membership'|'organization'|'communications'|'finance'|'documents'|'recruitment'|'programmes'|'administration'|'reports'|'locations';
type NavItem={id:string;label:string;module:ModuleKey;icon:React.ElementType;permission?:Parameters<ReturnType<typeof useAuth>['hasPermission']>[0];enabled:boolean};
type NavGroup={id:string;label:string;icon:React.ElementType;items:NavItem[]};

export const PlatformWorkspace:React.FC=()=>{
 const {user,hasPermission,logout}=useAuth();
 const [active,setActive]=useState<ModuleKey>('overview');
 const [activeNavId,setActiveNavId]=useState('dashboard');
 const [collapsed,setCollapsed]=useState(false);
 const [mobileOpen,setMobileOpen]=useState(false);
 const [search,setSearch]=useState('');
 const [logoutError,setLogoutError]=useState('');
 const [expanded,setExpanded]=useState<Record<string,boolean>>({overview:true,membership:true,organization:true,operations:true,communications:true,administration:true});
 const groups:NavGroup[]=[
  {id:'overview',label:'Overview',icon:Home,items:[
   {id:'dashboard',label:'Dashboard',module:'overview',icon:Home,permission:'view_dashboard',enabled:true},
  ]},
  {id:'membership',label:'Membership',icon:Users,items:[
   {id:'registration',label:'Registration',module:'membership',icon:UserPlus,permission:'view_members',enabled:import.meta.env.VITE_ENABLE_MEMBERSHIP!=='false'},
   {id:'approval',label:'Approval',module:'membership',icon:ClipboardCheck,permission:'view_members',enabled:import.meta.env.VITE_ENABLE_MEMBERSHIP!=='false'},
   {id:'verification',label:'Verification',module:'documents',icon:ShieldCheck,permission:'verify_credentials',enabled:import.meta.env.VITE_ENABLE_DOCUMENTS==='true'},
  ]},
  {id:'organization',label:'Organization',icon:Building2,items:[
   {id:'district-regional',label:'District / Regional Management',module:'organization',icon:MapPin,permission:'manage_districts',enabled:import.meta.env.VITE_ENABLE_ORG_MANAGEMENT!=='false'},
   {id:'roles',label:'Roles & Delegation',module:'administration',icon:UserRoundCog,permission:'manage_users',enabled:import.meta.env.VITE_ENABLE_ADMINISTRATION==='true'},
  ]},
  {id:'recruitment',label:'Recruitment',icon:UserPlus,items:[
   {id:'recruitment-workspace',label:'Recruitment',module:'recruitment',icon:UserPlus,permission:'manage_recruitments',enabled:import.meta.env.VITE_ENABLE_RECRUITMENT==='true'},
  ]},
  {id:'operations',label:'Programmes & Finance',icon:CalendarDays,items:[
   {id:'strategies',label:'Strategies & Programmes',module:'programmes',icon:BookOpen,permission:'view_dashboard',enabled:import.meta.env.VITE_ENABLE_PROGRAMMES==='true'},
   {id:'events',label:'Events',module:'programmes',icon:CalendarDays,permission:'view_dashboard',enabled:import.meta.env.VITE_ENABLE_PROGRAMMES==='true'},
   {id:'tracking',label:'Tracking & Milestones',module:'programmes',icon:Activity,permission:'view_dashboard',enabled:import.meta.env.VITE_ENABLE_PROGRAMMES==='true'},
   {id:'finance',label:'Finance & Accounts',module:'finance',icon:Wallet,permission:'manage_finance',enabled:import.meta.env.VITE_ENABLE_FINANCE==='true'},
  ]},
  {id:'analytics',label:'Analytics & Reports',icon:BarChart3,items:[
   {id:'analytics-workspace',label:'Analytics',module:'reports',icon:BarChart3,permission:'view_reports',enabled:import.meta.env.VITE_ENABLE_REPORTS==='true'},
   {id:'reports-workspace',label:'Reports & Exports',module:'reports',icon:FileText,permission:'view_reports',enabled:import.meta.env.VITE_ENABLE_REPORTS==='true'},
  ]},
  {id:'communications',label:'Communications',icon:MessageSquare,items:[
   {id:'notifications',label:'Notifications',module:'communications',icon:Bell,permission:'view_dashboard',enabled:import.meta.env.VITE_ENABLE_COMMUNICATIONS==='true'},
   {id:'messages',label:'Messages',module:'communications',icon:MessageSquare,permission:'view_dashboard',enabled:import.meta.env.VITE_ENABLE_COMMUNICATIONS==='true'},
   {id:'memos',label:'Official Memos',module:'communications',icon:Mail,permission:'view_dashboard',enabled:import.meta.env.VITE_ENABLE_COMMUNICATIONS==='true'},
   {id:'contacts',label:'Contacts',module:'communications',icon:Users,permission:'view_dashboard',enabled:import.meta.env.VITE_ENABLE_COMMUNICATIONS==='true'},
  ]},
  {id:'documents',label:'Documents',icon:FolderLock,items:[
   {id:'documents-workspace',label:'Document Centre',module:'documents',icon:FolderLock,permission:'verify_credentials',enabled:import.meta.env.VITE_ENABLE_DOCUMENTS==='true'},
  ]},
  {id:'administration',label:'Administration',icon:Settings,items:[
   {id:'users',label:'Users',module:'administration',icon:Users,permission:'manage_users',enabled:import.meta.env.VITE_ENABLE_ADMINISTRATION==='true'},
   {id:'audit',label:'Audit Trail',module:'administration',icon:ClipboardCheck,permission:'view_audit_logs',enabled:import.meta.env.VITE_ENABLE_ADMINISTRATION==='true'},
   {id:'admin-workspace',label:'Administration',module:'administration',icon:ShieldCheck,permission:'manage_users',enabled:import.meta.env.VITE_ENABLE_ADMINISTRATION==='true'},
   {id:'settings',label:'Settings',module:'administration',icon:Settings,permission:'manage_users',enabled:import.meta.env.VITE_ENABLE_ADMINISTRATION==='true'},
   {id:'location-oversight',label:'Location Oversight',module:'locations',icon:MapPin,permission:'view_audit_logs',enabled:import.meta.env.VITE_ENABLE_LOCATION_SHARING==='true'},
  ]},
 ];
 const isMember=user?.role==='Member';
 useEffect(()=>{if(isMember){setActive('membership');setActiveNavId('my-applications');}},[isMember]);
 const memberGroup:NavGroup={id:'membership',label:'Membership',icon:Users,items:[{id:'my-applications',label:'My applications',module:'membership',icon:ClipboardCheck,enabled:true}]};
 const filteredGroups=isMember
  ? (search.trim() && !'membership my applications'.includes(search.toLowerCase()) ? [] : [memberGroup])
  : groups.map(g=>({...g,items:g.items.filter(i=>i.enabled&&(!i.permission||hasPermission(i.permission))&&(i.label.toLowerCase().includes(search.toLowerCase())||g.label.toLowerCase().includes(search.toLowerCase())))})).filter(g=>g.items.length>0);
 const current:NavItem&{group:string}=isMember
  ? {...memberGroup.items[0],group:'Membership'}
  : groups.flatMap(g=>g.items.map(i=>({...i,group:g.label}))).find(i=>i.id===activeNavId&&i.enabled&&(!i.permission||hasPermission(i.permission)))
    ?? {...groups[0].items[0],group:groups[0].label};
 const openItem=(item:NavItem)=>{setActive(item.module);setActiveNavId(item.id);setMobileOpen(false);};
 const signOut=async()=>{setLogoutError('');const result=await logout();if(!result.success)setLogoutError('Unable to sign out. Please try again.');};
 const initials=(user?.name||'PLU').split(' ').map(x=>x[0]).slice(0,2).join('').toUpperCase();
 return <div className="min-h-screen bg-[#F4F6F8] text-slate-900 dark:bg-slate-950 dark:text-slate-100">
  <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between border-b border-slate-200 bg-white px-3 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:px-5 lg:px-7">
   <div className="flex min-w-0 items-center gap-3">
    <button type="button" onClick={()=>setMobileOpen(true)} aria-label="Open navigation" className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"><Menu size={21}/></button>
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#17365D] text-[#FFED03]"><Building2 size={21}/></div>
    <div className="min-w-0"><p className="truncate text-sm font-extrabold tracking-[0.08em] text-[#17365D]">PLU <span className="text-[#B58B16]">PPRMS</span></p><p className="hidden text-[10px] font-medium uppercase tracking-[0.12em] text-slate-500 sm:block">People · Organisation · Progress</p></div>
    <div className="ml-2 hidden h-8 w-px bg-slate-200 md:block"/>
    <div className="hidden min-w-0 md:block"><p className="text-[10px] text-slate-400">Workspace / {current.group}</p><p className="truncate text-sm font-semibold text-slate-800">{current.label}</p></div>
   </div>
   <div className="flex items-center gap-2 sm:gap-3">
    <label className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 md:flex"><Search size={15} className="text-slate-400"/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Find a module…" aria-label="Search navigation" className="w-36 bg-transparent text-xs outline-none placeholder:text-slate-400 lg:w-48"/></label>
    {!isMember&&import.meta.env.VITE_ENABLE_COMMUNICATIONS==='true'&&hasPermission('view_dashboard')&&<><button type="button" title="Notifications" onClick={()=>openItem(groups.find(g=>g.id==='communications')!.items[0])} className="relative rounded-xl p-2.5 text-slate-600 hover:bg-slate-100"><Bell size={19}/></button>
    <button type="button" title="Messages" onClick={()=>openItem(groups.find(g=>g.id==='communications')!.items[1])} className="rounded-xl p-2.5 text-slate-600 hover:bg-slate-100"><MessageSquare size={19}/></button></>}
    <div className="hidden h-8 w-px bg-slate-200 sm:block"/>
    <div className="hidden text-right sm:block"><p className="max-w-40 truncate text-xs font-semibold text-slate-800">{user?.name}</p><p className="text-[10px] text-slate-500">{user?.role}</p></div>
    <div className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-[#1F4E79] text-xs font-bold text-white shadow">{initials}</div>
    <button type="button" onClick={()=>void signOut()} aria-label="Sign out" title="Sign out" className="rounded-xl p-2.5 text-slate-500 hover:bg-red-50 hover:text-red-700"><LogOut size={18}/></button>
   </div>
  </header>
  {mobileOpen&&<button type="button" aria-label="Close navigation overlay" onClick={()=>setMobileOpen(false)} className="fixed inset-0 z-40 bg-slate-950/45 lg:hidden"/>}
  <div className="flex min-h-[calc(100vh-72px)]">
   <aside className={`fixed bottom-0 left-0 top-[72px] z-50 flex flex-col border-r border-[#102B4D] bg-[#17365D] text-white shadow-xl transition-all duration-200 lg:sticky lg:top-[72px] lg:z-10 lg:h-[calc(100vh-72px)] ${mobileOpen?'translate-x-0':'-translate-x-full lg:translate-x-0'} ${collapsed?'w-[78px]':'w-[278px]'}`}>
    <div className="flex items-center justify-between border-b border-white/10 px-3 py-4">{!collapsed&&<div><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-blue-200/70">Navigation</p><p className="mt-1 text-xs text-blue-100/80">Political organisation workspace</p></div>}<button type="button" onClick={()=>setCollapsed(v=>!v)} aria-label={collapsed?'Expand sidebar':'Collapse sidebar'} className="hidden rounded-lg p-2 text-blue-100 hover:bg-white/10 lg:block">{collapsed?<ChevronRight size={17}/>:<ChevronLeft size={17}/>}</button><button type="button" onClick={()=>setMobileOpen(false)} aria-label="Close navigation" className="rounded-lg p-2 text-blue-100 hover:bg-white/10 lg:hidden"><X size={17}/></button></div>
    <nav aria-label="Main navigation" className="flex-1 space-y-1 overflow-y-auto px-2 py-3">
     {filteredGroups.map(group=>{const GroupIcon=group.icon;const isOpen=Boolean(expanded[group.id])||Boolean(search);const groupActive=group.items.some(i=>i.id===activeNavId);return <section key={group.id} className="space-y-1">
      <button type="button" title={collapsed?group.label:undefined} onClick={()=>{if(collapsed){setCollapsed(false);setExpanded(v=>({...v,[group.id]:true}));}else setExpanded(v=>({...v,[group.id]:!v[group.id]}));}} aria-expanded={!collapsed?isOpen:undefined} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] font-semibold transition ${groupActive?'text-white':'text-blue-100/85 hover:bg-white/10 hover:text-white'}`}><GroupIcon size={17} className="shrink-0"/>{!collapsed&&<><span className="flex-1">{group.label}</span><ChevronDown size={15} className={isOpen?'rotate-180 transition-transform':'transition-transform'}/></>}</button>
      {isOpen&&!collapsed&&<div className="ml-[21px] space-y-1 border-l border-white/15 pl-2">{group.items.map(item=>{const Icon=item.icon;const selected=item.id===activeNavId;return <button key={item.id} type="button" onClick={()=>openItem(item)} aria-current={selected?'page':undefined} className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs transition ${selected?'bg-[#F6C744] font-bold text-[#17365D] shadow-sm':'text-blue-100/80 hover:bg-white/10 hover:text-white'}`}><Icon size={15} className="shrink-0"/><span className="truncate">{item.label}</span></button>;})}</div>}
     </section>;})}
    </nav>
    <div className="border-t border-white/10 p-3">{!collapsed?<><div className="flex items-center gap-2"><div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1F4E79] text-[10px] font-bold">{initials}</div><div className="min-w-0"><p className="truncate text-xs font-semibold">{user?.name}</p><p className="truncate text-[10px] text-blue-100/65">{user?.role}</p></div></div><div className="mt-3 flex items-center justify-between"><span className="text-[10px] text-blue-100/55">Appearance</span><ThemePreferenceControl/></div></>:<div className="flex justify-center"><div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1F4E79] text-xs font-bold">{initials}</div></div>}</div>
   </aside>
   <main className="min-w-0 flex-1 overflow-x-hidden px-3 py-5 sm:px-5 lg:px-8 lg:py-7">
    {logoutError&&<p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{logoutError}</p>}
    <div className="mb-5 flex items-center justify-between gap-3 md:hidden"><div className="text-xs text-slate-500">Workspace / <span className="font-semibold text-slate-700">{current.group} · {current.label}</span></div><label className="flex min-w-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5"><Search size={14}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search" className="w-20 min-w-0 text-xs outline-none"/></label></div>
    <Suspense fallback={<div role="status" className="flex min-h-[55vh] items-center justify-center text-sm text-slate-500">Loading workspace…</div>}>
     {active==='overview'?<OverviewWorkspace/>:active==='membership'?<MembershipWorkspace/>:active==='organization'?<OrganizationWorkspace/>:active==='communications'?<CommunicationsWorkspace/>:active==='finance'?<FinanceWorkspace/>:active==='documents'?<DocumentsWorkspace/>:active==='recruitment'?<RecruitmentWorkspace/>:active==='programmes'?<ProgrammesWorkspace/>:active==='administration'?<AdministrationWorkspace/>:active==='reports'?<ReportsWorkspace/>:active==='locations'?<LocationWorkspace/>:<OverviewWorkspace/>}
    </Suspense>
   </main>
  </div>
 </div>;
};
