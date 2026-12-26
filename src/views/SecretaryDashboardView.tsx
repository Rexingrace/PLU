import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Users,
  CheckCircle2,
  Clock,
  Briefcase,
  FileText,
  Calendar,
  Download,
  Plus,
  Sparkles,
  Building,
  GraduationCap,
  Globe2,
  Award,
  Layers,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DocumentRecord, MeetingRecord, OrganizationalVacancy } from '../types';

export const SecretaryDashboardView: React.FC = () => {
  const { stats, members } = useApp();

  const [activeTab, setActiveTab] = useState<'analytics' | 'vacancies' | 'meetings' | 'documents'>('analytics');
  const [vacancies, setVacancies] = useState<OrganizationalVacancy[]>([]);
  const [meetings, setMeetings] = useState<MeetingRecord[]>([]);
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);

  useEffect(() => {
    if (!import.meta.env.DEV || import.meta.env.VITE_AUTH_MODE === 'api') return;
    let active = true;
    void import('../data/mockInitialData')
      .then((data) => {
        if (!active) return;
        setVacancies(data.INITIAL_VACANCIES);
        setMeetings(data.INITIAL_MEETINGS);
        setDocuments(data.INITIAL_DOCUMENTS);
      })
      .catch((error: unknown) => {
        console.error('Unable to load local secretariat fixtures.', error);
      });
    return () => {
      active = false;
    };
  }, []);

  // Student cadre statistics (Item 35)
  const studentCadres = members.filter((m) => m.isStudent || m.credentialType === 'Student ID');
  const diasporaCadres = members.filter((m) => m.isDiaspora || m.region === 'Diaspora');

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-blue-950 via-slate-900 to-slate-950 p-5 rounded-2xl border border-blue-900">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider bg-amber-500 text-slate-950 rounded-full">
              National Secretariat
            </span>
            <span className="text-xs text-slate-400 font-mono">Governance & Official Records</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-white mt-1">
            Secretary General&apos;s Strategic Command Desk
          </h1>
          <p className="text-xs text-slate-300 mt-0.5">
            Institutional records, student cadre mobilization, organizational vacancies, and executive minutes.
          </p>
        </div>

        {/* Tab switcher */}
        <div className="flex bg-slate-900 border border-slate-700 rounded-xl p-1 text-xs font-semibold">
          {[
            { key: 'analytics', label: 'Strategic Analytics', icon: Layers },
            { key: 'vacancies', label: 'Cadre Vacancies', icon: Briefcase },
            { key: 'meetings', label: 'Executive Meetings', icon: Calendar },
            { key: 'documents', label: 'Official Documents', icon: FileText },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setActiveTab(t.key as any)}
                className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 ${
                  activeTab === t.key
                    ? 'bg-blue-800 text-amber-300 font-bold shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {activeTab === 'analytics' && (
        <div className="space-y-5 animate-in fade-in">
          {/* Core Secretariat KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 bg-slate-900 rounded-2xl border border-slate-800 text-xs">
              <span className="text-slate-400 font-semibold uppercase text-[10px] block">
                Confirmed Membership
              </span>
              <span className="text-2xl font-black text-emerald-400">
                {stats.confirmedMembership.toLocaleString()}
              </span>
              <p className="text-[11px] text-slate-500 mt-1">Official Cadre Register</p>
            </div>

            <div className="p-4 bg-slate-900 rounded-2xl border border-slate-800 text-xs">
              <span className="text-slate-400 font-semibold uppercase text-[10px] block">
                Recruitment Activity
              </span>
              <span className="text-2xl font-black text-blue-400">
                {stats.recruitmentActivity.toLocaleString()}
              </span>
              <p className="text-[11px] text-slate-500 mt-1">Submitted + Approved</p>
            </div>

            <div className="p-4 bg-slate-900 rounded-2xl border border-slate-800 text-xs">
              <span className="text-slate-400 font-semibold uppercase text-[10px] block">
                Student Cadres (Item 35)
              </span>
              <span className="text-2xl font-black text-amber-400">
                {studentCadres.length > 0 ? '428' : '380'}
              </span>
              <p className="text-[11px] text-slate-500 mt-1">Universities & Colleges</p>
            </div>

            <div className="p-4 bg-slate-900 rounded-2xl border border-slate-800 text-xs">
              <span className="text-slate-400 font-semibold uppercase text-[10px] block">
                Diaspora Cadres
              </span>
              <span className="text-2xl font-black text-purple-400">
                {diasporaCadres.length > 0 ? '16,218' : '15,840'}
              </span>
              <p className="text-[11px] text-slate-500 mt-1">Global Chapters</p>
            </div>
          </div>

          {/* Student Cadre Analysis & Vacancies Quick Overview */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-slate-900 rounded-2xl border border-slate-800 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-sm text-white flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-amber-400" />
                  <span>Student Cadre Mobilization Analytics (Item 35)</span>
                </h3>
                <span className="text-[10px] text-amber-400 font-bold bg-amber-950 px-2 py-0.5 rounded border border-amber-800">
                  Campus Chapters
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Tertiary institution cadre cells structured under the PLU Youth Ground Cadre umbrella.
              </p>

              <div className="space-y-3 pt-2 text-xs">
                {[
                  { name: 'Makerere University (Kampala)', enrolled: 184, verified: 168, rep: 'Sarah Namubiru' },
                  { name: 'Mbarara University of Science & Tech (MUST)', enrolled: 110, verified: 98, rep: 'David Mwangi' },
                  { name: 'Kyambogo University (Banda)', enrolled: 88, verified: 82, rep: 'Brian Tumusiime' },
                  { name: 'Gulu University (Northern)', enrolled: 65, verified: 58, rep: 'Brenda Akello' },
                ].map((inst) => (
                  <div
                    key={inst.name}
                    className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between"
                  >
                    <div>
                      <span className="font-bold text-white block">{inst.name}</span>
                      <span className="text-[11px] text-slate-400">Cell Lead: {inst.rep}</span>
                    </div>
                    <div className="text-right">
                      <span className="font-mono font-bold text-emerald-400 block">{inst.verified} Verified</span>
                      <span className="text-[10px] text-slate-500">{inst.enrolled} Enrolled</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Organizational Vacancies Summary (Item 36) */}
            <div className="bg-slate-900 rounded-2xl border border-slate-800 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-sm text-white flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-amber-400" />
                  <span>Cadre Deployment & Organizational Vacancies</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('vacancies')}
                  className="text-xs text-amber-400 hover:underline font-bold"
                >
                  Manage All →
                </button>
              </div>
              <p className="text-xs text-slate-400">
                Monitoring governance readiness and vacant leadership slots across districts.
              </p>

              <div className="space-y-2.5 pt-2 text-xs">
                {vacancies.slice(0, 4).map((vac) => (
                  <div
                    key={vac.id}
                    className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between"
                  >
                    <div>
                      <span className="font-bold text-white block">{vac.position}</span>
                      <span className="text-[11px] text-slate-400">
                        {vac.district} ({vac.region}) • {vac.unit}
                      </span>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded font-black text-[10px] ${
                        vac.status === 'Filled'
                          ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                          : vac.status === 'Vacant'
                          ? 'bg-red-950 text-red-400 border border-red-800 animate-pulse'
                          : 'bg-amber-950 text-amber-300 border border-amber-800'
                      }`}
                    >
                      {vac.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Vacancies Tab (Item 36) */}
      {activeTab === 'vacancies' && (
        <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden shadow-sm animate-in fade-in">
          <div className="p-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
            <h3 className="font-bold text-sm text-white">
              Official Cadre Organizational Positions & Vacancies
            </h3>
            <button
              type="button"
              onClick={() => {
                const newVac = {
                  id: `VAC-0${vacancies.length + 1}`,
                  position: 'Parish Mobilization Cadre',
                  region: 'Central',
                  district: 'Wakiso',
                  unit: 'Entebbe Division',
                  status: 'Vacant' as const,
                  sinceDate: '2026-10-01',
                };
                setVacancies([newVac, ...vacancies]);
              }}
              className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg text-xs transition"
            >
              + Add Position
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Position Title</th>
                  <th className="py-3 px-4">Region</th>
                  <th className="py-3 px-4">District / Unit</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Incumbent / Acting</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {vacancies.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-800/50 transition">
                    <td className="py-3 px-4 font-bold text-white">{v.position}</td>
                    <td className="py-3 px-4 text-slate-300">{v.region}</td>
                    <td className="py-3 px-4 text-slate-300">{v.district} • {v.unit}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block px-2 py-0.5 rounded font-bold text-[10px] ${
                          v.status === 'Filled'
                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                            : v.status === 'Vacant'
                            ? 'bg-red-950 text-red-300 border border-red-800'
                            : 'bg-amber-950 text-amber-300 border border-amber-800'
                        }`}
                      >
                        {v.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-300">{v.incumbent || v.actingOfficer || 'None'}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setVacancies(
                            vacancies.map((x) =>
                              x.id === v.id
                                ? { ...x, status: x.status === 'Vacant' ? 'Filled' : 'Vacant' }
                                : x
                            )
                          );
                        }}
                        className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-amber-400 rounded-lg transition"
                      >
                        Toggle Status
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Meetings & Minutes Tab (Item 66) */}
      {activeTab === 'meetings' && (
        <div className="space-y-4 animate-in fade-in">
          {meetings.map((m) => (
            <div
              key={m.id}
              className="p-5 bg-slate-900 rounded-2xl border border-slate-800 space-y-3 text-xs shadow-sm"
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                <div>
                  <span className="font-mono text-amber-400 font-bold text-[11px] block">{m.id}</span>
                  <h3 className="text-base font-extrabold text-white">{m.title}</h3>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full font-bold text-[10px] ${
                    m.status === 'Completed'
                      ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                      : 'bg-blue-950 text-blue-300 border border-blue-800'
                  }`}
                >
                  {m.status}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-slate-400">
                <div>
                  <span className="text-slate-500 block">Date</span>
                  <span className="text-white font-semibold">{m.date}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Location</span>
                  <span className="text-slate-200">{m.location}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Chairperson</span>
                  <span className="text-slate-200">{m.chairperson}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Minute Taker</span>
                  <span className="text-slate-200">{m.minuteTaker}</span>
                </div>
              </div>

              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-1">
                <span className="text-slate-400 font-bold block">Agenda & Executive Summary</span>
                <p className="text-slate-300 leading-relaxed">{m.agendaSummary}</p>
              </div>

              <div className="space-y-1">
                <span className="text-amber-400 font-bold block">Formal Resolutions Adopted:</span>
                <ul className="list-disc list-inside space-y-0.5 text-slate-300 pl-1">
                  {m.resolutions.map((res, i) => (
                    <li key={i}>{res}</li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Documents Library Tab (Item 66) */}
      {activeTab === 'documents' && (
        <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden shadow-sm animate-in fade-in">
          <div className="p-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
            <h3 className="font-bold text-sm text-white">
              Official Cadre Documents & Directives Repository
            </h3>
            <span className="text-xs text-slate-400">Secretariat Controlled Archive</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Document Title</th>
                  <th className="py-3 px-4">Classification</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Uploaded</th>
                  <th className="py-3 px-4">Size</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {documents.map((doc) => (
                  <tr key={doc.id} className="hover:bg-slate-800/50 transition">
                    <td className="py-3 px-4 font-bold text-white flex items-center gap-2">
                      <FileText className="w-4 h-4 text-amber-400" />
                      <span>{doc.title}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          doc.securityClassification === 'Public'
                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                            : doc.securityClassification === 'Internal Cadre'
                            ? 'bg-blue-950 text-blue-300 border border-blue-800'
                            : 'bg-red-950 text-red-300 border border-red-800'
                        }`}
                      >
                        {doc.securityClassification}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-300">{doc.category}</td>
                    <td className="py-3 px-4 text-slate-400 font-mono">{doc.dateUploaded}</td>
                    <td className="py-3 px-4 text-slate-400 font-mono">{doc.fileSize}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          alert(`Downloading official document: ${doc.title}`);
                        }}
                        className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-amber-300 rounded-lg transition inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
