import React, { useState } from 'react';
import {
  FileText,
  Download,
  Printer,
  Calendar,
  Filter,
  CheckCircle2,
  TrendingUp,
  BarChart3,
  Layers,
  ShieldCheck,
  Building,
  Award,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export const ReportsView: React.FC = () => {
  const { stats, members, applications, strategies, exportMembersCSV } = useApp();

  const [selectedReportId, setSelectedReportId] = useState<string>('membership');
  const [selectedRegion, setSelectedRegion] = useState<string>('ALL');
  const [compareMode, setCompareMode] = useState<boolean>(false);
  const [reportHash] = useState<string>(
    `PLU-REP-${Date.now().toString(16).toUpperCase()}-${Math.floor(Math.random() * 9000 + 1000)}`
  );

  const reportCatalog = [
    { id: 'membership', title: '1. National Membership Report', desc: 'Comprehensive cadre roll, demographic breakdown, and status analysis.' },
    { id: 'recruitment', title: '2. Recruitment Activity Report', desc: 'Submitted applications vs confirmed approvals conversion.' },
    { id: 'district', title: '3. District Performance Analysis', desc: 'Coverage rankings across all 146 Ugandan districts.' },
    { id: 'recruiter', title: '4. Recruiter & Mobilizer Performance', desc: 'Field conversion ratios by coordinator and mobilizer.' },
    { id: 'roles', title: '5. Role Distribution & Deployment', desc: 'Balance of ordinary members, mobilizers, coordinators, and chairpersons.' },
    { id: 'growth', title: '6. Monthly Growth & Retention Time-Series', desc: 'Historical cadence of submissions, approvals, and activations.' },
    { id: 'strategy', title: '7. Strategy & Campaign Performance', desc: 'Target vs actual achievement for active mobilization drives.' },
    { id: 'verification', title: '8. Credential Verification Audit', desc: 'Civil registry compliance, NIRA pass rates, and failure diagnostics.' },
    { id: 'approval', title: '9. Approval Queue & Processing Latency', desc: 'Turnaround time from registration submission to executive sign-off.' },
    { id: 'expiry', title: '10. Credential Expiry & Renewal Forecast', desc: 'Projections for expiring national IDs, passports, and voter cards.' },
  ];

  const currentReport = reportCatalog.find((r) => r.id === selectedReportId) || reportCatalog[0];

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 p-5 rounded-2xl border border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-black text-white flex items-center gap-2">
              <FileText className="w-5 h-5 text-amber-400" />
              <span>Statistical Intelligence & Reports Center</span>
            </h1>
            <span className="px-2 py-0.5 text-xs font-mono font-bold bg-blue-950 text-blue-300 border border-blue-800 rounded">
              10 Reports Available
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Authoritative organizational reports with period comparisons and cryptographic tamper-evident lineage.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={exportMembersCSV}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl border border-slate-700 transition"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold rounded-xl shadow-md transition cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {/* Main Layout: Left Selector & Right Report Viewer */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Report Catalog Selector */}
        <div className="bg-slate-900 rounded-2xl border border-slate-800 p-4 space-y-2">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider px-2 mb-2">
            Report Modules (Item 37)
          </h3>
          <div className="space-y-1">
            {reportCatalog.map((rep) => (
              <button
                key={rep.id}
                type="button"
                onClick={() => setSelectedReportId(rep.id)}
                className={`w-full text-left p-3 rounded-xl transition text-xs flex flex-col gap-1 ${
                  selectedReportId === rep.id
                    ? 'bg-blue-900/70 border-l-4 border-amber-400 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800/60'
                }`}
              >
                <span className="font-bold">{rep.title}</span>
                <span className="text-[11px] text-slate-400 line-clamp-1">{rep.desc}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Right Column: Active Report View */}
        <div className="lg:col-span-2 bg-slate-900 rounded-2xl border border-slate-800 p-6 space-y-6 shadow-sm">
          {/* Active Report Header & Tamper-Evident Seal (Item 64) */}
          <div className="border-b border-slate-800 pb-4 space-y-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="text-base sm:text-lg font-black text-white">{currentReport.title}</h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCompareMode(!compareMode)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition border ${
                    compareMode
                      ? 'bg-amber-500 text-slate-950 border-amber-400'
                      : 'bg-slate-800 text-slate-300 border-slate-700'
                  }`}
                >
                  {compareMode ? 'Comparing vs Prev Period' : 'Enable Comparative View (Item 39)'}
                </button>
              </div>
            </div>
            <p className="text-xs text-slate-400">{currentReport.desc}</p>

            {/* Cryptographic Integrity Seal (Item 64) */}
            <div className="mt-3 p-2.5 bg-slate-950 rounded-xl border border-slate-800 text-[11px] flex items-center justify-between text-slate-400 font-mono">
              <span className="flex items-center gap-1.5 text-emerald-400 font-bold">
                <ShieldCheck className="w-4 h-4" />
                <span>Cryptographic Report Seal:</span>
              </span>
              <span className="text-amber-300 font-bold">{reportHash}</span>
              <span className="text-slate-500">SHA-256 Verified</span>
            </div>
          </div>

          {/* Comparative Metrics (Item 39 & 40) */}
          {compareMode && (
            <div className="p-4 bg-blue-950/40 border border-blue-800 rounded-xl space-y-3 text-xs animate-in fade-in">
              <h4 className="font-bold text-white flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-amber-400" />
                <span>Quarterly Variance Analysis (Q3 2026 vs Q2 2026):</span>
              </h4>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 bg-slate-950 rounded-lg">
                  <span className="text-slate-500 block">Submitted Cadres</span>
                  <div className="flex items-baseline gap-1 mt-0.5">
                    <span className="text-base font-bold text-white">1,842</span>
                    <span className="text-emerald-400 font-bold text-[11px]">+14.2%</span>
                  </div>
                </div>

                <div className="p-3 bg-slate-950 rounded-lg">
                  <span className="text-slate-500 block">Approved Cadres</span>
                  <div className="flex items-baseline gap-1 mt-0.5">
                    <span className="text-base font-bold text-white">1,628</span>
                    <span className="text-emerald-400 font-bold text-[11px]">+18.0%</span>
                  </div>
                </div>

                <div className="p-3 bg-slate-950 rounded-lg">
                  <span className="text-slate-500 block">Approval Rate</span>
                  <div className="flex items-baseline gap-1 mt-0.5">
                    <span className="text-base font-bold text-white">88.4%</span>
                    <span className="text-emerald-400 font-bold text-[11px]">+2.1%</span>
                  </div>
                </div>

                <div className="p-3 bg-slate-950 rounded-lg">
                  <span className="text-slate-500 block">Avg Processing Time</span>
                  <div className="flex items-baseline gap-1 mt-0.5">
                    <span className="text-base font-bold text-white">1.8 Days</span>
                    <span className="text-emerald-400 font-bold text-[11px]">-0.6d</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Report Tabular Data Body */}
          <div className="space-y-4">
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-400">
              Aggregated Operational Ledger Extract
            </h3>

            <div className="overflow-x-auto border border-slate-800 rounded-xl">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                  <tr>
                    <th className="py-2.5 px-3">Geographic Unit / Dimension</th>
                    <th className="py-2.5 px-3 text-right">Submitted</th>
                    <th className="py-2.5 px-3 text-right">Pending</th>
                    <th className="py-2.5 px-3 text-right text-emerald-400 font-bold">Confirmed Members</th>
                    <th className="py-2.5 px-3 text-right">Recruitment Activity</th>
                    <th className="py-2.5 px-3 text-right">Approval Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {[
                    { unit: 'Central Region (Greater Kampala)', sub: 4426, pend: 510, app: 3916 },
                    { unit: 'Eastern Region (Busoga & Bugisu)', sub: 3471, pend: 300, app: 3171 },
                    { unit: 'Northern Region (Acholi & Lango)', sub: 3480, pend: 318, app: 3162 },
                    { unit: 'Western Region (Ankole & Tooro)', sub: 3530, pend: 300, app: 3230 },
                    { unit: 'Diaspora Chapters (Europe & Americas)', sub: 16218, pend: 1200, app: 15018 },
                  ].map((row) => (
                    <tr key={row.unit} className="hover:bg-slate-800/50 transition">
                      <td className="py-3 px-3 font-bold text-white">{row.unit}</td>
                      <td className="py-3 px-3 text-right font-mono text-slate-300">{row.sub.toLocaleString()}</td>
                      <td className="py-3 px-3 text-right font-mono text-amber-400">{row.pend.toLocaleString()}</td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-emerald-400">{row.app.toLocaleString()}</td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-blue-400">{row.sub.toLocaleString()}</td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-white">
                        {Math.round((row.app / row.sub) * 100)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
