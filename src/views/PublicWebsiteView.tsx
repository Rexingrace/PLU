import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRight, Calendar, ChevronRight, LogIn, MapPin, RefreshCw, X } from 'lucide-react';
import { PluLogo } from '../components/common/PluLogo';
import { supabase } from '../lib/supabase';

type PublicEventCategory = 'National' | 'Regional' | 'Membership' | 'Diaspora' | 'Other';

interface PublicEvent {
  id: string;
  title: string;
  category: PublicEventCategory;
  eventType: string;
  date: string;
  time: string;
  venue: string;
  location: string;
  description: string;
  capacity: number | null;
}

interface PublicEventRow {
  id: string;
  title: string;
  description: string | null;
  event_type: string | null;
  starts_at: string | null;
  venue: string | null;
  region: string | null;
  district: string | null;
  capacity: number | null;
}

interface PublicWebsiteViewProps {
  onOpenLogin: () => void;
  onEnterPortal?: () => void;
  isAuthenticated: boolean;
  userName?: string;
  userRole?: string;
}

const eventCategory = (eventType: string): PublicEventCategory => {
  const type = eventType.toLowerCase();
  if (type.includes('diaspora')) return 'Diaspora';
  if (type.includes('national')) return 'National';
  if (type.includes('regional') || type.includes('region')) return 'Regional';
  if (type.includes('member') || type.includes('recruit') || type.includes('registration')) return 'Membership';
  return 'Other';
};

const mapPublicEvent = (row: PublicEventRow): PublicEvent | null => {
  if (!row.starts_at) return null;
  const startsAt = new Date(row.starts_at);
  if (Number.isNaN(startsAt.getTime())) return null;
  const eventType = row.event_type?.trim() || 'Public event';
  const place = [row.district, row.region].filter((part) => Boolean(part?.trim())).join(', ');
  return {
    id: row.id,
    title: row.title,
    category: eventCategory(eventType),
    eventType,
    date: startsAt.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: 'Africa/Kampala',
    }),
    time: startsAt.toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Africa/Kampala',
    }) + ' EAT',
    venue: row.venue?.trim() || 'Venue not announced',
    location: place || 'Uganda',
    description: row.description?.trim() || 'No public description has been provided.',
    capacity: typeof row.capacity === 'number' ? row.capacity : null,
  };
};

