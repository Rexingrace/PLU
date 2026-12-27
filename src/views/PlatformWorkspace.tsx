import React, { Suspense, lazy, useState } from 'react';
import { BarChart3, Building2, CalendarDays, ClipboardList, Landmark, MapPin, MessageSquare, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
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
import { ThemePreferenceControl } from '../components/common/ThemePreferenceControl';

type ModuleKey = 'membership' | 'organization' | 'communications' | 'finance' | 'documents' | 'recruitment' | 'programmes' | 'administration' | 'reports' | 'locations';

export const PlatformWorkspace: React.FC = () => {
  const { user, hasPermission } = useAuth();
  const [active, setActive] = useState<ModuleKey>('membership');
  const communicationsEnabled = import.meta.env.VITE_ENABLE_COMMUNICATIONS === 'true';
  const financeEnabled = import.meta.env.VITE_ENABLE_FINANCE === 'true';
  const documentsEnabled = import.meta.env.VITE_ENABLE_DOCUMENTS === 'true';
  const recruitmentEnabled = import.meta.env.VITE_ENABLE_RECRUITMENT === 'true';
  const programmesEnabled = import.meta.env.VITE_ENABLE_PROGRAMMES === 'true';
  const administrationEnabled = import.meta.env.VITE_ENABLE_ADMINISTRATION === 'true' && ['Admin','Super Admin','District Officer'].includes(user?.role ?? '');
  const reportsEnabled = import.meta.env.VITE_ENABLE_REPORTS === 'true' && hasPermission('view_reports');
  const locationsEnabled = import.meta.env.VITE_ENABLE_LOCATION_SHARING === 'true';

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 shadow-sm backdrop-blur">
        <div className="mx-auto flex max-w-[1600px] flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white"><Building2 size={21} /></div>
            <div><p className="text-sm font-bold tracking-wide text-slate-900">PLU PPRMS</p><p className="text-xs text-slate-500">Organizational management platform</p></div>
          </div>
          <div className="flex items-center gap-2 overflow-x-auto">
            <button type="button" onClick={() => setActive('membership')} className={active === 'membership' ? 'whitespace-nowrap rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white' : 'whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100'}>
              <ClipboardList className="mr-1 inline" size={15} /> Membership
            </button>
            <button type="button" onClick={() => setActive('organization')} className={active === 'organization' ? 'whitespace-nowrap rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white' : 'whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100'}>
              <Building2 className="mr-1 inline" size={15} /> Organization
            </button>
            {communicationsEnabled ? <button type="button" onClick={() => setActive('communications')} className={active === 'communications' ? 'border-b-2 border-indigo-700 px-3 py-3 text-sm font-semibold text-indigo-800' : 'px-3 py-3 text-sm text-slate-600'}><MessageSquare className="mr-1 inline" size={15} /> Communications</button> : null}
            {financeEnabled && <button type="button" onClick={() => setActive('finance')} className={active === 'finance' ? 'whitespace-nowrap rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white' : 'whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100'}><Landmark className="mr-1 inline" size={15}/> Finance</button>}
            {documentsEnabled && <button type="button" onClick={() => setActive('documents')} className={active === 'documents' ? 'whitespace-nowrap rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white' : 'whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100'}><ClipboardList className="mr-1 inline" size={15}/> Documents</button>}
            {recruitmentEnabled && <button type="button" onClick={() => setActive('recruitment')} className={active === 'recruitment' ? 'whitespace-nowrap rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white' : 'whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100'}><ClipboardList className="mr-1 inline" size={15}/> Recruitment</button>}
            {programmesEnabled && <button type="button" onClick={() => setActive('programmes')} className={active === 'programmes' ? 'whitespace-nowrap rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white' : 'whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100'}><CalendarDays className="mr-1 inline" size={15}/> Programmes</button>}
            {administrationEnabled && <button type="button" onClick={() => setActive('administration')} className={active === 'administration' ? 'whitespace-nowrap rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white' : 'whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100'}><ShieldCheck className="mr-1 inline" size={15}/> Administration</button>}
            {locationsEnabled && <button type="button" onClick={() => setActive('locations')} className={active === 'locations' ? 'whitespace-nowrap rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white' : 'whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100'}><MapPin className="mr-1 inline" size={15}/> Locations</button>}
            {reportsEnabled && <button type="button" onClick={() => setActive('reports')} className={active === 'reports' ? 'whitespace-nowrap rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white' : 'whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100'}><BarChart3 className="mr-1 inline" size={15}/> Reports</button>}
          </div>
          <div className="hidden text-right lg:block"><p className="text-sm font-semibold text-slate-800">{user?.name}</p><p className="text-xs text-slate-500">{user?.role}</p></div>
        </div>
      </header>
      <Suspense fallback={<main className="flex min-h-[60vh] items-center justify-center bg-slate-50 text-sm text-slate-600">Loading workspace…</main>}>
        {active === 'membership' ? <MembershipWorkspace /> : active === 'organization' ? <OrganizationWorkspace /> : active === 'communications' && communicationsEnabled ? <CommunicationsWorkspace /> : active === 'finance' && financeEnabled ? <FinanceWorkspace /> : active === 'documents' && documentsEnabled ? <DocumentsWorkspace /> : active === 'recruitment' && recruitmentEnabled ? <RecruitmentWorkspace /> : active === 'programmes' && programmesEnabled ? <ProgrammesWorkspace /> : active === 'administration' && administrationEnabled ? <AdministrationWorkspace /> : active === 'reports' && reportsEnabled ? <ReportsWorkspace /> : active === 'locations' && locationsEnabled ? <LocationWorkspace /> : <MembershipWorkspace />}
      </Suspense>
    </div>
  );
};
