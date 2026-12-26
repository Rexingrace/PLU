import React, { useState, useMemo, useEffect } from 'react';
import {
  FileText,
  Shield,
  ShieldCheck,
  ShieldAlert,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Download,
  Eye,
  Plus,
  Lock,
  Search,
  Filter,
  X,
  FileCheck2,
  Calendar,
  Sparkles,
  ExternalLink,
  User,
  HardDrive,
  Check,
  Image as ImageIcon,
  Award,
  CreditCard,
  Camera,
  Trash2,
} from 'lucide-react';
import { Member, MemberDocument } from '../../types';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { PluLogo } from '../common/PluLogo';
import { PrivateMediaPreview } from '../common/PrivateMediaPreview';
import {
  createUploadId,
  checksumFile,
  deletePrivateMedia,
  DOCUMENT_FILE_MAX_BYTES,
  formatFileSize,
  getPrivateMedia,
  storePrivateMedia,
  validateMediaFile,
} from '../../utils/privateMediaStorage';
import { canManageMemberMedia, canViewMemberMedia } from '../../utils/memberMediaAccess';

interface MemberDocumentsTabProps {
  member: Member;
}

export const MemberDocumentsTab: React.FC<MemberDocumentsTabProps> = ({ member }) => {
  const { updateMember } = useApp();
  const { hasPermission, user } = useAuth();
  const canVerify = hasPermission('verify_credentials');
  const canViewMedia = canViewMemberMedia(user, member);
  const canManageMedia = canManageMemberMedia(user, member);

  // Filter & Search states
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Verified' | 'Pending Review' | 'Expired'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Upload modal states
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadType, setUploadType] = useState<MemberDocument['documentType']>('National ID');
  const [uploadRef, setUploadRef] = useState('');
  const [uploadExpiry, setUploadExpiry] = useState('2028-12-31');
  const [uploadNotes, setUploadNotes] = useState('');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadStorageId, setUploadStorageId] = useState<string | null>(null);
  const [uploadMimeType, setUploadMimeType] = useState<string | null>(null);
  const [uploadStatus, setUploadStatus] = useState('No file selected');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [uploadPreviewUrl, setUploadPreviewUrl] = useState<string | null>(null);

  // Preview modal states
  const [previewDoc, setPreviewDoc] = useState<MemberDocument | null>(null);

  useEffect(() => {
    if (!uploadFile || !uploadMimeType?.startsWith('image/')) {
      setUploadPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(uploadFile);
    setUploadPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [uploadFile, uploadMimeType]);

  // Generate initial documents if none exist
  const documents = useMemo<MemberDocument[]>(() => {
    if (member.documents && member.documents.length > 0) {
      return member.documents;
    }

    const initialDocs: MemberDocument[] = [
      {
        id: `DOC-NID-${member.id}`,
        memberId: member.id,
        title: `${member.credentialType} (Biometric Document Scan)`,
        documentType: member.credentialType === 'Passport' ? 'Passport Bio-data' : 'National ID',
        fileFormat: 'PDF',
        fileSize: '1.8 MB',
        referenceNumber: member.credentialNumber || member.nin,
        uploadedAt: member.registeredAt || '2026-08-10 09:30',
        uploadedBy: member.registeredByName || 'Field Mobilizer',
        status:
          member.credentialStatus === 'Valid'
            ? 'Verified'
            : member.credentialStatus === 'Expired'
            ? 'Expired'
            : 'Pending Review',
        verifiedAt: member.verifiedAt || member.registeredAt,
        verifiedBy: 'Senior Registrar Musisi',
        expiryDate: member.credentialExpiryDate || '2028-05-10',
        encryptionStandard: 'AES-256 GCM',
        checksumSha256: '9f8e4a7b3c2d1e0f5a6b7c8d9e0f1a2b3c4d5e6f',
        securityClassification: 'Restricted Official',
        notes: member.reviewerNotes || 'Verified against National Identification & Registration Authority (NIRA).',
      },
      {
        id: `DOC-PHOTO-${member.id}`,
        memberId: member.id,
        title: 'Official Cadre Passport Photograph (CR80 Standard)',
        documentType: 'Passport Photograph',
        fileFormat: 'JPEG',
        fileSize: '840 KB',
        referenceNumber: `BIO-IMG-${member.id}`,
        uploadedAt: member.registeredAt || '2026-08-10 09:30',
        uploadedBy: member.registeredByName || 'Field Mobilizer',
        status: 'Verified',
        verifiedAt: member.verifiedAt || member.registeredAt,
        verifiedBy: 'National Secretariat Admissions',
        expiryDate: '2030-12-31',
        encryptionStandard: 'AES-256 GCM',
        checksumSha256: '3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d',
        securityClassification: 'Identity Biometric',
        notes: 'High-resolution official cadre facial capture meeting CR-80 biometric PVC requirements.',
      },
      {
        id: `DOC-CERT-${member.id}`,
        memberId: member.id,
        title: 'PLU Ground Cadre Orientation & Civic Commission Certificate',
        documentType: 'Cadre Certificate',
        fileFormat: 'PDF',
        fileSize: '2.1 MB',
        referenceNumber: `PLU-CERT-2026-${member.personId?.replace('PLU-P-', '') || '001'}`,
        uploadedAt: member.approvedAt || member.registeredAt || '2026-08-11 14:00',
        uploadedBy: 'Education & Ideology Directorate',
        status: 'Verified',
        verifiedAt: member.approvedAt || member.registeredAt,
        verifiedBy: 'National Secretariat Admissions',
        expiryDate: '2031-10-01',
        encryptionStandard: 'AES-256 GCM',
        checksumSha256: 'b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0',
        securityClassification: 'Cadre Protected',
        notes: 'Completed Cadre Ideology, Patriotism & Civic Discipline Induction Course Level 1.',
      },
    ];

    // If student cadre, add institutional enrollment document
    if (member.isStudent) {
      initialDocs.push({
        id: `DOC-STUD-${member.id}`,
        memberId: member.id,
        title: `Tertiary Student Identification (${member.institution || 'Recognized Tertiary'})`,
        documentType: 'Student ID',
        fileFormat: 'PDF',
        fileSize: '1.2 MB',
        referenceNumber: `STU-REG-${member.nin.substring(2, 8)}`,
        uploadedAt: member.registeredAt || '2026-08-10',
        uploadedBy: member.registeredByName || 'Youth Desk',
        status: 'Verified',
        verifiedAt: member.verifiedAt || member.registeredAt,
        verifiedBy: 'Tertiary Cadre Desk Coordinator',
        expiryDate: '2027-11-30',
        encryptionStandard: 'AES-256 GCM',
        checksumSha256: 'e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9',
        securityClassification: 'Restricted Official',
        notes: `Validated active student affiliation at ${member.institution || 'University'}.`,
      });
    }

    // If diaspora cadre, add residency proof document
    if (member.isDiaspora) {
      initialDocs.push({
        id: `DOC-DIAS-${member.id}`,
        memberId: member.id,
        title: `Diaspora Chapter Residency & Consular Verification Proof`,
        documentType: 'Diaspora Proof',
        fileFormat: 'PDF',
        fileSize: '2.4 MB',
        referenceNumber: `DIAS-UG-${member.diasporaCountry?.substring(0, 3).toUpperCase() || 'INT'}-89`,
        uploadedAt: member.registeredAt || '2026-08-10',
        uploadedBy: member.registeredByName || 'Diaspora Desk',
        status: 'Verified',
        verifiedAt: member.verifiedAt || member.registeredAt,
        verifiedBy: 'Diaspora Affairs Secretariat',
        expiryDate: '2029-06-30',
        encryptionStandard: 'AES-256 GCM',
        checksumSha256: 'a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0',
        securityClassification: 'Restricted Official',
        notes: `Accredited member in good standing under the ${member.diasporaChapter || 'Global'} chapter in ${member.diasporaCountry}.`,
      });
    }

    return initialDocs;
  }, [member]);

  // Filtered documents list
  const filteredDocs = useMemo(() => {
    return documents.filter((doc) => {
      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'Verified' && doc.status === 'Verified') ||
        (statusFilter === 'Pending Review' && doc.status === 'Pending Review') ||
        (statusFilter === 'Expired' && doc.status === 'Expired');

      const matchesSearch =
        searchQuery.trim() === '' ||
        doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        doc.documentType.toLowerCase().includes(searchQuery.toLowerCase()) ||
        doc.referenceNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        doc.uploadedBy.toLowerCase().includes(searchQuery.toLowerCase());

      return matchesStatus && matchesSearch;
    });
  }, [documents, statusFilter, searchQuery]);

  // Summary Metrics
  const metrics = useMemo(() => {
    return {
      total: documents.length,
      verified: documents.filter((d) => d.status === 'Verified').length,
      pending: documents.filter((d) => d.status === 'Pending Review').length,
      expired: documents.filter((d) => d.status === 'Expired').length,
    };
  }, [documents]);

  // Handle uploading and storing a new document
  const handleFileSelection = async (file?: File) => {
    setUploadError(null);
    if (!file) return;
    setUploadStatus('Validating file...');
    try {
      const mimeType = await validateMediaFile(file, { maxBytes: DOCUMENT_FILE_MAX_BYTES, allowPdf: true });
      setUploadFile(file);
      setUploadStorageId(createUploadId());
      setUploadMimeType(mimeType);
      setUploadStatus('File selected');
    } catch (error) {
      setUploadFile(null);
      setUploadStorageId(null);
      setUploadMimeType(null);
      setUploadStatus('Upload failed');
      setUploadError(error instanceof Error ? error.message : 'Unable to use this file.');
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadTitle.trim() || !uploadRef.trim()) return;
    if (!canManageMedia) {
      setUploadStatus('Access denied');
      setUploadError('You are not authorized to upload documents for this member.');
      return;
    }
    if (!uploadFile || !uploadStorageId || !uploadMimeType) {
      setUploadStatus('No file selected');
      setUploadError('Select a JPEG, PNG, WebP, or PDF file before saving.');
      return;
    }

    setIsUploading(true);
    setUploadStatus('Uploading...');
    setUploadError(null);
    try {
      const checksum = await checksumFile(uploadFile);
      await storePrivateMedia(uploadFile, uploadMimeType, uploadStorageId);
      const format: MemberDocument['fileFormat'] =
        uploadMimeType === 'application/pdf'
          ? 'PDF'
          : uploadMimeType === 'image/jpeg'
          ? 'JPEG'
          : uploadMimeType === 'image/png'
          ? 'PNG'
          : 'WebP';
      const newDoc: MemberDocument = {
        id: `DOC-${uploadStorageId}`,
        memberId: member.id,
        title: uploadTitle.trim(),
        documentType: uploadType,
        fileFormat: format,
        fileSize: formatFileSize(uploadFile.size),
        originalFileName: uploadFile.name,
        mimeType: uploadMimeType,
        storageId: uploadStorageId,
        referenceNumber: uploadRef.trim(),
        uploadedAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
        uploadedBy: user?.name || 'Authorized Officer',
        status: 'Pending Review',
        expiryDate: uploadExpiry,
        encryptionStandard: 'Browser-managed local storage; not encrypted',
        checksumSha256: checksum,
        securityClassification:
          uploadType === 'Passport Photograph'
            ? 'Identity Biometric'
            : uploadType === 'Cadre Certificate'
            ? 'Cadre Protected'
            : 'Restricted Official',
        notes: uploadNotes.trim() || 'Uploaded through Cadre Dossier Document Vault. Pending authorized review.',
      };

      const updated = [newDoc, ...documents];
      updateMember(member.id, { documents: updated });
      setUploadStatus('Upload successful — pending review');
      setActionNotice('Document stored on this device. It is pending authorized review and has not been verified.');
      setIsUploadOpen(false);
      setUploadTitle('');
      setUploadRef('');
      setUploadNotes('');
      setUploadFile(null);
      setUploadStorageId(null);
      setUploadMimeType(null);
    } catch (error) {
      setUploadStatus('Upload failed');
      setUploadError(error instanceof Error ? error.message : 'The document could not be saved.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleReplaceDocument = async (doc: MemberDocument, file?: File) => {
    if (!file) return;
    if (!canManageMedia) {
      setActionError('Access denied: you are not authorized to replace documents for this member.');
      return;
    }

    setActionError(null);
    setActionNotice('Uploading replacement file...');
    try {
      const mimeType = await validateMediaFile(file, { maxBytes: DOCUMENT_FILE_MAX_BYTES, allowPdf: true });
      const storageId = createUploadId();
      const checksum = await checksumFile(file);
      await storePrivateMedia(file, mimeType, storageId);
      const fileFormat: MemberDocument['fileFormat'] =
        mimeType === 'application/pdf' ? 'PDF' : mimeType === 'image/jpeg' ? 'JPEG' : mimeType === 'image/png' ? 'PNG' : 'WebP';
      updateMember(member.id, {
        documents: documents.map((item) =>
          item.id === doc.id
            ? {
                ...item,
                storageId,
                mimeType,
                fileFormat,
                fileSize: formatFileSize(file.size),
                originalFileName: file.name,
                uploadedAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
                uploadedBy: user?.name || 'Authorized Officer',
                checksumSha256: checksum,
                status: 'Pending Review',
                verifiedAt: undefined,
                verifiedBy: undefined,
                notes: 'Replaced file; pending authorized review.',
              }
            : item
        ),
      });
      if (doc.storageId) await deletePrivateMedia(doc.storageId);
      setActionNotice('Document file replaced on this device. It is pending authorized review.');
    } catch (error) {
      setActionNotice(null);
      setActionError(error instanceof Error ? error.message : 'The document could not be replaced.');
    }
  };

  const handleDeleteDocument = async (doc: MemberDocument) => {
    if (!canManageMedia) {
      setActionError('Access denied: you are not authorized to remove documents for this member.');
      return;
    }
    setActionError(null);
    try {
      if (doc.storageId) await deletePrivateMedia(doc.storageId);
      updateMember(member.id, { documents: documents.filter((item) => item.id !== doc.id) });
      if (previewDoc?.id === doc.id) setPreviewDoc(null);
      setActionNotice('Document removed from this device.');
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'The document could not be removed.');
    }
  };

  const handleDownloadDocument = async (doc: MemberDocument) => {
    if (!canViewMedia) {
      setActionError('Access denied: you are not authorized to view this document.');
      return;
    }
    if (!doc.storageId) {
      setActionError('No uploaded file is stored for this demo record.');
      return;
    }
    try {
      const stored = await getPrivateMedia(doc.storageId);
      if (!stored) throw new Error('The stored document is unavailable on this device.');
      const url = URL.createObjectURL(stored.blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = (doc.originalFileName || doc.title).replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'The document could not be downloaded.');
    }
  };

  // Handle status toggle for an existing document
  const handleUpdateDocStatus = (docId: string, newStatus: MemberDocument['status']) => {
    const updated = documents.map((doc) => {
      if (doc.id === docId) {
        return {
          ...doc,
          status: newStatus,
          verifiedAt: newStatus === 'Verified' ? new Date().toISOString().replace('T', ' ').substring(0, 16) : doc.verifiedAt,
          verifiedBy: newStatus === 'Verified' ? user?.name || 'Authorized Officer' : doc.verifiedBy,
        };
      }
      return doc;
    });

    updateMember(member.id, { documents: updated });
  };

  // Helper for status badge styling
  const getStatusBadge = (status: MemberDocument['status']) => {
    switch (status) {
      case 'Verified':
        return {
          label: 'Verified & Authentic',
          bg: 'bg-[#218739]/15',
          border: 'border-[#218739]/50',
          text: 'text-[#218739]',
          dot: 'bg-[#218739]',
          icon: CheckCircle2,
        };
      case 'Pending Review':
        return {
          label: 'Pending Review',
          bg: 'bg-[#D99A00]/15',
          border: 'border-[#D99A00]/50',
          text: 'text-[#D99A00]',
          dot: 'bg-[#D99A00]',
          icon: Clock,
        };
      case 'Expired':
        return {
          label: 'Expired Credential',
          bg: 'bg-[#C62828]/15',
          border: 'border-[#C62828]/50',
          text: 'text-[#C62828]',
          dot: 'bg-[#C62828]',
          icon: AlertTriangle,
        };
      default:
        return {
          label: 'Rejected',
          bg: 'bg-[#C62828]/15',
          border: 'border-[#C62828]/50',
          text: 'text-[#C62828]',
          dot: 'bg-[#C62828]',
          icon: AlertTriangle,
        };
    }
  };

  // Helper icon for document type
  const getDocTypeIcon = (type: MemberDocument['documentType']) => {
    switch (type) {
      case 'National ID':
      case 'Voter Card':
        return ShieldCheck;
      case 'Passport Bio-data':
        return Shield;
      case 'Passport Photograph':
        return ImageIcon;
      case 'Cadre Certificate':
        return Award;
      case 'Student ID':
        return CreditCard;
      default:
        return FileText;
    }
  };

  if (!canViewMedia) {
    return (
      <div role="alert" className="rounded-xl border border-amber-700 bg-amber-950/40 p-4 text-sm text-amber-200">
        Access denied. You are not authorized to view this member's protected documents.
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-in fade-in">
      {/* Security Vault Banner */}
      <div className="p-3.5 bg-gradient-to-r from-[#17365D]/30 via-slate-950 to-slate-950 rounded-xl border border-[#1F4E79]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#17365D] border border-[#1F4E79] flex items-center justify-center text-[#F6C744] shrink-0">
            <Lock className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-white">Central Cadre Credential Vault</span>
              <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-amber-950 text-amber-300 border border-amber-800">
                Private local storage
              </span>
            </div>
            <p className="text-slate-400 text-[11px]">
              Files stay in this browser profile; uploaded files remain pending until an authorized officer reviews them.
            </p>
          </div>
        </div>

        {canManageMedia && (
          <button
            type="button"
            onClick={() => {
              setUploadError(null);
              setUploadStatus('No file selected');
              setUploadFile(null);
              setUploadStorageId(null);
              setUploadMimeType(null);
              setIsUploadOpen(true);
            }}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-[#F6C744] hover:bg-[#FFED03] text-[#111111] font-bold text-xs rounded-xl shadow-md transition cursor-pointer self-start sm:self-center shrink-0 border border-[#D99A00]"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Upload Document</span>
          </button>
        )}
      </div>

      {actionNotice && (
        <p role="status" className="rounded-lg border border-emerald-800 bg-emerald-950/40 px-3 py-2 text-xs text-emerald-300">
          {actionNotice}
        </p>
      )}
      {actionError && (
        <p role="alert" className="rounded-lg border border-red-800 bg-red-950/40 px-3 py-2 text-xs text-red-300">
          {actionError}
        </p>
      )}

      {/* Summary Metrics Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
          <span className="text-slate-500 block text-[11px] mb-0.5">Stored Credentials</span>
          <span className="font-mono text-base font-black text-white">{metrics.total} Files</span>
        </div>

        <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
          <span className="text-slate-500 block text-[11px] mb-0.5">Verified & Valid</span>
          <span className="font-mono text-base font-black text-[#218739]">{metrics.verified} Active</span>
        </div>

        <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
          <span className="text-slate-500 block text-[11px] mb-0.5">Pending Review</span>
          <span className="font-mono text-base font-black text-[#D99A00]">{metrics.pending} In Review</span>
        </div>

        <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
          <span className="text-slate-500 block text-[11px] mb-0.5">Expired / Attention</span>
          <span className="font-mono text-base font-black text-[#C62828]">{metrics.expired} Attention</span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-1">
        {/* Status Filters */}
        <div className="flex items-center gap-1.5 overflow-x-auto text-xs py-0.5">
          <button
            type="button"
            onClick={() => setStatusFilter('ALL')}
            className={`px-3 py-1.5 rounded-lg font-bold transition cursor-pointer flex items-center gap-1.5 shrink-0 ${
              statusFilter === 'ALL'
                ? 'bg-[#F6C744] text-[#111111] shadow-xs'
                : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            <span>All Documents</span>
            <span
              className={`px-1.5 py-0.2 rounded text-[10px] font-mono ${
                statusFilter === 'ALL' ? 'bg-[#111111] text-[#F6C744]' : 'bg-slate-800 text-slate-300'
              }`}
            >
              {metrics.total}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter('Verified')}
            className={`px-3 py-1.5 rounded-lg font-bold transition cursor-pointer flex items-center gap-1.5 shrink-0 ${
              statusFilter === 'Verified'
                ? 'bg-[#218739] text-white shadow-xs'
                : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Verified</span>
            <span
              className={`px-1.5 py-0.2 rounded text-[10px] font-mono ${
                statusFilter === 'Verified' ? 'bg-emerald-950 text-white' : 'bg-slate-800 text-slate-300'
              }`}
            >
              {metrics.verified}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter('Pending Review')}
            className={`px-3 py-1.5 rounded-lg font-bold transition cursor-pointer flex items-center gap-1.5 shrink-0 ${
              statusFilter === 'Pending Review'
                ? 'bg-[#D99A00] text-slate-950 shadow-xs'
                : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Pending</span>
            <span
              className={`px-1.5 py-0.2 rounded text-[10px] font-mono ${
                statusFilter === 'Pending Review' ? 'bg-amber-950 text-amber-200' : 'bg-slate-800 text-slate-300'
              }`}
            >
              {metrics.pending}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter('Expired')}
            className={`px-3 py-1.5 rounded-lg font-bold transition cursor-pointer flex items-center gap-1.5 shrink-0 ${
              statusFilter === 'Expired'
                ? 'bg-[#C62828] text-white shadow-xs'
                : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Expired</span>
            <span
              className={`px-1.5 py-0.2 rounded text-[10px] font-mono ${
                statusFilter === 'Expired' ? 'bg-red-950 text-white' : 'bg-slate-800 text-slate-300'
              }`}
            >
              {metrics.expired}
            </span>
          </button>
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-56">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search documents..."
            className="w-full pl-8 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-xs placeholder:text-slate-500 focus:outline-hidden focus:border-[#F6C744]"
          />
        </div>
      </div>

      {/* List View of Documents with Status Indicators */}
      {filteredDocs.length === 0 ? (
        <div className="p-8 text-center bg-slate-950 rounded-2xl border border-slate-800 space-y-2">
          <FileText className="w-8 h-8 text-slate-600 mx-auto" />
          <h4 className="text-white font-bold text-sm">No matching documents found</h4>
          <p className="text-slate-400 text-xs">
            {searchQuery
              ? `No records matching "${searchQuery}". Clear search or adjust filter.`
              : 'Upload identification proofs or official cadre credentials to populate vault.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredDocs.map((doc) => {
            const badge = getStatusBadge(doc.status);
            const StatusIcon = badge.icon;
            const DocIcon = getDocTypeIcon(doc.documentType);

            return (
              <div
                key={doc.id}
                className="p-4 bg-slate-950 rounded-xl border border-slate-800 hover:border-slate-700 transition shadow-xs space-y-3"
              >
                {/* Header row of document card */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
                  <div className="flex items-start gap-3">
                    {doc.storageId && doc.mimeType?.startsWith('image/') ? (
                      <button
                        type="button"
                        onClick={() => setPreviewDoc(doc)}
                        aria-label={`Preview ${doc.title}`}
                        className="h-12 w-16 overflow-hidden rounded-lg border border-[#1F4E79]/50 bg-slate-900"
                      >
                        <PrivateMediaPreview storageId={doc.storageId} alt={`${doc.title} thumbnail`} className="h-full w-full object-contain" />
                      </button>
                    ) : (
                      <div className="w-10 h-10 rounded-xl bg-[#17365D]/30 border border-[#1F4E79]/50 flex items-center justify-center text-[#F6C744] shrink-0 mt-0.5">
                        <DocIcon className="w-5 h-5" />
                      </div>
                    )}
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-extrabold text-white text-sm">{doc.title}</h4>
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-900 text-slate-300 border border-slate-800">
                          {doc.documentType}
                        </span>
                        <span className="px-1.5 py-0.2 rounded text-[10px] font-mono text-sky-400 bg-sky-950/40 border border-sky-900/60">
                          {doc.securityClassification}
                        </span>
                      </div>

                      <p className="text-[11px] text-slate-400 mt-0.5 flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-amber-400/90 font-semibold">Ref: {doc.referenceNumber}</span>
                        <span>&bull;</span>
                        <span>{doc.fileFormat} &bull; {doc.fileSize}</span>
                        <span>&bull;</span>
                        <span>Uploaded {doc.uploadedAt} by {doc.uploadedBy}</span>
                      </p>
                    </div>
                  </div>

                  {/* Status Indicator Badge */}
                  <div className="flex items-center gap-2 self-start sm:self-center shrink-0">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold border ${badge.bg} ${badge.border} ${badge.text}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                      <StatusIcon className="w-3.5 h-3.5 shrink-0" />
                      <span>{badge.label}</span>
                    </span>
                  </div>
                </div>

                {/* Metadata & Verification Details */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-2.5 bg-slate-900/60 rounded-lg border border-slate-800/80 text-[11px]">
                  <div>
                    <span className="text-slate-500 block text-[10px] uppercase font-bold tracking-wider">
                      Verification Verification Desk
                    </span>
                    <span className="text-slate-200 font-medium">
                      {doc.verifiedBy ? `${doc.verifiedBy} (${doc.verifiedAt})` : 'Pending officer validation'}
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-500 block text-[10px] uppercase font-bold tracking-wider">
                      Validity Expiration
                    </span>
                    <span
                      className={`font-mono font-medium ${
                        doc.status === 'Expired' ? 'text-[#C62828] font-bold' : 'text-slate-200'
                      }`}
                    >
                      {doc.expiryDate || 'Permanent / Non-expiring'}
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-500 block text-[10px] uppercase font-bold tracking-wider">
                      Integrity Checksum
                    </span>
                    <span className="font-mono text-slate-400 truncate block">
                      SHA-256: {doc.checksumSha256.substring(0, 16)}...
                    </span>
                  </div>
                </div>

                {/* Notes if available */}
                {doc.notes && (
                  <p className="text-xs text-slate-400 italic bg-slate-900/30 px-3 py-1.5 rounded-md border border-slate-800/50">
                    &ldquo;{doc.notes}&rdquo;
                  </p>
                )}

                {/* Action Bar for this Document */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-900">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewDoc(doc)}
                      className="flex items-center gap-1.5 px-3 py-1 bg-slate-900 hover:bg-slate-800 text-slate-200 hover:text-white rounded-lg border border-slate-800 text-xs font-semibold transition cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 text-[#F6C744]" />
                      <span>Inspect Document</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleDownloadDocument(doc)}
                      className="flex items-center gap-1.5 px-3 py-1 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white rounded-lg border border-slate-800 text-xs font-medium transition cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download Copy</span>
                    </button>
                    {canManageMedia && doc.storageId && (
                      <>
                        <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white">
                          <Camera className="h-3.5 w-3.5" />
                          <span>Replace file</span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp,application/pdf"
                            capture="environment"
                            className="sr-only"
                            onChange={(event) => {
                              void handleReplaceDocument(doc, event.target.files?.[0]);
                              event.target.value = '';
                            }}
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => void handleDeleteDocument(doc)}
                          aria-label={`Remove ${doc.title}`}
                          className="rounded-lg border border-red-900/70 bg-slate-900 p-1.5 text-red-300 transition hover:bg-red-950"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                  </div>

                  {/* Officer Status Management Actions */}
                  {canVerify && (
                    <div className="flex items-center gap-1.5">
                      {doc.status !== 'Verified' && (
                        <button
                          type="button"
                          onClick={() => handleUpdateDocStatus(doc.id, 'Verified')}
                          className="px-2.5 py-1 bg-[#218739]/20 hover:bg-[#218739]/30 text-[#218739] border border-[#218739]/50 rounded-lg text-[11px] font-bold transition cursor-pointer"
                        >
                          Mark Verified
                        </button>
                      )}
                      {doc.status !== 'Pending Review' && (
                        <button
                          type="button"
                          onClick={() => handleUpdateDocStatus(doc.id, 'Pending Review')}
                          className="px-2.5 py-1 bg-[#D99A00]/20 hover:bg-[#D99A00]/30 text-[#D99A00] border border-[#D99A00]/50 rounded-lg text-[11px] font-bold transition cursor-pointer"
                        >
                          Flag Review
                        </button>
                      )}
                      {doc.status !== 'Expired' && (
                        <button
                          type="button"
                          onClick={() => handleUpdateDocStatus(doc.id, 'Expired')}
                          className="px-2.5 py-1 bg-[#C62828]/20 hover:bg-[#C62828]/30 text-[#C62828] border border-[#C62828]/50 rounded-lg text-[11px] font-bold transition cursor-pointer"
                        >
                          Mark Expired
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

      {/* Upload Identification Proof Modal */}
      {isUploadOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-5 text-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#F6C744]/20 border border-[#F6C744]/40 flex items-center justify-center text-[#F6C744]">
                  <Plus className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-white">Upload Member Credential</h3>
                  <p className="text-[11px] text-slate-400">Add secure identification proof to member vault</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsUploadOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-400 mb-1 font-semibold">Credential Category</label>
                <select
                  value={uploadType}
                  onChange={(e) => {
                    const val = e.target.value as MemberDocument['documentType'];
                    setUploadType(val);
                    if (!uploadTitle) {
                      setUploadTitle(`${val} Verification Document`);
                    }
                  }}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-hidden focus:border-[#F6C744]"
                >
                  <option value="National ID">National ID (NIRA Card Scan)</option>
                  <option value="Passport Bio-data">Passport Bio-data Page</option>
                  <option value="Passport Photograph">Official Passport Photograph</option>
                  <option value="Voter Card">Voter Registration Card</option>
                  <option value="Cadre Certificate">Cadre Induction Certificate</option>
                  <option value="Student ID">Student Identification / Guild Card</option>
                  <option value="Diaspora Proof">Diaspora Residency / Consular Letter</option>
                  <option value="Recommendation Letter">Ward / District Endorsement Letter</option>
                  <option value="Supporting Document">Supporting Document</option>
                  <option value="Other Authorized Evidence">Other Authorized Evidence</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-semibold">Document Title / Label</label>
                <input
                  type="text"
                  required
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  placeholder="e.g. NIRA National ID Card Scan (Front & Back)"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-hidden focus:border-[#F6C744]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Reference / Identifier</label>
                  <input
                    type="text"
                    required
                    value={uploadRef}
                    onChange={(e) => setUploadRef(e.target.value)}
                    placeholder="e.g. CM840192834XYZ"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white font-mono focus:outline-hidden focus:border-[#F6C744]"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Expiration Date</label>
                  <input
                    type="date"
                    value={uploadExpiry}
                    onChange={(e) => setUploadExpiry(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-hidden focus:border-[#F6C744]"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950 p-3">
                <label className="flex cursor-pointer items-center gap-2 text-slate-200 font-semibold">
                  {uploadMimeType?.startsWith('image/') ? <Camera className="h-4 w-4 text-amber-400" /> : <FileText className="h-4 w-4 text-amber-400" />}
                  Select document image or PDF
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    capture="environment"
                    className="sr-only"
                    onChange={(event) => {
                      void handleFileSelection(event.target.files?.[0]);
                      event.target.value = '';
                    }}
                  />
                </label>
                <p className="mt-1 text-[10px] text-slate-500">
                  {uploadFile ? `${uploadFile.name} · ${formatFileSize(uploadFile.size)}` : 'JPEG, PNG, WebP, or PDF · maximum 10 MB'}
                </p>
                {uploadPreviewUrl && (
                  <img
                    src={uploadPreviewUrl}
                    alt="Selected document image preview"
                    className="mt-2 max-h-32 max-w-full rounded-lg border border-slate-700 object-contain"
                  />
                )}
                {uploadStatus && (
                  <p role="status" className={`mt-1 text-[11px] ${uploadStatus === 'Upload failed' || uploadStatus === 'Access denied' ? 'text-red-400' : 'text-slate-400'}`}>
                    {uploadStatus}
                  </p>
                )}
                {uploadError && <p role="alert" className="mt-1 text-[11px] text-red-400">{uploadError}</p>}
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-semibold">Verification Notes</label>
                <textarea
                  rows={2}
                  value={uploadNotes}
                  onChange={(e) => setUploadNotes(e.target.value)}
                  placeholder="Reviewer remarks or verification check notes..."
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-hidden focus:border-[#F6C744]"
                />
              </div>

              <div className="p-2.5 bg-slate-950 rounded-lg border border-amber-900/70 text-[11px] text-amber-200 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                <span>This demo stores files in this browser only and does not encrypt or upload them to a server. New files remain pending review.</span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsUploadOpen(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-xl transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUploading}
                  className="px-5 py-2 bg-[#F6C744] hover:bg-[#FFED03] text-[#111111] font-bold rounded-xl shadow-md transition cursor-pointer border border-[#D99A00] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isUploading ? 'Uploading...' : 'Store Document'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Document Inspection / Preview Dialog */}
      {previewDoc && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-2xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] text-slate-200">
            {/* Modal Header */}
            <div className="p-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <FileText className="w-5 h-5 text-[#F6C744]" />
                <div>
                  <h3 className="font-extrabold text-white text-sm">{previewDoc.title}</h3>
                  <p className="text-[11px] text-slate-400">
                    Ref: <span className="font-mono text-amber-400">{previewDoc.referenceNumber}</span> &bull; {previewDoc.securityClassification}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Simulated Secure Document Viewer Canvas */}
            <div className="flex-1 overflow-y-auto p-6 bg-slate-950 space-y-5">
              {previewDoc.storageId ? (
                <div className="flex min-h-64 max-h-[60vh] items-center justify-center overflow-hidden rounded-xl border border-slate-800 bg-black">
                  <PrivateMediaPreview
                    storageId={previewDoc.storageId}
                    alt={`${previewDoc.title} full preview`}
                    className="h-full max-h-[60vh] w-full object-contain"
                  />
                </div>
              ) : (
                <div role="status" className="rounded-xl border border-slate-800 bg-slate-900 p-6 text-center text-xs text-slate-400">
                  No uploaded file is stored for this demo document record.
                </div>
              )}
              {!previewDoc.storageId && (
              <div className="bg-white rounded-2xl p-6 sm:p-8 text-slate-900 shadow-xl border border-slate-300 relative overflow-hidden">
                {/* Official Watermark */}
                <div className="absolute right-[-20px] bottom-[-20px] opacity-10 pointer-events-none">
                  <PluLogo size={220} />
                </div>

                {/* Document Top Bar */}
                <div className="border-b-2 border-slate-900 pb-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <PluLogo size={36} />
                    <div>
                      <h4 className="font-black text-xs uppercase tracking-tight text-slate-950">
                        PATRIOTIC LEAGUE OF UGANDA (PLU)
                      </h4>
                      <p className="text-[10px] font-bold text-slate-600">
                        Central Credential Verification Bureau &bull; Secure Dossier Archive
                      </p>
                    </div>
                  </div>
                  <div className="text-right text-[10px] font-mono text-slate-600">
                    <span className="block font-bold text-slate-900">CLASSIFIED OFFICIAL</span>
                    <span>DOC ID: {previewDoc.id}</span>
                  </div>
                </div>

                {/* Document Sheet Body */}
                <div className="py-6 space-y-4">
                  <div className="flex items-center justify-between bg-amber-50 p-3 rounded-xl border border-amber-200">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-amber-800 block">Verified Bearer</span>
                      <span className="font-black text-sm text-slate-950">{member.fullName}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] font-bold uppercase text-amber-800 block">Canonical Person ID</span>
                      <span className="font-mono font-black text-sm text-slate-950">{member.personId || member.id}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-[10px] font-bold text-slate-500 uppercase block">Document Classification</span>
                      <span className="font-bold text-slate-900">{previewDoc.documentType}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-500 uppercase block">Civil Registry Reference</span>
                      <span className="font-mono font-bold text-slate-900">{previewDoc.referenceNumber}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-500 uppercase block">Verification Status</span>
                      <span className="font-bold text-[#218739]">{previewDoc.status}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-500 uppercase block">Document Expiry Date</span>
                      <span className="font-medium text-slate-900">{previewDoc.expiryDate || 'Indefinite'}</span>
                    </div>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1 text-xs">
                    <span className="text-[10px] font-bold text-slate-500 uppercase block">Inspector & Reviewer Notes</span>
                    <p className="text-slate-800 italic">
                      &ldquo;{previewDoc.notes || 'Document verified against national register with zero security alerts.'}&rdquo;
                    </p>
                  </div>
                </div>

                {/* Document Security Seal Footer */}
                <div className="border-t-2 border-slate-900 pt-3 flex items-center justify-between text-[9px] text-slate-600">
                  <div>
                    <span className="font-mono block">ENCRYPTION: {previewDoc.encryptionStandard}</span>
                    <span className="font-mono">CHECKSUM: {previewDoc.checksumSha256}</span>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-[#218739] block">&check; INTEGRITY VERIFIED</span>
                    <span>National Secretariat Archive</span>
                  </div>
                </div>
              </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between">
              <button
                type="button"
                onClick={() => void handleDownloadDocument(previewDoc)}
                className="flex items-center gap-1.5 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl text-xs transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Secure Copy</span>
              </button>

              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="px-5 py-2 bg-[#F6C744] hover:bg-[#FFED03] text-[#111111] font-bold rounded-xl text-xs transition cursor-pointer border border-[#D99A00]"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