export const PublicWebsiteView: React.FC<PublicWebsiteViewProps> = ({
  onOpenLogin,
  onEnterPortal,
  isAuthenticated,
  userName,
  userRole,
}) => {
  const [selectedEvent, setSelectedEvent] = useState<PublicEvent | null>(null);
  const [eventCategoryFilter, setEventCategoryFilter] = useState<'All' | 'National' | 'Regional' | 'Membership' | 'Diaspora'>('All');
  const [publicEvents, setPublicEvents] = useState<PublicEvent[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [eventError, setEventError] = useState('');

  const loadPublicEvents = useCallback(async () => {
    if (!supabase) {
      setEventError('The public events service is not configured.');
      setLoadingEvents(false);
      return;
    }
    setLoadingEvents(true);
    setEventError('');
    try {
      const { data, error } = await supabase
        .from('public_programme_events')
        .select('id,title,description,event_type,starts_at,venue,region,district,capacity')
        .eq('publication_status', 'published')
        .neq('status', 'cancelled')
        .gte('starts_at', new Date().toISOString())
        .not('starts_at', 'is', null)
        .order('starts_at', { ascending: true })
        .limit(50);
      if (error) throw error;
      const mapped = ((data ?? []) as PublicEventRow[])
        .map(mapPublicEvent)
        .filter((event): event is PublicEvent => event !== null);
      setPublicEvents(mapped);
    } catch (error) {
      console.error('Unable to load published PLU events.', error);
      setEventError('Approved public events could not be loaded. Please try again.');
    } finally {
      setLoadingEvents(false);
    }
  }, []);

  useEffect(() => {
    void loadPublicEvents();
  }, [loadPublicEvents]);

  const filteredEvents = useMemo(() => {
    if (eventCategoryFilter === 'All') return publicEvents;
    return publicEvents.filter((event) => event.category === eventCategoryFilter);
  }, [eventCategoryFilter, publicEvents]);

  const filters = ['All', 'National', 'Regional', 'Membership', 'Diaspora'] as const;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col selection:bg-amber-400 selection:text-slate-900">
      <header className="sticky top-0 z-40 bg-slate-950 text-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 min-h-18 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <PluLogo size={42} />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base sm:text-lg font-black tracking-tight text-white">PLU</span>
                <span className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded uppercase tracking-wider">
                  Public Portal
                </span>
              </div>
              <p className="text-[11px] text-slate-400 hidden md:block">Patriotic League of Uganda</p>
            </div>
          </div>

          <nav className="hidden lg:flex items-center gap-6 text-xs font-semibold text-slate-300">
            <a href="#events" className="hover:text-amber-400 transition">Events</a>
            <a href="#news" className="hover:text-amber-400 transition">Statements</a>
            <a href="#about" className="hover:text-amber-400 transition">About</a>
            <a href="#documents" className="hover:text-amber-400 transition">Documents</a>
            <a href="#contact" className="hover:text-amber-400 transition">Contact</a>
          </nav>

          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <button
                type="button"
                onClick={() => onEnterPortal?.()}
                disabled={!onEnterPortal}
                className="flex items-center gap-2 px-4 py-2 bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-bold text-xs rounded-xl shadow-sm transition cursor-pointer"
              >
                <span>Enter Cadre Portal</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenLogin}
                className="flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white border border-slate-700 hover:border-amber-400 text-xs font-bold rounded-xl transition cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5 text-amber-400" />
                <span>Authorized Login</span>
              </button>
            )}
          </div>
        </div>

        <nav className="lg:hidden flex gap-5 overflow-x-auto px-4 py-2 border-t border-slate-800 text-xs font-semibold text-slate-300">
          <a href="#events" className="whitespace-nowrap hover:text-amber-400">Events</a>
          <a href="#news" className="whitespace-nowrap hover:text-amber-400">Statements</a>
          <a href="#about" className="whitespace-nowrap hover:text-amber-400">About</a>
          <a href="#documents" className="whitespace-nowrap hover:text-amber-400">Documents</a>
          <a href="#contact" className="whitespace-nowrap hover:text-amber-400">Contact</a>
        </nav>

        <div className="h-[2px] w-full flex">
          <div className="flex-1 bg-amber-400" />
          <div className="flex-1 bg-red-600" />
          <div className="flex-1 bg-amber-400" />
        </div>
      </header>

      {isAuthenticated && (
        <div className="bg-slate-900 text-slate-200 border-b border-slate-800 px-4 py-2 text-xs">
          <div className="max-w-7xl mx-auto w-full flex items-center justify-between gap-3">
            <span>
              Signed in as <strong className="text-white">{userName || 'PLU account'}</strong>
              {userRole ? ' · ' + userRole : ''}
            </span>
            <button
              type="button"
              onClick={() => onEnterPortal?.()}
              disabled={!onEnterPortal}
              className="text-amber-400 hover:text-amber-300 font-bold underline flex items-center gap-1 disabled:opacity-50"
            >
              <span>Open institutional dashboard</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        <section className="relative bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-white py-16 sm:py-24 px-4 sm:px-6 lg:px-8 overflow-hidden">
          <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#f59e0b_1px,transparent_1px)] [background-size:24px_24px] pointer-events-none" />
          <div className="max-w-5xl mx-auto text-center space-y-6 relative z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900/90 border border-slate-700 text-xs font-semibold text-slate-300">
              <span className="w-2 h-2 rounded-full bg-amber-400" />
              <span>National and diaspora organizational platform</span>
            </div>
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white uppercase leading-tight">
              PATRIOTIC LEAGUE <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500">
                OF UGANDA
              </span>
            </h1>
            <p className="text-sm sm:text-base text-slate-300 max-w-3xl mx-auto leading-relaxed">
              A unified digital platform designed to support membership administration, organizational governance,
              recruitment, programmes, communications and accountable reporting across Uganda and diaspora structures.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
              <a
                href="#events"
                className="px-6 py-3 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs sm:text-sm rounded-xl transition shadow-lg cursor-pointer"
              >
                View published events
              </a>
              <button
                type="button"
                onClick={isAuthenticated ? () => onEnterPortal?.() : onOpenLogin}
                disabled={isAuthenticated && !onEnterPortal}
                className="px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white border border-slate-700 font-bold text-xs sm:text-sm rounded-xl transition cursor-pointer flex items-center gap-2 disabled:opacity-50"
              >
                {isAuthenticated ? <ArrowRight className="w-4 h-4 text-amber-400" /> : <LogIn className="w-4 h-4 text-amber-400" />}
                <span>{isAuthenticated ? 'Open cadre portal' : 'Cadre portal login'}</span>
              </button>
              <a
                href="#about"
                className="px-5 py-3 bg-slate-900/60 hover:bg-slate-800/60 text-slate-300 font-semibold text-xs sm:text-sm rounded-xl border border-slate-800 transition"
              >
                About the platform
              </a>
            </div>
          </div>
        </section>

        <section id="events" className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-5">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-amber-600 uppercase tracking-wider">
                <Calendar className="w-4 h-4" />
                <span>Public programme calendar</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-1">Published PLU Events</h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Only events approved for public release appear in this calendar.
              </p>
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
              {filters.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => setEventCategoryFilter(category)}
                  className={`px-3 py-1.5 rounded-lg font-medium transition cursor-pointer whitespace-nowrap ${
                    eventCategoryFilter === category
                      ? 'bg-slate-950 text-white shadow-xs'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {category === 'All' ? 'All events' : category}
                </button>
              ))}
            </div>
          </div>

          {loadingEvents ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              Loading approved public events…
            </div>
          ) : eventError ? (
            <div role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span>{eventError}</span>
              <button type="button" onClick={() => void loadPublicEvents()} className="inline-flex items-center gap-2 font-semibold underline">
                <RefreshCw className="w-4 h-4" /> Try again
              </button>
            </div>
          ) : filteredEvents.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center space-y-2">
              <Calendar className="w-8 h-8 text-slate-400 mx-auto" />
              <h3 className="font-semibold text-slate-900">No public events published</h3>
              <p className="text-sm text-slate-500">
                Approved events will appear here after an authorized PLU administrator publishes them.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredEvents.map((event) => (
                <article key={event.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:shadow-md transition flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{event.eventType}</span>
                      <span className="px-2 py-0.5 text-[10px] font-bold text-emerald-700 bg-emerald-50 rounded">Published</span>
                    </div>
                    <h3 className="font-bold text-slate-900 text-sm leading-snug">{event.title}</h3>
                    <p className="text-xs text-slate-600 line-clamp-3">{event.description}</p>
                  </div>
                  <div className="space-y-2 pt-3 border-t border-slate-100">
                    <div className="flex items-center gap-1.5 text-xs text-slate-500">
                      <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{event.date} · {event.time}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-slate-500">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{event.venue} · {event.location}</span>
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-slate-500 font-medium">
                        {event.capacity ? 'Capacity: ' + event.capacity.toLocaleString() : 'Capacity not published'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedEvent(event)}
                        className="text-xs font-bold text-slate-900 hover:text-amber-600 flex items-center gap-1 transition"
                      >
                        <span>View details</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section id="news" className="bg-white py-16 px-4 sm:px-6 lg:px-8 border-y border-slate-200">
          <div className="max-w-7xl mx-auto space-y-4">
            <span className="text-xs font-bold text-amber-600 uppercase tracking-wider block">Official publications</span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">News & Public Statements</h2>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-8 text-center">
              <p className="font-semibold text-slate-900">No public statements published</p>
              <p className="text-sm text-slate-500 mt-1">Official statements will appear here after they are approved and released for public access.</p>
            </div>
          </div>
        </section>

        <section id="about" className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-8">
          <div className="max-w-3xl space-y-3">
            <span className="text-xs font-bold text-amber-600 uppercase tracking-wider block">Organizational platform</span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">About PLU PPRMS</h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              PLU PPRMS is designed to provide a unified environment for membership administration, organizational
              hierarchy, recruitment, programmes, communications, finance, documents and reporting.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
            <div className="p-6 bg-white rounded-2xl border border-slate-200 space-y-2 shadow-xs">
              <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center font-bold">1</div>
              <h3 className="font-bold text-slate-900 text-sm">Unified administration</h3>
              <p className="text-slate-600 leading-relaxed">A structured hierarchy connects national, local and diaspora organizational units.</p>
            </div>
            <div className="p-6 bg-white rounded-2xl border border-slate-200 space-y-2 shadow-xs">
              <div className="w-8 h-8 rounded-lg bg-red-50 text-red-600 flex items-center justify-center font-bold">2</div>
              <h3 className="font-bold text-slate-900 text-sm">Controlled access</h3>
              <p className="text-slate-600 leading-relaxed">Administrative actions and records are restricted by account permissions and organizational scope.</p>
            </div>
            <div className="p-6 bg-white rounded-2xl border border-slate-200 space-y-2 shadow-xs">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">3</div>
              <h3 className="font-bold text-slate-900 text-sm">Approved publication</h3>
              <p className="text-slate-600 leading-relaxed">Only information specifically approved for public release is displayed on this portal.</p>
            </div>
          </div>
        </section>

        <section id="documents" className="bg-slate-900 text-white py-16 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto space-y-4">
            <span className="text-xs font-bold text-amber-400 uppercase tracking-wider block">Official repository</span>
            <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">Public Documents</h2>
            <div className="rounded-2xl border border-slate-700 bg-slate-950 p-8 text-center">
              <p className="font-semibold text-white">No public documents published</p>
              <p className="text-sm text-slate-400 mt-1">Documents will be listed here only when an authorized administrator approves them for public distribution.</p>
            </div>
          </div>
        </section>

        <section id="contact" className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
          <div className="max-w-3xl space-y-3">
            <span className="text-xs font-bold text-amber-600 uppercase tracking-wider block">Secretariat information</span>
            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">Contact & Public Inquiries</h2>
            <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-2">
              <p className="font-semibold text-slate-900">Public contact directory not yet configured</p>
              <p className="text-sm text-slate-500">
                Verified official contact details and a connected inquiry channel will be published here when they are ready.
                This page currently does not collect or transmit inquiry messages.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-slate-950 text-slate-400 border-t border-slate-800 py-10 px-4 sm:px-6 lg:px-8 text-xs">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <PluLogo size={32} />
            <div>
              <p className="font-bold text-white">Patriotic League of Uganda (PLU)</p>
              <p className="text-[11px]">Public information appears only after authorized publication.</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <a href="#events" className="hover:text-white transition">Events</a>
            <a href="#news" className="hover:text-white transition">Statements</a>
            <a href="#about" className="hover:text-white transition">About</a>
            <a href="#documents" className="hover:text-white transition">Documents</a>
            {isAuthenticated ? (
              <button type="button" onClick={() => onEnterPortal?.()} disabled={!onEnterPortal} className="text-amber-400 hover:text-amber-300 font-bold disabled:opacity-50">
                Enter Portal
              </button>
            ) : (
              <button type="button" onClick={onOpenLogin} className="text-amber-400 hover:text-amber-300 font-bold">
                Cadre Login
              </button>
            )}
          </div>
        </div>
        <div className="max-w-7xl mx-auto mt-6 pt-6 border-t border-slate-800 text-center text-[11px] text-slate-500">
          © {new Date().getFullYear()} Patriotic League of Uganda (PLU). All rights reserved.
        </div>
      </footer>

      {selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-xs" onClick={() => setSelectedEvent(null)}>
          <div
            className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-200 text-slate-900 flex flex-col max-h-[90vh]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="public-event-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="p-6 bg-slate-950 text-white flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 text-[10px] font-bold bg-amber-500 text-slate-950 rounded uppercase">{selectedEvent.eventType}</span>
                  <span className="text-xs text-slate-400 font-mono">{selectedEvent.date}</span>
                </div>
                <h3 id="public-event-title" className="text-lg font-bold text-white mt-1">{selectedEvent.title}</h3>
                <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
                  <MapPin className="w-3.5 h-3.5 text-amber-400" />
                  <span>{selectedEvent.venue} · {selectedEvent.location}</span>
                </p>
              </div>
              <button type="button" onClick={() => setSelectedEvent(null)} aria-label="Close event details" className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-5 text-sm">
              <div>
                <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider mb-1">Event description</h4>
                <p className="text-slate-600 leading-relaxed">{selectedEvent.description}</p>
              </div>
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between gap-4">
                <div>
                  <span className="text-[10px] text-slate-500 font-bold uppercase block">Event type</span>
                  <span className="font-bold text-slate-900">{selectedEvent.eventType}</span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-slate-500 font-bold uppercase block">Public capacity</span>
                  <span className="font-bold text-slate-900 font-mono">
                    {selectedEvent.capacity ? selectedEvent.capacity.toLocaleString() : 'Not published'}
                  </span>
                </div>
              </div>
            </div>
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end">
              <button type="button" onClick={() => setSelectedEvent(null)} className="px-4 py-2 bg-slate-950 text-white font-bold rounded-xl">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
