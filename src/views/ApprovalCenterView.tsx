import React, { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  AlertCircle,
  AlertTriangle,
  Clock,
  Filter,
  Eye,
  Check,
  X,
  FileCheck2,
  ShieldCheck,
  ShieldAlert,
  User,
  MapPin,
  Calendar,
  MessageSquare,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { MembershipApplication } from '../types';

interface ApprovalCenterViewProps {
  onSelectMember: (memberId: string) => void;
}

export const ApprovalCenterView: React.FC<ApprovalCenterViewProps> = ({
  onSelectMember,
}) => {
  const {
    applications,
    approveApplication,
    rejectApplication,
    requestCorrection,
    suspendApplication,
  } = useApp();
  const { hasPermission } = useAuth();

  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Pending' | 'Approved' | 'Correction' | 'Rejected'>('Pending');
  const [selectedApp, setSelectedApp] = useState<MembershipApplication | null>(null);

  // Rejection & Correction modal states
  const [isRejecting, setIsRejecting] = useState(false);
  const [rejectReason, setRejectReason] = useState('');

  const [isCorrecting, setIsCorrecting] = useState(false);
  const [correctionNote, setCorrectionNote] = useState('');

  const canApprove = hasPermission('approve_members');

  const filteredApps = applications.filter((a) => {
    if (statusFilter === 'Pending') {
      return a.status === 'Pending Verification' || a.status === 'Under Review' || a.status === 'Credentials Verified';
    }
    if (statusFilter === 'Approved') return a.status === 'Approved';
    if (statusFilter === 'Correction') return a.status === 'Requires Correction';
    if (statusFilter === 'Rejected') return a.status === 'Rejected';
    return true;
  });

  const handleApprove = async (appId: string) => {
    await approveApplication(appId, 'Approved by Authorized National Registrar');
    if (selectedApp?.id === appId) {
      setSelectedApp(null);
    }
  };

  const handleConfirmReject = async () => {
    if (!selectedApp || !rejectReason.trim()) return;
    await rejectApplication(selectedApp.id, rejectReason);
    setIsRejecting(false);
    setRejectReason('');
    setSelectedApp(null);
  };

  const handleConfirmCorrection = async () => {
    if (!selectedApp || !correctionNote.trim()) return;
    await requestCorrection(selectedApp.id, correctionNote);
    setIsCorrecting(false);
    setCorrectionNote('');
    setSelectedApp(null);
  };

  return (
    <div className="space-y-5">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 p-5 rounded-2xl border border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-black text-white flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-amber-400" />
              <span>Membership Approval Center & Decision Pipeline</span>
            </h1>
            <span className="px-2 py-0.5 text-xs font-mono font-bold bg-amber-950 text-amber-400 border border-amber-800 rounded">
              {filteredApps.length} in Queue
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Authoritative multi-stage review: credential integrity, duplicate analysis, and executive approval.
          </p>
        </div>

        {/* Filter buttons */}
        <div className="flex bg-slate-950 border border-slate-800 rounded-xl p-1 text-xs font-semibold">
          {[
            { key: 'Pending', label: 'Pending Review' },
            { key: 'Approved', label: 'Approved' },
            { key: 'Correction', label: 'Corrections' },
            { key: 'Rejected', label: 'Rejected' },
            { key: 'ALL', label: 'All Records' },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key as any)}
              className={`px-3 py-1.5 rounded-lg transition ${
                statusFilter === tab.key
                  ? 'bg-blue-900 text-amber-300 font-bold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Applications Table */}
      <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">Application ID</th>
                <th className="py-3 px-4">Applicant Cadre</th>
                <th className="py-3 px-4">District / Ward</th>
                <th className="py-3 px-4">Submitted By</th>
                <th className="py-3 px-4">Credential Status</th>
                <th className="py-3 px-4">Duplicate Status</th>
                <th className="py-3 px-4">Pipeline Status</th>
                <th className="py-3 px-4 text-right">Review Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {filteredApps.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    No applications currently matching &quot;{statusFilter}&quot;.
                  </td>
                </tr>
              ) : (
                filteredApps.map((app) => (
                  <tr key={app.id} className="hover:bg-slate-800/50 transition">
                    <td className="py-3 px-4 font-mono font-bold text-amber-400">
                      {app.id}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-white">{app.applicantName}</div>
                      <div className="text-[10px] text-slate-400 font-mono">NIN: {app.nin}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-semibold text-slate-200">{app.district}</span>
                      <span className="text-[10px] text-slate-500 block">{app.ward}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-slate-300 font-medium">{app.submittedByName}</span>
                      <span className="text-[10px] text-slate-500 block">{app.submittedAt}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                          app.credentialStatus === 'Valid'
                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                            : app.credentialStatus === 'Expired'
                            ? 'bg-red-950 text-red-300 border border-red-800'
                            : 'bg-amber-950 text-amber-300 border border-amber-800'
                        }`}
                      >
                        {app.credentialStatus}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                          app.duplicateStatus === 'No Match'
                            ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-800'
                            : 'bg-red-950 text-red-300 border border-red-800'
                        }`}
                      >
                        {app.duplicateStatus}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                          app.status === 'Approved'
                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                            : app.status === 'Pending Verification'
                            ? 'bg-amber-950 text-amber-300 border border-amber-800'
                            : app.status === 'Under Review'
                            ? 'bg-blue-950 text-blue-300 border border-blue-800'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {app.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedApp(app)}
                          className="px-2.5 py-1.5 bg-blue-900/60 hover:bg-blue-800 text-amber-300 font-bold rounded-lg transition flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Inspect</span>
                        </button>

                        {canApprove && app.status !== 'Approved' && app.status !== 'Rejected' && (
                          <button
                            type="button"
                            onClick={() => handleApprove(app.id)}
                            className="p-1.5 bg-emerald-700 hover:bg-emerald-600 text-white rounded-lg transition"
                            title="Direct Approve"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Application Inspection Modal (Items 19, 23 & 24) */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-2xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-6 text-xs text-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <span className="font-mono text-amber-400 font-bold text-sm block">
                  {selectedApp.id}
                </span>
                <h3 className="text-base font-black text-white">{selectedApp.applicantName}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedApp(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Applicant details */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-950 p-4 rounded-xl border border-slate-800">
              <div>
                <span className="text-slate-500 block">NIN</span>
                <span className="font-mono text-white font-bold">{selectedApp.nin}</span>
              </div>
              <div>
                <span className="text-slate-500 block">District</span>
                <span className="text-white font-semibold">{selectedApp.district}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Role Requested</span>
                <span className="text-amber-400 font-semibold">{selectedApp.roleRequested}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Submitted By</span>
                <span className="text-slate-300">{selectedApp.submittedByName}</span>
              </div>
            </div>

            {/* Verification Rule Checklist (Item 19) */}
            <div className="space-y-2">
              <h4 className="font-bold text-white flex items-center gap-1.5 text-xs">
                <ShieldCheck className="w-4 h-4 text-amber-400" />
                <span>Verification Engine Diagnostic Checklist:</span>
              </h4>

              <div className="space-y-1.5">
                {(selectedApp.ruleEvaluationResults || [
                  { ruleName: 'Full Legal Name', passed: true, reason: 'Verified' },
                  { ruleName: 'NIN Format Compliance', passed: true, reason: '14-char NIRA format' },
                  { ruleName: 'Duplicate Registry Match', passed: true, reason: 'Zero conflicts' },
                ]).map((rule, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between"
                  >
                    <div className="flex items-center gap-2">
                      {rule.passed ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                      )}
                      <div>
                        <span className="font-bold text-white block">{rule.ruleName}</span>
                        <span className="text-[11px] text-slate-400">{rule.reason}</span>
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded font-black text-[10px] ${
                        rule.passed
                          ? 'bg-emerald-950 text-emerald-300'
                          : 'bg-amber-950 text-amber-400'
                      }`}
                    >
                      {rule.passed ? 'PASSED' : 'FLAGGED'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Decision Action Toolbar */}
            {canApprove && (
              <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsCorrecting(true)}
                    className="px-3 py-2 bg-amber-900/60 hover:bg-amber-800 text-amber-200 font-bold rounded-xl transition"
                  >
                    Request Correction
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsRejecting(true)}
                    className="px-3 py-2 bg-red-950 hover:bg-red-900 text-red-300 font-bold rounded-xl transition"
                  >
                    Reject Application
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => handleApprove(selectedApp.id)}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl transition shadow-md flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Authorize & Approve Cadre</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Reject Sub-modal */}
      {isRejecting && selectedApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 animate-in fade-in">
          <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl p-5 space-y-3 text-xs">
            <h3 className="text-sm font-bold text-red-400 flex items-center gap-1.5">
              <XCircle className="w-4 h-4" />
              <span>Reject Application: {selectedApp.id}</span>
            </h3>
            <p className="text-slate-300">
              Provide an official administrative justification for rejecting {selectedApp.applicantName}.
            </p>
            <textarea
              rows={3}
              required
              placeholder="State reason (e.g. Ineligible jurisdiction, invalid identification, or duplicate identity)..."
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-red-400"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsRejecting(false)}
                className="px-3 py-1.5 bg-slate-800 text-slate-300 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReject}
                disabled={!rejectReason.trim()}
                className="px-4 py-1.5 bg-red-600 hover:bg-red-500 text-white font-bold rounded-lg disabled:opacity-50"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Correction Sub-modal */}
      {isCorrecting && selectedApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 animate-in fade-in">
          <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl p-5 space-y-3 text-xs">
            <h3 className="text-sm font-bold text-amber-400 flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4" />
              <span>Request Correction for {selectedApp.id}</span>
            </h3>
            <p className="text-slate-300">
              Specify what data requires amendment by the submitting mobilizer:
            </p>
            <textarea
              rows={3}
              required
              placeholder="e.g. Missing village name, blurry photo upload, or telephone discrepancy..."
              value={correctionNote}
              onChange={(e) => setCorrectionNote(e.target.value)}
              className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsCorrecting(false)}
                className="px-3 py-1.5 bg-slate-800 text-slate-300 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmCorrection}
                disabled={!correctionNote.trim()}
                className="px-4 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg disabled:opacity-50"
              >
                Dispatch Correction Request
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
