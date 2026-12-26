import React, { useState } from 'react';
import {
  Users,
  UserCheck,
  Clock,
  FileCheck2,
  TrendingUp,
  MapPin,
  CheckCircle,
  AlertCircle,
  ChevronRight,
  ArrowUpRight,
  Calendar,
  Filter,
  Award,
  Sparkles,
  ShieldCheck,
  Shield,
  Layers,
  CalendarDays,
  FileText,
  Mail,
  Bell,
  Briefcase,
  Plus,
  BookOpen,
  ArrowRight,
  Building,
  CheckCircle2,
  AlertTriangle,
  UserPlus,
  ExternalLink,
  Target,
  Search,
  Flag,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { useCommunication } from '../context/CommunicationContext';
import { ProgrammeEvent } from '../types';

interface DashboardViewProps {
  onNavigate: (view: string) => void;
  onOpenRegisterModal: () => void;
  onSelectMember: (memberId: string) => void;
  onSelectApplication: (appId: string) => void;
  onSelectProgramme: (programme: ProgrammeEvent) => void;
  onOpenCreateProgramme?: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  onNavigate,
  onOpenRegisterModal,
  onSelectMember,
  onSelectApplication,
  onSelectProgramme,
  onOpenCreateProgramme,
}) => {
  const { stats, members, applications, auditLogs, programmes, registerForProgramme } = useApp();
  const { user, hasPermission } = useAuth();
  const {
    unreadMessageCount,
    unreadNotificationCount,
    setIsMessagesModalOpen,
    setIsNotificationPanelOpen,
  } = useCommunication();

  const [registeredNotice, setRegisteredNotice] = useState<string | null>(null);

  // Calendar filter state
  const [calendarFilter, setCalendarFilter] = useState<
    | 'all'
    | 'today'
    | 'this-week'
    | 'upcoming'
    | 'meetings'
    | 'campaigns'
    | 'training'
    | 'conferences'
    | 'community'
    | 'deadlines'
  >('all');

  // Split programmes into Recent (completed) and Upcoming (scheduled)
  const recentProgrammes = programmes.filter((p) => p.status === 'Completed').slice(0, 3);
  const upcomingProgrammes = programmes.filter((p) => p.status === 'Upcoming').slice(0, 4);

  const handleQuickRegister = async (e: React.MouseEvent, prog: ProgrammeEvent) => {
    e.stopPropagation();
    await registerForProgramme(prog.id);
    setRegisteredNotice(`Registration accredited: ${prog.title}`);
    setTimeout(() => setRegisteredNotice(null), 3500);
  };

  const todayStr = '2026-10-02';
  const weekStartStr = '2026-10-02';
  const weekEndStr = '2026-10-08';

  const filteredCalendarProgrammes = programmes.filter((p) => {
    if (calendarFilter === 'today') {
      return p.date === todayStr;
    }
    if (calendarFilter === 'this-week') {
      return p.date >= weekStartStr && p.date <= weekEndStr;
    }
    if (calendarFilter === 'upcoming') {
      return p.status === 'Upcoming';
    }
    if (calendarFilter === 'meetings') {
      return p.category === 'Meeting' || p.category === 'Secretariat Caucus';
    }
    if (calendarFilter === 'campaigns') {
      return p.category === 'Campaign' || p.category === 'Youth Mobilization';
    }
    if (calendarFilter === 'training') {
      return p.category === 'Training' || p.category === 'Cadre Training';
    }
    if (calendarFilter === 'conferences') {
      return (
        p.category === 'Conference' ||
        p.category === 'National Conference' ||
        p.category === 'Diaspora Symposium'
      );
    }
    if (calendarFilter === 'community') {
      return p.category === 'Community Activity' || p.category === 'Community Meeting';
    }
    if (calendarFilter === 'deadlines') {
      return p.category === 'Deadline';
    }
    return true;
  });

  // Permissions
  const canAddMember = hasPermission('register_members');
  const canCreateProgramme =
    hasPermission('manage_strategies') ||
    user?.role === 'Super Admin' ||
    user?.role === 'Admin' ||
    user?.role === 'Secretary';
  const canUploadDoc =
    hasPermission('export_data') ||
    user?.role === 'Super Admin' ||
    user?.role === 'Admin' ||
    user?.role === 'Secretary';
  const canViewReports = hasPermission('view_reports');
  const canReviewApprovals = hasPermission('approve_members');

  return (
    <div className="space-y-6">
      {/* 1. Header / Greeting Banner: Clean Enterprise Canvas */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              System Operational
            </span>
            <span className="text-slate-300">&bull;</span>
            <span className="text-xs text-slate-500">Friday, 02 October 2026</span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">
            Good morning, {user?.name?.split(' ')[0] || 'Officer'}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Here&apos;s an executive overview of cadre recruitment, activities, and operational status across 146 districts.
          </p>
        </div>

        {/* Executive Action Trigger */}
        <div className="flex items-center gap-2.5">
          {canAddMember && (
            <button
              type="button"
              onClick={onOpenRegisterModal}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium rounded-lg shadow-xs transition cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5 text-amber-400" />
              <span>+ Enroll Member</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onNavigate('programmes')}
            className="flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium rounded-lg border border-slate-200 transition cursor-pointer"
          >
            <Calendar className="w-3.5 h-3.5 text-slate-500" />
            <span>Calendar</span>
          </button>
        </div>
      </div>

      {registeredNotice && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-medium flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{registeredNotice}</span>
        </div>
      )}

      {/* 2. Recent & Upcoming Events / Programmes: Refined White Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: RECENT PROGRAMMES */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Recent Programmes
                </h3>
                <span className="text-[11px] text-slate-500">Concluded mobilization activities</span>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('programmes')}
                className="text-xs font-medium text-slate-600 hover:text-slate-900 flex items-center gap-1 transition cursor-pointer"
              >
                <span>View all</span>
                <span aria-hidden="true">&rarr;</span>
              </button>
            </div>

            <div className="divide-y divide-slate-100 mt-1">
              {recentProgrammes.map((prog) => (
                <div
                  key={prog.id}
                  onClick={() => onSelectProgramme(prog)}
                  className="py-3 px-1 hover:bg-slate-50 rounded-lg transition cursor-pointer group flex flex-col gap-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      <h4 className="text-xs font-semibold text-slate-900 group-hover:text-amber-600 transition">
                        {prog.title}
                      </h4>
                    </div>
                    <span className="text-[11px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-medium">
                      Completed
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-500 pl-3.5">
                    {prog.date} &bull; {prog.venue}, {prog.district}
                  </p>

                  <div className="flex items-center justify-between pl-3.5 pt-1 text-[11px]">
                    <span className="text-slate-600">
                      Attendance: <strong className="text-slate-900">{prog.actualAttendance} Cadres</strong>
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectProgramme(prog);
                      }}
                      className="px-2.5 py-1 text-[11px] font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition cursor-pointer"
                    >
                      View programme
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span>Official reports and signed communique filed</span>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="text-slate-700 hover:text-slate-900 font-medium cursor-pointer"
            >
              Related reports &rarr;
            </button>
          </div>
        </div>

        {/* Right: UPCOMING PROGRAMMES */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Upcoming Programmes
                </h3>
                <span className="text-[11px] text-slate-500">Scheduled institutional calendar</span>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('programmes')}
                className="text-xs font-medium text-slate-600 hover:text-slate-900 flex items-center gap-1 transition cursor-pointer"
              >
                <span>Institutional Calendar</span>
                <span aria-hidden="true">&rarr;</span>
              </button>
            </div>

            <div className="divide-y divide-slate-100 mt-1">
              {upcomingProgrammes.map((prog) => {
                const parts = prog.date.split('-');
                const day = parts[2] || '05';
                const month = 'OCT';

                return (
                  <div
                    key={prog.id}
                    onClick={() => onSelectProgramme(prog)}
                    className="py-3 px-1 hover:bg-slate-50 rounded-lg transition cursor-pointer flex items-center justify-between gap-3 text-xs group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {/* Quiet date box */}
                      <div className="w-11 h-11 rounded-lg bg-slate-50 border border-slate-200 text-center flex flex-col items-center justify-center shrink-0">
                        <span className="text-xs font-bold text-slate-900 leading-none">{day}</span>
                        <span className="text-[9px] font-bold text-slate-500 uppercase mt-0.5">
                          {month}
                        </span>
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                          <span className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">
                            {prog.category}
                          </span>
                        </div>
                        <h4 className="font-semibold text-slate-900 group-hover:text-amber-600 transition truncate text-xs">
                          {prog.title}
                        </h4>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">
                          {prog.venue} &bull; {prog.time}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectProgramme(prog);
                        }}
                        className="px-2.5 py-1 text-[11px] font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition cursor-pointer"
                      >
                        View
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleQuickRegister(e, prog)}
                        className="px-2.5 py-1 text-[11px] font-medium text-slate-900 bg-amber-400 hover:bg-amber-300 rounded-md transition cursor-pointer"
                      >
                        Participate
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span>National Secretariat Calendar</span>
            <span className="font-mono text-slate-700 font-semibold">{programmes.length} Active Records</span>
          </div>
        </div>
      </div>

      {/* 3. Dashboard Statistics: 12 White Cards with Restrained Accents */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            System Statistics & Module Gateways
          </h3>
          <span className="text-[11px] text-slate-400">Click card to open module</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {/* Card 1: Total Members (yellow accent) */}
          <div
            onClick={() => onNavigate('members')}
            className="p-3.5 bg-white rounded-xl border border-slate-200/90 hover:border-slate-300 transition cursor-pointer group shadow-xs space-y-1"
          >
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-[11px] font-medium">Total Members</span>
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            </div>
            <span className="text-xl font-bold text-slate-900 font-mono tracking-tight block">
              {stats.totalMembers.toLocaleString()}
            </span>
            <span className="text-[10px] text-emerald-600 font-medium block">
              +5.1% this month
            </span>
          </div>

          {/* Card 2: Active Members (subtle accent) */}
          <div
            onClick={() => onNavigate('members')}
            className="p-3.5 bg-white rounded-xl border border-slate-200/90 hover:border-slate-300 transition cursor-pointer group shadow-xs space-y-1"
          >
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-[11px] font-medium">Active Members</span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            </div>
            <span className="text-xl font-bold text-slate-900 font-mono tracking-tight block">
              {stats.confirmedMembership.toLocaleString()}
            </span>
            <span className="text-[10px] text-slate-500 block">Confirmed Cadres</span>
          </div>

          {/* Card 3: Pending Memberships (red accent) */}
          <div
            onClick={() => onNavigate('approval-center')}
            className="p-3.5 bg-white rounded-xl border border-slate-200/90 hover:border-slate-300 transition cursor-pointer group shadow-xs space-y-1"
          >
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-[11px] font-medium">Pending Memberships</span>
              <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
            </div>
            <span className="text-xl font-bold text-red-600 font-mono tracking-tight block">
              {stats.pendingApplications}
            </span>
            <span className="text-[10px] text-slate-500 block">Requires Review</span>
          </div>

          {/* Card 4: Programmes (neutral) */}
          <div
            onClick={() => onNavigate('programmes')}
            className="p-3.5 bg-white rounded-xl border border-slate-200/90 hover:border-slate-300 transition cursor-pointer group shadow-xs space-y-1"
          >
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-[11px] font-medium">Programmes</span>
              <span className="w-1.5 h-1.5 rounded-full bg-slate-900" />
            </div>
            <span className="text-xl font-bold text-slate-900 font-mono tracking-tight block">
              {stats.totalProgrammes}
            </span>
            <span className="text-[10px] text-slate-500 block">Total Registered</span>
          </div>

          {/* Card 5: Upcoming Events */}
          <div
            onClick={() => onNavigate('programmes')}
            className="p-3.5 bg-white rounded-xl border border-slate-200/90 hover:border-slate-300 transition cursor-pointer group shadow-xs space-y-1"
          >
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-[11px] font-medium">Upcoming Events</span>
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            </div>
            <span className="text-xl font-bold text-slate-900 font-mono tracking-tight block">
              {stats.upcomingProgrammesCount}
            </span>
            <span className="text-[10px] text-slate-500 block">Scheduled</span>
          </div>

          {/* Card 6: Completed Activities */}
          <div
            onClick={() => onNavigate('programmes')}
            className="p-3.5 bg-white rounded-xl border border-slate-200/90 hover:border-slate-300 transition cursor-pointer group shadow-xs space-y-1"
          >
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-[11px] font-medium">Completed Activities</span>
              <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
            </div>
            <span className="text-xl font-bold text-slate-900 font-mono tracking-tight block">
              {stats.completedProgrammesCount}
            </span>
            <span className="text-[10px] text-slate-500 block">Reports Filed</span>
          </div>

          {/* Card 7: Pending Requests (red accent) */}
          <div
            onClick={() => onNavigate('approval-center')}
            className="p-3.5 bg-white rounded-xl border border-slate-200/90 hover:border-slate-300 transition cursor-pointer group shadow-xs space-y-1"
          >
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-[11px] font-medium">Pending Requests</span>
              <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
            </div>
            <span className="text-xl font-bold text-slate-900 font-mono tracking-tight block">
              {stats.pendingApplications}
            </span>
            <span className="text-[10px] text-slate-500 block">Approvals Queue</span>
          </div>

          {/* Card 8: Unread Messages (yellow accent) */}
          <div
            onClick={() => setIsMessagesModalOpen(true)}
            className="p-3.5 bg-white rounded-xl border border-slate-200/90 hover:border-slate-300 transition cursor-pointer group shadow-xs space-y-1"
          >
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-[11px] font-medium">Unread Messages</span>
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            </div>
            <span className="text-xl font-bold text-slate-900 font-mono tracking-tight block">
              {unreadMessageCount}
            </span>
            <span className="text-[10px] text-slate-500 block">Secretariat Inbox</span>
          </div>

          {/* Card 9: Unread Notifications (red accent) */}
          <div
            onClick={() => setIsNotificationPanelOpen(true)}
            className="p-3.5 bg-white rounded-xl border border-slate-200/90 hover:border-slate-300 transition cursor-pointer group shadow-xs space-y-1"
          >
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-[11px] font-medium">Notifications</span>
              <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
            </div>
            <span className="text-xl font-bold text-slate-900 font-mono tracking-tight block">
              {unreadNotificationCount}
            </span>
            <span className="text-[10px] text-slate-500 block">Directives Active</span>
          </div>

          {/* Card 10: Documents */}
          <div
            onClick={() => onNavigate('secretary-desk')}
            className="p-3.5 bg-white rounded-xl border border-slate-200/90 hover:border-slate-300 transition cursor-pointer group shadow-xs space-y-1"
          >
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-[11px] font-medium">Documents</span>
              <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
            </div>
            <span className="text-xl font-bold text-slate-900 font-mono tracking-tight block">
              4 Archives
            </span>
            <span className="text-[10px] text-slate-500 block">Directives & SOPs</span>
          </div>

          {/* Card 11: Reports */}
          <div
            onClick={() => onNavigate('reports')}
            className="p-3.5 bg-white rounded-xl border border-slate-200/90 hover:border-slate-300 transition cursor-pointer group shadow-xs space-y-1"
          >
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-[11px] font-medium">Reports</span>
              <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
            </div>
            <span className="text-xl font-bold text-slate-900 font-mono tracking-tight block">
              10
            </span>
            <span className="text-[10px] text-slate-500 block">Analytical Modules</span>
          </div>

          {/* Card 12: Tasks / Workflows */}
          <div
            onClick={() => onNavigate('approval-center')}
            className="p-3.5 bg-white rounded-xl border border-slate-200/90 hover:border-slate-300 transition cursor-pointer group shadow-xs space-y-1"
          >
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-[11px] font-medium">Workflows</span>
              <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
            </div>
            <span className="text-xl font-bold text-slate-900 font-mono tracking-tight block">
              {stats.totalTasksCount}
            </span>
            <span className="text-[10px] text-slate-500 block">Decisions Pending</span>
          </div>
        </div>
      </div>

      {/* 4. Activity / Communication Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Activity Log: Clean Light Surface */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Recent Activity & Audit Trail
              </h3>
              <p className="text-[11px] text-slate-500">
                Live events, credential updates, registrations, and workflow changes
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('audit-ledger')}
              className="text-xs text-slate-700 hover:text-slate-900 font-medium cursor-pointer"
            >
              Full audit ledger &rarr;
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {auditLogs.slice(0, 5).map((log) => (
              <div
                key={log.id}
                className="py-2.5 px-1 flex items-center justify-between gap-3 text-xs hover:bg-slate-50 rounded transition"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-900 text-xs">{log.action}</span>
                    <span className="font-mono text-slate-400 text-[10px]">{log.targetId}</span>
                  </div>
                  <p className="text-slate-600 truncate text-[11px] mt-0.5">{log.details}</p>
                </div>
                <div className="text-right shrink-0 text-[10px] text-slate-400 font-mono">
                  <span>{log.timestamp.slice(11, 16)}</span>
                  <span className="block text-slate-600 font-sans">{log.userName.split(' ')[0]}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Synchronized Communication Center */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="pb-3 border-b border-slate-100">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Communications
              </h3>
              <p className="text-[11px] text-slate-500">Shared communication state</p>
            </div>

            <div className="space-y-2 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/70 flex items-center justify-between">
                <div>
                  <span className="text-[11px] text-slate-500 font-medium block">Secretariat Mail</span>
                  <span className="text-sm font-bold text-slate-900">{unreadMessageCount} Unread Dispatches</span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsMessagesModalOpen(true)}
                  className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-md transition cursor-pointer"
                >
                  Open Inbox
                </button>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/70 flex items-center justify-between">
                <div>
                  <span className="text-[11px] text-slate-500 font-medium block">Notifications</span>
                  <span className="text-sm font-bold text-slate-900">{unreadNotificationCount} Active Alerts</span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsNotificationPanelOpen(true)}
                  className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-md transition cursor-pointer"
                >
                  Open Alerts
                </button>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-slate-500 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
            Header badges, dashboard counters, and modal states are bound to a single synchronized store.
          </p>
        </div>
      </div>

      {/* 5. Quick Actions: Clean Segmented White Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Quick Actions
            </h3>
            <p className="text-[11px] text-slate-500">Perform common institutional tasks immediately</p>
          </div>
          <span className="text-[10px] text-slate-400 font-medium">Role-Governed</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {/* Action 1: New Member Registration */}
          <button
            type="button"
            onClick={onOpenRegisterModal}
            disabled={!canAddMember}
            className={`p-3 rounded-xl border text-center transition flex flex-col items-center justify-center gap-1.5 cursor-pointer ${
              canAddMember
                ? 'bg-slate-50 hover:bg-slate-100 text-slate-900 border-slate-200'
                : 'bg-slate-50/50 text-slate-400 border-slate-100 cursor-not-allowed'
            }`}
          >
            <UserPlus className="w-4 h-4 text-amber-500" />
            <span className="text-[11px] font-semibold text-slate-800">New Registration</span>
            <span className="text-[9px] text-slate-400">Enroll new cadre</span>
          </button>

          {/* Action 2: Create New Programme/Event */}
          <button
            type="button"
            onClick={() => onNavigate('programmes')}
            disabled={!canCreateProgramme}
            className={`p-3 rounded-xl border text-center transition flex flex-col items-center justify-center gap-1.5 cursor-pointer ${
              canCreateProgramme
                ? 'bg-slate-50 hover:bg-slate-100 text-slate-900 border-slate-200'
                : 'bg-slate-50/50 text-slate-400 border-slate-100 cursor-not-allowed'
            }`}
          >
            <Calendar className="w-4 h-4 text-slate-700" />
            <span className="text-[11px] font-semibold text-slate-800">New Programme</span>
            <span className="text-[9px] text-slate-400">Schedule event</span>
          </button>

          {/* Action 3: Send Broadcast Announcement */}
          <button
            type="button"
            onClick={() => setIsMessagesModalOpen(true)}
            className="p-3 bg-slate-50 hover:bg-slate-100 text-slate-900 rounded-xl border border-slate-200 text-center transition flex flex-col items-center justify-center gap-1.5 cursor-pointer"
          >
            <Mail className="w-4 h-4 text-slate-700" />
            <span className="text-[11px] font-semibold text-slate-800">Announcement</span>
            <span className="text-[9px] text-slate-400">Broadcast dispatch</span>
          </button>

          {/* Action 4: Generate Report */}
          <button
            type="button"
            onClick={() => onNavigate('reports')}
            disabled={!canViewReports}
            className={`p-3 rounded-xl border text-center transition flex flex-col items-center justify-center gap-1.5 cursor-pointer ${
              canViewReports
                ? 'bg-slate-50 hover:bg-slate-100 text-slate-900 border-slate-200'
                : 'bg-slate-50/50 text-slate-400 border-slate-100 cursor-not-allowed'
            }`}
          >
            <FileText className="w-4 h-4 text-slate-700" />
            <span className="text-[11px] font-semibold text-slate-800">Generate Report</span>
            <span className="text-[9px] text-slate-400">Analytics dossier</span>
          </button>

          {/* Action 5: Approve Pending Registrations */}
          <button
            type="button"
            onClick={() => onNavigate('approval-center')}
            disabled={!canReviewApprovals}
            className={`p-3 rounded-xl border text-center transition flex flex-col items-center justify-center gap-1.5 cursor-pointer ${
              canReviewApprovals
                ? 'bg-slate-50 hover:bg-slate-100 text-slate-900 border-slate-200'
                : 'bg-slate-50/50 text-slate-400 border-slate-100 cursor-not-allowed'
            }`}
          >
            <CheckCircle2 className={`w-4 h-4 ${canReviewApprovals ? 'text-red-500' : 'text-slate-400'}`} />
            <span className="text-[11px] font-semibold text-slate-800">Approve Pending</span>
            <span className="text-[9px] text-slate-400">Review queue</span>
          </button>

          {/* Action 6: System Settings */}
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="p-3 bg-slate-50 hover:bg-slate-100 text-slate-900 rounded-xl border border-slate-200 text-center transition flex flex-col items-center justify-center gap-1.5 cursor-pointer"
          >
            <Briefcase className="w-4 h-4 text-slate-700" />
            <span className="text-[11px] font-semibold text-slate-800">System Settings</span>
            <span className="text-[9px] text-slate-400">Configure portal</span>
          </button>
        </div>
      </div>

      {/* 6. Programme Calendar / Timeline */}
      <div id="programme-calendar-section" className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              Programme Calendar & Timeline
            </h3>
            <p className="text-[11px] text-slate-500">
              Click any calendar item to open its full programme/event record
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('programmes')}
            className="text-xs font-medium text-slate-600 hover:text-slate-900 flex items-center gap-1 transition cursor-pointer self-start sm:self-auto"
          >
            <span>Full Programmes Module &rarr;</span>
          </button>
        </div>

        {/* Segmented Filter Controls */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 text-xs p-1 bg-slate-100 rounded-lg">
          {[
            { id: 'all', label: 'All Activities' },
            { id: 'today', label: "Today's Activities" },
            { id: 'this-week', label: "This Week's" },
            { id: 'upcoming', label: 'Upcoming' },
            { id: 'meetings', label: 'Meetings' },
            { id: 'campaigns', label: 'Campaigns' },
            { id: 'training', label: 'Training' },
            { id: 'conferences', label: 'Conferences' },
            { id: 'community', label: 'Community' },
            { id: 'deadlines', label: 'Deadlines' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCalendarFilter(tab.id as any)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition cursor-pointer whitespace-nowrap ${
                calendarFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Timeline Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredCalendarProgrammes.map((prog) => {
            const isToday = prog.date === todayStr;
            const isCompletedProg = prog.status === 'Completed';

            return (
              <div
                key={prog.id}
                onClick={() => onSelectProgramme(prog)}
                className={`p-4 rounded-xl border transition cursor-pointer flex flex-col justify-between gap-3 text-xs group ${
                  isToday
                    ? 'bg-amber-50/40 border-amber-200 shadow-xs'
                    : 'bg-white border-slate-200/90 hover:border-slate-300 shadow-xs'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                        {prog.date}
                      </span>
                      {isToday && (
                        <span className="text-[10px] font-bold text-amber-700 bg-amber-100 px-1.5 py-0.2 rounded">
                          TODAY
                        </span>
                      )}
                    </div>
                    <span
                      className={`text-[10px] font-medium px-2 py-0.5 rounded ${
                        isCompletedProg
                          ? 'text-emerald-700 bg-emerald-50'
                          : prog.category === 'Deadline'
                          ? 'text-red-700 bg-red-50'
                          : 'text-slate-700 bg-slate-100'
                      }`}
                    >
                      {prog.category}
                    </span>
                  </div>

                  <div>
                    <h4 className="font-semibold text-slate-900 text-xs group-hover:text-amber-600 transition line-clamp-2">
                      {prog.title}
                    </h4>
                    <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1 truncate">
                      <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{prog.time}</span>
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1 truncate">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{prog.venue}, {prog.district}</span>
                    </p>
                  </div>
                </div>

                <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px]">
                  <span className="text-slate-500">
                    Target: <strong className="text-slate-800">{prog.targetParticipants} Cadres</strong>
                  </span>
                  <span className="text-slate-700 font-medium group-hover:text-slate-900 flex items-center gap-0.5">
                    <span>Inspect</span>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {filteredCalendarProgrammes.length === 0 && (
          <div className="p-8 text-center text-slate-500 text-xs">
            No activities scheduled under this category.
          </div>
        )}
      </div>
    </div>
  );
};
