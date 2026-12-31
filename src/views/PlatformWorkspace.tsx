import React, { Suspense, lazy, useState } from 'react';
import {
  BarChart3, Building2, CalendarDays, ClipboardList, Landmark, MapPin,
  MessageSquare, ShieldCheck, Users, ChevronLeft, ChevronRight, LogOut,
  Menu, X, UserPlus,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ThemePreferenceControl } from '../components/common/ThemePreferenceControl';

const MembershipWorkspace = lazy(() => import('./MembershipWorkspace').then((m) => ({ default: m.MembershipWorkspace })));
const OrganizationWorkspace = lazy(() => import('./OrganizationWorkspace').then((m) => ({ default: m.OrganizationWorkspace })));
const CommunicationsWorkspace = lazy(() => import('./CommunicationsWorkspace').then((m) => ({ default: m.CommunicationsWorkspace })));
const FinanceWorkspace = lazy(() => import('./FinanceWorkspace').then((m) => ({ default: m.FinanceWorkspace })));
const DocumentsWorkspace = lazy(() => import('./DocumentsWorkspace').then((m) => ({ default: m.DocumentsWorkspace })));
const RecruitmentWorkspace = lazy(() => import('./RecruitmentWorkspace').then((m) => ({ default: m.RecruitmentWorkspace })));
const ProgrammesWorkspace = lazy(() => import('./ProgrammesWorkspace').then((m) => ({ default: m.ProgrammesWorkspace })));
const AdministrationWorkspace = lazy(() => import('./AdministrationWorkspace').then((m) => ({ default: m.AdministrationWorkspace })));
const ReportsWorkspace = lazy(() => import('./ReportsWorkspace').then((m) => ({ default: m.ReportsWorkspace })));
const LocationWorkspace = lazy(() => import('./LocationWorkspace').then((m) => ({ default: m.LocationWorkspace })));

type ModuleKey = 'membership' | 'organization' | 'communications' | 'finance' | 'documents' | 'recruitment' | 'programmes' | 'administration' | 'reports' | 'locations';

