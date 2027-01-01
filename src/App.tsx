import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CommunicationProvider } from './context/CommunicationContext';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/layout/Navbar';
import { Sidebar } from './components/layout/Sidebar';
import { NotificationPanel } from './components/communication/NotificationPanel';
import { MessagesModal } from './components/communication/MessagesModal';
import { GlobalSearchModal } from './components/common/GlobalSearchModal';
import { RegistrationModal } from './components/modals/RegistrationModal';
import { MemberDetailModal } from './components/modals/MemberDetailModal';
import { ProgrammeDetailModal } from './components/modals/ProgrammeDetailModal';
import { ProgrammeEvent } from './types';

// Views
import { LoginView } from './views/LoginView';
import { DashboardView } from './views/DashboardView';
import { MembersView } from './views/MembersView';
import { ProgrammesView } from './views/ProgrammesView';
import { ApprovalCenterView } from './views/ApprovalCenterView';
import { VerificationCenterView } from './views/VerificationCenterView';
import { NationalDrilldownView } from './views/NationalDrilldownView';
import { RecruitmentView } from './views/RecruitmentView';
import { SecretaryDashboardView } from './views/SecretaryDashboardView';
import { FinanceView } from './views/FinanceView';
import { ReportsView } from './views/ReportsView';
import { AuditLedgerView } from './views/AuditLedgerView';
import { SettingsView } from './views/SettingsView';
import { PublicWebsiteView } from './views/PublicWebsiteView';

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
    !import.meta.env.DEV || import.meta.env.VITE_AUTH_MODE === 'api';

  // Render the public PLU website immediately. Session restoration continues in
  // AuthProvider; no protected content is rendered until it has been verified.
  if (isAuthLoading) {
    if (showLoginView) {
      return (
        <div className="min-h-screen bg-[#071426] text-white">
          <LoginView onBackToPublic={() => setShowLoginView(false)} />
          <div role="status" aria-live="polite" className="fixed bottom-0 inset-x-0 z-50 flex items-center justify-center gap-2 border-t border-[#263B58] bg-[#0B1729]/95 px-4 py-3 text-xs text-slate-300">
            <span className="h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
            Verifying your secure PLU session…
          </div>
        </div>
      );
    }
    return (
      <>
        <PublicWebsiteView
          onOpenLogin={() => setShowLoginView(true)}
          onEnterPortal={() => setShowLoginView(true)}
          isAuthenticated={false}
        />
        <div role="status" aria-live="polite" className="fixed bottom-3 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border border-[#263B58] bg-[#0B1729]/95 px-4 py-2 text-xs text-slate-200 shadow-xl">
          <span className="h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
          Preparing secure member access…
        </div>
      </>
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
      if (!result.success) setAuthServiceMessage(result.error || 'Unable to sign out.');
    };

    return (
      <main className="min-h-screen plu-app-surface flex items-center justify-center p-6">
        <section className="max-w-xl rounded-2xl border border-amber-300 bg-white p-8 shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">PLU PPRMS foundation is running</h1>
          <p className="mt-3 text-sm leading-6 text-slate-700">
            Server-managed authentication is connected. Membership, finance, communications,
            verification, and other operational modules are not yet connected to server APIs.
            Do not enter real organizational records in this build.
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
    <div className="min-h-screen plu-app-surface text-slate-900 flex flex-col font-sans">
      {/* Top Navigation Bar */}
      <Navbar
        onToggleSidebar={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
        onOpenSearch={() => setIsSearchOpen(true)}
        onNavigate={(view) => setCurrentView(view)}
      />

      {/* Main Body Layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        <Sidebar
          currentView={currentView}
          onNavigate={(view) => setCurrentView(view)}
          isOpenMobile={isMobileSidebarOpen}
          onCloseMobile={() => setIsMobileSidebarOpen(false)}
          onOpenRegisterModal={() => setIsRegisterModalOpen(true)}
        />

        {/* Dynamic Content View Area */}
        <main
          className={`flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 plu-app-surface text-slate-900 ${
            inspectedMember ? 'print:hidden' : ''
          }`}
        >
          <div className="max-w-7xl mx-auto">
            {currentView === 'dashboard' && (
              <DashboardView
                onNavigate={(v) => setCurrentView(v)}
                onOpenRegisterModal={() => setIsRegisterModalOpen(true)}
                onSelectMember={(id) => setInspectedMemberId(id)}
                onSelectApplication={(appId) => {
                  const foundApp = applications.find((a) => a.id === appId);
                  if (foundApp) {
                    setInspectedMemberId(foundApp.memberId);
                  }
                }}
                onSelectProgramme={(prog) => setSelectedProgramme(prog)}
              />
            )}

            {currentView === 'members' && (
              <MembersView
                onSelectMember={(id) => setInspectedMemberId(id)}
                onOpenRegisterModal={() => setIsRegisterModalOpen(true)}
              />
            )}

            {currentView === 'programmes' && (
              <ProgrammesView
                onSelectProgramme={(prog) => setSelectedProgramme(prog)}
              />
            )}

            {currentView === 'approval-center' && (
              <ApprovalCenterView
                onSelectMember={(id) => setInspectedMemberId(id)}
              />
            )}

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

      {/* Synchronized Overlays & Modals */}
      <NotificationPanel
        onNavigateToApplication={(appId) => {
          setCurrentView('approval-center');
        }}
      />

      <MessagesModal />

      <GlobalSearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onSelectMember={(id) => setInspectedMemberId(id)}
        onSelectApplication={(appId) => {
          setCurrentView('approval-center');
        }}
        onNavigate={(v) => setCurrentView(v)}
        onSelectProgramme={(prog) => setSelectedProgramme(prog)}
      />

      <RegistrationModal
        isOpen={isRegisterModalOpen}
        onClose={() => setIsRegisterModalOpen(false)}
        onSuccess={(appId) => {
          // Modal handles success screen
        }}
      />

      <MemberDetailModal
        member={inspectedMember}
        isOpen={!!inspectedMember}
        onClose={() => setInspectedMemberId(null)}
        onSelectProgramme={(prog) => setSelectedProgramme(prog)}
      />

      <ProgrammeDetailModal
        programme={selectedProgramme}
        isOpen={!!selectedProgramme}
        onClose={() => setSelectedProgramme(null)}
        onSelectMember={(memberId) => {
          setSelectedProgramme(null);
          setInspectedMemberId(memberId);
        }}
      />
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <CommunicationProvider>
        <AppProvider>
          <MainLayout />
        </AppProvider>
      </CommunicationProvider>
    </AuthProvider>
  );
}
