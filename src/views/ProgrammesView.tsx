import React, { useState } from 'react';
import {
  Calendar,
  MapPin,
  Clock,
  Users,
  CheckCircle2,
  FileText,
  Plus,
  Search,
  Filter,
  Eye,
  Building,
  Target,
  ChevronRight,
  Download,
  Sparkles,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { ProgrammeEvent } from '../types';

interface ProgrammesViewProps {
  onSelectProgramme: (programme: ProgrammeEvent) => void;
}

export const ProgrammesView: React.FC<ProgrammesViewProps> = ({
  onSelectProgramme,
}) => {
  const { programmes, addProgramme, registerForProgramme } = useApp();
  const { user } = useAuth();

  const [activeTab, setActiveTab] = useState<'all' | 'upcoming' | 'recent' | 'calendar'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  // New Programme Form State
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ProgrammeEvent['category']>('Campaign');
  const [date, setDate] = useState('2026-10-20');
  const [time, setTime] = useState('09:00 AM - 02:00 PM');
  const [location, setLocation] = useState('');
  const [venue, setVenue] = useState('');
  const [district, setDistrict] = useState('Kampala');
  const [region, setRegion] = useState('Central');
  const [organizingUnit, setOrganizingUnit] = useState('National Cadre Directorate');
  const [description, setDescription] = useState('');
  const [targetParticipants, setTargetParticipants] = useState(500);

  const filteredProgrammes = programmes.filter((p) => {
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      p.title.toLowerCase().includes(q) ||
      p.location.toLowerCase().includes(q) ||
      p.district.toLowerCase().includes(q);

    if (!matchesSearch) return false;
    if (categoryFilter !== 'ALL' && p.category !== categoryFilter) return false;
    if (activeTab === 'upcoming') return p.status === 'Upcoming';
    if (activeTab === 'recent') return p.status === 'Completed';
    return true;
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !location.trim()) return;

    addProgramme({
      title: title.trim(),
      category,
      date,
      time,
      location: location.trim(),
      venue: venue.trim() || location.trim(),
      district,
      region,
      organizingUnit,
      organizerName: user?.name || 'Cadre Coordinator',
      status: 'Upcoming',
      description: description.trim() || 'Official PLU mobilization programme.',
      objectives: ['Mobilize community cadres', 'Promote peaceful civic engagement'],
      targetParticipants: Number(targetParticipants),
      schedule: [{ time, activity: 'Main Programme Convening' }],
    });

    setIsCreateModalOpen(false);
    setTitle('');
    setLocation('');
    setDescription('');
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 p-5 rounded-2xl border border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-black text-white flex items-center gap-2">
              <Calendar className="w-5 h-5 text-amber-400" />
              <span>Programmes, Events & Institutional Calendar</span>
            </h1>
            <span className="px-2 py-0.5 text-xs font-mono font-bold bg-blue-950 text-blue-300 border border-blue-800 rounded">
              {programmes.length} Programmes
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Nationwide cadre rallies, youth conventions, leadership meetings, and community barazas.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsCreateModalOpen(true)}
          className="flex items-center gap-1.5 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold rounded-xl shadow-md transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>+ Create Programme</span>
        </button>
      </div>

      {/* Tabs and Filters */}
      <div className="p-4 bg-slate-900 rounded-2xl border border-slate-800 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex bg-slate-950 border border-slate-800 rounded-xl p-1 font-semibold">
            {[
              { key: 'all', label: `All Programmes (${programmes.length})` },
              { key: 'upcoming', label: `Upcoming (${programmes.filter((p) => p.status === 'Upcoming').length})` },
              { key: 'recent', label: `Completed / Recent (${programmes.filter((p) => p.status === 'Completed').length})` },
              { key: 'calendar', label: 'Institutional Calendar' },
            ].map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setActiveTab(t.key as any)}
                className={`px-3 py-1.5 rounded-lg transition ${
                  activeTab === t.key ? 'bg-blue-900 text-amber-300 font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search programmes or locations..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full sm:w-60 pl-9 pr-3 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400"
            >
              <option value="ALL">All Categories</option>
              <option value="Youth Mobilization">Youth Mobilization</option>
              <option value="Cadre Training">Cadre Training</option>
              <option value="Community Meeting">Community Meeting</option>
              <option value="Campaign">Campaign</option>
              <option value="National Conference">National Conference</option>
              <option value="Diaspora Symposium">Diaspora Symposium</option>
            </select>
          </div>
        </div>
      </div>

      {/* Grid of Programmes */}
      {activeTab !== 'calendar' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 animate-in fade-in">
          {filteredProgrammes.length === 0 ? (
            <div className="col-span-full py-16 text-center text-slate-500 text-xs">
              No programmes matching the selected filter.
            </div>
          ) : (
            filteredProgrammes.map((prog) => {
              const isComp = prog.status === 'Completed';
              const parts = prog.date.split('-');
              const day = parts[2] || '01';
              const monthNames = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
              const month = monthNames[parseInt(parts[1] || '1', 10) - 1] || 'OCT';

              return (
                <div
                  key={prog.id}
                  onClick={() => onSelectProgramme(prog)}
                  className="p-5 bg-slate-900 rounded-2xl border border-slate-800 hover:border-amber-400/60 transition cursor-pointer flex flex-col justify-between group shadow-sm text-xs space-y-4"
                >
                  <div className="space-y-3">
                    {/* Top Row: Date Block + Badges */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="w-14 h-14 rounded-2xl bg-gradient-to-b from-blue-900 to-slate-950 border border-blue-700 text-center flex flex-col items-center justify-center shrink-0 shadow-inner">
                        <span className="text-lg font-black text-amber-400 leading-none">{day}</span>
                        <span className="text-[10px] font-extrabold text-white uppercase tracking-wider mt-0.5">{month}</span>
                      </div>

                      <div className="text-right space-y-1">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                            isComp
                              ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                              : 'bg-amber-950 text-amber-300 border border-amber-800'
                          }`}
                        >
                          {prog.status}
                        </span>
                        <span className="text-[10px] text-slate-400 block font-mono">
                          {prog.id}
                        </span>
                      </div>
                    </div>

                    <div>
                      <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider block">
                        {prog.category}
                      </span>
                      <h3 className="text-sm font-extrabold text-white group-hover:text-amber-300 transition line-clamp-2 mt-0.5">
                        {prog.title}
                      </h3>
                      <p className="text-slate-400 text-[11px] line-clamp-2 mt-1 leading-relaxed">
                        {prog.description}
                      </p>
                    </div>

                    <div className="space-y-1 text-[11px] text-slate-400 pt-1">
                      <div className="flex items-center gap-1.5 text-slate-300">
                        <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <span className="truncate">{prog.venue}, {prog.district}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <span>{prog.time}</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
                    <span className="text-slate-400 text-[11px]">
                      {isComp ? `Attended: ${prog.actualAttendance}` : `Registered: ${prog.registeredCount}/${prog.targetParticipants}`}
                    </span>
                    <span className="text-amber-400 font-bold flex items-center gap-1 group-hover:translate-x-0.5 transition">
                      <span>View Programme</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : (
        /* Calendar View */
        <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6 space-y-4 animate-in fade-in text-xs">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="font-extrabold text-sm text-white flex items-center gap-2">
              <Calendar className="w-4 h-4 text-amber-400" />
              <span>Institutional Cadre Timeline & Calendar</span>
            </h3>
            <span className="text-slate-400">Quarter 4 &bull; 2026</span>
          </div>

          <div className="space-y-4">
            {programmes.map((p) => (
              <div
                key={p.id}
                onClick={() => onSelectProgramme(p)}
                className="p-4 bg-slate-950 rounded-2xl border border-slate-800 hover:border-amber-400/60 transition cursor-pointer flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4">
                  <div className="w-16 h-14 rounded-xl bg-blue-900/60 border border-blue-700 text-center flex flex-col items-center justify-center shrink-0">
                    <span className="text-base font-black text-amber-400">{p.date.split('-')[2]}</span>
                    <span className="text-[10px] font-bold text-white uppercase">{p.date.split('-')[1] === '10' ? 'OCT' : 'NOV'}</span>
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white text-sm">{p.title}</span>
                      <span className="px-2 py-0.5 rounded text-[9px] bg-slate-800 text-slate-300 font-mono">
                        {p.category}
                      </span>
                    </div>
                    <p className="text-slate-400 text-[11px] mt-0.5">
                      {p.time} &bull; {p.venue} &bull; Lead: {p.organizerName}
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span
                    className={`inline-block px-2.5 py-1 rounded text-[10px] font-bold ${
                      p.status === 'Completed'
                        ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                        : 'bg-amber-950 text-amber-300 border border-amber-800'
                    }`}
                  >
                    {p.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Create Programme Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 animate-in fade-in">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-3xl p-6 space-y-4 text-xs text-slate-200 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Calendar className="w-4 h-4 text-amber-400" />
                <span>Create New Cadre Programme</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-3">
              <div>
                <label className="block text-slate-400 font-bold mb-1">Programme Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Masaka District Cadre Orientation Assembly"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400"
                  >
                    <option value="Youth Mobilization">Youth Mobilization</option>
                    <option value="Cadre Training">Cadre Training</option>
                    <option value="Community Meeting">Community Meeting</option>
                    <option value="Campaign">Campaign</option>
                    <option value="National Conference">National Conference</option>
                    <option value="Diaspora Symposium">Diaspora Symposium</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-400 font-bold mb-1">Date</label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Time Schedule</label>
                  <input
                    type="text"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 font-bold mb-1">District</label>
                  <input
                    type="text"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 font-bold mb-1">Venue / Location</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Masaka Town Hall Pavilion"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-slate-400 font-bold mb-1">Target Participants</label>
                <input
                  type="number"
                  min={10}
                  value={targetParticipants}
                  onChange={(e) => setTargetParticipants(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-slate-400 font-bold mb-1">Description</label>
                <textarea
                  rows={3}
                  placeholder="Brief programme overview..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl shadow-md"
                >
                  Schedule Programme
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
