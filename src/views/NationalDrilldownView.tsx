import React, { useState } from 'react';
import {
  MapPin,
  Globe2,
  ChevronRight,
  TrendingUp,
  Users,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  Layers,
  Sparkles,
  Building,
} from 'lucide-react';
import { UGANDA_REGIONS, DIASPORA_REGIONS } from '../data/geographyData';

export const NationalDrilldownView: React.FC = () => {
  const [scope, setScope] = useState<'national' | 'diaspora'>('national');
  const [selectedRegion, setSelectedRegion] = useState<string>('Central');
  const [selectedDistrict, setSelectedDistrict] = useState<string | null>(null);

  // Diaspora state
  const [selectedContinent, setSelectedContinent] = useState<string>('Europe');

  const currentUgandaRegion = UGANDA_REGIONS.find((r) => r.name === selectedRegion) || UGANDA_REGIONS[0];
  const currentDiasporaContinent = DIASPORA_REGIONS.find((c) => c.continent === selectedContinent) || DIASPORA_REGIONS[0];

  // Totals for current Uganda selection
  const regionTotalSubmitted = currentUgandaRegion.districts.reduce((a, b) => a + b.submitted, 0);
  const regionTotalApproved = currentUgandaRegion.districts.reduce((a, b) => a + b.approved, 0);
  const regionTotalPending = currentUgandaRegion.districts.reduce((a, b) => a + b.pending, 0);

  // Totals for current Diaspora selection
  const diasporaTotalSubmitted = currentDiasporaContinent.countries.reduce((a, b) => a + b.submitted, 0);
  const diasporaTotalApproved = currentDiasporaContinent.countries.reduce((a, b) => a + b.approved, 0);
  const diasporaTotalPending = currentDiasporaContinent.countries.reduce((a, b) => a + b.pending, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 p-5 rounded-2xl border border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-black text-white flex items-center gap-2">
              <Globe2 className="w-5 h-5 text-amber-400" />
              <span>National & Diaspora Geographic Drill-down Analytics</span>
            </h1>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Hierarchical drill-down: National → Region → District → Ward / Parish & Diaspora Chapters.
          </p>
        </div>

        {/* Scope switcher */}
        <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs font-semibold">
          <button
            type="button"
            onClick={() => {
              setScope('national');
              setSelectedDistrict(null);
            }}
            className={`px-4 py-2 rounded-lg transition flex items-center gap-1.5 ${
              scope === 'national'
                ? 'bg-blue-900 text-amber-300 font-bold shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>Uganda National (4 Regions)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setScope('diaspora');
              setSelectedDistrict(null);
            }}
            className={`px-4 py-2 rounded-lg transition flex items-center gap-1.5 ${
              scope === 'diaspora'
                ? 'bg-blue-900 text-amber-300 font-bold shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Globe2 className="w-3.5 h-3.5" />
            <span>Diaspora (Global Chapters)</span>
          </button>
        </div>
      </div>

      {scope === 'national' ? (
        <div className="space-y-5">
          {/* Breadcrumb Hierarchy Bar (Item 31) */}
          <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center gap-2 text-xs font-bold text-slate-300">
            <span className="text-amber-400 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" />
              Uganda National
            </span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
            <span className="text-blue-300">{selectedRegion} Region</span>
            {selectedDistrict && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
                <span className="text-emerald-400">{selectedDistrict} District</span>
              </>
            )}
          </div>

          {/* Region Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {UGANDA_REGIONS.map((r) => {
              const regApp = r.districts.reduce((sum, d) => sum + d.approved, 0);
              const isSelected = selectedRegion === r.name;
              return (
                <button
                  key={r.name}
                  type="button"
                  onClick={() => {
                    setSelectedRegion(r.name);
                    setSelectedDistrict(null);
                  }}
                  className={`p-4 rounded-2xl border text-left transition ${
                    isSelected
                      ? 'bg-blue-950/80 border-amber-400 text-white shadow-md'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:bg-slate-850 hover:text-white'
                  }`}
                >
                  <span className="text-[10px] font-extrabold uppercase tracking-wider block">
                    Region
                  </span>
                  <span className="text-base font-black text-white">{r.name}</span>
                  <div className="mt-2 flex items-center justify-between text-xs">
                    <span>{r.districts.length} Districts</span>
                    <span className="font-mono font-bold text-amber-400">
                      {regApp.toLocaleString()} Confirmed
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Aggregate Summary for Region */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 bg-slate-900 rounded-2xl border border-slate-800 text-xs">
              <span className="text-slate-400 uppercase font-semibold text-[10px] block">
                {selectedRegion} Confirmed Members
              </span>
              <span className="text-2xl font-black text-emerald-400">
                {regionTotalApproved.toLocaleString()}
              </span>
            </div>

            <div className="p-4 bg-slate-900 rounded-2xl border border-slate-800 text-xs">
              <span className="text-slate-400 uppercase font-semibold text-[10px] block">
                {selectedRegion} Recruitment Activity
              </span>
              <span className="text-2xl font-black text-blue-400">
                {regionTotalSubmitted.toLocaleString()}
              </span>
            </div>

            <div className="p-4 bg-slate-900 rounded-2xl border border-slate-800 text-xs">
              <span className="text-slate-400 uppercase font-semibold text-[10px] block">
                Pending Verification
              </span>
              <span className="text-2xl font-black text-amber-400">
                {regionTotalPending.toLocaleString()}
              </span>
            </div>

            <div className="p-4 bg-slate-900 rounded-2xl border border-slate-800 text-xs">
              <span className="text-slate-400 uppercase font-semibold text-[10px] block">
                Approval Conversion
              </span>
              <span className="text-2xl font-black text-white">
                {Math.round((regionTotalApproved / regionTotalSubmitted) * 100)}%
              </span>
            </div>
          </div>

          {/* District Breakdown Table (Item 30 & 32) */}
          <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden shadow-sm">
            <div className="p-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
              <h3 className="font-bold text-sm text-white">
                Districts in {selectedRegion} Region
              </h3>
              <span className="text-xs text-slate-400">
                Click district row to drill down into sub-counties
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-4">District</th>
                    <th className="py-3 px-4">Local Units / Sub-counties</th>
                    <th className="py-3 px-4 text-right">Submitted</th>
                    <th className="py-3 px-4 text-right">Pending</th>
                    <th className="py-3 px-4 text-right text-emerald-400 font-bold">
                      Confirmed Members
                    </th>
                    <th className="py-3 px-4 text-right">Approval Rate</th>
                    <th className="py-3 px-4 text-right">Growth</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {currentUgandaRegion.districts.map((d) => (
                    <tr
                      key={d.name}
                      onClick={() => setSelectedDistrict(selectedDistrict === d.name ? null : d.name)}
                      className={`hover:bg-slate-800/60 cursor-pointer transition ${
                        selectedDistrict === d.name ? 'bg-blue-950/50 border-l-4 border-amber-400' : ''
                      }`}
                    >
                      <td className="py-3 px-4 font-bold text-white flex items-center gap-2">
                        <Building className="w-4 h-4 text-amber-400" />
                        <span>{d.name}</span>
                      </td>
                      <td className="py-3 px-4 text-slate-400">
                        {d.subcounties.join(', ')}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-slate-300">
                        {d.submitted.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-amber-400">
                        {d.pending.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-emerald-400">
                        {d.approved.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-white font-bold">
                        {Math.round((d.approved / d.submitted) * 100)}%
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-emerald-400">
                        {d.growth}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        /* Diaspora Hierarchy (Item 33) */
        <div className="space-y-5">
          {/* Continent selector */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {DIASPORA_REGIONS.map((c) => {
              const isSelected = selectedContinent === c.continent;
              const appTotal = c.countries.reduce((s, x) => s + x.approved, 0);
              return (
                <button
                  key={c.continent}
                  type="button"
                  onClick={() => setSelectedContinent(c.continent)}
                  className={`p-4 rounded-2xl border text-left transition ${
                    isSelected
                      ? 'bg-blue-950/80 border-amber-400 text-white shadow-md'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:bg-slate-850 hover:text-white'
                  }`}
                >
                  <span className="text-[10px] font-extrabold uppercase tracking-wider block">
                    Diaspora Continent
                  </span>
                  <span className="text-base font-black text-white">{c.continent}</span>
                  <div className="mt-2 flex items-center justify-between text-xs">
                    <span>{c.countries.length} Chapters</span>
                    <span className="font-mono font-bold text-amber-400">
                      {appTotal.toLocaleString()} Confirmed
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Diaspora Country Chapters Table */}
          <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden shadow-sm">
            <div className="p-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
              <h3 className="font-bold text-sm text-white">
                Diaspora Chapters in {selectedContinent}
              </h3>
              <span className="text-xs text-amber-400 font-bold">
                Total Confirmed: {diasporaTotalApproved.toLocaleString()}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-4">Country</th>
                    <th className="py-3 px-4">Official Chapter Units</th>
                    <th className="py-3 px-4 text-right">Submitted</th>
                    <th className="py-3 px-4 text-right">Pending</th>
                    <th className="py-3 px-4 text-right text-emerald-400 font-bold">Confirmed Members</th>
                    <th className="py-3 px-4 text-right">Approval Rate</th>
                    <th className="py-3 px-4 text-right">Cadre Growth</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {currentDiasporaContinent.countries.map((c) => (
                    <tr key={c.country} className="hover:bg-slate-800/50 transition">
                      <td className="py-3 px-4 font-bold text-white flex items-center gap-2">
                        <Globe2 className="w-4 h-4 text-amber-400" />
                        <span>{c.country}</span>
                      </td>
                      <td className="py-3 px-4 text-slate-300">{c.chapter}</td>
                      <td className="py-3 px-4 text-right font-mono text-slate-300">
                        {c.submitted.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-amber-400">
                        {c.pending.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-emerald-400">
                        {c.approved.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-white">
                        {Math.round((c.approved / c.submitted) * 100)}%
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-emerald-400">
                        {c.growth}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
