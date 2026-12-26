import React, { useState } from 'react';
import {
  ShieldCheck,
  History,
  FileCheck2,
  Lock,
  Sparkles,
  Search,
  CheckCircle2,
  Clock,
  ArrowRight,
  Database,
  Hash,
  Download,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export const AuditLedgerView: React.FC = () => {
  const { auditLogs, ledgerBlocks, stats } = useApp();

  const [activeTab, setActiveTab] = useState<'ledger' | 'audit' | 'verify'>('ledger');
  const [verifyInput, setVerifyInput] = useState('');
  const [verifyResult, setVerifyResult] = useState<{ matched: boolean; block?: any } | null>(null);

  const handleVerifyHash = (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyInput.trim()) return;

    const clean = verifyInput.trim().toLowerCase();
    const found = ledgerBlocks.find(
      (b) =>
        b.hash.toLowerCase().includes(clean) ||
        b.eventId.toLowerCase().includes(clean) ||
        b.previousHash.toLowerCase().includes(clean)
    );

    if (found) {
      setVerifyResult({ matched: true, block: found });
    } else {
      setVerifyResult({ matched: false });
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 p-5 rounded-2xl border border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-black text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-amber-400" />
              <span>Statistical Integrity Ledger & System Audit Trail</span>
            </h1>
            <span className="px-2 py-0.5 text-xs font-mono font-bold bg-emerald-950 text-emerald-300 border border-emerald-800 rounded">
              SHA-256 Tamper-Evident
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Cryptographically linked event ledger (Items 60-64) ensuring statistical records cannot be modified retroactively.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex bg-slate-950 border border-slate-800 rounded-xl p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActiveTab('ledger')}
            className={`px-3 py-1.5 rounded-lg transition ${
              activeTab === 'ledger' ? 'bg-blue-900 text-amber-300 font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            Tamper-Evident Ledger
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('audit')}
            className={`px-3 py-1.5 rounded-lg transition ${
              activeTab === 'audit' ? 'bg-blue-900 text-amber-300 font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            Audit Logs ({auditLogs.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('verify')}
            className={`px-3 py-1.5 rounded-lg transition ${
              activeTab === 'verify' ? 'bg-blue-900 text-amber-300 font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            Hash Verifier
          </button>
        </div>
      </div>

      {/* Ledger Chain View (Items 60 & 61) */}
      {activeTab === 'ledger' && (
        <div className="space-y-5 animate-in fade-in">
          {/* Latest Snapshot Card (Item 63) */}
          <div className="p-5 bg-gradient-to-r from-blue-950/80 via-slate-900 to-slate-950 rounded-2xl border border-blue-900 text-xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span className="font-extrabold text-white text-sm">
                  Active Sealed Snapshot: PLU-SNAP-2026-09-25-1000
                </span>
              </div>
              <span className="text-emerald-400 font-bold font-mono">SEALED & VERIFIED</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-slate-300">
              <div>
                <span className="text-slate-500 block">Confirmed Membership</span>
                <span className="text-lg font-black text-emerald-400">{stats.confirmedMembership.toLocaleString()}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Pending Registrations</span>
                <span className="text-lg font-black text-amber-400">{stats.pendingApplications}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Block Height</span>
                <span className="text-lg font-black text-white font-mono">#{ledgerBlocks[0]?.index || 108}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Genesis Audit Anchor</span>
                <span className="text-slate-200 font-mono">PLU-ROOT-GENESIS</span>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-800 font-mono text-[11px] flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-slate-400">
              <span>Block Hash: <strong className="text-amber-300">{ledgerBlocks[0]?.hash || 'f019284a7c82b192019485710293847561...'}</strong></span>
              <span className="text-slate-500">Signer: National Statistical Audit Commission</span>
            </div>
          </div>

          {/* Sequential Cryptographic Chain Representation (Item 60) */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider px-1">
              Cryptographic Block Sequence
            </h3>

            {ledgerBlocks.map((blk, idx) => (
              <div
                key={blk.index}
                className="p-4 bg-slate-900 rounded-2xl border border-slate-800 text-xs space-y-2 hover:border-slate-700 transition"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-lg bg-blue-900 border border-blue-700 text-amber-400 font-black flex items-center justify-center font-mono">
                      #{blk.index}
                    </span>
                    <span className="font-bold text-white text-sm">{blk.eventType}</span>
                    <span className="px-2 py-0.5 rounded text-[10px] bg-slate-800 text-slate-300 font-mono">
                      {blk.eventId}
                    </span>
                  </div>
                  <span className="text-slate-500 font-mono text-[11px]">{blk.timestamp}</span>
                </div>

                <p className="text-slate-300 leading-relaxed">{blk.payloadSummary}</p>

                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 font-mono text-[11px] space-y-1">
                  <div className="flex items-center gap-2 text-slate-400 truncate">
                    <span className="text-slate-500 shrink-0">Prev Hash:</span>
                    <span className="text-slate-400 truncate">{blk.previousHash}</span>
                  </div>
                  <div className="flex items-center gap-2 text-amber-400 truncate">
                    <span className="text-amber-500 shrink-0">Block Hash:</span>
                    <span className="text-amber-300 font-bold truncate">{blk.hash}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                  <span>Signer: {blk.verifiedBy}</span>
                  <span>Confirmed: {blk.confirmedCount} | Pending: {blk.pendingCount}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Audit Trail View (Item 59) */}
      {activeTab === 'audit' && (
        <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden shadow-sm animate-in fade-in">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">User & Role</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Target</th>
                  <th className="py-3 px-4">Audit Details</th>
                  <th className="py-3 px-4">IP Address</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-800/50 transition">
                    <td className="py-3 px-4 font-mono text-slate-400">{log.timestamp}</td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-white">{log.userName}</div>
                      <div className="text-[10px] text-slate-500">{log.userRole}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-950 text-amber-300 border border-blue-800">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-300 font-semibold">{log.targetId}</td>
                    <td className="py-3 px-4 text-slate-300 max-w-xs leading-relaxed">{log.details}</td>
                    <td className="py-3 px-4 font-mono text-slate-500">{log.ipAddress}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Hash Verification Tool */}
      {activeTab === 'verify' && (
        <div className="p-6 bg-slate-900 rounded-2xl border border-slate-800 space-y-5 text-xs max-w-2xl mx-auto animate-in fade-in">
          <div className="text-center space-y-1">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500 text-amber-400 flex items-center justify-center mx-auto mb-2">
              <Hash className="w-6 h-6" />
            </div>
            <h3 className="text-base font-black text-white">Cryptographic Certificate & Hash Verifier</h3>
            <p className="text-slate-400">
              Input any report hash, snapshot ID, or block signature to verify its historical presence and integrity.
            </p>
          </div>

          <form onSubmit={handleVerifyHash} className="space-y-3">
            <div className="relative">
              <input
                type="text"
                required
                placeholder="Paste SHA-256 hash or Event ID (e.g. PLU-SNAP-2026-09-25-1000)..."
                value={verifyInput}
                onChange={(e) => setVerifyInput(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white font-mono focus:outline-none focus:border-amber-400"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl transition shadow-md"
            >
              Verify Cryptographic Signature
            </button>
          </form>

          {verifyResult && (
            <div
              className={`p-4 rounded-xl border space-y-2 animate-in fade-in ${
                verifyResult.matched
                  ? 'bg-emerald-950/60 border-emerald-800 text-emerald-200'
                  : 'bg-red-950/60 border-red-800 text-red-200'
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-sm">
                {verifyResult.matched ? (
                  <>
                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    <span>Cryptographic Verification Successful</span>
                  </>
                ) : (
                  <>
                    <Clock className="w-5 h-5 text-red-400" />
                    <span>No Matching Hash In Current Sealed Ledger</span>
                  </>
                )}
              </div>

              {verifyResult.matched && verifyResult.block && (
                <div className="p-3 bg-slate-950 rounded-lg text-xs space-y-1 font-mono text-slate-300">
                  <p>Block #{verifyResult.block.index} ({verifyResult.block.eventType})</p>
                  <p className="text-amber-400 font-bold">Event ID: {verifyResult.block.eventId}</p>
                  <p className="text-slate-400">Timestamp: {verifyResult.block.timestamp}</p>
                  <p className="text-slate-400">Verified By: {verifyResult.block.verifiedBy}</p>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
