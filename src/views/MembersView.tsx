import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Users,
  Search,
  Filter,
  Download,
  Eye,
  CheckCircle2,
  AlertTriangle,
  FileCheck2,
  Trash2,
  Plus,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Shield,
  Phone,
  MapPin,
  RefreshCw,
  FileText,
  FileSpreadsheet,
  Printer,
  Sparkles,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { Member } from '../types';
import { exportMembersToCSV, exportMembersToPDF } from '../utils/exportUtils';

interface MembersViewProps {
  onSelectMember: (memberId: string) => void;
  onOpenRegisterModal: () => void;
}

export const MembersView: React.FC<MembersViewProps> = ({
  onSelectMember,
  onOpenRegisterModal,
}) => {
  const { members, deleteMember } = useApp();
  const { user, hasPermission } = useAuth();

  const [searchQuery, setSearchQuery] = useState('');
  const [districtFilter, setDistrictFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [credentialFilter, setCredentialFilter] = useState('ALL');

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Export dropdown & modal state
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const exportRef = useRef<HTMLDivElement>(null);

  // Dedicated Offline Report Modal state
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [reportScope, setReportScope] = useState<'filtered' | 'all'>('filtered');
  const [reportFormat, setReportFormat] = useState<'csv' | 'pdf'>('pdf');
  const [reportTitle, setReportTitle] = useState('PLU Ground Cadre Membership Roll');
  const [reportSigner, setReportSigner] = useState(user?.name || 'Administrator');
  const [reportRole, setReportRole] = useState(user?.role || 'Super Admin');
  const [reportDepartment, setReportDepartment] = useState('National Cadre Secretariat');

  const canManageMembers = hasPermission('manage_members');

  // Close export menu on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (exportRef.current && !exportRef.current.contains(e.target as Node)) {
        setIsExportMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filtered members list
  const filteredMembers = useMemo(() => {
    return members.filter((m) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        m.fullName.toLowerCase().includes(q) ||
        m.nin.toLowerCase().includes(q) ||
        m.phone.toLowerCase().includes(q) ||
        m.id.toLowerCase().includes(q) ||
        m.district.toLowerCase().includes(q);

      if (!matchesSearch) return false;
      if (districtFilter !== 'ALL' && m.district !== districtFilter) return false;
      if (statusFilter !== 'ALL' && m.status !== statusFilter) return false;
      if (roleFilter !== 'ALL' && m.role !== roleFilter) return false;
      if (credentialFilter !== 'ALL' && m.credentialStatus !== credentialFilter) return false;

      return true;
    });
  }, [members, searchQuery, districtFilter, statusFilter, roleFilter, credentialFilter]);

  // Unique dropdown options
  const uniqueDistricts = Array.from(new Set(members.map((m) => m.district)));
  const uniqueRoles = Array.from(new Set(members.map((m) => m.role)));

  // Pagination
  const totalPages = Math.ceil(filteredMembers.length / itemsPerPage) || 1;
  const paginatedMembers = filteredMembers.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Generate filter description string for PDF/CSV metadata
  const getFilterDescription = () => {
    const parts: string[] = [];
    if (searchQuery) parts.push(`Query: "${searchQuery}"`);
    if (districtFilter !== 'ALL') parts.push(`District: ${districtFilter}`);
    if (statusFilter !== 'ALL') parts.push(`Status: ${statusFilter}`);
    if (roleFilter !== 'ALL') parts.push(`Role: ${roleFilter}`);
    if (credentialFilter !== 'ALL') parts.push(`Credential: ${credentialFilter}`);
    return parts.length > 0 ? parts.join(' | ') : 'All Unfiltered Records';
  };

  const handleExportCSV = (exportScope: 'all' | 'filtered') => {
    const targetMembers = exportScope === 'filtered' ? filteredMembers : members;
    const filterDesc = exportScope === 'filtered' ? getFilterDescription() : undefined;
    const dateStr = new Date().toISOString().slice(0, 10);
    const scopeTag = exportScope === 'filtered' ? 'Filtered' : 'Complete';

    exportMembersToCSV(targetMembers, {
      filename: `PLU_Cadre_Members_${scopeTag}_${dateStr}.csv`,
      filterDescription: filterDesc,
      generatedByName: user?.name,
      generatedByRole: user?.role,
    });

    setIsExportMenuOpen(false);
    setExportNotice(`Exported ${targetMembers.length} records to CSV successfully.`);
    setTimeout(() => setExportNotice(null), 3500);
  };

  const handleExportPDF = (exportScope: 'all' | 'filtered') => {
    const targetMembers = exportScope === 'filtered' ? filteredMembers : members;
    const filterDesc = exportScope === 'filtered' ? getFilterDescription() : undefined;
    const dateStr = new Date().toISOString().slice(0, 10);
    const scopeTag = exportScope === 'filtered' ? 'Filtered' : 'Complete';

    exportMembersToPDF(targetMembers, {
      filename: `PLU_Cadre_Members_${scopeTag}_${dateStr}.pdf`,
      filterDescription: filterDesc,
      generatedByName: user?.name,
      generatedByRole: user?.role,
    });

    setIsExportMenuOpen(false);
    setExportNotice(`Generated official PDF executive report for ${targetMembers.length} members.`);
    setTimeout(() => setExportNotice(null), 3500);
  };

  return (
    <div className="space-y-5">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 p-5 rounded-2xl border border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-black text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-amber-400" />
              <span>Ground Cadre Membership Management</span>
            </h1>
            <span className="px-2 py-0.5 text-xs font-mono font-bold bg-blue-950 text-blue-300 border border-blue-800 rounded">
              {filteredMembers.length} Cadres
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Complete registry of verified members, credential statuses, and administrative records.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Enhanced Export Menu Button (CSV + PDF) */}
          <div className="relative" ref={exportRef}>
            <button
              type="button"
              onClick={() => setIsExportMenuOpen(!isExportMenuOpen)}
              className="flex items-center gap-2 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl transition border border-slate-700 cursor-pointer shadow-sm"
              aria-expanded={isExportMenuOpen}
              aria-label="Export member list options"
            >
              <Download className="w-4 h-4 text-amber-400" />
              <span>Export Member Data</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {/* Dropdown Menu */}
            {isExportMenuOpen && (
              <div className="absolute right-0 mt-2 w-72 bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-2 z-50 animate-in fade-in slide-in-from-top-2 text-xs">
                {/* Header */}
                <div className="px-3 py-2 border-b border-slate-800">
                  <span className="font-extrabold text-[10px] text-amber-400 uppercase tracking-wider block">
                    Data Export & Backup Center
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Export verified cadre roll in CSV or PDF format.
                  </span>
                </div>

                {/* CSV Section */}
                <div className="py-1">
                  <div className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
                    <span>CSV Spreadsheet (.csv)</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleExportCSV('all')}
                    className="w-full text-left px-3 py-2 rounded-xl text-slate-200 hover:bg-slate-800 hover:text-white transition flex items-center justify-between"
                  >
                    <div>
                      <span className="font-bold block">All Cadres ({members.length})</span>
                      <span className="text-[10px] text-slate-400">Full nationwide registry</span>
                    </div>
                    <span className="text-[10px] font-mono text-emerald-400 font-bold">.CSV</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleExportCSV('filtered')}
                    className="w-full text-left px-3 py-2 rounded-xl text-slate-200 hover:bg-slate-800 hover:text-white transition flex items-center justify-between"
                  >
                    <div>
                      <span className="font-bold block">Filtered View ({filteredMembers.length})</span>
                      <span className="text-[10px] text-slate-400">Current search & filter results</span>
                    </div>
                    <span className="text-[10px] font-mono text-emerald-400 font-bold">.CSV</span>
                  </button>
                </div>

                {/* PDF Section */}
                <div className="py-1 border-t border-slate-800">
                  <div className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-red-400" />
                    <span>Official Executive PDF (.pdf)</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleExportPDF('all')}
                    className="w-full text-left px-3 py-2 rounded-xl text-slate-200 hover:bg-slate-800 hover:text-white transition flex items-center justify-between"
                  >
                    <div>
                      <span className="font-bold block">All Cadres ({members.length})</span>
                      <span className="text-[10px] text-slate-400">With PLU letterhead & stats</span>
                    </div>
                    <span className="text-[10px] font-mono text-red-400 font-bold">.PDF</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleExportPDF('filtered')}
                    className="w-full text-left px-3 py-2 rounded-xl text-slate-200 hover:bg-slate-800 hover:text-white transition flex items-center justify-between"
                  >
                    <div>
                      <span className="font-bold block">Filtered View ({filteredMembers.length})</span>
                      <span className="text-[10px] text-slate-400">Export active selection to PDF</span>
                    </div>
                    <span className="text-[10px] font-mono text-red-400 font-bold">.PDF</span>
                  </button>
                </div>

                {/* Footer Tip */}
                <div className="p-2 border-t border-slate-800 text-[10px] text-slate-400 text-center">
                  Includes digital verification seal & timestamp
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenRegisterModal}
            className="flex items-center gap-1.5 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold rounded-xl shadow-md transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Enroll Cadre</span>
          </button>
        </div>
      </div>

      {/* Export Confirmation Toast */}
      {exportNotice && (
        <div className="p-3.5 bg-emerald-950/90 border border-emerald-700/80 rounded-2xl text-xs text-emerald-200 flex items-center justify-between animate-in fade-in slide-in-from-top-1 shadow-lg">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="font-semibold">{exportNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setExportNotice(null)}
            className="text-emerald-400 hover:text-white p-1"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="p-4 bg-slate-900 rounded-2xl border border-slate-800 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
          {/* Search box */}
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search by Cadre Name, NIN, phone, or Member ID..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
            />
          </div>

          {/* District filter */}
          <div>
            <select
              value={districtFilter}
              onChange={(e) => {
                setDistrictFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400"
            >
              <option value="ALL">All Districts ({uniqueDistricts.length})</option>
              {uniqueDistricts.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          {/* Status filter */}
          <div>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400"
            >
              <option value="ALL">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Approved">Approved</option>
              <option value="Pending Verification">Pending Verification</option>
              <option value="Under Review">Under Review</option>
              <option value="Requires Correction">Requires Correction</option>
              <option value="Suspended">Suspended</option>
            </select>
          </div>

          {/* Role filter */}
          <div>
            <select
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400"
            >
              <option value="ALL">All Cadre Roles</option>
              {uniqueRoles.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main Members Table (Item 14) */}
      <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">Canonical Person ID</th>
                <th className="py-3 px-4">Cadre Full Name</th>
                <th className="py-3 px-4">NIN / National ID</th>
                <th className="py-3 px-4">Contact Phone</th>
                <th className="py-3 px-4">District / Ward</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Credential</th>
                <th className="py-3 px-4">Membership Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {paginatedMembers.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-500">
                    No members match the selected criteria.
                  </td>
                </tr>
              ) : (
                paginatedMembers.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-800/50 transition">
                    <td className="py-3 px-4 font-mono">
                      <span className="font-bold text-amber-400 block text-xs">{m.personId || m.id}</span>
                      <span className="text-[10px] text-slate-500 font-normal">{m.id}</span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-white">{m.fullName}</div>
                      <div className="text-[10px] text-slate-500">{m.email || 'No email'}</div>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-300 font-semibold">{m.nin}</td>
                    <td className="py-3 px-4 font-mono text-slate-300">{m.phone}</td>
                    <td className="py-3 px-4">
                      <span className="font-semibold text-slate-200">{m.district}</span>
                      <span className="text-[10px] text-slate-500 block">{m.ward}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-950 text-blue-300 border border-blue-800">
                        {m.role}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                          m.credentialStatus === 'Valid'
                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                            : m.credentialStatus === 'Expired'
                            ? 'bg-red-950 text-red-300 border border-red-800'
                            : 'bg-amber-950 text-amber-300 border border-amber-800'
                        }`}
                      >
                        {m.credentialStatus}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                          m.status === 'Active' || m.status === 'Approved'
                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                            : m.status === 'Pending Verification'
                            ? 'bg-amber-950 text-amber-300 border border-amber-800'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {m.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onSelectMember(m.id)}
                          className="p-1.5 bg-blue-900/60 hover:bg-blue-800 text-amber-300 rounded-lg transition"
                          title="View Cadre Dossier"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {canManageMembers && (
                          <button
                            type="button"
                            onClick={() => deleteMember(m.id)}
                            className="p-1.5 bg-red-950/60 hover:bg-red-900 text-red-400 rounded-lg transition"
                            title="Delete Member Record"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <span>
            Showing {Math.min(filteredMembers.length, (currentPage - 1) * itemsPerPage + 1)} to{' '}
            {Math.min(filteredMembers.length, currentPage * itemsPerPage)} of {filteredMembers.length} records
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded-lg bg-slate-900 text-slate-300 border border-slate-700 disabled:opacity-40 hover:bg-slate-800 transition"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-mono text-white font-bold">
              {currentPage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 rounded-lg bg-slate-900 text-slate-300 border border-slate-700 disabled:opacity-40 hover:bg-slate-800 transition"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
