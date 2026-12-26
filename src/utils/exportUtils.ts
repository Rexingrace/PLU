import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Member } from '../types';

export interface ExportOptions {
  filename?: string;
  title?: string;
  department?: string;
  isFiltered?: boolean;
  filterDescription?: string;
  generatedByName?: string;
  generatedByRole?: string;
}

/**
 * Exports cadre members to an Excel-compatible CSV file with UTF-8 BOM.
 */
export function exportMembersToCSV(members: Member[], options?: ExportOptions) {
  const headers = [
    'Member ID',
    'Application ID',
    'Full Name',
    'NIN',
    'Phone',
    'Email',
    'Gender',
    'Date of Birth',
    'Address',
    'Region',
    'District',
    'County',
    'Sub-county',
    'Ward / Parish',
    'Village',
    'Role',
    'Membership Status',
    'Credential Type',
    'Credential Number',
    'Credential Status',
    'Duplicate Status',
    'Registration Source',
    'Registered By',
    'Registered Date',
    'Approved Date',
    'Reviewer Notes',
  ];

  const escapeCSV = (value: string | undefined | null) => {
    if (value === undefined || value === null) return '""';
    const stringVal = String(value).replace(/"/g, '""');
    return `"${stringVal}"`;
  };

  const rows = members.map((m) => [
    escapeCSV(m.id),
    escapeCSV(m.applicationId),
    escapeCSV(m.fullName),
    escapeCSV(m.nin),
    escapeCSV(m.phone),
    escapeCSV(m.email),
    escapeCSV(m.gender),
    escapeCSV(m.dob),
    escapeCSV(m.address),
    escapeCSV(m.region),
    escapeCSV(m.district),
    escapeCSV(m.county),
    escapeCSV(m.subcounty),
    escapeCSV(m.ward),
    escapeCSV(m.village),
    escapeCSV(m.role),
    escapeCSV(m.status),
    escapeCSV(m.credentialType),
    escapeCSV(m.credentialNumber),
    escapeCSV(m.credentialStatus),
    escapeCSV(m.duplicateStatus),
    escapeCSV(m.registrationSource),
    escapeCSV(m.registeredByName),
    escapeCSV(m.registeredAt),
    escapeCSV(m.approvedAt || 'N/A'),
    escapeCSV(m.reviewerNotes || 'None'),
  ]);

  // UTF-8 BOM for proper Excel encoding
  const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const dateStr = new Date().toISOString().slice(0, 10);
  const targetFilename = options?.filename || `PLU_Cadre_Members_${dateStr}.csv`;

  link.setAttribute('href', url);
  link.setAttribute('download', targetFilename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Generates an official executive PDF document for cadre membership lists with PLU letterhead.
 */
export function exportMembersToPDF(members: Member[], options?: ExportOptions) {
  // Use landscape for wide tabular information
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const dateStr = new Date().toISOString().slice(0, 10);
  const timestamp = new Date().toISOString().replace('T', ' ').slice(0, 19);

  // 1. Header Band
  doc.setFillColor(15, 23, 42); // Navy slate-900
  doc.rect(0, 0, pageWidth, 28, 'F');

  // Gold accent line
  doc.setFillColor(245, 158, 11); // Amber-500
  doc.rect(0, 28, pageWidth, 2.5, 'F');

  // Title Text
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(options?.title || 'PATRIOTIC LEAGUE OF UGANDA (PLU GROUND CADRE)', 14, 11);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(253, 224, 71); // Light Gold
  doc.text('PARTY RECRUITMENT & PERFORMANCE MANAGEMENT SYSTEM (PPRMS)', 14, 16.5);

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8);
  doc.setTextColor(203, 213, 225); // Slate-300
  doc.text('"Never seek war over peace" • Official Cadre Membership Roll & Backup Archive', 14, 21.5);

  // Top-right Stamp
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  doc.text('EXECUTIVE OFFICIAL DISPATCH', pageWidth - 14, 11, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text(`Generated: ${timestamp}`, pageWidth - 14, 16.5, { align: 'right' });
  doc.text(`Signer: ${options?.generatedByName || 'Administrator'} (${options?.generatedByRole || 'Super Admin'})`, pageWidth - 14, 21.5, { align: 'right' });

  // 2. Summary Metadata Box
  doc.setFillColor(248, 250, 252); // Slate-50
  doc.setDrawColor(226, 232, 240); // Slate-200
  doc.roundedRect(14, 34, pageWidth - 28, 14, 2, 2, 'FD');

  const activeCount = members.filter((m) => m.status === 'Active' || m.status === 'Approved').length;
  const pendingCount = members.filter((m) => m.status === 'Pending Verification' || m.status === 'Under Review').length;
  const uniqueDistricts = new Set(members.map((m) => m.district)).size;

  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.text('EXPORT SUMMARY:', 18, 41);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(51, 65, 85);
  doc.text(`Total Records: ${members.length}`, 58, 41);
  doc.text(`Confirmed Active: ${activeCount}`, 100, 41);
  doc.text(`Pending Verification: ${pendingCount}`, 148, 41);
  doc.text(`Districts: ${uniqueDistricts}`, 200, 41);

  if (options?.filterDescription) {
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(`Filter Parameters: ${options.filterDescription}`, 18, 45.5);
  }

  // 3. Cadres Table
  const tableData = members.map((m, index) => [
    (index + 1).toString(),
    m.id,
    m.fullName,
    m.nin,
    m.phone,
    m.district,
    m.ward,
    m.role,
    m.credentialStatus,
    m.status,
  ]);

  autoTable(doc, {
    startY: 52,
    head: [[
      '#',
      'Member ID',
      'Full Legal Name',
      'NIN',
      'Contact Phone',
      'District',
      'Ward / Parish',
      'Cadre Role',
      'Credential',
      'Status',
    ]],
    body: tableData,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 7.5,
      cellPadding: 2,
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
      lineWidth: 0.1,
    },
    headStyles: {
      fillColor: [30, 41, 59], // Slate-800
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'left',
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252], // Slate-50
    },
    columnStyles: {
      0: { cellWidth: 8, halign: 'center' },
      1: { cellWidth: 26, fontStyle: 'bold' },
      2: { cellWidth: 44, fontStyle: 'bold' },
      3: { cellWidth: 32 },
      4: { cellWidth: 28 },
      5: { cellWidth: 26 },
      6: { cellWidth: 28 },
      7: { cellWidth: 26 },
      8: { cellWidth: 24 },
      9: { cellWidth: 26, fontStyle: 'bold' },
    },
    didDrawPage: (data) => {
      // Footer on every page
      doc.setFillColor(15, 23, 42);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(148, 163, 184);

      const pageStr = `Page ${doc.getNumberOfPages()}`;
      doc.text(pageStr, pageWidth - 14, pageHeight - 7, { align: 'right' });

      doc.text(
        'CONFIDENTIAL CADRE DOCUMENT • Verified against Patriotic League of Uganda (PLU) Statistical Integrity Ledger',
        14,
        pageHeight - 7
      );
    },
    margin: { left: 14, right: 14, bottom: 15 },
  });

  const targetFilename = options?.filename || `PLU_Cadre_Members_${dateStr}.pdf`;
  doc.save(targetFilename);
}
