import React, { useEffect, useState } from 'react';
import {
  X,
  Shield,
  ShieldCheck,
  FileCheck2,
  Calendar,
  MapPin,
  Phone,
  Mail,
  User,
  CreditCard,
  Printer,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Sparkles,
  Edit2,
  Save,
  History,
  FolderLock,
  RefreshCw,
  Camera,
  Trash2,
} from 'lucide-react';
import { Member, CredentialStatus, ProgrammeEvent } from '../../types';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { PrintableMemberIdCard } from '../common/PrintableMemberIdCard';
import { MemberActivityTimeline } from './MemberActivityTimeline';
import { MemberDocumentsTab } from './MemberDocumentsTab';
import { PrivateMediaPreview } from '../common/PrivateMediaPreview';
import {
  MEMBER_PHOTO_MAX_BYTES,
  createUploadId,
  deletePrivateMedia,
  storePrivateMedia,
  validateMediaFile,
} from '../../utils/privateMediaStorage';
import { canManageMemberMedia, canViewMemberMedia } from '../../utils/memberMediaAccess';

interface MemberDetailModalProps {
  member: Member | null;
  isOpen: boolean;
  onClose: () => void;
  onSelectProgramme?: (programme: ProgrammeEvent) => void;
}

export const MemberDetailModal: React.FC<MemberDetailModalProps> = ({
  member: propMember,
  isOpen,
  onClose,
  onSelectProgramme,
}) => {
  const { members, verifyCredential, updateMember, syncMemberWithNationalLedger } = useApp();
  const { hasPermission, user } = useAuth();

  // Always bind to the freshest member record in central context state
  const member =
    (propMember && (members.find((m) => m.id === propMember.id || m.personId === propMember.personId) || propMember)) || null;

  const [activeTab, setActiveTab] = useState<'dossier' | 'timeline' | 'documents' | 'idcard' | 'verification'>('dossier');
  const [isEditing, setIsEditing] = useState(false);
  const [editPhone, setEditPhone] = useState(member?.phone || '');
  const [editAddress, setEditAddress] = useState(member?.address || '');
  const [editNotes, setEditNotes] = useState(member?.reviewerNotes || '');
  const [editPhoto, setEditPhoto] = useState<File | null>(null);
  const [editPhotoId, setEditPhotoId] = useState<string | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [editPhotoPreview, setEditPhotoPreview] = useState<string | null>(null);

  useEffect(() => {
    if (!editPhoto) {
      setEditPhotoPreview(null);
      return;
    }
    const url = URL.createObjectURL(editPhoto);
    setEditPhotoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [editPhoto]);

  // National Ledger Sync State
  const [isSyncingLedger, setIsSyncingLedger] = useState(false);
  const [syncNotice, setSyncNotice] = useState<{
    success: boolean;
    message: string;
    blockIndex?: number;
    time?: string;
  } | null>(null);

  if (!isOpen || !member) return null;

  const canVerify = hasPermission('verify_credentials');

  const handleSyncWithNationalLedger = async () => {
    setIsSyncingLedger(true);
    try {
      const res = await syncMemberWithNationalLedger(member.id);
      setSyncNotice({
        success: res.success,
        message: res.message,
        blockIndex: res.ledgerBlockIndex,
        time: res.syncedAt ? new Date(res.syncedAt).toLocaleTimeString() : undefined,
      });
      setTimeout(() => setSyncNotice(null), 5500);
    } catch (err) {
      console.error(err);
      setSyncNotice({
        success: false,
        message: err instanceof Error ? err.message : 'External verification could not be completed.',
      });
    } finally {
      setIsSyncingLedger(false);
    }
  };

  const handleSaveEdit = async () => {
    let photoStorageId = member.photoStorageId;
    if (editPhoto) {
      try {
        const mimeType = await validateMediaFile(editPhoto, { maxBytes: MEMBER_PHOTO_MAX_BYTES });
        photoStorageId = await storePrivateMedia(editPhoto, mimeType, editPhotoId || undefined);
      } catch (error) {
        setPhotoError(error instanceof Error ? error.message : 'Unable to save the selected photograph.');
        return;
      }
    } else if (removePhoto) {
      photoStorageId = undefined;
    }

    updateMember(member.id, {
      phone: editPhone,
      address: editAddress,
      reviewerNotes: editNotes,
      photoStorageId,
    });
    let cleanupError: string | null = null;
    if (member.photoStorageId && member.photoStorageId !== photoStorageId) {
      try {
        await deletePrivateMedia(member.photoStorageId);
      } catch (error) {
        cleanupError = error instanceof Error ? error.message : 'The old photograph could not be removed from local storage.';
      }
    }
    setEditPhoto(null);
    setEditPhotoId(null);
    setRemovePhoto(false);
    setPhotoError(cleanupError);
    setIsEditing(false);
  };

  const canViewPhoto = canViewMemberMedia(user, member);
  const canEditPhoto = canManageMemberMedia(user, member);

  const handleEditPhotoSelection = async (file?: File) => {
    setPhotoError(null);
    if (!file) return;
    try {
      await validateMediaFile(file, { maxBytes: MEMBER_PHOTO_MAX_BYTES });
      setEditPhoto(file);
      setEditPhotoId(createUploadId());
      setRemovePhoto(false);
    } catch (error) {
      setPhotoError(error instanceof Error ? error.message : 'Unable to use this image.');
    }
  };

  const handleVerifyStatus = async (status: CredentialStatus) => {
    await verifyCredential(member.id, status, `Verified by Authorized Officer`);
  };

  // Status Badge Definitions strictly adhering to the enterprise palette:
  // Primary navigation: Deep Navy #17365D | Secondary blue: #1F4E79
  // Header: White #FFFFFF | Text: #111827 | Muted: #667085 | Borders: #D5DCE3
  // Success: #218739 (Approved/verified/active)
  // Warning: #D99A00 (Pending/attention)
  // Critical: #C62828 (Rejected/security-critical)
  // Primary action: PLU Gold #F6C744 | Gold highlight: #FFED03 | Black: #111111
  const getMembershipStatusBadge = () => {
    const s = member.status;
    if (s === 'Active' || s === 'Approved') {
      return {
        label: s === 'Active' ? 'Active' : 'Approved',
        bg: 'bg-[#218739]/10',
        border: 'border-[#218739]',
        text: 'text-[#218739]',
        dot: 'bg-[#218739]',
        icon: CheckCircle2,
      };
    }
    if (
      s === 'Pending Verification' ||
      s === 'Under Review' ||
      s === 'Draft' ||
      s === 'Requires Correction'
    ) {
      return {
        label: s === 'Pending Verification' ? 'Pending' : s,
        bg: 'bg-[#D99A00]/10',
        border: 'border-[#D99A00]',
        text: 'text-[#D99A00]',
        dot: 'bg-[#D99A00]',
        icon: Clock,
      };
    }
    return {
      label: s === 'Suspended' ? 'Suspended' : s,
      bg: 'bg-[#C62828]/10',
      border: 'border-[#C62828]',
      text: 'text-[#C62828]',
      dot: 'bg-[#C62828]',
      icon: AlertTriangle,
    };
  };

  const getCredentialBadge = () => {
    const cs = member.credentialStatus;
    if (cs === 'Valid') {
      return {
        label: 'Verified',
        sublabel: member.credentialType,
        bg: 'bg-[#218739]/10',
        border: 'border-[#218739]',
        text: 'text-[#218739]',
        dot: 'bg-[#218739]',
        icon: ShieldCheck,
      };
    }
    if (cs === 'Manual Review' || cs === 'Pending') {
      return {
        label: 'Pending',
        sublabel: member.credentialType,
        bg: 'bg-[#D99A00]/10',
        border: 'border-[#D99A00]',
        text: 'text-[#D99A00]',
        dot: 'bg-[#D99A00]',
        icon: Clock,
      };
    }
    return {
      label: cs === 'Expired' ? 'Expired' : 'Flagged',
      sublabel: member.credentialType,
      bg: 'bg-[#C62828]/10',
      border: 'border-[#C62828]',
      text: 'text-[#C62828]',
      dot: 'bg-[#C62828]',
      icon: AlertTriangle,
    };
  };

  const getIdentityBadge = () => {
    const ds = member.duplicateStatus;
    if (ds === 'No Match') {
      return {
        label: 'NIN Cleared',
        bg: 'bg-[#1F4E79]/10',
        border: 'border-[#1F4E79]/40',
        text: 'text-[#1F4E79]',
      };
    }
    if (ds === 'Possible Match' || ds === 'Manual Review') {
      return {
        label: 'Possible Match',
        bg: 'bg-[#D99A00]/10',
        border: 'border-[#D99A00]',
        text: 'text-[#D99A00]',
      };
    }
    return {
      label: 'Duplicate Collision',
      bg: 'bg-[#C62828]/10',
      border: 'border-[#C62828]',
      text: 'text-[#C62828]',
    };
  };

  const statusBadge = getMembershipStatusBadge();
  const credBadge = getCredentialBadge();
  const idBadge = getIdentityBadge();
  const StatusIcon = statusBadge.icon;
  const CredIcon = credBadge.icon;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/75 backdrop-blur-xs animate-in fade-in modal-print-wrapper">
      <div
        className="w-full max-w-4xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden text-slate-200 modal-print-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Cadre Dossier"
      >
        {/* Header (White #FFFFFF, clean premium workspace, hidden during print via no-print) */}
        <div className="p-4 sm:p-5 bg-white border-b border-[#D5DCE3] flex flex-col md:flex-row md:items-center justify-between gap-3 text-[#111827] no-print">
          <div className="flex items-start sm:items-center gap-3.5">
            {/* Cadre Avatar: Deep Navy #17365D with Gold highlight #FFED03 */}
            <div className="w-12 h-12 rounded-xl bg-[#17365D] text-[#FFED03] font-black text-base flex items-center justify-center border-2 border-[#1F4E79] shadow-sm shrink-0 overflow-hidden">
              {canViewPhoto && member.photoStorageId ? (
                <PrivateMediaPreview storageId={member.photoStorageId} alt={`${member.fullName} member photograph`} className="h-full w-full object-cover" emptyLabel="Photo unavailable" />
              ) : (
                member.fullName.charAt(0)
              )}
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-lg font-extrabold text-[#111827] tracking-tight leading-tight">
                  {member.fullName}
                </h2>
                <span className="font-mono text-xs text-[#17365D] bg-[#17365D]/10 px-2.5 py-0.5 rounded-lg border border-[#1F4E79]/30 font-bold">
                  {member.personId || member.id}
                </span>
              </div>

              {/* Visual Status Badges (e.g. Active, Verified, Pending) */}
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                {/* 1. Primary Membership Standing Badge (Active: #218739, Pending: #D99A00, Critical: #C62828) */}
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-bold border ${statusBadge.bg} ${statusBadge.border} ${statusBadge.text} shadow-xs`}
                  title={`Membership Standing: ${member.status}`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${statusBadge.dot}`} />
                  <StatusIcon className="w-3 h-3 shrink-0" />
                  <span>{statusBadge.label}</span>
                </span>

                {/* 2. Credential Verification Standing Badge (Verified: #218739, Pending: #D99A00, Expired: #C62828) */}
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-bold border ${credBadge.bg} ${credBadge.border} ${credBadge.text} shadow-xs`}
                  title={`Credential Standing: ${member.credentialStatus} (${member.credentialType})`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${credBadge.dot}`} />
                  <CredIcon className="w-3 h-3 shrink-0" />
                  <span>{credBadge.label}</span>
                  <span className="text-[10px] font-medium opacity-85">&bull; {credBadge.sublabel}</span>
                </span>

                {/* 3. Civil / Duplicate Screening Badge (Secondary Blue #1F4E79) */}
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold border ${idBadge.bg} ${idBadge.border} ${idBadge.text} shadow-xs`}
                  title={`Civil & Registry Duplicate Status: ${member.duplicateStatus}`}
                >
                  <span>{idBadge.label}</span>
                </span>

                {/* 4. National Ledger Sync Block Badge */}
                {member.ledgerBlockIndex && (
                  <span
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-mono font-bold bg-[#17365D]/10 text-[#17365D] border border-[#1F4E79]/30 shadow-xs"
                    title={`Verified against National Audit Ledger Block #${member.ledgerBlockIndex} (${member.lastSyncedAt || 'Synced'})`}
                  >
                    <ShieldCheck className="w-3 h-3 text-[#218739]" />
                    <span>Block #{member.ledgerBlockIndex}</span>
                  </span>
                )}
              </div>

              <p className="text-xs text-[#667085] flex flex-wrap items-center gap-1 pt-0.5">
                <span className="text-[#111827] font-semibold">{member.role}</span>
                <span>&bull;</span>
                <span>{member.district}, {member.region} Region</span>
                {member.isStudent && (
                  <>
                    <span>&bull;</span>
                    <span className="text-[#1F4E79] font-bold">Student Cadre</span>
                  </>
                )}
                {member.isDiaspora && (
                  <>
                    <span>&bull;</span>
                    <span className="text-purple-700 font-semibold">Diaspora ({member.diasporaCountry})</span>
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end md:self-center shrink-0">
            <button
              type="button"
              disabled={isSyncingLedger}
              onClick={handleSyncWithNationalLedger}
              className={`flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-xl transition border shadow-xs cursor-pointer ${
                isSyncingLedger
                  ? 'bg-slate-100 text-[#667085] border-[#D5DCE3] cursor-not-allowed'
                  : 'bg-white hover:bg-slate-50 text-[#17365D] border-[#D5DCE3] hover:border-[#1F4E79]'
              }`}
              title="Check whether authorized external identity verification is configured"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#1F4E79] ${isSyncingLedger ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">{isSyncingLedger ? 'Checking...' : 'Check External Verification'}</span>
              <span className="sm:hidden">{isSyncingLedger ? 'Checking...' : 'Check Verification'}</span>
            </button>

            {/* Primary Action Button: PLU Gold #F6C744 with Gold highlight #FFED03 and Black #111111 */}
            <button
              type="button"
              onClick={() => {
                setActiveTab('idcard');
                setTimeout(() => window.print(), 120);
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-[#F6C744] hover:bg-[#FFED03] text-[#111111] font-bold rounded-xl transition text-xs shadow-sm cursor-pointer border border-[#D99A00]"
              title="Print Official Cadre ID Card"
            >
              <Printer className="w-3.5 h-3.5 text-[#111111]" />
              <span className="hidden sm:inline">Print ID Card</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 text-[#667085] hover:text-[#111827] rounded-lg hover:bg-slate-100 transition cursor-pointer border border-transparent hover:border-[#D5DCE3]"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {syncNotice && (
          <div
            role={syncNotice.success ? 'status' : 'alert'}
            className={`px-4 py-2.5 border-b text-xs flex items-center justify-between gap-3 animate-in fade-in slide-in-from-top-1 no-print ${
              syncNotice.success
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-amber-50 border-amber-200 text-amber-950'
            }`}
          >
            <div className="flex items-center gap-2">
              {syncNotice.success ? (
                <CheckCircle2 className="w-4 h-4 text-[#218739] shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
              )}
              <span>
                {syncNotice.success && syncNotice.blockIndex ? (
                  <>
                    <strong>External Verification Complete:</strong> {syncNotice.message} Block #{syncNotice.blockIndex}
                    {syncNotice.time ? ` at ${syncNotice.time}` : ''}.
                  </>
                ) : (
                  <>
                    <strong>External Verification Unavailable:</strong> {syncNotice.message}
                  </>
                )}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSyncNotice(null)}
              className="text-slate-600 hover:text-slate-950 p-1 rounded-md"
              aria-label="Dismiss notice"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Tab Strip (Hidden during print via no-print) */}
        <div className="flex border-b border-slate-800 bg-slate-950 text-xs font-semibold px-4 overflow-x-auto no-print">
          <button
            type="button"
            onClick={() => setActiveTab('dossier')}
            className={`py-3 px-4 border-b-2 transition cursor-pointer shrink-0 ${
              activeTab === 'dossier'
                ? 'border-[#F6C744] text-[#F6C744]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Cadre Dossier
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('timeline')}
            className={`py-3 px-4 border-b-2 transition flex items-center gap-1.5 cursor-pointer shrink-0 ${
              activeTab === 'timeline'
                ? 'border-[#F6C744] text-[#F6C744]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Activity Timeline</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('documents')}
            className={`py-3 px-4 border-b-2 transition flex items-center gap-1.5 cursor-pointer shrink-0 ${
              activeTab === 'documents'
                ? 'border-[#F6C744] text-[#F6C744]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <FolderLock className="w-3.5 h-3.5" />
            <span>Documents Vault</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('verification')}
            className={`py-3 px-4 border-b-2 transition cursor-pointer shrink-0 ${
              activeTab === 'verification'
                ? 'border-[#F6C744] text-[#F6C744]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Credential Inspection
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('idcard')}
            className={`py-3 px-4 border-b-2 transition flex items-center gap-1.5 cursor-pointer shrink-0 ${
              activeTab === 'idcard'
                ? 'border-[#F6C744] text-[#F6C744]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>Official Cadre ID Card</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 text-xs print:overflow-visible print:max-h-none print:p-0">
          {activeTab === 'dossier' && (
            <div className="space-y-5 animate-in fade-in">
              {/* Status Banner */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                  <span className="text-slate-500 block mb-1">Membership Status</span>
                  <span
                    className={`inline-block px-2 py-0.5 font-bold rounded ${
                      member.status === 'Active' || member.status === 'Approved'
                        ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                        : member.status === 'Pending Verification'
                        ? 'bg-amber-950 text-amber-300 border border-amber-800'
                        : 'bg-red-950 text-red-300 border border-red-800'
                    }`}
                  >
                    {member.status}
                  </span>
                </div>

                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                  <span className="text-slate-500 block mb-1">Credential Status</span>
                  <span
                    className={`inline-block px-2 py-0.5 font-bold rounded ${
                      member.credentialStatus === 'Valid'
                        ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                        : member.credentialStatus === 'Expired'
                        ? 'bg-red-950 text-red-300 border border-red-800'
                        : 'bg-blue-950 text-blue-300 border border-blue-800'
                    }`}
                  >
                    {member.credentialStatus}
                  </span>
                </div>

                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                  <span className="text-slate-500 block mb-1">Application ID</span>
                  <span className="font-mono font-bold text-white">{member.applicationId}</span>
                </div>

                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                  <span className="text-slate-500 block mb-1">Duplicate Check</span>
                  <span className="text-emerald-400 font-semibold">{member.duplicateStatus}</span>
                </div>
              </div>

              {/* ID Card Quick Generator Banner */}
              <div className="p-3.5 bg-gradient-to-r from-amber-950/40 via-slate-950 to-slate-950 rounded-xl border border-amber-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-400/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                    <CreditCard className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white text-xs">Official Ground Cadre Identity Card</span>
                      <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-emerald-950 text-emerald-300 border border-emerald-800">
                        CR80 Standard
                      </span>
                    </div>
                    <p className="text-slate-400 text-[11px] mt-0.5">
                      PVC printable card template with QR verification, tamper seal, and Uganda national identity line.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setActiveTab('idcard')}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs rounded-xl transition cursor-pointer"
                  >
                    Preview Card
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('idcard');
                      setTimeout(() => window.print(), 120);
                    }}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-yellow-300 text-slate-950 font-bold text-xs rounded-xl shadow transition cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print ID Card</span>
                  </button>
                </div>
              </div>

              {/* Personal Information */}
              <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-sm text-white flex items-center gap-2">
                    <User className="w-4 h-4 text-amber-400" />
                    <span>Personal Identification</span>
                  </h4>
                  {!isEditing ? (
                    <button
                      type="button"
                      onClick={() => {
                        setEditPhone(member.phone);
                        setEditAddress(member.address);
                        setEditNotes(member.reviewerNotes || '');
                        setEditPhoto(null);
                        setEditPhotoId(null);
                        setRemovePhoto(false);
                        setPhotoError(null);
                        setIsEditing(true);
                      }}
                      className="flex items-center gap-1 text-slate-400 hover:text-amber-400 transition"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>Edit Info</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleSaveEdit}
                      className="flex items-center gap-1 text-emerald-400 hover:text-emerald-300 font-bold transition"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Save Changes</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <div>
                    <span className="text-slate-500 block">National ID (NIN)</span>
                    <span className="font-mono text-amber-300 font-bold text-sm tracking-wider">
                      {member.nin}
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-500 block">Date of Birth / Gender</span>
                    <span className="text-slate-200">
                      {member.dob} ({member.gender})
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-500 block">Contact Phone</span>
                    {isEditing ? (
                      <input
                        type="text"
                        value={editPhone}
                        onChange={(e) => setEditPhone(e.target.value)}
                        className="w-full px-2 py-1 bg-slate-900 border border-slate-700 rounded text-white font-mono"
                      />
                    ) : (
                      <span className="font-mono text-slate-200">{member.phone}</span>
                    )}
                  </div>

                  <div>
                    <span className="text-slate-500 block">Email Address</span>
                    <span className="text-slate-200">{member.email || 'None on record'}</span>
                  </div>

                  <div className="sm:col-span-2">
                    <span className="text-slate-500 block">Residential Address</span>
                    {isEditing ? (
                      <input
                        type="text"
                        value={editAddress}
                        onChange={(e) => setEditAddress(e.target.value)}
                        className="w-full px-2 py-1 bg-slate-900 border border-slate-700 rounded text-white"
                      />
                    ) : (
                      <span className="text-slate-200">{member.address || 'Standard District Cadre Unit'}</span>
                    )}
                  </div>

                  {isEditing && canEditPhoto && (
                    <div className="sm:col-span-2 flex items-center gap-3 rounded-lg border border-slate-800 bg-slate-900 p-2">
                      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-slate-800">
                        {editPhotoPreview ? (
                          <img src={editPhotoPreview} alt="Selected member photograph preview" className="h-full w-full object-cover" />
                        ) : member.photoStorageId && !removePhoto ? (
                          <PrivateMediaPreview storageId={member.photoStorageId} alt={`${member.fullName} member photograph`} className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full items-center justify-center text-slate-500"><User className="h-5 w-5" /></div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <label className="flex cursor-pointer items-center gap-1.5 font-semibold text-slate-200">
                          <Camera className="h-3.5 w-3.5 text-amber-400" />
                          {member.photoStorageId && !removePhoto ? 'Replace member photograph' : 'Add member photograph'}
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            capture="user"
                            className="sr-only"
                            onChange={(event) => {
                              void handleEditPhotoSelection(event.target.files?.[0]);
                              event.target.value = '';
                            }}
                          />
                        </label>
                        <p className="text-[10px] text-slate-500">JPEG, PNG, or WebP · max 5 MB</p>
                        {photoError && <p role="alert" className="text-[11px] text-red-400">{photoError}</p>}
                      </div>
                      {(editPhoto || (member.photoStorageId && !removePhoto)) && (
                        <button
                          type="button"
                          aria-label={editPhoto || member.photoStorageId ? 'Remove selected member photograph' : 'Remove member photograph'}
                          onClick={() => {
                            setEditPhoto(null);
                            setEditPhotoId(null);
                            setRemovePhoto(true);
                            setPhotoError(null);
                          }}
                          className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-red-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
                {photoError && !isEditing && (
                  <p role="alert" className="text-[11px] text-red-400">{photoError}</p>
                )}
              </div>

              {/* Geographic Hierarchy */}
              <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-3">
                <h4 className="font-bold text-sm text-white flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-amber-400" />
                  <span>Geographic & Organizational Deployment</span>
                </h4>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                  <div>
                    <span className="text-slate-500 block">Region</span>
                    <span className="text-white font-semibold">{member.region}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">District</span>
                    <span className="text-white font-semibold">{member.district}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">County</span>
                    <span className="text-slate-200">{member.county}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Parish / Ward</span>
                    <span className="text-slate-200">{member.ward}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1 text-slate-300">
                  <div>
                    <span className="text-slate-500 block">Subcounty / Division</span>
                    <span>{member.subcounty || 'Not provided'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Village / Locality</span>
                    <span>{member.village || 'Not provided'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Residential Address</span>
                    <span>{member.address || 'Not provided'}</span>
                  </div>
                </div>

                {member.isStudent && (
                  <div className="mt-2 p-2 bg-blue-950/40 border border-blue-900 rounded-lg">
                    <span className="text-amber-400 font-bold block">Student Cadre Deployment</span>
                    <span className="text-slate-300">Institution: {member.institution || 'Not provided'}</span>
                  </div>
                )}
                {member.isDiaspora && (
                  <div className="mt-2 p-2 bg-purple-950/30 border border-purple-900 rounded-lg">
                    <span className="text-purple-300 font-bold block">Diaspora Chapter</span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-1 text-slate-300">
                      <span>Country: {member.diasporaCountry || 'Not provided'}</span>
                      <span>Chapter: {member.diasporaChapter || 'Not provided'}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Registration & Audit Details */}
              <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
                <h4 className="font-bold text-sm text-white flex items-center gap-2">
                  <Clock className="w-4 h-4 text-amber-400" />
                  <span>Lifecycle & Audit Trail</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 text-slate-300">
                  <div>
                    <span className="text-slate-500 block">Registered By</span>
                    <span>{member.registeredByName}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Registration Source</span>
                    <span>{member.registrationSource}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Registered Timestamp</span>
                    <span>{member.registeredAt}</span>
                  </div>
                </div>

                {member.reviewerNotes && (
                  <div className="pt-2 border-t border-slate-800 mt-2">
                    <span className="text-slate-500 block mb-0.5">Verification Notes</span>
                    <p className="text-slate-300 italic">{member.reviewerNotes}</p>
                  </div>
                )}
              </div>

              {/* Activity Timeline Highlights Banner */}
              <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-sm text-white flex items-center gap-2">
                    <History className="w-4 h-4 text-amber-400" />
                    <span>Recent Activity & Recruitment Milestones</span>
                  </h4>
                  <button
                    type="button"
                    onClick={() => setActiveTab('timeline')}
                    className="flex items-center gap-1 text-xs text-amber-400 hover:text-amber-300 font-semibold cursor-pointer"
                  >
                    <span>View Full Timeline</span>
                    <span>&rarr;</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  <div className="p-2.5 bg-slate-900/60 rounded-lg border border-slate-800 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 text-[10px] uppercase font-bold">Recruitment Pipeline</span>
                      <span className="text-purple-400 font-mono text-[10px] font-bold">5 / 5 Stages</span>
                    </div>
                    <p className="text-slate-200 font-semibold truncate">Cadre Commissioned</p>
                    <span className="text-[10px] text-slate-400 block">{member.approvedAt || member.registeredAt}</span>
                  </div>

                  <div className="p-2.5 bg-slate-900/60 rounded-lg border border-slate-800 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 text-[10px] uppercase font-bold">Credential Accreditation</span>
                      <span className="text-emerald-400 font-mono text-[10px] font-bold">{member.credentialStatus}</span>
                    </div>
                    <p className="text-slate-200 font-semibold truncate">{member.credentialType}</p>
                    <span className="text-[10px] text-slate-400 block">Civil Registry Verified</span>
                  </div>

                  <div className="p-2.5 bg-slate-900/60 rounded-lg border border-slate-800 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 text-[10px] uppercase font-bold">Field Mobilization</span>
                      <span className="text-blue-400 font-mono text-[10px] font-bold">Active</span>
                    </div>
                    <p className="text-slate-200 font-semibold truncate">{member.registrationSource}</p>
                    <span className="text-[10px] text-slate-400 block">{member.district} Cadre Unit</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Activity Timeline Tab */}
          {activeTab === 'timeline' && (
            <div className="animate-in fade-in">
              <MemberActivityTimeline
                member={member}
                onSelectProgramme={onSelectProgramme}
              />
            </div>
          )}

          {/* Documents Vault Tab */}
          {activeTab === 'documents' && (
            <div className="animate-in fade-in">
              <MemberDocumentsTab member={member} />
            </div>
          )}

          {/* Credential Inspection Tab */}
          {activeTab === 'verification' && (
            <div className="space-y-4 animate-in fade-in">
              <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-sm text-white flex items-center gap-2">
                    <FileCheck2 className="w-4 h-4 text-amber-400" />
                    <span>Registered Credential Details</span>
                  </h4>
                  <span className="font-mono text-xs text-amber-400">{member.credentialNumber}</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-slate-300">
                  <div>
                    <span className="text-slate-500 block">Type</span>
                    <span className="font-bold text-white">{member.credentialType}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Issue Date</span>
                    <span>{member.credentialIssueDate}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Expiry Date</span>
                    <span>{member.credentialExpiryDate}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Current Status</span>
                    <span className="font-bold text-amber-400">{member.credentialStatus}</span>
                  </div>
                </div>
              </div>

              {canVerify && (
                <div className="p-4 bg-blue-950/50 border border-blue-800 rounded-xl space-y-3">
                  <h4 className="font-bold text-sm text-white">Authorized Credential Actions</h4>
                  <p className="text-slate-300 text-xs">
                    Evaluate credential against authorized civil registry and PLU cadre standards.
                  </p>

                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleVerifyStatus('Valid')}
                      className="px-4 py-2 bg-emerald-700 hover:bg-emerald-600 text-white font-bold rounded-xl transition"
                    >
                      Mark Verified & Valid
                    </button>
                    <button
                      type="button"
                      onClick={() => handleVerifyStatus('Manual Review')}
                      className="px-4 py-2 bg-amber-700 hover:bg-amber-600 text-white font-bold rounded-xl transition"
                    >
                      Flag for Manual Review
                    </button>
                    <button
                      type="button"
                      onClick={() => handleVerifyStatus('Expired')}
                      className="px-4 py-2 bg-red-800 hover:bg-red-700 text-white font-bold rounded-xl transition"
                    >
                      Mark Expired
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Official Dedicated Printable Cadre ID Card Tab */}
          {activeTab === 'idcard' && (
            <div className="animate-in fade-in">
              <PrintableMemberIdCard member={member} />
            </div>
          )}
        </div>

        {/* Footer (Hidden during print via no-print) */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between no-print">
          <div>
            {activeTab === 'idcard' ? (
              <span className="text-slate-400 text-xs">
                CR80 PVC Template &bull; Ready for high-resolution color printing
              </span>
            ) : activeTab === 'documents' ? (
              <div className="flex items-center gap-3">
                <span className="text-slate-400 text-xs">
                  Encrypted Object Vault &bull; AES-256 GCM &bull; NIRA verified proofs
                </span>
                <button
                  type="button"
                  onClick={() => setActiveTab('idcard')}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-600/30 rounded-xl transition font-semibold text-xs cursor-pointer"
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>Official ID Card</span>
                </button>
              </div>
            ) : activeTab === 'timeline' ? (
              <div className="flex items-center gap-3">
                <span className="text-slate-400 text-xs">
                  Central Registry &bull; Tamper-evident activity milestones
                </span>
                <button
                  type="button"
                  onClick={() => setActiveTab('documents')}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700/60 rounded-xl transition font-semibold text-xs cursor-pointer"
                >
                  <FolderLock className="w-3.5 h-3.5 text-amber-400" />
                  <span>Documents Vault</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('timeline')}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700/60 rounded-xl transition font-semibold text-xs cursor-pointer"
                >
                  <History className="w-3.5 h-3.5 text-amber-400" />
                  <span>Activity Timeline</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('documents')}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700/60 rounded-xl transition font-semibold text-xs cursor-pointer"
                >
                  <FolderLock className="w-3.5 h-3.5 text-amber-400" />
                  <span>Documents Vault</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('idcard')}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-600/30 rounded-xl transition font-semibold text-xs cursor-pointer"
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>Official ID Card</span>
                </button>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl transition text-xs cursor-pointer"
          >
            Close Dossier
          </button>
        </div>
      </div>
    </div>
  );
};