export const PlatformWorkspace: React.FC = () => {
  const { user, hasPermission, logout } = useAuth();
  const [active, setActive] = useState<ModuleKey>('membership');
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoutError, setLogoutError] = useState('');

  const items: { key: ModuleKey; label: string; icon: React.ElementType; enabled: boolean; permission?: Parameters<typeof hasPermission>[0] }[] = [
    { key: 'membership', label: 'Membership', icon: Users, enabled: import.meta.env.VITE_ENABLE_MEMBERSHIP !== 'false', permission: 'view_members' },
    { key: 'organization', label: 'Organization', icon: Building2, enabled: import.meta.env.VITE_ENABLE_ORG_MANAGEMENT !== 'false', permission: 'manage_districts' },
    { key: 'communications', label: 'Communications', icon: MessageSquare, enabled: import.meta.env.VITE_ENABLE_COMMUNICATIONS === 'true', permission: 'view_dashboard' },
    { key: 'finance', label: 'Finance', icon: Landmark, enabled: import.meta.env.VITE_ENABLE_FINANCE === 'true', permission: 'manage_finance' },
    { key: 'documents', label: 'Verification & documents', icon: ClipboardList, enabled: import.meta.env.VITE_ENABLE_DOCUMENTS === 'true', permission: 'verify_credentials' },
    { key: 'recruitment', label: 'Recruitment', icon: UserPlus, enabled: import.meta.env.VITE_ENABLE_RECRUITMENT === 'true', permission: 'manage_recruitments' },
    { key: 'programmes', label: 'Programmes', icon: CalendarDays, enabled: import.meta.env.VITE_ENABLE_PROGRAMMES === 'true', permission: 'view_dashboard' },
    { key: 'administration', label: 'Administration', icon: ShieldCheck, enabled: import.meta.env.VITE_ENABLE_ADMINISTRATION === 'true', permission: 'manage_users' },
    { key: 'reports', label: 'Reports', icon: BarChart3, enabled: import.meta.env.VITE_ENABLE_REPORTS === 'true', permission: 'view_reports' },
    { key: 'locations', label: 'Location oversight', icon: MapPin, enabled: import.meta.env.VITE_ENABLE_LOCATION_SHARING === 'true', permission: 'view_audit_logs' },
  ];
  const visibleItems = items.filter((item) => item.enabled && (!item.permission || hasPermission(item.permission)));
  const activeLabel = visibleItems.find((item) => item.key === active)?.label ?? 'Workspace';

  const selectModule = (key: ModuleKey) => {
    setActive(key);
    setMobileOpen(false);
  };
  const signOut = async () => {
    setLogoutError('');
    const result = await logout();
    if (!result.success) setLogoutError('Unable to sign out. Please try again.');
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 shadow-sm backdrop-blur sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button type="button" onClick={() => setMobileOpen(true)} aria-label="Open navigation" className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"><Menu size={20}/></button>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-950 text-white"><Building2 size={19}/></div>
          <div className="min-w-0"><p className="truncate text-sm font-bold tracking-wide text-slate-950">PLU PPRMS</p><p className="hidden text-[11px] text-slate-500 sm:block">Organizational management platform</p></div>
          <span className="hidden h-6 w-px bg-slate-200 md:block"/>
          <h1 className="hidden truncate text-sm font-semibold text-slate-700 md:block">{activeLabel}</h1>
        </div>
        <div className="flex items-center gap-3">
          <ThemePreferenceControl/>
          <div className="hidden text-right sm:block"><p className="max-w-44 truncate text-xs font-semibold text-slate-800">{user?.name}</p><p className="text-[11px] text-slate-500">{user?.role}</p></div>
          <button type="button" onClick={() => void signOut()} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"><LogOut size={15}/><span className="hidden sm:inline">Sign out</span></button>
        </div>
      </header>

      {mobileOpen && <button type="button" aria-label="Close navigation overlay" onClick={() => setMobileOpen(false)} className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden"/>}
      <div className="flex min-h-[calc(100vh-4rem)]">
        <aside className={`fixed bottom-0 left-0 top-16 z-50 flex flex-col border-r border-slate-800 bg-slate-950 text-slate-300 transition-all duration-200 lg:sticky lg:top-16 lg:z-10 lg:h-[calc(100vh-4rem)] ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'} ${collapsed ? 'w-[76px]' : 'w-[264px]'}`}>
          <div className="flex items-center justify-between border-b border-white/10 px-3 py-3">
            {!collapsed && <div><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">Main navigation</p><p className="mt-1 text-xs text-slate-400">Choose a workspace</p></div>}
            <button type="button" onClick={() => setCollapsed((v) => !v)} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} className="hidden rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white lg:block">{collapsed ? <ChevronRight size={17}/> : <ChevronLeft size={17}/>}</button>
            <button type="button" onClick={() => setMobileOpen(false)} aria-label="Close navigation" className="rounded-lg p-2 text-slate-400 hover:bg-white/10 lg:hidden"><X size={17}/></button>
          </div>
          <nav aria-label="Platform modules" className="flex-1 space-y-1 overflow-y-auto p-2">
            {!collapsed && <p className="px-3 pb-2 pt-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">Modules</p>}
            {visibleItems.map((item) => {
              const Icon = item.icon;
              const selected = active === item.key;
              return <button key={item.key} type="button" title={collapsed ? item.label : undefined} aria-current={selected ? 'page' : undefined} onClick={() => selectModule(item.key)} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm transition ${selected ? 'bg-blue-600 font-semibold text-white shadow-lg shadow-blue-950/30' : 'text-slate-400 hover:bg-white/10 hover:text-white'} `}>
                <Icon size={18} className="shrink-0"/>
                {!collapsed && <span className="truncate">{item.label}</span>}
                {!collapsed && selected && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-white"/>}
              </button>;
            })}
          </nav>
          <div className="border-t border-white/10 p-3">
            {!collapsed ? <><p className="truncate text-xs font-semibold text-white">{user?.name}</p><p className="mt-1 truncate text-[11px] text-slate-500">{user?.role}</p><p className="mt-3 text-[10px] text-slate-600">PLU PPRMS · Secure workspace</p></> : <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">{(user?.name || 'PL').split(' ').map((x) => x[0]).slice(0,2).join('').toUpperCase()}</div>}
          </div>
        </aside>

        <main className="min-w-0 flex-1 overflow-x-hidden px-3 py-5 sm:px-5 lg:px-8">
          {logoutError && <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{logoutError}</p>}
          <Suspense fallback={<div role="status" className="flex min-h-[60vh] items-center justify-center text-sm text-slate-500">Loading workspace…</div>}>
            {active === 'membership' ? <MembershipWorkspace/> :
              active === 'organization' ? <OrganizationWorkspace/> :
              active === 'communications' ? <CommunicationsWorkspace/> :
              active === 'finance' ? <FinanceWorkspace/> :
              active === 'documents' ? <DocumentsWorkspace/> :
              active === 'recruitment' ? <RecruitmentWorkspace/> :
              active === 'programmes' ? <ProgrammesWorkspace/> :
              active === 'administration' ? <AdministrationWorkspace/> :
              active === 'reports' ? <ReportsWorkspace/> :
              active === 'locations' ? <LocationWorkspace/> : <MembershipWorkspace/>}
          </Suspense>
        </main>
      </div>
    </div>
  );
};
