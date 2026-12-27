import React, { Suspense, lazy, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CommunicationProvider } from './context/CommunicationContext';
import { AppProvider, useApp } from './context/AppContext';
import type { ProgrammeEvent } from './types';
import { isCloudflarePreview, isSupabaseAuthConfigured } from './lib/supabase';

const Navbar = lazy(() => import('./components/layout/Navbar').then((m) => ({ default: m.Navbar })));
const Sidebar = lazy(() => import('./components/layout/Sidebar').then((m) => ({ default: m.Sidebar })));
const NotificationPanel = lazy(() => import('./components/communication/NotificationPanel').then((m) => ({ default: m.NotificationPanel })));
const MessagesModal = lazy(() => import('./components/communication/MessagesModal').then((m) => ({ default: m.MessagesModal })));
const GlobalSearchModal = lazy(() => import('./components/common/GlobalSearchModal').then((m) => ({ default: m.GlobalSearchModal })));
const RegistrationModal = lazy(() => import('./components/modals/RegistrationModal').then((m) => ({ default: m.RegistrationModal })));
const MemberDetailModal = lazy(() => import('./components/modals/MemberDetailModal').then((m) => ({ default: m.MemberDetailModal })));
const ProgrammeDetailModal = lazy(() => import('./components/modals/ProgrammeDetailModal').then((m) => ({ default: m.ProgrammeDetailModal })));
const LoginView = lazy(() => import('./views/LoginView').then((m) => ({ default: m.LoginView })));
const DashboardView = lazy(() => import('./views/DashboardView').then((m) => ({ default: m.DashboardView })));
const MembersView = lazy(() => import('./views/MembersView').then((m) => ({ default: m.MembersView })));
const ProgrammesView = lazy(() => import('./views/ProgrammesView').then((m) => ({ default: m.ProgrammesView })));
const ApprovalCenterView = lazy(() => import('./views/ApprovalCenterView').then((m) => ({ default: m.ApprovalCenterView })));
const VerificationCenterView = lazy(() => import('./views/VerificationCenterView').then((m) => ({ default: m.VerificationCenterView })));
const NationalDrilldownView = lazy(() => import('./views/NationalDrilldownView').then((m) => ({ default: m.NationalDrilldownView })));
const RecruitmentView = lazy(() => import('./views/RecruitmentView').then((m) => ({ default: m.RecruitmentView })));
const SecretaryDashboardView = lazy(() => import('./views/SecretaryDashboardView').then((m) => ({ default: m.SecretaryDashboardView })));
const FinanceView = lazy(() => import('./views/FinanceView').then((m) => ({ default: m.FinanceView })));
const ReportsView = lazy(() => import('./views/ReportsView').then((m) => ({ default: m.ReportsView })));
const AuditLedgerView = lazy(() => import('./views/AuditLedgerView').then((m) => ({ default: m.AuditLedgerView })));
const SettingsView = lazy(() => import('./views/SettingsView').then((m) => ({ default: m.SettingsView })));
const PublicWebsiteView = lazy(() => import('./views/PublicWebsiteView').then((m) => ({ default: m.PublicWebsiteView })));
const PlatformWorkspace = lazy(() => import('./views/PlatformWorkspace').then((m) => ({ default: m.PlatformWorkspace })));


