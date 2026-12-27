import React,{useCallback,useEffect,useMemo,useState} from 'react';
import {Loader2,RefreshCw,ShieldCheck,UserCog,UserX} from 'lucide-react';
import {useAuth} from '../context/AuthContext';
import {supabase} from '../lib/supabase';

type Profile={id:string;email:string|null;display_name:string;phone:string|null;role:string;scope_type:string|null;scope_id:string|null;is_active:boolean;deactivated_at:string|null;created_at:string};
type Unit={id:string;name:string;unit_type:string;code:string|null;parent_id:string|null};
type Audit={id:string;actor_user_id:string|null;action:string;entity_type:string;entity_id:string;created_at:string};
const ROLE_LABELS:Record<string,string>={super_administrator:'Super Administrator',administrator:'Administrator',secretary:'Secretary',district:'District Officer',mobilizer:'Mobilizer',finance:'Finance Officer',leadership:'National Leadership',member:'Member'};
const SCOPED_ROLES=['district','mobilizer','finance'];

export const AdministrationWorkspace:React.FC=()=>{
  const {user,hasPermission}=useAuth();
  const enabled=import.meta.env.VITE_ENABLE_ADMINISTRATION==='true';
  const canManageAllAccounts=enabled&&hasPermission('manage_users')&&['Admin','Super Admin'].includes(user?.role??'');
  const canDelegateLocally=enabled&&user?.role==='District Officer'&&Boolean(user.scopeId&&user.scopeType);
  const canManage=canManageAllAccounts||canDelegateLocally;
  const isSuperAdmin=user?.role==='Super Admin';
  const [profiles,setProfiles]=useState<Profile[]>([]);
  const [units,setUnits]=useState<Unit[]>([]);
  const [audit,setAudit]=useState<Audit[]>([]);
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [search,setSearch]=useState('');
  const [selectedUser,setSelectedUser]=useState('');
  const [selectedRole,setSelectedRole]=useState('mobilizer');
  const [selectedUnit,setSelectedUnit]=useState('');
  const [deactivationReason,setDeactivationReason]=useState('');

  const load=useCallback(async()=>{
    if(!supabase){setError('Administration services are temporarily unavailable.');setLoading(false);return;}
    setLoading(true);setError('');
    const [p,u]=await Promise.all([
      supabase.from('user_profiles').select('id,email,display_name,phone,role,scope_type,scope_id,is_active,deactivated_at,created_at').order('display_name'),
      supabase.from('org_units').select('id,name,unit_type,code,parent_id').eq('is_active',true).order('name'),
    ]);
    const a=canManageAllAccounts
      ? await supabase.from('audit_events').select('id,actor_user_id,action,entity_type,entity_id,created_at').order('created_at',{ascending:false}).limit(100)
      : {data:[],error:null};
    if(p.error||u.error||a.error)setError('Administration records could not be loaded. Check your assigned permissions.');
    setProfiles((p.data??[]) as Profile[]);setUnits((u.data??[]) as Unit[]);setAudit((a.data??[]) as Audit[]);
    setLoading(false);
  },[canManageAllAccounts]);
  useEffect(()=>{void load();},[load]);

  const unitNames=useMemo(()=>new Map(units.map((u)=>[u.id,u.name])),[units]);
  const filtered=useMemo(()=>{
    const q=search.trim().toLowerCase();
    if(!q)return profiles;
    return profiles.filter((p)=>[p.display_name,p.email||'',p.phone||'',ROLE_LABELS[p.role]||p.role].some((v)=>v.toLowerCase().includes(q)));
  },[profiles,search]);
  const target=profiles.find((p)=>p.id===selectedUser);
  const needsScope=SCOPED_ROLES.includes(selectedRole);
  const scopedUnits=useMemo(()=>{
    if(!canDelegateLocally||!user?.scopeId)return units;
    const root=units.find((unit)=>unit.id===user.scopeId||unit.code===user.scopeId||unit.name===user.scopeId);
    if(!root)return [];
    const descendants=new Set<string>([root.id]);
    let changed=true;
    while(changed){
      changed=false;
      for(const unit of units){
        if(unit.parent_id&&descendants.has(unit.parent_id)&&!descendants.has(unit.id)){
          descendants.add(unit.id);changed=true;
        }
      }
    }
    return units.filter((unit)=>descendants.has(unit.id));
  },[units,canDelegateLocally,user?.scopeId]);

  const setRole=async(e:React.FormEvent)=>{
    e.preventDefault();if(!supabase||!selectedUser||!canManage)return;
    const unit=units.find((u)=>u.id===selectedUnit);
    if(needsScope&&!unit){setError('Choose the organizational scope for this role.');return;}
    setBusy(true);setError('');setNotice('');
    const {error:e2}=canDelegateLocally
      ? await supabase.rpc('admin_set_scoped_user_role',{p_user_id:selectedUser,p_role:selectedRole,p_unit_id:unit?.id})
      : await supabase.rpc('admin_set_user_role',{
          p_user_id:selectedUser,p_role:selectedRole,
          p_scope_type:needsScope?unit?.unit_type:null,p_scope_id:needsScope?unit?.id:null,
        });
    if(e2)setError('The role could not be changed. Check your authority and the selected scope.');
    else{setNotice('User role and scope updated.');setSelectedUser('');setSelectedUnit('');await load();}
    setBusy(false);
  };

  const setActive=async(profile:Profile,active:boolean)=>{
    if(!supabase||!canManageAllAccounts)return;
    if(!active&&deactivationReason.trim().length<3){setError('Enter a reason before deactivating an account.');return;}
    setBusy(true);setError('');setNotice('');
    const {error:e2}=await supabase.rpc('admin_set_user_active',{
      p_user_id:profile.id,p_is_active:active,p_reason:active?null:deactivationReason.trim(),
    });
    if(e2)setError('Account access could not be changed. Higher-privilege accounts require super administrator authority.');
    else{setNotice(active?'Account access restored.':'Account access deactivated.');setDeactivationReason('');await load();}
    setBusy(false);
  };

  return(
    <main className="min-h-screen bg-slate-50 px-4 py-6 text-slate-900 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-700">PLU PPRMS · Administration</p><h1 className="mt-1 flex items-center gap-2 text-2xl font-bold"><UserCog size={24}/> Users, roles & access</h1><p className="mt-1 text-sm text-slate-500">Manage account authority within your assigned organizational scope.</p></div><button type="button" onClick={()=>void load()} disabled={loading||busy} className="inline-flex items-center gap-2 self-start rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"><RefreshCw size={16}/> Refresh</button></header>
        {!enabled&&<p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Administration tools are not enabled for this release.</p>}
        {error&&<p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        {notice&&<p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
        <div className="grid gap-3 sm:grid-cols-3"><article className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">Registered accounts</p><p className="mt-1 text-2xl font-bold">{profiles.length}</p></article><article className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">Active accounts</p><p className="mt-1 text-2xl font-bold text-emerald-700">{profiles.filter((p)=>p.is_active).length}</p></article><article className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">Inactive accounts</p><p className="mt-1 text-2xl font-bold text-amber-700">{profiles.filter((p)=>!p.is_active).length}</p></article></div>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="font-semibold">Account directory</h2><p className="text-xs text-slate-500">Role changes are recorded in the audit history. District officers can appoint mobilizers only within their own scope.</p></div><input value={search} onChange={(e)=>setSearch(e.target.value)} placeholder="Search name, contact or role" className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:w-72"/></div>
          {loading?<p className="p-8 text-center text-sm text-slate-500"><Loader2 className="mx-auto mb-2 animate-spin"/>Loading accounts…</p>:filtered.length===0?<p className="p-8 text-center text-sm text-slate-500">No accounts match this search.</p>:<div className="divide-y divide-slate-100">{filtered.map((profile)=><article key={profile.id} className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold">{profile.display_name}</h3><span className={profile.is_active?'rounded-full bg-emerald-50 px-2 py-1 text-xs text-emerald-700':'rounded-full bg-amber-50 px-2 py-1 text-xs text-amber-800'}>{profile.is_active?'Active':'Inactive'}</span></div><p className="mt-1 break-all text-xs text-slate-500">{profile.email||'No contact address'}{profile.phone?' · '+profile.phone:''}</p><p className="mt-1 text-xs text-slate-500">{ROLE_LABELS[profile.role]||profile.role}{profile.scope_type?' · '+profile.scope_type+': '+(unitNames.get(profile.scope_id||'')||profile.scope_id):' · National scope'}</p></div><div className="flex flex-wrap items-center gap-2">{canManage&&profile.id!==user?.id&&<><button type="button" onClick={()=>{setSelectedUser(profile.id);setSelectedRole(canDelegateLocally?'mobilizer':profile.role);setSelectedUnit(canDelegateLocally?(scopedUnits.find((u)=>u.id===profile.scope_id)?.id||scopedUnits[0]?.id||''):(units.find((u)=>u.id===profile.scope_id||u.name===profile.scope_id||u.code===profile.scope_id)?.id||''));}} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium">Change role</button>{canManageAllAccounts&&<button type="button" disabled={busy||(!isSuperAdmin&&['administrator','super_administrator'].includes(profile.role))} onClick={()=>void setActive(profile,!profile.is_active)} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium disabled:opacity-40">{profile.is_active?<><UserX size={14}/> Deactivate</>:<><ShieldCheck size={14}/> Reactivate</>}</button>}</>}</div></article>)}</div>}
        </section>

        {canManage&&selectedUser&&<form onSubmit={(e)=>void setRole(e)} className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 sm:grid-cols-3"><div className="sm:col-span-3"><h2 className="font-semibold">Change account authority</h2><p className="text-xs text-slate-500">{target?.display_name||'Selected account'} · self-role changes are not permitted.</p></div><label className="space-y-1 text-sm font-medium">Role<select value={selectedRole} onChange={(e)=>setSelectedRole(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2">{canDelegateLocally?<option value="mobilizer">Mobilizer</option>:<><option value="member">Member</option><option value="mobilizer">Mobilizer</option><option value="district">District Officer</option><option value="finance">Finance Officer</option><option value="secretary">Secretary</option><option value="leadership">National Leadership</option>{isSuperAdmin&&<><option value="administrator">Administrator</option><option value="super_administrator">Super Administrator</option></>}</>}</select></label>{needsScope&&<label className="space-y-1 text-sm font-medium">Organizational scope<select required value={selectedUnit} onChange={(e)=>setSelectedUnit(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"><option value="">Choose unit</option>{scopedUnits.map((u)=><option key={u.id} value={u.id}>{u.name} · {u.unit_type}</option>)}</select></label>}<div className="flex items-end gap-2"><button disabled={busy||!selectedUser||(needsScope&&!selectedUnit)} className="rounded-lg bg-indigo-700 px-4 py-2 text-sm font-semibold text-white">Save role</button><button type="button" onClick={()=>setSelectedUser('')} className="rounded-lg border border-slate-300 px-4 py-2 text-sm">Cancel</button></div></form>}

        {canManageAllAccounts&&<section className="rounded-2xl border border-slate-200 bg-white p-5"><h2 className="font-semibold">Account deactivation reason</h2><p className="mt-1 text-xs text-slate-500">A reason is required when deactivating an account. Re-activation restores access through the assigned role.</p><input value={deactivationReason} onChange={(e)=>setDeactivationReason(e.target.value)} maxLength={500} placeholder="Reason for access change" className="mt-3 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"/></section>}

        {canManageAllAccounts&&<section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="border-b border-slate-200 px-5 py-4"><h2 className="font-semibold">Recent audit history</h2><p className="text-xs text-slate-500">Administrative and operational changes recorded by the system.</p></div>{audit.length===0?<p className="p-6 text-sm text-slate-500">No audit events are available.</p>:<div className="divide-y divide-slate-100">{audit.map((item)=><article key={item.id} className="flex flex-wrap items-center justify-between gap-2 p-3"><div><p className="text-sm font-medium">{item.action.replaceAll('.',' · ')}</p><p className="text-xs text-slate-500">{item.entity_type} · {item.entity_id}</p></div><span className="text-xs text-slate-500">{new Date(item.created_at).toLocaleString()}</span></article>)}</div>}</section>}
      </div>
    </main>
  );
};
