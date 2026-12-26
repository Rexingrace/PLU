import React, { useState } from 'react';
import {
  TrendingUp,
  Plus,
  Users,
  Calendar,
  MapPin,
  CheckCircle2,
  Clock,
  Award,
  Layers,
  Sparkles,
  X,
  Target,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { RecruitmentActivity, RecruitmentStrategy } from '../types';

export const RecruitmentView: React.FC = () => {
  const {
    recruitmentActivities,
    strategies,
    addRecruitmentActivity,
    addStrategy,
  } = useApp();
  const { user } = useAuth();

  const [activeTab, setActiveTab] = useState<'strategies' | 'activities'>('strategies');
  const [isActivityModalOpen, setIsActivityModalOpen] = useState(false);
  const [isStrategyModalOpen, setIsStrategyModalOpen] = useState(false);

  // New Activity Form State
  const [newTitle, setNewTitle] = useState('');
  const [newType, setNewType] = useState<RecruitmentActivity['activityType']>('Community Meeting');
  const [newLocation, setNewLocation] = useState('');
  const [newDistrict, setNewDistrict] = useState('Kampala');
  const [newWard, setNewWard] = useState('Nakasero');
  const [newDate, setNewDate] = useState('2026-10-02');
  const [newAttendance, setNewAttendance] = useState(60);
  const [newRegistrations, setNewRegistrations] = useState(25);
  const [newStrategyId, setNewStrategyId] = useState(strategies[0]?.id || 'STRAT-001');

  // New Strategy Form State
  const [stratName, setStratName] = useState('');
  const [stratDesc, setStratDesc] = useState('');
  const [stratTarget, setStratTarget] = useState(5000);
  const [stratLeadDistrict, setStratLeadDistrict] = useState('Kampala');
  const [stratCoordinator, setStratCoordinator] = useState(user?.name || 'Lead Coordinator');

  const handleCreateActivity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newLocation.trim()) return;

    addRecruitmentActivity({
      title: newTitle.trim(),
      activityType: newType,
      location: newLocation.trim(),
      district: newDistrict,
      ward: newWard,
      date: newDate,
      organizerId: user?.id || 'USER-001',
      organizerName: user?.name || 'Mobilizer',
      attendance: Number(newAttendance),
      registrationsCount: Number(newRegistrations),
      strategyId: newStrategyId,
      strategyName: strategies.find((s) => s.id === newStrategyId)?.name,
    });

    setIsActivityModalOpen(false);
    setNewTitle('');
    setNewLocation('');
  };

  const handleCreateStrategy = (e: React.FormEvent) => {
    e.preventDefault();
    if (!stratName.trim()) return;

    addStrategy({
      name: stratName.trim(),
      description: stratDesc.trim(),
      targetMembers: Number(stratTarget),
      leadDistrict: stratLeadDistrict,
      coordinator: stratCoordinator,
      startDate: new Date().toISOString().slice(0, 10),
      endDate: '2026-12-31',
      status: 'Active',
    });

    setIsStrategyModalOpen(false);
    setStratName('');
    setStratDesc('');
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 p-5 rounded-2xl border border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-black text-white flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-amber-400" />
              <span>Recruitment Strategies & Field Operations</span>
            </h1>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Campaign targets, community baraza rallies, mobilization conversion, and coordinator analytics.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsStrategyModalOpen(true)}
            className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl border border-slate-700 transition"
          >
            + New Strategy
          </button>
          <button
            type="button"
            onClick={() => setIsActivityModalOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold rounded-xl shadow-md transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Record Field Activity</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-800 text-xs font-semibold">
        <button
          type="button"
          onClick={() => setActiveTab('strategies')}
          className={`py-3 px-4 border-b-2 transition ${
            activeTab === 'strategies'
              ? 'border-amber-400 text-amber-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Strategic Campaigns ({strategies.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('activities')}
          className={`py-3 px-4 border-b-2 transition ${
            activeTab === 'activities'
              ? 'border-amber-400 text-amber-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Field Recruitment Activities ({recruitmentActivities.length})
        </button>
      </div>

      {/* Strategies Grid (Item 41 & 42) */}
      {activeTab === 'strategies' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 animate-in fade-in">
          {strategies.map((strat) => {
            const pct = Math.min(100, Math.round((strat.approvedCount / strat.targetMembers) * 100)) || 65;
            return (
              <div
                key={strat.id}
                className="p-5 bg-slate-900 rounded-2xl border border-slate-800 space-y-4 shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-mono text-amber-400 font-bold text-[11px]">{strat.id}</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-800">
                      {strat.status}
                    </span>
                  </div>

                  <h3 className="text-base font-extrabold text-white">{strat.name}</h3>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">{strat.description}</p>
                </div>

                <div className="space-y-2 pt-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">Campaign Target Progress</span>
                    <span className="font-mono font-bold text-amber-400">
                      {strat.approvedCount.toLocaleString()} / {strat.targetMembers.toLocaleString()} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                    <div
                      style={{ width: `${pct}%` }}
                      className="h-full bg-gradient-to-r from-blue-600 to-amber-400 rounded-full"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800 text-[11px] text-slate-400">
                  <div>
                    <span className="text-slate-500 block">Lead District</span>
                    <span className="text-slate-200 font-semibold">{strat.leadDistrict}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Coordinator</span>
                    <span className="text-slate-200 font-semibold">{strat.coordinator}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Activities</span>
                    <span className="text-amber-400 font-bold">{strat.activitiesCount} Recorded</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Recruitment Activities Table (Item 26) */}
      {activeTab === 'activities' && (
        <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden shadow-sm animate-in fade-in">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Activity Title</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Location & District</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Organizer</th>
                  <th className="py-3 px-4 text-right">Attendance</th>
                  <th className="py-3 px-4 text-right">Submitted</th>
                  <th className="py-3 px-4 text-right text-emerald-400 font-bold">Approved</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {recruitmentActivities.map((act) => (
                  <tr key={act.id} className="hover:bg-slate-800/50 transition">
                    <td className="py-3 px-4">
                      <div className="font-bold text-white">{act.title}</div>
                      <div className="text-[10px] text-slate-500 font-mono">{act.strategyName}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-950 text-blue-300 border border-blue-800">
                        {act.activityType}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-slate-200 font-medium block">{act.location}</span>
                      <span className="text-[10px] text-slate-500">{act.district}, {act.ward}</span>
                    </td>
                    <td className="py-3 px-4 text-slate-400 font-mono">{act.date}</td>
                    <td className="py-3 px-4 text-slate-300 font-medium">{act.organizerName}</td>
                    <td className="py-3 px-4 text-right font-mono text-slate-300">{act.attendance}</td>
                    <td className="py-3 px-4 text-right font-mono text-amber-400 font-bold">{act.registrationsCount}</td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-emerald-400">{act.approvedCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Record Activity Modal */}
      {isActivityModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 animate-in fade-in">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-2xl p-6 space-y-4 text-xs text-slate-200 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-amber-400" />
                <span>Record Recruitment Activity</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsActivityModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateActivity} className="space-y-3">
              <div>
                <label className="block text-slate-400 font-bold mb-1">Activity Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Masaka Market Youth Sensitization Meeting"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Activity Category</label>
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400"
                  >
                    <option value="Community Meeting">Community Meeting</option>
                    <option value="Youth Mobilization">Youth Mobilization</option>
                    <option value="Market Outreach">Market Outreach</option>
                    <option value="Public Rally">Public Rally</option>
                    <option value="Diaspora Forum">Diaspora Forum</option>
                    <option value="Office Registration">Office Registration</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-400 font-bold mb-1">Date</label>
                  <input
                    type="date"
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Location / Venue</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Nyendo Community Grounds"
                    value={newLocation}
                    onChange={(e) => setNewLocation(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 font-bold mb-1">District</label>
                  <input
                    type="text"
                    value={newDistrict}
                    onChange={(e) => setNewDistrict(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Attendance Count</label>
                  <input
                    type="number"
                    min={1}
                    value={newAttendance}
                    onChange={(e) => setNewAttendance(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 font-bold mb-1">Forms Submitted</label>
                  <input
                    type="number"
                    min={0}
                    value={newRegistrations}
                    onChange={(e) => setNewRegistrations(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsActivityModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl shadow-md"
                >
                  Commit Activity Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Strategy Modal */}
      {isStrategyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 animate-in fade-in">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-2xl p-6 space-y-4 text-xs text-slate-200 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Target className="w-4 h-4 text-amber-400" />
                <span>Launch New Recruitment Strategy</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsStrategyModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateStrategy} className="space-y-3">
              <div>
                <label className="block text-slate-400 font-bold mb-1">Strategy Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Northern Uganda Peace & Unity Drive 2026"
                  value={stratName}
                  onChange={(e) => setStratName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-slate-400 font-bold mb-1">Objective & Description</label>
                <textarea
                  rows={3}
                  placeholder="Describe target demographics, mobilization methods, and planned cadence..."
                  value={stratDesc}
                  onChange={(e) => setStratDesc(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Cadre Target</label>
                  <input
                    type="number"
                    min={100}
                    value={stratTarget}
                    onChange={(e) => setStratTarget(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 font-bold mb-1">Lead District</label>
                  <input
                    type="text"
                    value={stratLeadDistrict}
                    onChange={(e) => setStratLeadDistrict(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsStrategyModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl shadow-md"
                >
                  Deploy Strategy
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
