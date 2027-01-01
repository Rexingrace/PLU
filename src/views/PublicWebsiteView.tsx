import React, { useState } from 'react';
import {
  Calendar,
  MapPin,
  Clock,
  Users,
  FileText,
  Download,
  ExternalLink,
  ChevronRight,
  Shield,
  Sparkles,
  Building,
  Flag,
  Globe2,
  Mail,
  Phone,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  LogIn,
  Search,
  BookOpen,
  X,
  Share2,
} from 'lucide-react';
import { PluLogo } from '../components/common/PluLogo';
import { ProgrammeEvent } from '../types';

interface PublicWebsiteViewProps {
  onOpenLogin: () => void;
  onEnterPortal?: () => void;
  isAuthenticated: boolean;
  userName?: string;
  userRole?: string;
}

export const PublicWebsiteView: React.FC<PublicWebsiteViewProps> = ({
  onOpenLogin,
  onEnterPortal,
  isAuthenticated,
  userName,
  userRole,
}) => {
  const [selectedEvent, setSelectedEvent] = useState<ProgrammeEvent | null>(null);
  const [eventCategoryFilter, setEventCategoryFilter] = useState<'All' | 'National' | 'Regional' | 'Membership' | 'Diaspora'>('All');
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);
  const [contactSubmitted, setContactSubmitted] = useState(false);

  // Contact form
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactDistrict, setContactDistrict] = useState('Kampala');
  const [contactMessage, setContactMessage] = useState('');

  // Sample Public Events
  const publicEvents: ProgrammeEvent[] = [
    {
      id: 'PUB-EVT-001',
      title: 'PLU National Cadre Leadership & Civic Assembly 2026',
      category: 'National Conference',
      date: '2026-10-15',
      time: '08:30 AM - 04:30 PM EAT',
      location: 'Kampala, Uganda',
      venue: 'Kololo Ceremonial Grounds',
      district: 'Kampala',
      region: 'Central',
      organizingUnit: 'National Secretariat & Ground Cadre Directorate',
      organizerName: 'Hon. Secretary General',
      status: 'Upcoming',
      description:
        'The premier annual national gathering of Patriotic League of Uganda leadership, regional coordinators, and community mobilizers to evaluate national development progress and cadre performance.',
      objectives: [
        'Review nationwide parish-level mobilization and citizen civic engagement',
        'Launch the 2026-2030 PLU Community Socio-Economic Transformation Charter',
        'Accredit regional coordinators and recognize distinguished civic service',
      ],
      targetParticipants: 12000,
      registeredCount: 8450,
      actualAttendance: 0,
      schedule: [
        { time: '08:30 AM', activity: 'Arrival & Security Clearance of Delegates', speaker: 'Protocol Directorate' },
        { time: '10:00 AM', activity: 'National Anthem, PLU Anthem & Opening Prayer', speaker: 'Secretariat Choir' },
        { time: '10:30 AM', activity: 'Keynote Address on National Unity & Transformation', speaker: 'National Leadership' },
        { time: '01:00 PM', activity: 'Fraternal Banquet & Networking Baraza', speaker: 'Cadre Logistics' },
        { time: '02:30 PM', activity: 'Adoption of Kololo National Cadre Communiqué', speaker: 'Secretary General' },
      ],
      documents: [
        { name: 'Kololo-Assembly-Official-Programme.pdf', size: '2.4 MB' },
        { name: 'National-Cadre-Delegates-Circular.pdf', size: '1.1 MB' },
      ],
    },
    {
      id: 'PUB-EVT-002',
      title: 'Northern Region Mobilization & Community Baraza',
      category: 'Community Meeting',
      date: '2026-10-08',
      time: '10:00 AM - 02:00 PM EAT',
      location: 'Gulu City, Northern Uganda',
      venue: 'Pece War Memorial Stadium',
      district: 'Gulu',
      region: 'Northern',
      organizingUnit: 'Northern Regional Directorate',
      organizerName: 'Regional Coordinator Jane Kamau',
      status: 'Upcoming',
      description:
        'Public baraza focused on agricultural modernization, youth enterprise support, and civic unity across Acholi and Lango sub-regions.',
      objectives: [
        'Engage local community leadership on government enterprise funds',
        'Enroll new ground cadres in Gulu, Omoro, Nwoya, and Amuru',
        'Facilitate open citizen dialogue on peace and regional integration',
      ],
      targetParticipants: 4500,
      registeredCount: 3120,
      schedule: [
        { time: '10:00 AM', activity: 'Community Assembly & Cultural Welcome', speaker: 'Gulu Cadre Team' },
        { time: '11:15 AM', activity: 'Open Baraza on Agricultural Initiatives', speaker: 'Enterprise Director' },
        { time: '01:00 PM', activity: 'Parish Mobilizer Enrollment Clinic', speaker: 'Regional Registrar' },
      ],
      documents: [{ name: 'Northern-Baraza-Guidance-Note.pdf', size: '840 KB' }],
    },
    {
      id: 'PUB-EVT-003',
      title: 'Greater Kampala Parish Cadre Registration Drive',
      category: 'Youth Mobilization',
      date: '2026-10-05',
      time: '09:00 AM - 05:00 PM EAT',
      location: 'Kampala & Wakiso',
      venue: 'Nakasero, Kawempe & Kajjansi Centers',
      district: 'Kampala',
      region: 'Central',
      organizingUnit: 'Kampala Metropolitan Mobilization Desk',
      organizerName: 'Mary Wanjiru (Lead Mobilizer)',
      status: 'Upcoming',
      description:
        'Biometric verification and registration clinics for prospective members, university student cadres, and informal sector youth.',
      objectives: [
        'Deploy 80 field mobilizers with encrypted offline registration kits',
        'Provide instant NIRA National ID credential verification',
        'Issue provisional PLU membership identification numbers',
      ],
      targetParticipants: 3000,
      registeredCount: 1890,
      schedule: [
        { time: '09:00 AM', activity: 'Mobile Clinic Deployment', speaker: 'Metropolitan Team' },
        { time: '12:00 PM', activity: 'Youth Civic Responsibility Talk', speaker: 'Student Cadre Leader' },
        { time: '05:00 PM', activity: 'Daily Ledger Synchronization', speaker: 'Data Registrar' },
      ],
      documents: [{ name: 'Parish-Registration-SOP.pdf', size: '920 KB' }],
    },
    {
      id: 'PUB-EVT-004',
      title: 'UK & European Diaspora Chapter Assembly & Dinner',
      category: 'Diaspora Symposium',
      date: '2026-10-12',
      time: '06:00 PM - 10:30 PM BST',
      location: 'London, United Kingdom',
      venue: 'Royal National Hall, Russell Square, London WC1',
      district: 'United Kingdom',
      region: 'Diaspora',
      organizingUnit: 'PLU Global Diaspora Directorate',
      organizerName: 'Dr. Geoffrey Kiwanuka (London Coordinator)',
      status: 'Upcoming',
      description:
        'Connecting Ugandan professionals and students in the diaspora with national development investments, dual citizenship facilitation, and civic advocacy.',
      objectives: [
        'Establish London, Midlands, and Scotland district committees',
        'Present the Diaspora Remittance & Economic Investment Fund',
        'Facilitate consular civic inquiries and cadre networking',
      ],
      targetParticipants: 600,
      registeredCount: 480,
      schedule: [
        { time: '06:00 PM', activity: 'Reception & Registration', speaker: 'UK Secretariat' },
        { time: '07:30 PM', activity: 'Keynote on Diaspora Civic Partnership', speaker: 'Dr. Kiwanuka' },
        { time: '09:00 PM', activity: 'Q&A & Adoption of London Declaration', speaker: 'Steering Committee' },
      ],
      documents: [{ name: 'Diaspora-Charter-Summary.pdf', size: '1.3 MB' }],
    },
    {
      id: 'PUB-EVT-005',
      title: 'Western Region Youth Cadre Civic Leadership Workshop',
      category: 'Cadre Training',
      date: '2026-10-18',
      time: '09:00 AM - 03:00 PM EAT',
      location: 'Mbarara City, Western Uganda',
      venue: 'Boma Grounds Community Pavilion',
      district: 'Mbarara',
      region: 'Western',
      organizingUnit: 'Western Regional Directorate',
      organizerName: 'David Mwangi (Regional Mobilizer)',
      status: 'Upcoming',
      description:
        'Civic leadership and skills curriculum for university student cadres from MUST, Bishop Stuart, and vocational colleges.',
      objectives: [
        'Impart patriotic civic ethics, discipline, and community leadership skills',
        'Introduce the PLU Digital Mobilization Toolkit',
        'Form sub-county student coordination circles',
      ],
      targetParticipants: 1500,
      registeredCount: 1100,
      schedule: [
        { time: '09:00 AM', activity: 'Opening & Cadet Roll Call', speaker: 'Mbarara Team' },
        { time: '11:00 AM', activity: 'Workshop 1: Citizen Civic Rights & Responsibilities', speaker: 'Senior Cadre' },
        { time: '01:30 PM', activity: 'Interactive Leadership Simulation', speaker: 'Facilitators' },
      ],
      documents: [{ name: 'Cadre-Training-Curriculum-Overview.pdf', size: '1.6 MB' }],
    },
  ];

  const filteredEvents = publicEvents.filter((evt) => {
    if (eventCategoryFilter === 'All') return true;
    if (eventCategoryFilter === 'National') return evt.category === 'National Conference';
    if (eventCategoryFilter === 'Regional') return evt.category === 'Community Meeting' || evt.category === 'Cadre Training';
    if (eventCategoryFilter === 'Membership') return evt.category === 'Youth Mobilization';
    if (eventCategoryFilter === 'Diaspora') return evt.category === 'Diaspora Symposium';
    return true;
  });

  const handleSimulateDownload = (fileName: string) => {
    setDownloadNotice(`Downloading authenticated public publication: ${fileName}`);
    setTimeout(() => setDownloadNotice(null), 3500);
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim() || !contactEmail.trim() || !contactMessage.trim()) return;
    setContactSubmitted(true);
    setTimeout(() => {
      setContactName('');
      setContactEmail('');
      setContactMessage('');
    }, 2000);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col selection:bg-amber-400 selection:text-slate-900">
      {/* 1. Official Public Header */}
      <header className="sticky top-0 z-40 bg-slate-950 text-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-4">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <PluLogo size={42} />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base sm:text-lg font-black tracking-tight text-white">
                  PLU
                </span>
                <span className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded uppercase tracking-wider">
                  Official Public Portal
                </span>
              </div>
              <p className="text-[11px] text-slate-400 hidden md:block">
                Patriotic League of Uganda &bull; &quot;Never seek war over peace&quot;
              </p>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="hidden lg:flex items-center gap-6 text-xs font-semibold text-slate-300">
            <a href="#events" className="hover:text-amber-400 transition">
              Current Events
            </a>
            <a href="#news" className="hover:text-amber-400 transition">
              News & Statements
            </a>
            <a href="#about" className="hover:text-amber-400 transition">
              About PLU
            </a>
            <a href="#documents" className="hover:text-amber-400 transition">
              Public Documents
            </a>
            <a href="#contact" className="hover:text-amber-400 transition">
              Secretariat Contact
            </a>
          </nav>

          {/* Login / Portal CTA Button */}
          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <button
                type="button"
                onClick={onEnterPortal}
                className="flex items-center gap-2 px-4 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs rounded-xl shadow-sm transition cursor-pointer"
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

        {/* 🇺🇬 Subtle Uganda Identity Line beneath header */}
        <div className="h-[2px] w-full flex">
          <div className="flex-1 bg-amber-400" />
          <div className="flex-1 bg-slate-950" />
          <div className="flex-1 bg-amber-400" />
        </div>
      </header>

      {/* Authenticated Quick Switcher Banner (if user already logged in) */}
      {isAuthenticated && (
        <div className="bg-slate-900 text-slate-200 border-b border-slate-800 px-4 py-2 text-xs flex items-center justify-between">
          <div className="max-w-7xl mx-auto w-full flex items-center justify-between">
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>
                Authenticated as <strong className="text-white">{userName}</strong> ({userRole})
              </span>
            </span>
            <button
              type="button"
              onClick={onEnterPortal}
              className="text-amber-400 hover:text-amber-300 font-bold underline flex items-center gap-1 cursor-pointer"
            >
              <span>Return to Institutional Dashboard</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}

      {/* Download Alert Toast */}
      {downloadNotice && (
        <div className="fixed bottom-5 right-5 z-50 p-4 bg-slate-900 text-white border border-amber-400 rounded-2xl shadow-2xl flex items-center gap-3 text-xs animate-in slide-in-from-bottom">
          <Download className="w-4 h-4 text-amber-400 animate-bounce" />
          <span>{downloadNotice}</span>
          <button
            type="button"
            onClick={() => setDownloadNotice(null)}
            className="p-1 text-slate-400 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <main className="flex-1">
        {/* 2. Hero Section */}
        <section className="relative bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-white py-16 sm:py-24 px-4 sm:px-6 lg:px-8 overflow-hidden">
          <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#f59e0b_1px,transparent_1px)] [background-size:24px_24px] pointer-events-none" />

          <div className="max-w-5xl mx-auto text-center space-y-6 relative z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900/90 border border-slate-700 text-xs font-semibold text-slate-300">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
              <span>One Authoritative Cadre Registry &bull; National Civic Platform</span>
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white uppercase leading-tight">
              PATRIOTIC LEAGUE <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500">
                OF UGANDA
              </span>
            </h1>

            <p className="text-sm sm:text-base text-slate-300 max-w-3xl mx-auto leading-relaxed">
              Fostering national unity, disciplined civic mobilization, and socio-economic transformation across 146 districts in Uganda and global diaspora chapters.
            </p>

            {/* Metrics Pills */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-3xl mx-auto pt-4 text-left">
              <div className="p-3 bg-slate-900/80 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 uppercase font-bold block">Districts</span>
                <span className="text-xl font-black text-amber-400 font-mono">146</span>
                <span className="text-[10px] text-slate-400 block">All 4 Regions</span>
              </div>
              <div className="p-3 bg-slate-900/80 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 uppercase font-bold block">Diaspora Chapters</span>
                <span className="text-xl font-black text-white font-mono">Global</span>
                <span className="text-[10px] text-slate-400 block">UK, USA, Canada, UAE</span>
              </div>
              <div className="p-3 bg-slate-900/80 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 uppercase font-bold block">Confirmed Cadres</span>
                <span className="text-xl font-black text-emerald-400 font-mono">1,250+</span>
                <span className="text-[10px] text-slate-400 block">Central Registry</span>
              </div>
              <div className="p-3 bg-slate-900/80 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 uppercase font-bold block">Integrity Ledger</span>
                <span className="text-xl font-black text-amber-400 font-mono">SHA-256</span>
                <span className="text-[10px] text-slate-400 block">Tamper-Evident</span>
              </div>
            </div>

            {/* Hero CTAs */}
            <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
              <a
                href="#events"
                className="px-6 py-3 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs sm:text-sm rounded-xl transition shadow-lg cursor-pointer"
              >
                Explore Current Events
              </a>
              {isAuthenticated ? (
                <button
                  type="button"
                  onClick={onEnterPortal}
                  className="px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white border border-slate-700 font-bold text-xs sm:text-sm rounded-xl transition cursor-pointer flex items-center gap-2"
                >
                  <span>Open Cadre Portal</span>
                  <ArrowRight className="w-4 h-4 text-amber-400" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white border border-slate-700 font-bold text-xs sm:text-sm rounded-xl transition cursor-pointer flex items-center gap-2"
                >
                  <LogIn className="w-4 h-4 text-amber-400" />
                  <span>Cadre Portal Login</span>
                </button>
              )}
              <a
                href="#documents"
                className="px-5 py-3 bg-slate-900/60 hover:bg-slate-800/60 text-slate-300 font-semibold text-xs sm:text-sm rounded-xl border border-slate-800 transition"
              >
                Download Public Charter
              </a>
            </div>
          </div>
        </section>

        {/* 3. Section 3: CURRENT PLU EVENTS (Prominently Featured) */}
        <section id="events" className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-5">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-amber-600 uppercase tracking-wider">
                <Calendar className="w-4 h-4" />
                <span>Section 3 Operational Calendar</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-1">
                CURRENT PLU EVENTS
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Official upcoming public rallies, regional barazas, cadre conventions, and diaspora symposiums.
              </p>
            </div>

            {/* Filter Buttons */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
              {(['All', 'National', 'Regional', 'Membership', 'Diaspora'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setEventCategoryFilter(cat)}
                  className={`px-3 py-1.5 rounded-lg font-medium transition cursor-pointer whitespace-nowrap ${
                    eventCategoryFilter === cat
                      ? 'bg-slate-950 text-white shadow-xs'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {cat === 'All' ? 'All Events' : cat}
                </button>
              ))}
            </div>
          </div>

          {/* Events Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredEvents.map((evt) => {
              const parts = evt.date.split('-');
              const day = parts[2] || '15';
              const month = 'OCT';

              return (
                <div
                  key={evt.id}
                  onClick={() => setSelectedEvent(evt)}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:shadow-md transition cursor-pointer flex flex-col justify-between group space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      {/* Quiet date box */}
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl bg-slate-950 text-white text-center flex flex-col items-center justify-center shrink-0">
                          <span className="text-sm font-bold leading-none">{day}</span>
                          <span className="text-[10px] font-bold text-amber-400 uppercase mt-0.5">
                            {month}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                            {evt.category}
                          </span>
                          <span className="text-[11px] text-slate-400 font-mono">{evt.time}</span>
                        </div>
                      </div>

                      <span className="px-2 py-0.5 text-[10px] font-bold text-emerald-700 bg-emerald-50 rounded">
                        Public Event
                      </span>
                    </div>

                    <h3 className="font-bold text-slate-900 group-hover:text-amber-600 transition text-sm leading-snug">
                      {evt.title}
                    </h3>

                    <p className="text-xs text-slate-600 line-clamp-2">{evt.description}</p>
                  </div>

                  <div className="space-y-2 pt-3 border-t border-slate-100">
                    <div className="flex items-center gap-1.5 text-xs text-slate-500">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">
                        {evt.venue}, {evt.district}
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-slate-500 font-medium">
                        Capacity: <strong>{evt.targetParticipants.toLocaleString()}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedEvent(evt);
                        }}
                        className="text-xs font-bold text-slate-900 group-hover:text-amber-600 flex items-center gap-1 transition"
                      >
                        <span>View Details</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 4. Latest News & Official Statements */}
        <section id="news" className="bg-white py-16 px-4 sm:px-6 lg:px-8 border-y border-slate-200">
          <div className="max-w-7xl mx-auto space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <span className="text-xs font-bold text-amber-600 uppercase tracking-wider block">
                  Official Secretariat Dispatch
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-1">
                  News & Public Statements
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  Authentic announcements directly from the National Executive Committee.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
              <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-3 flex flex-col justify-between">
                <div>
                  <span className="px-2 py-0.5 text-[10px] font-bold bg-amber-100 text-amber-800 rounded">
                    Press Statement &bull; 01 Oct 2026
                  </span>
                  <h3 className="text-sm font-bold text-slate-900 mt-2">
                    Secretariat Issues Directives on Parish Cadre Enrollment Integrity
                  </h3>
                  <p className="text-slate-600 mt-2 leading-relaxed">
                    National leadership has emphasized zero tolerance for duplicate registrations or ghost cadres. All mobilizers are bound by the centralized PLU PPRMS digital verification standard.
                  </p>
                </div>
                <div className="pt-3 border-t border-slate-200 flex items-center justify-between text-slate-500">
                  <span>Author: National Secretariat</span>
                  <span className="font-semibold text-slate-800">Circular No. 44</span>
                </div>
              </div>

              <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-3 flex flex-col justify-between">
                <div>
                  <span className="px-2 py-0.5 text-[10px] font-bold bg-blue-100 text-blue-800 rounded">
                    Diaspora Bulletin &bull; 28 Sept 2026
                  </span>
                  <h3 className="text-sm font-bold text-slate-900 mt-2">
                    London Diaspora Chapter Harmonization Communiqué Signed
                  </h3>
                  <p className="text-slate-600 mt-2 leading-relaxed">
                    Representatives from the United Kingdom, Scandinavia, and North America have formalized a unified diaspora steering framework, prioritizing investment in Ugandan health and technology.
                  </p>
                </div>
                <div className="pt-3 border-t border-slate-200 flex items-center justify-between text-slate-500">
                  <span>Author: Diaspora Directorate</span>
                  <span className="font-semibold text-slate-800">Dispatch UK-09</span>
                </div>
              </div>

              <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-3 flex flex-col justify-between">
                <div>
                  <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-100 text-emerald-800 rounded">
                    Civic Education &bull; 24 Sept 2026
                  </span>
                  <h3 className="text-sm font-bold text-slate-900 mt-2">
                    Ground Cadre Orientation Curriculum Rollout Across 146 Districts
                  </h3>
                  <p className="text-slate-600 mt-2 leading-relaxed">
                    A standardized 4-module civic training course covering the Ugandan Constitution, national patriotism, environmental protection, and community enterprise leadership is underway.
                  </p>
                </div>
                <div className="pt-3 border-t border-slate-200 flex items-center justify-between text-slate-500">
                  <span>Author: Training Department</span>
                  <span className="font-semibold text-slate-800">Release TRN-12</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 5. About PLU & Core Pillars */}
        <section id="about" className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-8">
          <div className="max-w-3xl space-y-3">
            <span className="text-xs font-bold text-amber-600 uppercase tracking-wider block">
              Organizational Identity
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              About the Patriotic League of Uganda
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              The Patriotic League of Uganda (PLU) is an organized civic body committed to advancing patriotism, unity, discipline, and socio-economic empowerment across Uganda and among the diaspora.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
            <div className="p-6 bg-white rounded-2xl border border-slate-200 space-y-2 shadow-xs">
              <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
                1
              </div>
              <h3 className="font-bold text-slate-900 text-sm">One Authoritative Registry</h3>
              <p className="text-slate-600 leading-relaxed">
                Every member is identified by a unique, canonical PLU Person ID (`PLU-P-XXXXXX`), preventing duplicates and maintaining transparent cadre records across all administrative transfers.
              </p>
            </div>

            <div className="p-6 bg-white rounded-2xl border border-slate-200 space-y-2 shadow-xs">
              <div className="w-8 h-8 rounded-lg bg-red-50 text-red-600 flex items-center justify-center font-bold">
                2
              </div>
              <h3 className="font-bold text-slate-900 text-sm">Separation of Public & Protected Data</h3>
              <p className="text-slate-600 leading-relaxed">
                Public events and civic statements are open to every citizen, while sensitive personal identity records and credentials are held under strict Zero-Trust RBAC and field-level encryption.
              </p>
            </div>

            <div className="p-6 bg-white rounded-2xl border border-slate-200 space-y-2 shadow-xs">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                3
              </div>
              <h3 className="font-bold text-slate-900 text-sm">Diaspora As First-Class Cadres</h3>
              <p className="text-slate-600 leading-relaxed">
                Diaspora members retain dual structural standing: categorized under their respective international chapters while remaining firmly connected to their Ugandan home district roots.
              </p>
            </div>
          </div>
        </section>

        {/* 6. Public Documents & Cadre Charter */}
        <section id="documents" className="bg-slate-900 text-white py-16 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto space-y-8">
            <div className="max-w-3xl space-y-2">
              <span className="text-xs font-bold text-amber-400 uppercase tracking-wider block">
                Official Repository
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                Public Documents & Cadre Publications
              </h2>
              <p className="text-xs sm:text-sm text-slate-400">
                Official public circulars, organizational constitution, and membership guidelines.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              {[
                { title: 'PLU Constitution & Operational Guidelines', ver: '2026 Edition', size: '2.4 MB' },
                { title: 'Ground Cadre Code of Civic Discipline', ver: 'Directives Vol. 1', size: '1.1 MB' },
                { title: 'Cadre Membership Handbook & Guidelines', ver: 'Registration SOP', size: '850 KB' },
                { title: 'Diaspora Chapter Coordination Charter', ver: 'Global Annex', size: '1.3 MB' },
              ].map((doc, idx) => (
                <div
                  key={idx}
                  className="p-5 bg-slate-950 rounded-2xl border border-slate-800 space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-1.5">
                    <FileText className="w-5 h-5 text-amber-400" />
                    <h4 className="font-bold text-white text-xs">{doc.title}</h4>
                    <span className="text-[10px] text-slate-400 block font-mono">
                      {doc.ver} &bull; {doc.size}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSimulateDownload(doc.title)}
                    className="w-full py-2 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-semibold rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer text-xs"
                  >
                    <Download className="w-3.5 h-3.5 text-amber-400" />
                    <span>Download PDF</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 7. Secretariat Directory & Contact */}
        <section id="contact" className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
            {/* Left: Directory */}
            <div className="space-y-6 text-xs">
              <div>
                <span className="text-xs font-bold text-amber-600 uppercase tracking-wider block">
                  Secretariat Directory
                </span>
                <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight mt-1">
                  Contact Headquarters & Regional Desks
                </h2>
                <p className="text-slate-500 mt-1">
                  For general civic inquiries, accreditation verification, and event logistics.
                </p>
              </div>

              <div className="space-y-4">
                <div className="p-4 bg-white rounded-xl border border-slate-200 space-y-1">
                  <h4 className="font-bold text-slate-900 text-xs">National Headquarters</h4>
                  <p className="text-slate-600">Plot 14 Nakasero Hill Road, Kampala, Uganda</p>
                  <p className="text-slate-500 text-[11px]">Email: info@plu.ug &bull; Tel: +256 700 112 233</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3.5 bg-white rounded-xl border border-slate-200">
                    <h5 className="font-bold text-slate-900 text-xs">Northern Directorate</h5>
                    <p className="text-slate-500 text-[11px] mt-0.5">Pece Stadium Plaza, Gulu City</p>
                  </div>
                  <div className="p-3.5 bg-white rounded-xl border border-slate-200">
                    <h5 className="font-bold text-slate-900 text-xs">Western Directorate</h5>
                    <p className="text-slate-500 text-[11px] mt-0.5">High Street Complex, Mbarara City</p>
                  </div>
                  <div className="p-3.5 bg-white rounded-xl border border-slate-200">
                    <h5 className="font-bold text-slate-900 text-xs">Eastern Directorate</h5>
                    <p className="text-slate-500 text-[11px] mt-0.5">Republic Street, Mbale City</p>
                  </div>
                  <div className="p-3.5 bg-white rounded-xl border border-slate-200">
                    <h5 className="font-bold text-slate-900 text-xs">Diaspora Liaison</h5>
                    <p className="text-slate-500 text-[11px] mt-0.5">London, UK & Dallas, TX</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Message Form */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs text-xs space-y-4">
              <h3 className="font-bold text-slate-900 text-sm">Send a Public Inquiry to Secretariat</h3>

              {contactSubmitted ? (
                <div className="p-6 bg-emerald-50 border border-emerald-200 rounded-xl text-center space-y-2 animate-in fade-in">
                  <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                  <h4 className="font-bold text-emerald-900 text-sm">Inquiry Dispatched</h4>
                  <p className="text-emerald-700 text-xs">
                    Your message has been received by the Secretariat Public Relations desk. A coordinator will follow up via email.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleContactSubmit} className="space-y-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Your Full Name</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Okot Samuel"
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Email Address</label>
                      <input
                        type="email"
                        required
                        placeholder="samuel@example.com"
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-amber-400"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">District / Country</label>
                      <input
                        type="text"
                        placeholder="e.g. Gulu or United Kingdom"
                        value={contactDistrict}
                        onChange={(e) => setContactDistrict(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-amber-400"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Message or Inquiries</label>
                    <textarea
                      rows={4}
                      required
                      placeholder="State your question regarding events, cadre verification, or community programs..."
                      value={contactMessage}
                      onChange={(e) => setContactMessage(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl transition cursor-pointer"
                  >
                    Submit Public Inquiry
                  </button>
                </form>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* 8. Public Footer */}
      <footer className="bg-slate-950 text-slate-400 border-t border-slate-800 py-10 px-4 sm:px-6 lg:px-8 text-xs">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <PluLogo size={32} />
            <div>
              <p className="font-bold text-white">Patriotic League of Uganda (PLU)</p>
              <p className="text-[11px]">Compliant with the Data Protection & Privacy Act (Uganda, 2019)</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <a href="#events" className="hover:text-white transition">
              Events
            </a>
            <a href="#news" className="hover:text-white transition">
              News
            </a>
            <a href="#about" className="hover:text-white transition">
              About
            </a>
            <a href="#documents" className="hover:text-white transition">
              Documents
            </a>
            {isAuthenticated ? (
              <button
                type="button"
                onClick={onEnterPortal}
                className="text-amber-400 hover:text-amber-300 font-bold"
              >
                Enter Portal
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenLogin}
                className="text-amber-400 hover:text-amber-300 font-bold"
              >
                Cadre Login
              </button>
            )}
          </div>
        </div>

        <div className="max-w-7xl mx-auto mt-6 pt-6 border-t border-slate-800 text-center text-[11px] text-slate-500">
          &copy; {new Date().getFullYear()} Patriotic League of Uganda (PLU). All rights reserved. &bull; Section 1 & 3 Operational Release.
        </div>
      </footer>

      {/* Public Event Brief Modal */}
      {selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-xs animate-in fade-in">
          <div
            className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-200 text-slate-900 flex flex-col max-h-[90vh]"
            role="dialog"
            aria-modal="true"
          >
            {/* Modal Header */}
            <div className="p-6 bg-slate-950 text-white flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 text-[10px] font-bold bg-amber-500 text-slate-950 rounded uppercase">
                    {selectedEvent.category}
                  </span>
                  <span className="text-xs text-slate-400 font-mono">{selectedEvent.date}</span>
                </div>
                <h3 className="text-lg font-bold text-white mt-1">{selectedEvent.title}</h3>
                <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
                  <MapPin className="w-3.5 h-3.5 text-amber-400" />
                  <span>
                    {selectedEvent.venue}, {selectedEvent.district}
                  </span>
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-5 text-xs">
              <div>
                <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider mb-1">
                  Event Brief & Description
                </h4>
                <p className="text-slate-600 leading-relaxed">{selectedEvent.description}</p>
              </div>

              {selectedEvent.objectives && selectedEvent.objectives.length > 0 && (
                <div>
                  <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider mb-1.5">
                    Assembly Objectives
                  </h4>
                  <ul className="space-y-1 text-slate-600">
                    {selectedEvent.objectives.map((obj, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                        <span>{obj}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {selectedEvent.schedule && selectedEvent.schedule.length > 0 && (
                <div>
                  <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider mb-2">
                    Public Timetable
                  </h4>
                  <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl overflow-hidden">
                    {selectedEvent.schedule.map((item, idx) => (
                      <div key={idx} className="p-2.5 flex items-center justify-between text-xs bg-slate-50/50">
                        <span className="font-mono font-bold text-slate-800">{item.time}</span>
                        <span className="text-slate-700 font-medium">{item.activity}</span>
                        {item.speaker && (
                          <span className="text-[11px] text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-200">
                            {item.speaker}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-500 font-bold uppercase block">
                    Organizing Department
                  </span>
                  <span className="font-bold text-slate-900">{selectedEvent.organizingUnit}</span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-slate-500 font-bold uppercase block">
                    Public Capacity
                  </span>
                  <span className="font-bold text-slate-900 font-mono">
                    {selectedEvent.targetParticipants.toLocaleString()} Delegates
                  </span>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs">
              <span className="text-slate-500">Public admission is free for all registered cadres.</span>
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                className="px-4 py-2 bg-slate-950 text-white font-bold rounded-xl"
              >
                Close Brief
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
