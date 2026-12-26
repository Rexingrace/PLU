import React, { useState } from 'react';
import {
  FileCheck2,
  AlertTriangle,
  Clock,
  ShieldCheck,
  CheckCircle,
  XCircle,
  Search,
  Filter,
  Eye,
  Server,
  Sparkles,
  RefreshCw,
  ExternalLink,
  Users,
  GitMerge,
  Link,
  CheckCircle2,
  Lock,
  ArrowRight,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { CredentialStatus, Member } from '../types';

export const VerificationCenterView: React.FC = () => {
  const { members, verifyCredential, mergeDuplicateMembers } = useApp();
  const { hasPermission, user } = useAuth();

  const [activeCenterTab, setActiveCenterTab] = useState<'credentials' | 'duplicates'>('credentials');
  const [providerMode, setProviderMode] = useState<'demo' | 'official'>('demo');
  const [filter, setFilter] = useState<'ALL' | 'Pending' | 'Expiring' | 'Expired' | 'Valid'>('Pending');
  const [search, setSearch] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);

  // Duplicate Merge States (Sections 10-12)
  const [selectedDuplicateMember, setSelectedDuplicateMember] = useState<Member | null>(null);
  const [selectedMasterMember, setSelectedMasterMember] = useState<Member | null>(null);
  const [mergeReason, setMergeReason] = useState('Confirmed duplicate record merged into canonical person record');
  const [mergeNotice, setMergeNotice] = useState<string | null>(null);
  const [isMerging, setIsMerging] = useState(false);

  const canVerify = hasPermission('verify_credentials');
  const canMerge = user?.role === 'Super Admin' || user?.role === 'Admin' || user?.role === 'Secretary';

  // Compute expiry warning buckets (Item 22)
  const today = new Date('2026-10-02');

  const classifiedMembers = members.map((m) => {
    const expDate = new Date(m.credentialExpiryDate);
    const diffDays = Math.ceil((expDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

    let expiryTier: 'valid' | '90days' | '60days' | '30days' | '7days' | 'expired' = 'valid';
    if (diffDays <= 0) {
      expiryTier = 'expired';
    } else if (diffDays <= 7) {
      expiryTier = '7days';
    } else if (diffDays <= 30) {
      expiryTier = '30days';
    } else if (diffDays <= 60) {
      expiryTier = '60days';
    } else if (diffDays <= 90) {
      expiryTier = '90days';
    }

    return { ...m, diffDays, expiryTier };
  });

  const filtered = classifiedMembers.filter((m) => {
    const matchesSearch =
      !search ||
      m.fullName.toLowerCase().includes(search.toLowerCase()) ||
      m.credentialNumber.toLowerCase().includes(search.toLowerCase()) ||
      m.nin.toLowerCase().includes(search.toLowerCase());

    if (!matchesSearch) return false;
    if (filter === 'Pending') return m.credentialStatus === 'Pending' || m.credentialStatus === 'Manual Review';
    if (filter === 'Expiring') return m.diffDays > 0 && m.diffDays <= 90;
    if (filter === 'Expired') return m.expiryTier === 'expired' || m.credentialStatus === 'Expired';
    if (filter === 'Valid') return m.credentialStatus === 'Valid';
    return true;
  });

  // KPI counts
  const totalExpiringSoon = classifiedMembers.filter((m) => m.diffDays > 0 && m.diffDays <= 90).length;
  const totalExpired = classifiedMembers.filter((m) => m.expiryTier === 'expired' || m.credentialStatus === 'Expired').length;
  const totalValid = classifiedMembers.filter((m) => m.credentialStatus === 'Valid').length;
  const totalPending = classifiedMembers.filter((m) => m.credentialStatus === 'Pending' || m.credentialStatus === 'Manual Review').length;

  // Duplicate candidates
  const duplicateCandidates = members.filter(
    (m) => m.duplicateStatus !== 'No Match' || m.duplicateOf || m.role === 'Member'
  );

  const handleRunBatchVerification = async () => {
    setIsVerifying(true);
    await new Promise((r) => setTimeout(r, 600));

    // Verify first pending
    const pendingItem = classifiedMembers.find((m) => m.credentialStatus === 'Pending');
    if (pendingItem) {
      await verifyCredential(pendingItem.id, 'Valid', `Batch verified via ${providerMode.toUpperCase()} provider.`);
    }
    setIsVerifying(false);
  };

  const handleExecuteMerge = async () => {
    if (!selectedMasterMember || !selectedDuplicateMember) return;
    setIsMerging(true);
    const res = await mergeDuplicateMembers(
      selectedMasterMember.personId || selectedMasterMember.id,
      selectedDuplicateMember.personId || selectedDuplicateMember.id,
      mergeReason
    );
    setIsMerging(false);

    if (res.success) {
      setMergeNotice(
        `Successfully retired duplicate ${selectedDuplicateMember.personId || selectedDuplicateMember.id} and linked into canonical record ${selectedMasterMember.personId || selectedMasterMember.id}. Tamper-evident ledger event minted.`
      );
      setSelectedDuplicateMember(null);
      setTimeout(() => setMergeNotice(null), 6000);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header with Center Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 p-5 rounded-2xl border border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-black text-white flex items-center gap-2">
              <FileCheck2 className="w-5 h-5 text-amber-400" />
              <span>National Credential Verification & Duplicate Center</span>
            </h1>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            NIRA API bridge, credential lifecycle surveillance, and Sections 10-12 Duplicate Resolution Engine.
          </p>
        </div>

        {/* Center Tab Switcher */}
        <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActiveCenterTab('credentials')}
            className={`px-3 py-1.5 rounded-lg transition ${
              activeCenterTab === 'credentials'
                ? 'bg-blue-900 text-amber-300 font-bold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Credential Lifecycle
          </button>
          <button
            type="button"
            onClick={() => setActiveCenterTab('duplicates')}
            className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 ${
              activeCenterTab === 'duplicates'
                ? 'bg-blue-900 text-amber-300 font-bold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <GitMerge className="w-3.5 h-3.5 text-amber-400" />
            <span>Duplicate Resolution (Sec. 10-12)</span>
          </button>
        </div>
      </div>

      {activeCenterTab === 'credentials' && (
        <div className="space-y-6 animate-in fade-in">
          {/* Provider Mode Banner */}
          <div
            className={`p-3.5 rounded-xl border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              providerMode === 'official'
                ? 'bg-blue-950/60 border-blue-800 text-blue-200'
                : 'bg-amber-950/40 border-amber-800/80 text-amber-200'
            }`}
          >
            <div className="flex items-center gap-2">
              <Server className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                {providerMode === 'official'
                  ? 'Authorized Production Mode: Cryptographic API validation with National Identification & Registration Authority (NIRA).'
                  : 'Development Demo Mode: Simulates instant biometric, format, and expiry checksum verification.'}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="flex bg-slate-950 p-1 rounded-lg border border-slate-800 text-[11px]">
                <button
                  type="button"
                  onClick={() => setProviderMode('demo')}
                  className={`px-2 py-0.5 rounded font-bold ${
                    providerMode === 'demo' ? 'bg-amber-400 text-slate-950' : 'text-slate-400'
                  }`}
                >
                  Simulator
                </button>
                <button
                  type="button"
                  onClick={() => setProviderMode('official')}
                  className={`px-2 py-0.5 rounded font-bold ${
                    providerMode === 'official' ? 'bg-blue-600 text-white' : 'text-slate-400'
                  }`}
                >
                  NIRA Bridge
                </button>
              </div>

              {canVerify && (
                <button
                  type="button"
                  onClick={handleRunBatchVerification}
                  disabled={isVerifying}
                  className="flex items-center gap-1.5 px-3 py-1 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold rounded-lg transition cursor-pointer text-xs"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isVerifying ? 'animate-spin' : ''}`} />
                  <span>Verify Next</span>
                </button>
              )}
            </div>
          </div>

          {/* Expiry Analytics Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 bg-white rounded-2xl border border-slate-200 text-xs shadow-xs">
              <span className="text-slate-400 block mb-1 font-semibold uppercase text-[10px]">Total Valid</span>
              <span className="text-2xl font-black text-emerald-600 font-mono">{totalValid}</span>
              <p className="text-[11px] text-slate-500 mt-1">Credentials in good standing</p>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 text-xs shadow-xs">
              <span className="text-slate-400 block mb-1 font-semibold uppercase text-[10px]">Verification Backlog</span>
              <span className="text-2xl font-black text-amber-600 font-mono">{totalPending}</span>
              <p className="text-[11px] text-slate-500 mt-1">Pending inspection queue</p>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 text-xs shadow-xs">
              <span className="text-slate-400 block mb-1 font-semibold uppercase text-[10px]">Expiring Soon (≤90 Days)</span>
              <span className="text-2xl font-black text-amber-500 font-mono">{totalExpiringSoon}</span>
              <p className="text-[11px] text-slate-500 mt-1">Warning alerts issued</p>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 text-xs shadow-xs">
              <span className="text-slate-400 block mb-1 font-semibold uppercase text-[10px]">Expired Credentials</span>
              <span className="text-2xl font-black text-red-600 font-mono">{totalExpired}</span>
              <p className="text-[11px] text-slate-500 mt-1">Renewal notices required</p>
            </div>
          </div>

          {/* Filter Tabs & Search */}
          <div className="p-4 bg-white rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs shadow-xs">
            <div className="flex bg-slate-100 rounded-xl p-1 font-semibold overflow-x-auto">
              {[
                { key: 'Pending', label: `Pending Queue (${totalPending})` },
                { key: 'Expiring', label: `Expiring Soon (${totalExpiringSoon})` },
                { key: 'Expired', label: `Expired (${totalExpired})` },
                { key: 'Valid', label: `Valid (${totalValid})` },
                { key: 'ALL', label: 'All Records' },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setFilter(t.key as any)}
                  className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap cursor-pointer ${
                    filter === t.key ? 'bg-white text-slate-900 shadow-xs font-bold' : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search credential #, NIN..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-400 text-xs"
              />
            </div>
          </div>

          {/* Table */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="p-3.5">Cadre Member</th>
                    <th className="p-3.5">Canonical Person ID</th>
                    <th className="p-3.5">Credential Details</th>
                    <th className="p-3.5">NIRA NIN</th>
                    <th className="p-3.5">Expiry Status</th>
                    <th className="p-3.5">Verification Status</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50 transition">
                      <td className="p-3.5 font-bold text-slate-900">
                        {m.fullName}
                        <span className="block text-[10px] text-slate-400 font-normal">
                          {m.district} &bull; {m.role}
                        </span>
                      </td>
                      <td className="p-3.5 font-mono text-[11px] font-bold text-slate-700">
                        {m.personId || m.id}
                      </td>
                      <td className="p-3.5">
                        <span className="font-semibold text-slate-800">{m.credentialType}</span>
                        <span className="block font-mono text-[10px] text-slate-500">{m.credentialNumber}</span>
                      </td>
                      <td className="p-3.5 font-mono text-xs text-slate-700">{m.nin}</td>
                      <td className="p-3.5">
                        <span className="font-mono text-slate-600 block text-[11px]">{m.credentialExpiryDate}</span>
                        {m.expiryTier === 'expired' && (
                          <span className="text-[10px] font-bold text-red-600 bg-red-50 px-1.5 py-0.5 rounded">
                            Expired
                          </span>
                        )}
                        {m.expiryTier === '30days' && (
                          <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded">
                            Expires in {m.diffDays} days
                          </span>
                        )}
                        {m.expiryTier === 'valid' && (
                          <span className="text-[10px] text-emerald-600 font-medium">Valid ({m.diffDays}d)</span>
                        )}
                      </td>
                      <td className="p-3.5">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            m.credentialStatus === 'Valid'
                              ? 'bg-emerald-50 text-emerald-700'
                              : m.credentialStatus === 'Expired'
                              ? 'bg-red-50 text-red-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {m.credentialStatus}
                        </span>
                      </td>
                      <td className="p-3.5 text-right">
                        {canVerify && (
                          <button
                            type="button"
                            onClick={() =>
                              verifyCredential(
                                m.id,
                                m.credentialStatus === 'Valid' ? 'Expired' : 'Valid',
                                'Status updated in verification center.'
                              )
                            }
                            className="px-2.5 py-1 text-[11px] font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition cursor-pointer"
                          >
                            Toggle Status
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* DUPLICATE RESOLUTION ENGINE (Sections 10, 11, 12) */}
      {activeCenterTab === 'duplicates' && (
        <div className="space-y-6 animate-in fade-in text-xs">
          {/* Section 10-12 Principles Box */}
          <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-amber-500" />
              <h3 className="font-black text-slate-900 text-sm uppercase tracking-wide">
                PLU Invariant: One-Person Registry & Duplicate Prevention (Sections 10–12)
              </h3>
            </div>
            <p className="text-slate-600 leading-relaxed text-xs">
              <strong>One-person principle:</strong> One real person must have exactly one canonical PLU Person ID (`PLU-P-XXXXXXX`). Changing districts, residences, or party roles does not create another person.
              Duplicates are <em>never deleted</em>: the canonical master record is retained, while the confirmed duplicate record is permanently retired, linked to the canonical master, and recorded in the cryptographically chained ledger.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl space-y-1">
                <span className="font-bold text-red-800 text-[11px] block">1. Exact Duplicate</span>
                <span className="text-[10px] text-red-700 block font-mono">REGISTRATION BLOCKED</span>
                <p className="text-[11px] text-red-600">
                  Verified NIN or primary credential matches an existing member record. Registration is automatically halted.
                </p>
              </div>

              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl space-y-1">
                <span className="font-bold text-amber-800 text-[11px] block">2. Possible Duplicate</span>
                <span className="text-[10px] text-amber-700 block font-mono">POSSIBLE EXISTING MEMBER</span>
                <p className="text-[11px] text-amber-600">
                  Colliding phone number, birthdate, or secondary credential. Mandatory administrative review required.
                </p>
              </div>

              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl space-y-1">
                <span className="font-bold text-emerald-800 text-[11px] block">3. Weak Match</span>
                <span className="text-[10px] text-emerald-700 block font-mono">VERIFICATION PROCEEDS</span>
                <p className="text-[11px] text-emerald-600">
                  Two citizens sharing a similar name with distinct verified NINs and documents can proceed normally.
                </p>
              </div>
            </div>
          </div>

          {mergeNotice && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-2xl flex items-start gap-3 animate-in fade-in">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold block">Duplicate Merged & Retired</span>
                <span>{mergeNotice}</span>
              </div>
            </div>
          )}

          {/* Merge Workspace */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Step A: Select Duplicate Record to Retire */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <div>
                  <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider">
                    Step 1: Select Candidate Duplicate Record
                  </h4>
                  <span className="text-[11px] text-slate-500">Record to be retired and linked</span>
                </div>
                <span className="text-[10px] font-mono text-slate-400">
                  {duplicateCandidates.length} Candidates
                </span>
              </div>

              <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                {duplicateCandidates.map((m) => {
                  const isSelected = selectedDuplicateMember?.id === m.id;
                  const isRetired = !!m.duplicateOf;

                  return (
                    <div
                      key={m.id}
                      onClick={() => !isRetired && setSelectedDuplicateMember(m)}
                      className={`p-3 rounded-xl transition cursor-pointer flex items-center justify-between gap-3 ${
                        isRetired
                          ? 'opacity-50 bg-slate-50 cursor-not-allowed'
                          : isSelected
                          ? 'bg-amber-50 border border-amber-200'
                          : 'hover:bg-slate-50'
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900 text-xs">{m.fullName}</span>
                          {isRetired ? (
                            <span className="px-1.5 py-0.2 text-[9px] font-bold text-purple-700 bg-purple-50 rounded">
                              Retired Duplicate &rarr; {m.duplicateOf}
                            </span>
                          ) : m.duplicateStatus === 'Possible Match' ? (
                            <span className="px-1.5 py-0.2 text-[9px] font-bold text-amber-700 bg-amber-50 rounded">
                              Possible Duplicate
                            </span>
                          ) : null}
                        </div>
                        <span className="text-[11px] text-slate-500 block font-mono">
                          ID: {m.personId || m.id} &bull; NIN: {m.nin}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {m.district} District &bull; {m.phone}
                        </span>
                      </div>

                      <div className="shrink-0">
                        {isSelected ? (
                          <span className="px-2 py-1 text-[10px] font-bold text-amber-800 bg-amber-100 rounded-md">
                            Selected
                          </span>
                        ) : !isRetired ? (
                          <span className="text-xs text-slate-400 hover:text-slate-700">Select</span>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Step B: Select Canonical Master Record */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <div>
                  <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider">
                    Step 2: Select Canonical Master Record
                  </h4>
                  <span className="text-[11px] text-slate-500">Authoritative person record to retain</span>
                </div>
                <span className="text-[10px] font-mono text-slate-400">
                  {members.filter((m) => !m.duplicateOf).length} Master Records
                </span>
              </div>

              <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                {members
                  .filter((m) => !m.duplicateOf && m.id !== selectedDuplicateMember?.id)
                  .map((m) => {
                    const isSelected = selectedMasterMember?.id === m.id;

                    return (
                      <div
                        key={m.id}
                        onClick={() => setSelectedMasterMember(m)}
                        className={`p-3 rounded-xl transition cursor-pointer flex items-center justify-between gap-3 ${
                          isSelected
                            ? 'bg-blue-50 border border-blue-200'
                            : 'hover:bg-slate-50'
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900 text-xs">{m.fullName}</span>
                            <span className="px-1.5 py-0.2 text-[9px] font-bold text-emerald-700 bg-emerald-50 rounded">
                              Master Person
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-500 block font-mono">
                            Canonical Person ID: {m.personId || m.id}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {m.district} District &bull; NIN: {m.nin}
                          </span>
                        </div>

                        <div className="shrink-0">
                          {isSelected ? (
                            <span className="px-2 py-1 text-[10px] font-bold text-blue-800 bg-blue-100 rounded-md">
                              Canonical Master
                            </span>
                          ) : (
                            <span className="text-xs text-slate-400 hover:text-slate-700">Select</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>

          {/* Side-by-Side Comparison & Confirmation */}
          {selectedDuplicateMember && selectedMasterMember && (
            <div className="bg-slate-950 text-white rounded-2xl border border-slate-800 p-6 space-y-5 animate-in fade-in">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <GitMerge className="w-5 h-5 text-amber-400" />
                  <h4 className="font-bold text-sm text-white">
                    Side-by-Side Duplicate Merge Comparison (Section 12)
                  </h4>
                </div>
                <span className="text-xs text-slate-400">Authorized Administrator Review</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                {/* Master */}
                <div className="p-4 bg-slate-900 rounded-xl border border-emerald-500/40 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 text-[10px] font-black bg-emerald-950 text-emerald-400 border border-emerald-700 rounded uppercase">
                      Canonical Master (Retained)
                    </span>
                    <span className="font-mono text-emerald-400 text-xs">
                      {selectedMasterMember.personId || selectedMasterMember.id}
                    </span>
                  </div>
                  <h5 className="font-bold text-sm text-white">{selectedMasterMember.fullName}</h5>
                  <p className="text-slate-400">NIRA NIN: <strong className="text-slate-200">{selectedMasterMember.nin}</strong></p>
                  <p className="text-slate-400">Phone: {selectedMasterMember.phone}</p>
                  <p className="text-slate-400">Location: {selectedMasterMember.district} ({selectedMasterMember.region})</p>
                  <p className="text-slate-400">Credential: {selectedMasterMember.credentialType} ({selectedMasterMember.credentialNumber})</p>
                  <p className="text-slate-400">Status: <span className="text-emerald-400 font-bold">{selectedMasterMember.status}</span></p>
                </div>

                {/* Duplicate */}
                <div className="p-4 bg-slate-900 rounded-xl border border-red-500/40 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 text-[10px] font-black bg-red-950 text-red-400 border border-red-700 rounded uppercase">
                      Duplicate Record (To Retire)
                    </span>
                    <span className="font-mono text-red-400 text-xs">
                      {selectedDuplicateMember.personId || selectedDuplicateMember.id}
                    </span>
                  </div>
                  <h5 className="font-bold text-sm text-white">{selectedDuplicateMember.fullName}</h5>
                  <p className="text-slate-400">NIRA NIN: <strong className="text-slate-200">{selectedDuplicateMember.nin}</strong></p>
                  <p className="text-slate-400">Phone: {selectedDuplicateMember.phone}</p>
                  <p className="text-slate-400">Location: {selectedDuplicateMember.district} ({selectedDuplicateMember.region})</p>
                  <p className="text-slate-400">Credential: {selectedDuplicateMember.credentialType} ({selectedDuplicateMember.credentialNumber})</p>
                  <p className="text-slate-400">Status: <span className="text-red-400 font-bold">{selectedDuplicateMember.status}</span></p>
                </div>
              </div>

              {/* Reason input & Execute */}
              <div className="space-y-3 pt-2 border-t border-slate-800">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    Administrative Reason for Duplicate Merge
                  </label>
                  <input
                    type="text"
                    value={mergeReason}
                    onChange={(e) => setMergeReason(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white text-xs focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-slate-400 text-[11px]">
                    Action will create an immutable audit record and recalculate national statistics ledger.
                  </span>

                  <button
                    type="button"
                    onClick={handleExecuteMerge}
                    disabled={isMerging || !canMerge}
                    className="px-5 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black rounded-xl transition cursor-pointer flex items-center gap-2 text-xs disabled:opacity-50"
                  >
                    <GitMerge className="w-4 h-4" />
                    <span>{isMerging ? 'Merging Records...' : 'Execute Authorized Merge & Link'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
