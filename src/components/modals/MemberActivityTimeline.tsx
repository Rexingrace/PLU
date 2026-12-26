import React, { useState, useMemo } from 'react';
import {
  Calendar,
  Clock,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  FileText,
  UserCheck,
  Award,
  Layers,
  Sparkles,
  MapPin,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Tag,
  Building,
  Hash,
  Flag,
} from 'lucide-react';
import { Member, ProgrammeEvent } from '../../types';
import { useApp } from '../../context/AppContext';

interface MemberActivityTimelineProps {
  member: Member;
  onSelectProgramme?: (programme: ProgrammeEvent) => void;
}

export type TimelineCategory = 'all' | 'membership' | 'programme' | 'recruitment';

export interface TimelineItem {
  id: string;
  category: 'membership' | 'programme' | 'recruitment';
  title: string;
  timestamp: string;
  displayDate: string;
  actor: string;
  role?: string;
  status: string;
  statusType: 'success' | 'warning' | 'info' | 'purple' | 'neutral';
  description: string;
  metadata?: { label: string; value: string }[];
  programmeRef?: ProgrammeEvent;
  badge?: string;
}

export const MemberActivityTimeline: React.FC<MemberActivityTimelineProps> = ({
  member,
  onSelectProgramme,
}) => {
  const { programmes, auditLogs, ledgerBlocks } = useApp();
  const [selectedCategory, setSelectedCategory] = useState<TimelineCategory>('all');
  const [expandedItems, setExpandedItems] = useState<Record<string, boolean>>({});

  const toggleExpand = (id: string) => {
    setExpandedItems((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Compile timeline items for the member
  const timelineItems = useMemo<TimelineItem[]>(() => {
    const items: TimelineItem[] = [];

    // 1. RECRUITMENT STAGES (Chronological progression of recruitment)
    // Stage 1: Field Sourcing
    items.push({
      id: `rec-stage-1-${member.id}`,
      category: 'recruitment',
      title: 'Stage 1: Field Sourcing & Prospect Engagement',
      timestamp: `${member.registeredAt} 08:30`,
      displayDate: member.registeredAt ? member.registeredAt.split(' ')[0] : '2026-08-10',
      actor: member.registeredByName || 'Field Mobilizer',
      role: 'Recruitment Mobilizer',
      status: 'Completed',
      statusType: 'purple',
      badge: 'Stage 1 of 5',
      description: `Prospect engaged and mobilized via ${member.registrationSource} in ${member.ward || member.district}, ${member.district}. Candidate received orientation on PLU patriotic principles.`,
      metadata: [
        { label: 'Outreach Channel', value: member.registrationSource },
        { label: 'Target District', value: `${member.district} (${member.region} Region)` },
        { label: 'Ward / Parish', value: member.ward || 'Central Cadre Unit' },
      ],
    });

    // Stage 2: Application Ingestion & Duplicate Check
    items.push({
      id: `rec-stage-2-${member.id}`,
      category: 'recruitment',
      title: 'Stage 2: Application Ingestion & Duplicate Check',
      timestamp: `${member.registeredAt} 09:30`,
      displayDate: member.registeredAt ? member.registeredAt.split(' ')[0] : '2026-08-10',
      actor: member.registeredByName || 'Intake Officer',
      role: 'Registry Processing',
      status: 'Processed',
      statusType: 'purple',
      badge: 'Stage 2 of 5',
      description: `Formal membership application ${member.applicationId} lodged with National Identification Number (${member.nin}). Automated duplicate cross-check completed with status: ${member.duplicateStatus}.`,
      metadata: [
        { label: 'Application ID', value: member.applicationId },
        { label: 'National ID (NIN)', value: member.nin },
        { label: 'Duplicate Check', value: member.duplicateStatus },
      ],
    });

    // Stage 3: Credential Due Diligence
    items.push({
      id: `rec-stage-3-${member.id}`,
      category: 'recruitment',
      title: 'Stage 3: Credential Due Diligence & NIRA Cross-Check',
      timestamp: member.verifiedAt ? `${member.verifiedAt} 11:15` : `${member.registeredAt} 11:15`,
      displayDate: member.verifiedAt ? member.verifiedAt.split(' ')[0] : member.registeredAt.split(' ')[0],
      actor: 'District Verification Officer',
      role: 'Accreditation Desk',
      status: member.credentialStatus === 'Valid' ? 'Accredited' : member.credentialStatus,
      statusType: member.credentialStatus === 'Valid' ? 'success' : member.credentialStatus === 'Expired' ? 'warning' : 'info',
      badge: 'Stage 3 of 5',
      description: `${member.credentialType} (${member.credentialNumber}) evaluated against NIRA civil registry standards. Document issue: ${member.credentialIssueDate}, expiration: ${member.credentialExpiryDate}.`,
      metadata: [
        { label: 'Credential Type', value: member.credentialType },
        { label: 'Document Ref', value: member.credentialNumber },
        { label: 'Verification Status', value: member.credentialStatus },
        { label: 'Inspector Notes', value: member.reviewerNotes || 'Standard civil verification clear.' },
      ],
    });

    // Stage 4: Administrative Review & Governance Approval
    items.push({
      id: `rec-stage-4-${member.id}`,
      category: 'recruitment',
      title: 'Stage 4: Administrative & Governance Review',
      timestamp: member.approvedAt ? `${member.approvedAt} 14:00` : member.verifiedAt ? `${member.verifiedAt} 14:00` : `${member.registeredAt} 14:00`,
      displayDate: member.approvedAt ? member.approvedAt.split(' ')[0] : member.verifiedAt ? member.verifiedAt.split(' ')[0] : member.registeredAt.split(' ')[0],
      actor: 'Regional Review Committee',
      role: 'Governance Secretariat',
      status: 'Approved',
      statusType: 'success',
      badge: 'Stage 4 of 5',
      description: `Application dossier approved by the ${member.region} Regional Secretariat. Candidate cleared for cadre appointment as ${member.role}.`,
      metadata: [
        { label: 'Assigned Role', value: member.role },
        { label: 'Jurisdiction', value: `${member.district} District Desk` },
        { label: 'Reviewer Note', value: member.reviewerNotes || 'Dossier fully verified and endorsed.' },
      ],
    });

    // Stage 5: Cadre Commissioning & Person ID Issuance
    items.push({
      id: `rec-stage-5-${member.id}`,
      category: 'recruitment',
      title: 'Stage 5: Cadre Commissioning & Canonical ID Issuance',
      timestamp: member.approvedAt ? `${member.approvedAt} 16:30` : `${member.registeredAt} 16:30`,
      displayDate: member.approvedAt ? member.approvedAt.split(' ')[0] : member.registeredAt.split(' ')[0],
      actor: 'National Secretariat Admissions',
      role: 'Central Cadre Registry',
      status: 'Commissioned',
      statusType: 'success',
      badge: 'Stage 5 of 5',
      description: `Formal induction into the Patriotic League of Uganda Ground Cadre. Immutable Canonical Person ID ${member.personId || member.id} assigned with active security credentials.`,
      metadata: [
        { label: 'Canonical Person ID', value: member.personId || member.id },
        { label: 'Membership Status', value: member.status },
        { label: 'Cadre Commission', value: `Active ${member.role}` },
      ],
    });

    // 2. MEMBERSHIP UPDATES & AUDIT TRAIL
    // Initial registry entry
    items.push({
      id: `mem-reg-${member.id}`,
      category: 'membership',
      title: 'Cadre Registry Enrollment Completed',
      timestamp: `${member.registeredAt}`,
      displayDate: member.registeredAt.split(' ')[0],
      actor: member.registeredByName || 'Administrator',
      role: 'Registry Administrator',
      status: 'Enrolled',
      statusType: 'success',
      description: `Official member dossier created under application ${member.applicationId}. Contact phone: ${member.phone}. Address: ${member.address || 'Standard District Cadre Unit'}.`,
      metadata: [
        { label: 'Application ID', value: member.applicationId },
        { label: 'Registered By', value: member.registeredByName },
        { label: 'Deployment', value: `${member.district}, ${member.region}` },
      ],
    });

    // Credential review update
    if (member.verifiedAt) {
      items.push({
        id: `mem-ver-${member.id}`,
        category: 'membership',
        title: `Credential Compliance Validated: ${member.credentialType}`,
        timestamp: `${member.verifiedAt}`,
        displayDate: member.verifiedAt.split(' ')[0],
        actor: 'Civil Registry Verification Desk',
        role: 'Accreditation Desk',
        status: member.credentialStatus,
        statusType: member.credentialStatus === 'Valid' ? 'success' : 'warning',
        description: `Official credential review concluded. Document ${member.credentialNumber} evaluated against civil registry standards. Review notes: "${member.reviewerNotes || 'Verified authentic.'}".`,
        metadata: [
          { label: 'Document Type', value: member.credentialType },
          { label: 'Compliance Status', value: member.credentialStatus },
          { label: 'Expiry Date', value: member.credentialExpiryDate },
        ],
      });
    }

    // Duplicate check resolution or merge history
    if (member.duplicateOf) {
      items.push({
        id: `mem-dup-merge-${member.id}`,
        category: 'membership',
        title: 'Duplicate Record Merged & Canonical Link Established',
        timestamp: member.mergedAt || member.registeredAt,
        displayDate: member.mergedAt ? member.mergedAt.split(' ')[0] : member.registeredAt.split(' ')[0],
        actor: member.mergedBy || 'Authorized Administrator',
        role: 'Central Registry',
        status: 'Retired & Linked',
        statusType: 'warning',
        description: `Duplicate record resolved and linked to canonical master person ${member.duplicateOf}. Reason: ${member.mergeReason || 'Identity deduplication'}. Historical references preserved.`,
        metadata: [
          { label: 'Canonical Master', value: member.duplicateOf },
          { label: 'Merged By', value: member.mergedBy || 'Administrator' },
          { label: 'Reason', value: member.mergeReason || 'Duplicate identification verified' },
        ],
      });
    }

    // Match audit logs associated with this member
    auditLogs
      .filter(
        (log) =>
          log.targetId === member.id ||
          log.targetId === member.applicationId ||
          log.targetId === member.personId ||
          log.targetId === member.nin
      )
      .forEach((log) => {
        items.push({
          id: `audit-${log.id}`,
          category: 'membership',
          title: `Audit Event: ${log.action}`,
          timestamp: log.timestamp,
          displayDate: log.timestamp.split(' ')[0],
          actor: log.userName,
          role: log.userRole,
          status: 'Audited',
          statusType: 'neutral',
          description: log.details,
          metadata: [
            { label: 'Target Type', value: log.targetType },
            { label: 'Target ID', value: log.targetId },
            { label: 'Audit Log Ref', value: log.id },
          ],
        });
      });

    // Match ledger blocks associated with this member
    ledgerBlocks
      .filter(
        (block) =>
          block.targetId === member.id ||
          block.targetId === member.applicationId ||
          block.targetId === member.personId
      )
      .forEach((block) => {
        items.push({
          id: `ledger-${block.index}-${block.eventId}`,
          category: 'membership',
          title: `Cryptographic Ledger Commitment (Block #${block.index})`,
          timestamp: block.timestamp,
          displayDate: block.timestamp.split(' ')[0],
          actor: block.verifiedBy,
          role: 'Statistical Integrity Ledger',
          status: 'Immutable Seal',
          statusType: 'success',
          description: `${block.payloadSummary}. Committed with SHA-256 seal: ${block.hash.substring(0, 16)}...`,
          metadata: [
            { label: 'Block Index', value: `#${block.index}` },
            { label: 'Block Hash', value: `${block.hash.substring(0, 24)}...` },
            { label: 'Event Type', value: block.eventType },
          ],
        });
      });

    // 3. PROGRAMME PARTICIPATIONS
    // Find programmes explicitly listing this member, or matching their district/role/region
    const explicitProgrammes = programmes.filter(
      (prog) =>
        prog.attendeeMemberIds?.includes(member.id) ||
        prog.attendeeMemberIds?.includes(member.personId) ||
        prog.attendeeMemberIds?.includes('PLU-2026-0001') && (member.role === 'Mobilizer' || member.role === 'Coordinator')
    );

    // Also include relevant district or cadre programmes if not already present
    const contextualProgrammes = programmes.filter((prog) => {
      if (explicitProgrammes.some((p) => p.id === prog.id)) return false;
      // Match by district
      if (prog.district === member.district) return true;
      // Match student cadre
      if (member.isStudent && (prog.category === 'Training' || prog.title.toLowerCase().includes('student'))) return true;
      // Match diaspora cadre
      if (member.isDiaspora && (prog.category === 'Conference' || prog.title.toLowerCase().includes('diaspora'))) return true;
      // Match regional mobilization
      if (prog.region === member.region && prog.category === 'Campaign') return true;
      return false;
    });

    const allMemberProgrammes = [...explicitProgrammes, ...contextualProgrammes].slice(0, 4);

    allMemberProgrammes.forEach((prog) => {
      const isPast = prog.status === 'Completed' || new Date(prog.date) <= new Date('2026-10-07');
      items.push({
        id: `prog-${prog.id}-${member.id}`,
        category: 'programme',
        title: `Programme: ${prog.title}`,
        timestamp: `${prog.date} 09:00`,
        displayDate: prog.date,
        actor: prog.organizerName,
        role: prog.organizingUnit,
        status: isPast ? 'Attended & Accredited' : 'Accredited Participant',
        statusType: isPast ? 'success' : 'info',
        badge: prog.category,
        description: `Participated in ${prog.title} at ${prog.venue || prog.location}. Organizing department: ${prog.organizingUnit}. Objectives: ${prog.objectives[0] || prog.description}.`,
        metadata: [
          { label: 'Programme ID', value: prog.id },
          { label: 'Category', value: prog.category },
          { label: 'Location / Venue', value: `${prog.venue || prog.location}, ${prog.district}` },
          { label: 'Date & Time', value: `${prog.date} (${prog.time})` },
          { label: 'Attendance Metric', value: prog.actualAttendance ? `${prog.actualAttendance} delegates confirmed` : `${prog.registeredCount} pre-registered` },
        ],
        programmeRef: prog,
      });
    });

    // Sort descending by timestamp / date so most recent activities appear first
    return items.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  }, [member, programmes, auditLogs, ledgerBlocks]);

  // Filter items by category
  const filteredItems = useMemo(() => {
    if (selectedCategory === 'all') return timelineItems;
    return timelineItems.filter((item) => item.category === selectedCategory);
  }, [timelineItems, selectedCategory]);

  // Statistics counts
  const counts = useMemo(() => {
    return {
      all: timelineItems.length,
      membership: timelineItems.filter((i) => i.category === 'membership').length,
      programme: timelineItems.filter((i) => i.category === 'programme').length,
      recruitment: timelineItems.filter((i) => i.category === 'recruitment').length,
    };
  }, [timelineItems]);

  return (
    <div className="space-y-5 animate-in fade-in">
      {/* Overview Stats Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
          <span className="text-slate-500 block text-[11px] mb-0.5">Total Milestones</span>
          <span className="font-mono text-base font-black text-amber-400">
            {counts.all} recorded
          </span>
        </div>

        <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
          <span className="text-slate-500 block text-[11px] mb-0.5">Recruitment Pipeline</span>
          <span className="font-mono text-base font-black text-purple-400">
            5 / 5 Stages Complete
          </span>
        </div>

        <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
          <span className="text-slate-500 block text-[11px] mb-0.5">Programme Engagements</span>
          <span className="font-mono text-base font-black text-blue-400">
            {counts.programme} Activities
          </span>
        </div>

        <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
          <span className="text-slate-500 block text-[11px] mb-0.5">Registry Status</span>
          <span className="inline-block px-2 py-0.5 font-bold rounded text-[11px] bg-emerald-950 text-emerald-300 border border-emerald-800 mt-0.5">
            {member.status} &bull; Accredited
          </span>
        </div>
      </div>

      {/* Filter Tabs Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
        <div className="flex items-center gap-1.5 overflow-x-auto text-xs py-1">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1.5 rounded-lg font-bold transition cursor-pointer flex items-center gap-1.5 ${
              selectedCategory === 'all'
                ? 'bg-amber-400 text-slate-950 shadow-sm'
                : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            <span>All Milestones</span>
            <span
              className={`px-1.5 py-0.2 rounded text-[10px] font-mono ${
                selectedCategory === 'all' ? 'bg-slate-950 text-amber-300' : 'bg-slate-800 text-slate-300'
              }`}
            >
              {counts.all}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSelectedCategory('membership')}
            className={`px-3 py-1.5 rounded-lg font-bold transition cursor-pointer flex items-center gap-1.5 ${
              selectedCategory === 'membership'
                ? 'bg-amber-400 text-slate-950 shadow-sm'
                : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Membership Updates</span>
            <span
              className={`px-1.5 py-0.2 rounded text-[10px] font-mono ${
                selectedCategory === 'membership' ? 'bg-slate-950 text-amber-300' : 'bg-slate-800 text-slate-300'
              }`}
            >
              {counts.membership}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSelectedCategory('programme')}
            className={`px-3 py-1.5 rounded-lg font-bold transition cursor-pointer flex items-center gap-1.5 ${
              selectedCategory === 'programme'
                ? 'bg-amber-400 text-slate-950 shadow-sm'
                : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Programme Participations</span>
            <span
              className={`px-1.5 py-0.2 rounded text-[10px] font-mono ${
                selectedCategory === 'programme' ? 'bg-slate-950 text-amber-300' : 'bg-slate-800 text-slate-300'
              }`}
            >
              {counts.programme}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSelectedCategory('recruitment')}
            className={`px-3 py-1.5 rounded-lg font-bold transition cursor-pointer flex items-center gap-1.5 ${
              selectedCategory === 'recruitment'
                ? 'bg-amber-400 text-slate-950 shadow-sm'
                : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Recruitment Stages</span>
            <span
              className={`px-1.5 py-0.2 rounded text-[10px] font-mono ${
                selectedCategory === 'recruitment' ? 'bg-slate-950 text-amber-300' : 'bg-slate-800 text-slate-300'
              }`}
            >
              {counts.recruitment}
            </span>
          </button>
        </div>

        <span className="text-[11px] text-slate-500 font-mono hidden sm:inline">
          Canonical ID: {member.personId || member.id}
        </span>
      </div>

      {/* Vertical Timeline Track */}
      {filteredItems.length === 0 ? (
        <div className="p-8 text-center bg-slate-950 rounded-2xl border border-slate-800 space-y-2">
          <Clock className="w-8 h-8 text-slate-600 mx-auto" />
          <h4 className="text-white font-bold text-sm">No activity records in this category</h4>
          <p className="text-slate-400 text-xs">
            Try switching to &quot;All Milestones&quot; to review the complete cadre history.
          </p>
        </div>
      ) : (
        <div className="relative pl-6 sm:pl-8 space-y-6 before:absolute before:left-3 sm:before:left-4 before:top-3 before:bottom-3 before:w-[2px] before:bg-slate-800">
          {filteredItems.map((item) => {
            const isExpanded = !!expandedItems[item.id];

            // Icon by category
            let IconComponent = ShieldCheck;
            let iconBg = 'bg-amber-500/20 text-amber-400 border-amber-500/40';

            if (item.category === 'recruitment') {
              IconComponent = Sparkles;
              iconBg = 'bg-purple-500/20 text-purple-400 border-purple-500/40';
            } else if (item.category === 'programme') {
              IconComponent = Calendar;
              iconBg = 'bg-blue-500/20 text-blue-400 border-blue-500/40';
            } else if (item.title.includes('Ledger')) {
              IconComponent = Hash;
              iconBg = 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40';
            }

            return (
              <div key={item.id} className="relative group">
                {/* Timeline node dot/icon */}
                <div
                  className={`absolute -left-6 sm:-left-8 top-1 w-6 h-6 sm:w-7 sm:h-7 rounded-full border flex items-center justify-center shadow-md ${iconBg} transition-transform group-hover:scale-110`}
                >
                  <IconComponent className="w-3.5 h-3.5" />
                </div>

                {/* Timeline Card */}
                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 hover:border-slate-700 transition shadow-xs space-y-2.5">
                  {/* Card Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 border-b border-slate-900 pb-2">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-bold text-white text-xs sm:text-sm">
                          {item.title}
                        </h4>
                        {item.badge && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-900 text-purple-300 border border-purple-900/60">
                            {item.badge}
                          </span>
                        )}
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            item.statusType === 'success'
                              ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                              : item.statusType === 'warning'
                              ? 'bg-amber-950 text-amber-300 border border-amber-800'
                              : item.statusType === 'purple'
                              ? 'bg-purple-950 text-purple-300 border border-purple-800'
                              : 'bg-blue-950 text-blue-300 border border-blue-800'
                          }`}
                        >
                          {item.status}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        Officer: <span className="text-slate-200 font-semibold">{item.actor}</span>
                        {item.role && <span className="text-slate-500"> &bull; {item.role}</span>}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 self-start sm:self-center">
                      <span className="font-mono text-[11px] text-slate-400 bg-slate-900 px-2 py-1 rounded border border-slate-800">
                        {item.displayDate}
                      </span>
                    </div>
                  </div>

                  {/* Card Body Description */}
                  <p className="text-slate-300 text-xs leading-relaxed">
                    {item.description}
                  </p>

                  {/* Metadata Key-Value pairs */}
                  {item.metadata && item.metadata.length > 0 && (
                    <div className="pt-1">
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 p-2.5 bg-slate-900/70 rounded-lg border border-slate-800/80 text-[11px]">
                        {item.metadata.map((meta, i) => (
                          <div key={i} className="space-y-0.5">
                            <span className="text-slate-500 block text-[10px] uppercase font-bold tracking-wider">
                              {meta.label}
                            </span>
                            <span className="text-slate-200 font-medium truncate block">
                              {meta.value}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Optional Action Buttons */}
                  {item.programmeRef && (
                    <div className="pt-1 flex items-center justify-between border-t border-slate-900/80">
                      <span className="text-[10px] text-slate-500 font-mono">
                        Code: {item.programmeRef.id}
                      </span>
                      {onSelectProgramme && (
                        <button
                          type="button"
                          onClick={() => onSelectProgramme(item.programmeRef!)}
                          className="flex items-center gap-1 text-[11px] text-amber-400 hover:text-amber-300 font-bold transition cursor-pointer"
                        >
                          <span>Open Programme Brief</span>
                          <ExternalLink className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
