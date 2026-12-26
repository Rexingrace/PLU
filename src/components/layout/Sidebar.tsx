import React from 'react';
import {
  LayoutDashboard,
  Users,
  CheckCircle2,
  FileCheck2,
  MapPin,
  TrendingUp,
  FileText,
  ShieldCheck,
  Settings,
  DollarSign,
  BookOpen,
  Calendar,
  UserPlus,
  Mail,
  Bell,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import { useCommunication } from '../../context/CommunicationContext';
import { PluLogo } from '../common/PluLogo';

interface SidebarProps {
  currentView: string;
  onNavigate: (view: string) => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  onOpenRegisterModal: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentView,
  onNavigate,
  isOpenMobile,
  onCloseMobile,
  onOpenRegisterModal,
}) => {
  const { user } = useAuth();
  const { stats, offlineQueue } = useApp();
  const {
    unreadMessageCount,
    unreadNotificationCount,
    setIsMessagesModalOpen,
    setIsNotificationPanelOpen,
  } = useCommunication();

  const role = user?.role || 'Member';

  const initials = user?.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'PL';

  // Role-specific item filtering
  const isSuperAdmin = role === 'Super Admin' || role === 'Admin';
  const isSecretary = role === 'Secretary';
  const isDistrictOfficer = role === 'District Officer';
  const isFinanceOfficer = role === 'Finance Officer';
  const isOrdinaryMember = role === 'Member';

  const pendingAppsCount = stats.pendingApplications;
  const underVerificationCount = stats.underVerification;

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpenMobile && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-40 lg:hidden"
        />
      )}

      {/* Sidebar Container: Charcoal navigation */}
      <aside
        className={`fixed lg:sticky top-0 lg:top-[62px] left-0 h-screen lg:h-[calc(100vh-62px)] w-64 bg-slate-950 border-r border-slate-850 text-slate-400 flex flex-col z-50 lg:z-20 transition-transform duration-200 ease-in-out ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Mobile Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-850 lg:hidden bg-slate-950">
          <div className="flex items-center gap-2">
            <PluLogo size={32} />
            <div>
              <span className="font-bold text-xs text-white block">PLU-PPRMS</span>
              <span className="text-[10px] text-amber-400 font-semibold">GROUND CADRE</span>
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-900 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Action: Register Cadre Button */}
        <div className="p-3 border-b border-slate-850">
          <button
            type="button"
            onClick={() => {
              onOpenRegisterModal();
              if (isOpenMobile) onCloseMobile();
            }}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-slate-900 hover:bg-slate-850 text-white font-medium text-xs rounded-lg border border-slate-800 transition cursor-pointer group"
          >
            <UserPlus className="w-3.5 h-3.5 text-amber-400 group-hover:scale-105 transition" />
            <span>+ Enroll Member</span>
          </button>
        </div>

        {/* Navigation Categories */}
        <div className="flex-1 overflow-y-auto py-3 px-2 space-y-4 text-xs">
          {/* Main Operations */}
          <div className="space-y-0.5">
            <div className="px-2.5 pb-1 text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
              Overview
            </div>

            <button
              type="button"
              onClick={() => {
                onNavigate('dashboard');
                if (isOpenMobile) onCloseMobile();
              }}
              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg transition cursor-pointer text-left ${
                currentView === 'dashboard'
                  ? 'bg-slate-900 text-white font-medium border-l-2 border-amber-400'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <LayoutDashboard className="w-4 h-4 text-slate-400" />
                <span>Dashboard Overview</span>
              </div>
            </button>
          </div>

          {/* Membership */}
          <div className="space-y-0.5">
            <div className="px-2.5 pb-1 text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
              Membership
            </div>

            <button
              type="button"
              onClick={() => {
                onNavigate('members');
                if (isOpenMobile) onCloseMobile();
              }}
              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg transition cursor-pointer text-left ${
                currentView === 'members'
                  ? 'bg-slate-900 text-white font-medium border-l-2 border-amber-400'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Users className="w-4 h-4 text-slate-400" />
                <span>{isOrdinaryMember ? 'Cadre Directory' : 'Members'}</span>
              </div>
              <span className="px-1.5 py-0.2 text-[10px] font-mono text-slate-400 bg-slate-900 rounded">
                {stats.totalMembers}
              </span>
            </button>

            {/* Approval Center */}
            {(isSuperAdmin || isSecretary || isDistrictOfficer) && (
              <button
                type="button"
                onClick={() => {
                  onNavigate('approval-center');
                  if (isOpenMobile) onCloseMobile();
                }}
                className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg transition cursor-pointer text-left ${
                  currentView === 'approval-center'
                    ? 'bg-slate-900 text-white font-medium border-l-2 border-amber-400'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900/60'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-slate-400" />
                  <span>Approvals</span>
                </div>
                {pendingAppsCount > 0 && (
                  <span className="px-1.5 py-0.2 text-[10px] font-bold text-red-400 bg-red-950/60 border border-red-900/60 rounded">
                    {pendingAppsCount}
                  </span>
                )}
              </button>
            )}

            {/* Credential Verification */}
            {(isSuperAdmin || isSecretary || isDistrictOfficer) && (
              <button
                type="button"
                onClick={() => {
                  onNavigate('verification');
                  if (isOpenMobile) onCloseMobile();
                }}
                className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg transition cursor-pointer text-left ${
                  currentView === 'verification'
                    ? 'bg-slate-900 text-white font-medium border-l-2 border-amber-400'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900/60'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <FileCheck2 className="w-4 h-4 text-slate-400" />
                  <span>Verification</span>
                </div>
                {underVerificationCount > 0 && (
                  <span className="px-1.5 py-0.2 text-[10px] font-mono text-slate-400 bg-slate-900 rounded">
                    {underVerificationCount}
                  </span>
                )}
              </button>
            )}

            {/* National & Diaspora Drilldown */}
            <button
              type="button"
              onClick={() => {
                onNavigate('national-drilldown');
                if (isOpenMobile) onCloseMobile();
              }}
              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg transition cursor-pointer text-left ${
                currentView === 'national-drilldown'
                  ? 'bg-slate-900 text-white font-medium border-l-2 border-amber-400'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <MapPin className="w-4 h-4 text-slate-400" />
                <span>National & Diaspora</span>
              </div>
              <span className="text-[10px] font-mono text-slate-500">146 + 4</span>
            </button>
          </div>

          {/* Programmes & Events */}
          <div className="space-y-0.5">
            <div className="px-2.5 pb-1 text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
              Programmes
            </div>

            <button
              type="button"
              onClick={() => {
                onNavigate('programmes');
                if (isOpenMobile) onCloseMobile();
              }}
              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg transition cursor-pointer text-left ${
                currentView === 'programmes'
                  ? 'bg-slate-900 text-white font-medium border-l-2 border-amber-400'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Calendar className="w-4 h-4 text-slate-400" />
                <span>Programmes & Events</span>
              </div>
              <span className="px-1.5 py-0.2 text-[10px] font-mono text-amber-400 bg-slate-900 rounded">
                {stats.upcomingProgrammesCount} Active
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onNavigate('recruitment');
                if (isOpenMobile) onCloseMobile();
              }}
              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg transition cursor-pointer text-left ${
                currentView === 'recruitment'
                  ? 'bg-slate-900 text-white font-medium border-l-2 border-amber-400'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <TrendingUp className="w-4 h-4 text-slate-400" />
                <span>Recruitment Strategies</span>
              </div>
            </button>
          </div>

          {/* Communications */}
          <div className="space-y-0.5">
            <div className="px-2.5 pb-1 text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
              Communications
            </div>

            <button
              type="button"
              onClick={() => {
                setIsMessagesModalOpen(true);
                if (isOpenMobile) onCloseMobile();
              }}
              className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-900/60 transition cursor-pointer text-left"
            >
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-slate-400" />
                <span>Messages</span>
              </div>
              {unreadMessageCount > 0 && (
                <span className="px-1.5 py-0.2 text-[10px] font-bold text-amber-400 bg-amber-950/60 border border-amber-900/60 rounded">
                  {unreadMessageCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setIsNotificationPanelOpen(true);
                if (isOpenMobile) onCloseMobile();
              }}
              className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-900/60 transition cursor-pointer text-left"
            >
              <div className="flex items-center gap-2.5">
                <Bell className="w-4 h-4 text-slate-400" />
                <span>Notifications</span>
              </div>
              {unreadNotificationCount > 0 && (
                <span className="px-1.5 py-0.2 text-[10px] font-bold text-red-400 bg-red-950/60 border border-red-900/60 rounded">
                  {unreadNotificationCount}
                </span>
              )}
            </button>
          </div>

          {/* Governance & Documents */}
          {(isSuperAdmin || isSecretary || isFinanceOfficer) && (
            <div className="space-y-0.5">
              <div className="px-2.5 pb-1 text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                Governance
              </div>

              {(isSuperAdmin || isSecretary) && (
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('secretary-desk');
                    if (isOpenMobile) onCloseMobile();
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg transition cursor-pointer text-left ${
                    currentView === 'secretary-desk'
                      ? 'bg-slate-900 text-white font-medium border-l-2 border-amber-400'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900/60'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <BookOpen className="w-4 h-4 text-slate-400" />
                    <span>Secretary General Desk</span>
                  </div>
                </button>
              )}

              {(isSuperAdmin || isFinanceOfficer) && (
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('finance');
                    if (isOpenMobile) onCloseMobile();
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg transition cursor-pointer text-left ${
                    currentView === 'finance'
                      ? 'bg-slate-900 text-white font-medium border-l-2 border-amber-400'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900/60'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <DollarSign className="w-4 h-4 text-slate-400" />
                    <span>Finance & Dues</span>
                  </div>
                </button>
              )}
            </div>
          )}

          {/* Reports & Audit */}
          <div className="space-y-0.5">
            <div className="px-2.5 pb-1 text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
              Analytics & Audit
            </div>

            <button
              type="button"
              onClick={() => {
                onNavigate('reports');
                if (isOpenMobile) onCloseMobile();
              }}
              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg transition cursor-pointer text-left ${
                currentView === 'reports'
                  ? 'bg-slate-900 text-white font-medium border-l-2 border-amber-400'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <FileText className="w-4 h-4 text-slate-400" />
                <span>Analytics & Reports</span>
              </div>
              <span className="text-[10px] font-mono text-slate-500">10</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onNavigate('audit-ledger');
                if (isOpenMobile) onCloseMobile();
              }}
              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg transition cursor-pointer text-left ${
                currentView === 'audit-ledger'
                  ? 'bg-slate-900 text-white font-medium border-l-2 border-amber-400'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-slate-400" />
                <span>Statistical Ledger</span>
              </div>
              <span className="text-[10px] font-mono text-emerald-400 bg-slate-900 px-1 py-0.2 rounded">
                SHA-256
              </span>
            </button>
          </div>

          {/* Administration */}
          <div className="space-y-0.5">
            <div className="px-2.5 pb-1 text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
              System
            </div>

            <button
              type="button"
              onClick={() => {
                onNavigate('settings');
                if (isOpenMobile) onCloseMobile();
              }}
              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg transition cursor-pointer text-left ${
                currentView === 'settings'
                  ? 'bg-slate-900 text-white font-medium border-l-2 border-amber-400'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Settings className="w-4 h-4 text-slate-400" />
                <span>Configuration</span>
              </div>
            </button>
          </div>
        </div>

        {/* Offline Queue Indicator */}
        {offlineQueue.length > 0 && (
          <div className="p-2.5 bg-slate-900 border-t border-slate-800 mx-2 mb-2 rounded-lg text-xs">
            <div className="flex items-center justify-between">
              <span className="font-medium text-amber-400">Offline Queue</span>
              <span className="px-1.5 py-0.2 text-[10px] font-mono text-amber-300 bg-amber-950 rounded">
                {offlineQueue.length}
              </span>
            </div>
            <p className="text-[10px] text-slate-400 mt-0.5">Cached field records pending sync</p>
          </div>
        )}

        {/* User Profile Card */}
        <div
          onClick={() => {
            onNavigate('settings');
            if (isOpenMobile) onCloseMobile();
          }}
          className="p-2.5 border-t border-slate-850 bg-slate-950/70 hover:bg-slate-900 transition cursor-pointer flex items-center gap-2.5"
          title="Go to Cadre Profile Settings"
        >
          <div className="w-8 h-8 rounded-full border border-slate-700 bg-slate-800 flex items-center justify-center shrink-0 overflow-hidden text-amber-400 font-bold text-xs">
            {user?.avatarUrl ? (
              <img src={user.avatarUrl} alt={user?.name} className="w-full h-full object-cover" />
            ) : (
              <span>{initials}</span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <span className="text-xs font-bold text-slate-200 block truncate">{user?.name}</span>
            <span className="text-[10px] text-amber-400 font-mono block truncate">{user?.role}</span>
          </div>
        </div>

        {/* Bottom Cadre Badge */}
        <div className="p-3 border-t border-slate-850 bg-slate-950 text-[10px] flex items-center justify-between text-slate-500">
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <span className="font-mono">PPRMS v2.0</span>
          </div>
          <span className="text-slate-400">PLU Cadre</span>
        </div>
      </aside>
    </>
  );
};
