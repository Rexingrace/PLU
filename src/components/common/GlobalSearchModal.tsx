import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  Users,
  CheckCircle2,
  MapPin,
  TrendingUp,
  FileText,
  Calendar,
  X,
  ChevronRight,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ProgrammeEvent } from '../../types';

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectMember: (memberId: string) => void;
  onSelectApplication: (appId: string) => void;
  onNavigate: (view: string) => void;
  onSelectProgramme?: (programme: ProgrammeEvent) => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  isOpen,
  onClose,
  onSelectMember,
  onSelectApplication,
  onNavigate,
  onSelectProgramme,
}) => {
  const { members, applications, strategies, programmes } = useApp();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery('');
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (isOpen) onClose();
        else {
          // Open handled by parent or toggle
        }
      }
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const cleanQuery = query.trim().toLowerCase();

  const matchingMembers = cleanQuery
    ? members.filter(
        (m) =>
          m.fullName.toLowerCase().includes(cleanQuery) ||
          m.nin.toLowerCase().includes(cleanQuery) ||
          m.phone.toLowerCase().includes(cleanQuery) ||
          m.district.toLowerCase().includes(cleanQuery) ||
          m.id.toLowerCase().includes(cleanQuery)
      )
    : [];

  const matchingApps = cleanQuery
    ? applications.filter(
        (a) =>
          a.applicantName.toLowerCase().includes(cleanQuery) ||
          a.id.toLowerCase().includes(cleanQuery) ||
          a.nin.toLowerCase().includes(cleanQuery) ||
          a.district.toLowerCase().includes(cleanQuery)
      )
    : [];

  const matchingStrategies = cleanQuery
    ? strategies.filter(
        (s) =>
          s.name.toLowerCase().includes(cleanQuery) ||
          s.leadDistrict.toLowerCase().includes(cleanQuery) ||
          s.coordinator.toLowerCase().includes(cleanQuery)
      )
    : [];

  const matchingProgrammes = cleanQuery
    ? programmes.filter(
        (p) =>
          p.title.toLowerCase().includes(cleanQuery) ||
          p.id.toLowerCase().includes(cleanQuery) ||
          p.district.toLowerCase().includes(cleanQuery) ||
          p.venue.toLowerCase().includes(cleanQuery) ||
          p.category.toLowerCase().includes(cleanQuery)
      )
    : [];

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 p-4 bg-black/75 backdrop-blur-xs animate-in fade-in">
      <div
        className="w-full max-w-2xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh]"
        role="dialog"
        aria-modal="true"
        aria-label="Global Search"
      >
        {/* Search Input Bar */}
        <div className="p-4 bg-slate-950 border-b border-slate-800 flex items-center gap-3">
          <Search className="w-5 h-5 text-amber-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Type member name, NIN (e.g. CM82...), Application ID (APP-1042), or district..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 bg-transparent text-white placeholder-slate-500 text-sm focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-slate-400 hover:text-white p-1"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="text-xs px-2 py-1 bg-slate-800 text-slate-400 hover:text-white rounded-lg border border-slate-700 font-mono"
          >
            ESC
          </button>
        </div>

        {/* Results Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {!cleanQuery ? (
            <div className="py-8 text-center text-slate-500 text-xs">
              <Search className="w-8 h-8 mx-auto text-slate-700 mb-2" />
              <p>Type to search across all PLU Ground Cadre records.</p>
              <div className="flex justify-center gap-2 mt-4">
                <span className="px-2 py-1 bg-slate-800 rounded text-slate-400">Members</span>
                <span className="px-2 py-1 bg-slate-800 rounded text-slate-400">Applications</span>
                <span className="px-2 py-1 bg-slate-800 rounded text-slate-400">Districts</span>
                <span className="px-2 py-1 bg-slate-800 rounded text-slate-400">Strategies</span>
              </div>
            </div>
          ) : (
            <>
              {/* Members */}
              {matchingMembers.length > 0 && (
                <div>
                  <h4 className="text-[11px] font-bold text-amber-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5" />
                    <span>Members ({matchingMembers.length})</span>
                  </h4>
                  <div className="space-y-1">
                    {matchingMembers.slice(0, 5).map((m) => (
                      <div
                        key={m.id}
                        onClick={() => {
                          onSelectMember(m.id);
                          onClose();
                        }}
                        className="p-2.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-700/60 flex items-center justify-between cursor-pointer transition"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-white">{m.fullName}</span>
                            <span className="text-[10px] font-mono text-slate-400">{m.id}</span>
                            <span className="px-1.5 py-0.2 text-[9px] bg-blue-950 text-blue-300 border border-blue-800 rounded">
                              {m.role}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            {m.district} • NIN: <span className="font-mono text-amber-300">{m.nin}</span> • {m.phone}
                          </p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-500" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Applications */}
              {matchingApps.length > 0 && (
                <div>
                  <h4 className="text-[11px] font-bold text-amber-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Applications ({matchingApps.length})</span>
                  </h4>
                  <div className="space-y-1">
                    {matchingApps.slice(0, 4).map((a) => (
                      <div
                        key={a.id}
                        onClick={() => {
                          onSelectApplication(a.id);
                          onClose();
                        }}
                        className="p-2.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-700/60 flex items-center justify-between cursor-pointer transition"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-white">{a.applicantName}</span>
                            <span className="px-1.5 py-0.2 text-[9px] font-bold bg-amber-500 text-slate-950 rounded">
                              {a.id}
                            </span>
                            <span className="text-[10px] text-slate-400">{a.status}</span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            {a.district} • Sub by {a.submittedByName}
                          </p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-500" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Strategies */}
              {matchingStrategies.length > 0 && (
                <div>
                  <h4 className="text-[11px] font-bold text-amber-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <TrendingUp className="w-3.5 h-3.5" />
                    <span>Strategies ({matchingStrategies.length})</span>
                  </h4>
                  <div className="space-y-1">
                    {matchingStrategies.slice(0, 3).map((s) => (
                      <div
                        key={s.id}
                        onClick={() => {
                          onNavigate('recruitment');
                          onClose();
                        }}
                        className="p-2.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-700/60 flex items-center justify-between cursor-pointer transition"
                      >
                        <div>
                          <span className="text-xs font-bold text-white">{s.name}</span>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            Lead: {s.leadDistrict} • Coord: {s.coordinator}
                          </p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-500" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Programmes & Events */}
              {matchingProgrammes.length > 0 && (
                <div>
                  <h4 className="text-[11px] font-bold text-amber-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-blue-400" />
                    <span>Programmes & Events ({matchingProgrammes.length})</span>
                  </h4>
                  <div className="space-y-1">
                    {matchingProgrammes.slice(0, 3).map((p) => (
                      <div
                        key={p.id}
                        onClick={() => {
                          if (onSelectProgramme) {
                            onSelectProgramme(p);
                          } else {
                            onNavigate('programmes');
                          }
                          onClose();
                        }}
                        className="p-2.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-700/60 flex items-center justify-between cursor-pointer transition"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-white">{p.title}</span>
                            <span className="px-1.5 py-0.2 text-[9px] font-bold bg-blue-900 text-amber-300 rounded border border-blue-700">
                              {p.id}
                            </span>
                            <span className="text-[10px] text-amber-400 font-mono">{p.date}</span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            {p.venue}, {p.district} &bull; {p.category}
                          </p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-500" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {matchingMembers.length === 0 && matchingApps.length === 0 && matchingStrategies.length === 0 && matchingProgrammes.length === 0 && (
                <div className="py-8 text-center text-slate-500 text-xs">
                  No records matched &quot;{query}&quot;.
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="p-3 bg-slate-950 border-t border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
          <span>Search index spans 146 Ugandan districts and 4 Diaspora chapters</span>
          <span>Press ESC to dismiss</span>
        </div>
      </div>
    </div>
  );
};
