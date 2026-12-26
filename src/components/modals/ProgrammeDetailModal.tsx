import React, { useState } from 'react';
import {
  Calendar,
  MapPin,
  Clock,
  Users,
  CheckCircle2,
  FileText,
  Download,
  Printer,
  X,
  Target,
  Building,
  UserCheck,
  Sparkles,
  ExternalLink,
  ChevronRight,
  Shield,
  Eye,
  History,
  Image as ImageIcon,
} from 'lucide-react';
import { ProgrammeEvent, Member } from '../../types';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { PluLogo } from '../common/PluLogo';

interface ProgrammeDetailModalProps {
  programme: ProgrammeEvent | null;
  isOpen: boolean;
  onClose: () => void;
  onSelectMember?: (memberId: string) => void;
}

export const ProgrammeDetailModal: React.FC<ProgrammeDetailModalProps> = ({
  programme,
  isOpen,
  onClose,
  onSelectMember,
}) => {
  const { registerForProgramme, members } = useApp();
  const { user } = useAuth();
  const [isRegistering, setIsRegistering] = useState(false);
  const [registeredSuccess, setRegisteredSuccess] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'schedule' | 'members' | 'reports' | 'history'>('overview');
  const [activeImage, setActiveImage] = useState<string | null>(null);
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);

  if (!isOpen || !programme) return null;

  const handleRegister = async () => {
    setIsRegistering(true);
    await registerForProgramme(programme.id);
    setIsRegistering(false);
    setRegisteredSuccess(true);
  };

  const handleSimulateDownload = (docName: string) => {
    setDownloadNotice(`Downloading authenticated file: ${docName}`);
    setTimeout(() => setDownloadNotice(null), 3500);
  };

  const isCompleted = programme.status === 'Completed';
  const attendanceRate = Math.min(
    100,
    Math.round(
      ((isCompleted ? programme.actualAttendance || programme.registeredCount : programme.registeredCount) /
        programme.targetParticipants) *
        100
    )
  );

  // Find related members
  const relatedMembers: Member[] = (programme.attendeeMemberIds || [])
    .map((id) => members.find((m) => m.id === id))
    .filter((m): m is Member => !!m);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-xs animate-in fade-in">
      <div
        className="w-full max-w-4xl bg-slate-900 border border-slate-700 rounded-3xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden text-slate-200"
        role="dialog"
        aria-modal="true"
        aria-label="Programme Record"
      >
        {/* Header */}
        <div className="p-5 sm:p-6 bg-slate-950 border-b border-slate-800 flex items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="p-3 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/40 shrink-0 mt-1">
              <Calendar className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-xs font-bold text-amber-400 bg-amber-950/60 px-2.5 py-0.5 rounded-lg border border-amber-800">
                  {programme.id}
                </span>
                <span className="px-2.5 py-0.5 rounded-md text-[10px] font-bold bg-blue-950 text-blue-300 border border-blue-800 uppercase tracking-wider">
                  {programme.category}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase ${
                    isCompleted
                      ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                      : 'bg-amber-950 text-amber-300 border border-amber-800'
                  }`}
                >
                  {programme.status}
                </span>
              </div>

              <h2 className="text-lg sm:text-xl font-black text-white mt-1.5 leading-snug">
                {programme.title}
              </h2>

              <p className="text-xs text-slate-400 flex items-center gap-2 mt-1 flex-wrap">
                <span className="flex items-center gap-1 text-slate-300 font-semibold">
                  <Building className="w-3.5 h-3.5 text-amber-400" />
                  {programme.organizingUnit}
                </span>
                <span className="text-slate-600">&bull;</span>
                <span className="flex items-center gap-1 text-slate-400">
                  <MapPin className="w-3.5 h-3.5 text-blue-400" />
                  {programme.venue}, {programme.district} ({programme.region} Region)
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="px-6 bg-slate-950/60 border-b border-slate-800 flex items-center gap-2 overflow-x-auto text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`py-3 px-3 border-b-2 transition cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'overview'
                ? 'border-amber-400 text-amber-300'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Overview & Objectives</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('schedule')}
            className={`py-3 px-3 border-b-2 transition cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'schedule'
                ? 'border-amber-400 text-amber-300'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Schedule ({programme.schedule.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('members')}
            className={`py-3 px-3 border-b-2 transition cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'members'
                ? 'border-amber-400 text-amber-300'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Cadre Attendees ({relatedMembers.length || programme.registeredCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('reports')}
            className={`py-3 px-3 border-b-2 transition cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'reports'
                ? 'border-amber-400 text-amber-300'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Reports & Outcomes ({programme.outcomes?.length || programme.reports?.length || 0})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`py-3 px-3 border-b-2 transition cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'history'
                ? 'border-amber-400 text-amber-300'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Audit History</span>
          </button>
        </div>

        {downloadNotice && (
          <div className="mx-6 mt-3 p-3 bg-blue-950/90 border border-blue-700 text-blue-200 rounded-xl text-xs flex items-center justify-between">
            <span className="font-semibold flex items-center gap-2">
              <Download className="w-4 h-4 text-amber-400 animate-bounce" />
              {downloadNotice}
            </span>
            <button
              type="button"
              onClick={() => setDownloadNotice(null)}
              className="text-slate-400 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs">
          {/* Key Facts Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800">
              <span className="text-slate-500 block mb-0.5 text-[10px] uppercase font-bold">Date & Time</span>
              <span className="font-bold text-white text-xs">{programme.date}</span>
              <span className="text-[10px] text-amber-400 block mt-0.5 font-mono">{programme.time}</span>
            </div>

            <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800">
              <span className="text-slate-500 block mb-0.5 text-[10px] uppercase font-bold">Venue & District</span>
              <span className="font-bold text-white text-xs truncate block">{programme.venue}</span>
              <span className="text-[10px] text-slate-400 truncate block mt-0.5">{programme.district} District</span>
            </div>

            <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800">
              <span className="text-slate-500 block mb-0.5 text-[10px] uppercase font-bold">Cadre Participation</span>
              <span className="font-mono font-bold text-amber-400 text-xs">
                {isCompleted
                  ? `${programme.actualAttendance} Attended`
                  : `${programme.registeredCount} / ${programme.targetParticipants} Registered`}
              </span>
              <span className="text-[10px] text-emerald-400 block mt-0.5 font-semibold">
                {attendanceRate}% Target Met
              </span>
            </div>

            <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800">
              <span className="text-slate-500 block mb-0.5 text-[10px] uppercase font-bold">Cadre Coordinator</span>
              <span className="font-bold text-white text-xs truncate block">{programme.organizerName}</span>
              <span className="text-[10px] text-slate-400 block mt-0.5">{programme.region} Region Directorate</span>
            </div>
          </div>

          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-5">
              {/* Description */}
              <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-2">
                <h4 className="font-bold text-xs uppercase tracking-wider text-slate-400 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-amber-400" />
                  <span>Executive Programme Description</span>
                </h4>
                <p className="text-slate-300 leading-relaxed text-xs">
                  {programme.description}
                </p>
              </div>

              {/* Strategic Objectives */}
              {programme.objectives && programme.objectives.length > 0 && (
                <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-2.5">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-slate-400 flex items-center gap-2">
                    <Target className="w-4 h-4 text-amber-400" />
                    <span>Strategic Objectives & Expected Milestones</span>
                  </h4>
                  <ul className="space-y-2 pl-1">
                    {programme.objectives.map((obj, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-slate-300">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span className="text-xs">{obj}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Photo Gallery (Images) */}
              {programme.images && programme.images.length > 0 && (
                <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-2.5">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-slate-400 flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-amber-400" />
                    <span>Field Photographs & Event Imagery</span>
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {programme.images.map((imgUrl, idx) => (
                      <div
                        key={idx}
                        onClick={() => setActiveImage(imgUrl)}
                        className="group relative h-28 rounded-xl overflow-hidden border border-slate-800 cursor-pointer bg-slate-900"
                      >
                        <img
                          src={imgUrl}
                          alt="Field Programme"
                          className="w-full h-full object-cover transition transform duration-300 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                          <Eye className="w-5 h-5 text-amber-400" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Associated Documents */}
              {programme.documents && programme.documents.length > 0 && (
                <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-2.5">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-slate-400 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-blue-400" />
                    <span>Associated Documents & Circulars</span>
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {programme.documents.map((doc, idx) => (
                      <div
                        key={idx}
                        className="p-3 bg-slate-900 rounded-xl border border-slate-800 flex items-center justify-between hover:border-slate-700 transition"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <FileText className="w-4 h-4 text-amber-400 shrink-0" />
                          <div className="truncate">
                            <span className="font-bold text-white text-xs truncate block">{doc.name}</span>
                            <span className="text-[10px] text-slate-400">{doc.size} &bull; PDF Archive</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleSimulateDownload(doc.name)}
                          className="p-1.5 text-slate-400 hover:text-amber-400 hover:bg-slate-800 rounded-lg transition cursor-pointer"
                          title="Download document"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Administrative Notes */}
              {programme.notes && (
                <div className="p-3 bg-blue-950/30 rounded-xl border border-blue-900 text-xs text-blue-200">
                  <span className="font-bold text-amber-400 block mb-0.5">Secretariat Note:</span>
                  <span>{programme.notes}</span>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: SCHEDULE */}
          {activeTab === 'schedule' && (
            <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-3">
              <h4 className="font-bold text-xs uppercase tracking-wider text-slate-400 flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-400" />
                <span>Programme Schedule & Order of Proceedings</span>
              </h4>
              <div className="divide-y divide-slate-800">
                {programme.schedule.map((item, idx) => (
                  <div key={idx} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-bold text-amber-400 bg-amber-950/60 px-2 py-0.5 rounded border border-amber-900 text-xs shrink-0">
                        {item.time}
                      </span>
                      <span className="text-slate-100 font-semibold">{item.activity}</span>
                    </div>
                    {item.speaker && (
                      <span className="text-[11px] text-slate-400 italic bg-slate-900 px-2 py-0.5 rounded border border-slate-800 self-start sm:self-auto">
                        Lead: {item.speaker}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: CADRE ATTENDEES */}
          {activeTab === 'members' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-xs uppercase tracking-wider text-slate-400 flex items-center gap-2">
                  <Users className="w-4 h-4 text-teal-400" />
                  <span>Accredited Ground Cadres & Attendees</span>
                </h4>
                <span className="text-xs text-slate-500">
                  {relatedMembers.length} Verified Cadres Listed
                </span>
              </div>

              {relatedMembers.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {relatedMembers.map((cadre) => (
                    <div
                      key={cadre.id}
                      onClick={() => onSelectMember && onSelectMember(cadre.id)}
                      className="p-3 bg-slate-950 rounded-2xl border border-slate-800 hover:border-amber-400/50 transition cursor-pointer flex items-center justify-between gap-3 group"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-full bg-blue-900/80 border border-blue-700 flex items-center justify-center font-bold text-amber-300 text-xs shrink-0">
                          {cadre.fullName.charAt(0)}
                        </div>
                        <div className="truncate">
                          <span className="font-bold text-white text-xs block group-hover:text-amber-300 transition truncate">
                            {cadre.fullName}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono block">
                            {cadre.id} &bull; {cadre.district}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-300">
                          {cadre.role}
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-amber-400 transition" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-6 bg-slate-950 rounded-2xl border border-slate-800 text-center text-slate-400 text-xs space-y-1">
                  <Users className="w-6 h-6 mx-auto text-slate-600 mb-2" />
                  <p>All {programme.registeredCount} cadres accredited via field register.</p>
                  <p className="text-[11px] text-slate-500">
                    Individual digital roll synchronization in progress.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: REPORTS & OUTCOMES */}
          {activeTab === 'reports' && (
            <div className="space-y-4">
              {/* Reports */}
              {programme.reports && programme.reports.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-slate-400 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-emerald-400" />
                    <span>Filed Executive Reports & Resolutions</span>
                  </h4>
                  {programme.reports.map((rep) => (
                    <div
                      key={rep.id}
                      className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-white text-sm">{rep.title}</span>
                        <span className="text-[10px] text-slate-400 font-mono">{rep.date}</span>
                      </div>
                      <p className="text-slate-300 text-xs leading-relaxed">{rep.summary}</p>
                      <div className="pt-2 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleSimulateDownload(rep.title + '.pdf')}
                          className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-amber-300 text-[11px] font-bold rounded-lg flex items-center gap-1.5 cursor-pointer"
                        >
                          <Download className="w-3 h-3" />
                          <span>Export Report PDF</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Outcomes */}
              {programme.outcomes && programme.outcomes.length > 0 && (
                <div className="p-4 bg-emerald-950/40 border border-emerald-800/80 rounded-2xl space-y-2.5">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-emerald-300 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-emerald-400" />
                    <span>Realized Field Outcomes & Communique</span>
                  </h4>
                  <ul className="space-y-2 pl-1 text-slate-300">
                    {programme.outcomes.map((out, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span className="text-xs leading-relaxed">{out}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {(!programme.reports || programme.reports.length === 0) &&
                (!programme.outcomes || programme.outcomes.length === 0) && (
                  <div className="p-6 bg-slate-950 rounded-2xl border border-slate-800 text-center text-slate-400 text-xs">
                    <p>Programme is scheduled for execution.</p>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Post-activity reports will be submitted by {programme.organizerName} upon completion.
                    </p>
                  </div>
                )}
            </div>
          )}

          {/* TAB 5: AUDIT HISTORY */}
          {activeTab === 'history' && (
            <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-3">
              <h4 className="font-bold text-xs uppercase tracking-wider text-slate-400 flex items-center gap-2">
                <History className="w-4 h-4 text-amber-400" />
                <span>Programme Lifecycle & Governance Audit Trail</span>
              </h4>
              <div className="space-y-3 relative before:absolute before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-800">
                {(programme.activityHistory && programme.activityHistory.length > 0
                  ? programme.activityHistory
                  : [
                      {
                        timestamp: `${programme.date} 08:00`,
                        action: 'Programme Created and Approved in Secretariat Calendar',
                        actor: programme.organizerName,
                      },
                      {
                        timestamp: `${programme.date} 09:00`,
                        action: 'Participation registry opened for verified cadres',
                        actor: 'System Engine',
                      },
                    ]
                ).map((hist, i) => (
                  <div key={i} className="flex items-start gap-4 pl-7 relative">
                    <span className="absolute left-2 top-1.5 w-2.5 h-2.5 rounded-full bg-amber-400 ring-4 ring-slate-950" />
                    <div className="space-y-0.5">
                      <span className="font-mono text-[10px] text-slate-500 block">
                        {hist.timestamp} &bull; {hist.actor}
                      </span>
                      <p className="text-xs text-slate-200 font-medium">{hist.action}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 sm:p-5 bg-slate-950 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => window.print()}
            className="w-full sm:w-auto flex items-center justify-center gap-1.5 px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition cursor-pointer"
          >
            <Printer className="w-4 h-4 text-slate-400" />
            <span>Print Programme Dossier</span>
          </button>

          <div className="w-full sm:w-auto flex items-center justify-end gap-2.5">
            {!isCompleted && !registeredSuccess ? (
              <button
                type="button"
                onClick={handleRegister}
                disabled={isRegistering}
                className="w-full sm:w-auto flex items-center justify-center gap-1.5 px-5 py-2.5 bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 text-slate-950 font-black rounded-xl text-xs shadow-md transition cursor-pointer"
              >
                <UserCheck className="w-4 h-4" />
                <span>{isRegistering ? 'Accrediting...' : 'Register / Participate in Programme'}</span>
              </button>
            ) : registeredSuccess ? (
              <span className="flex items-center gap-1.5 px-3.5 py-2.5 bg-emerald-950 text-emerald-300 border border-emerald-800 rounded-xl text-xs font-bold">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Participation Accredited</span>
              </span>
            ) : null}

            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs transition cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>

        {/* Image Zoom Modal */}
        {activeImage && (
          <div
            onClick={() => setActiveImage(null)}
            className="fixed inset-0 z-60 bg-black/90 flex items-center justify-center p-4 cursor-pointer"
          >
            <div className="relative max-w-3xl max-h-[85vh] overflow-hidden rounded-2xl border border-slate-700">
              <img src={activeImage} alt="Expanded Preview" className="w-full h-full object-contain" />
              <button
                type="button"
                onClick={() => setActiveImage(null)}
                className="absolute top-3 right-3 p-1.5 rounded-full bg-black/70 text-white hover:bg-black"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