const MainLayout: React.FC = () => {
  const { isAuthenticated, isAuthLoading, logout, user } = useAuth();
  const { members, applications } = useApp();


  const [currentView, setCurrentView] = useState<string>('dashboard');
  const [showLoginView, setShowLoginView] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.location.hash.includes('type=recovery')
  );
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState<boolean>(false);
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState<boolean>(false);
  const [inspectedMemberId, setInspectedMemberId] = useState<string | null>(null);
  const [selectedProgramme, setSelectedProgramme] = useState<ProgrammeEvent | null>(null);
  const [authServiceMessage, setAuthServiceMessage] = useState('');

  const isBackendAuthEnabled =
    import.meta.env.VITE_AUTH_MODE === 'api' ||
    !isSupabaseAuthConfigured;

  if (isCloudflarePreview) {
    return (
      <main className="min-h-screen bg-slate-950 px-5 py-16 text-white">
        <section className="mx-auto max-w-3xl rounded-3xl border border-white/10 bg-white/5 p-8 shadow-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-cyan-300">PLU PPRMS · Preview build</p>
          <h1 className="mt-3 text-3xl font-bold">Platform preview</h1>
          <p className="mt-4 leading-7 text-slate-300">This preview is intentionally disconnected from the live PLU database and authentication service. It is safe for reviewing the build, but operational actions and real member records are unavailable here.</p>
          <div className="mt-7 grid gap-3 sm:grid-cols-2">
            {['Membership and identity','Organizational structure','Communications and memos','Finance and approvals','Verification and documents','Reports and administration'].map((item) => <div key={item} className="rounded-xl border border-white/10 bg-black/20 p-4 text-sm">{item}</div>)}
          </div>
          <p className="mt-7 text-xs text-slate-400">Preview data isolation is enforced in the client. Production access remains at <a className="underline" href="https://plu.pprms.workers.dev">plu.pprms.workers.dev</a>.</p>
        </section>
      </main>
    );
  }


  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center">
        <p role="status" className="text-sm text-slate-300">Preparing your workspace...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    if (showLoginView) {
      return <LoginView onBackToPublic={() => setShowLoginView(false)} />;
    }
    return (
      <PublicWebsiteView
        onOpenLogin={() => setShowLoginView(true)}
        onEnterPortal={() => setShowLoginView(true)}
        isAuthenticated={false}
      />
    );
  }

  if (isBackendAuthEnabled) {
    const handleSignOut = async () => {
      const result = await logout();
      if (!result.success) setAuthServiceMessage('Unable to sign out. Please try again.');
    };

    return (
      <main className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <section className="max-w-xl rounded-2xl border border-amber-300 bg-white p-8 shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">PLU PPRMS foundation is running</h1>
          <p className="mt-3 text-sm leading-6 text-slate-700">
            Your organizational workspace is temporarily unavailable. Please contact your PLU administrator.
          </p>
          {authServiceMessage && (
            <p role="alert" className="mt-3 text-sm text-red-700">{authServiceMessage}</p>
          )}
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="mt-6 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700"
          >
            Sign out
          </button>
        </section>
      </main>
    );
  }

  // Production Supabase deployments expose only the membership module until
  // the remaining operational modules have their own server-backed releases.
  if (!import.meta.env.DEV) {
    return <PlatformWorkspace />;
  }

  // When logged-in user requests to view the public site
  if (currentView === 'public') {
    return (
      <PublicWebsiteView
        onOpenLogin={() => {}}
        onEnterPortal={() => setCurrentView('dashboard')}
        isAuthenticated={true}
        userName={user?.name}
        userRole={user?.role}
      />
    );
  }

  const inspectedMember = inspectedMemberId
    ? members.find((m) => m.id === inspectedMemberId) || null
    : null;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans">
      <Navbar
        onToggleSidebar={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
        onOpenSearch={() => setIsSearchOpen(true)}
        onNavigate={(view) => setCurrentView(view)}
      />
      <div className="flex-1 flex overflow-hidden">
        <Sidebar
          currentView={currentView}
          onNavigate={(view) => setCurrentView(view)}
          isOpenMobile={isMobileSidebarOpen}
          onCloseMobile={() => setIsMobileSidebarOpen(false)}
          onOpenRegisterModal={() => setIsRegisterModalOpen(true)}
        />
        <main className={`flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 bg-slate-50 text-slate-900 ${inspectedMember ? 'print:hidden' : ''}`}>
          <div className="max-w-7xl mx-auto">
            {currentView === 'dashboard' && (
              <DashboardView
                onNavigate={(v) => setCurrentView(v)}
                onOpenRegisterModal={() => setIsRegisterModalOpen(true)}
                onSelectMember={(id) => setInspectedMemberId(id)}
                onSelectApplication={(appId) => {
                  const foundApp = applications.find((a) => a.id === appId);
                  if (foundApp) setInspectedMemberId(foundApp.memberId);
                }}
                onSelectProgramme={(prog) => setSelectedProgramme(prog)}
              />
            )}
            {currentView === 'members' && <MembersView onSelectMember={setInspectedMemberId} onOpenRegisterModal={() => setIsRegisterModalOpen(true)} />}
            {currentView === 'programmes' && <ProgrammesView onSelectProgramme={setSelectedProgramme} />}
            {currentView === 'approval-center' && <ApprovalCenterView onSelectMember={setInspectedMemberId} />}
            {currentView === 'verification' && <VerificationCenterView />}
            {currentView === 'national-drilldown' && <NationalDrilldownView />}
            {currentView === 'recruitment' && <RecruitmentView />}
            {currentView === 'secretary-desk' && <SecretaryDashboardView />}
            {currentView === 'finance' && <FinanceView />}
            {currentView === 'reports' && <ReportsView />}
            {currentView === 'audit-ledger' && <AuditLedgerView />}
            {currentView === 'settings' && <SettingsView />}
          </div>
        </main>
      </div>
      <NotificationPanel onNavigateToApplication={() => setCurrentView('approval-center')} />
      <MessagesModal />
      <GlobalSearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onSelectMember={setInspectedMemberId}
        onSelectApplication={() => setCurrentView('approval-center')}
        onNavigate={setCurrentView}
        onSelectProgramme={setSelectedProgramme}
      />
      <RegistrationModal isOpen={isRegisterModalOpen} onClose={() => setIsRegisterModalOpen(false)} />
      <MemberDetailModal
        member={inspectedMember}
        isOpen={!!inspectedMember}
        onClose={() => setInspectedMemberId(null)}
        onSelectProgramme={setSelectedProgramme}
      />
      <ProgrammeDetailModal
        programme={selectedProgramme}
        isOpen={!!selectedProgramme}
        onClose={() => setSelectedProgramme(null)}
        onSelectMember={(memberId) => { setSelectedProgramme(null); setInspectedMemberId(memberId); }}
      />
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <CommunicationProvider>
        <AppProvider>
          <Suspense fallback={<main className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600">Loading PLU PPRMS…</main>}>
            <MainLayout />
          </Suspense>
        </AppProvider>
      </CommunicationProvider>
    </AuthProvider>
  );
}
