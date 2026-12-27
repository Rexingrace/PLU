import React, { useState } from 'react';
import { Building2, ClipboardList, FileCheck2, Landmark, MessageSquare, PieChart, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { MembershipWorkspace } from './MembershipWorkspace';
import { OrganizationWorkspace } from './OrganizationWorkspace';
import { CommunicationsWorkspace } from './CommunicationsWorkspace';

type ModuleKey = 'membership' | 'organization' | 'communications';

const upcoming = [
  { title: 'Communications', description: 'Messages, internal memos and delivery tracking.', icon: MessageSquare },
  { title: 'Finance', description: 'Accounts, receipts, approvals and audited ledger.', icon: Landmark },
  { title: 'Verification & documents', description: 'Private document intake, review and credential checks.', icon: FileCheck2 },
  { title: 'Reports & oversight', description: 'Scoped dashboards, exports and audit trails.', icon: PieChart },
  { title: 'Administration', description: 'User roles, delegated scopes and system controls.', icon: ShieldCheck },
];

export const PlatformWorkspace: React.FC = () => {
  const { user } = useAuth();
  const [active, setActive] = useState<ModuleKey>('membership');
  const communicationsEnabled = import.meta.env.VITE_ENABLE_COMMUNICATIONS === 'true';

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
            {upcoming.filter((item) => communicationsEnabled || item.title !== 'Communications').map((item) => <span key={item.title} title="This module is not enabled yet" className="hidden whitespace-nowrap rounded-lg border border-dashed border-slate-200 px-3 py-2 text-xs text-slate-400 xl:inline-flex xl:items-center xl:gap-1"><item.icon size={14} /> {item.title} · queued</span>)}
          </div>
          <div className="hidden text-right lg:block"><p className="text-sm font-semibold text-slate-800">{user?.name}</p><p className="text-xs text-slate-500">{user?.role}</p></div>
        </div>
      </header>
      {active === 'membership' ? <MembershipWorkspace /> : active === 'organization' ? <OrganizationWorkspace /> : communicationsEnabled ? <CommunicationsWorkspace /> : <MembershipWorkspace />}
      <footer className="border-t border-slate-200 bg-white px-4 py-4 text-center text-xs text-slate-500">
        PLU PPRMS · Modules are enabled only after server-side validation and security acceptance.
      </footer>
    </div>
  );
};
