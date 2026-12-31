export type Role =
  | 'Super Admin'
  | 'Admin'
  | 'Secretary'
  | 'Coordinator'
  | 'Mobilizer'
  | 'District Officer'
  | 'Finance Officer'
  | 'Chairperson'
  | 'Member'
  | 'Viewer'
  | 'National Leadership';

export type Permission =
  | 'view_dashboard'
  | 'view_members'
  | 'manage_members'
  | 'register_members'
  | 'approve_members'
  | 'reject_members'
  | 'verify_credentials'
  | 'manage_districts'
  | 'manage_roles'
  | 'manage_strategies'
  | 'manage_recruitments'
  | 'view_reports'
  | 'export_data'
  | 'manage_settings'
  | 'view_audit_logs'
  | 'manage_users'
  | 'manage_system_config'
  | 'view_secretary_desk'
  | 'manage_finance'
  | 'verify_ledger';

export interface User {
  id: string;
  username: string;
  name: string;
  email: string;
  role: Role;
  permissions: Permission[];
  district?: string;
  scopeType?: string;
  scopeId?: string;
  avatarUrl?: string;
  avatarPath?: string;
  phone?: string;
}

export type MembershipStatus =
  | 'Draft'
  | 'Submitted'
  | 'Pending Verification'
  | 'Under Review'
  | 'Credentials Verified'
  | 'Approved'
  | 'Active'
  | 'Requires Correction'
  | 'Rejected'
  | 'Suspended'
  | 'Expired';

export type CredentialStatus =
  | 'Not Submitted'
  | 'Pending'
  | 'Valid'
  | 'Invalid'
  | 'Expired'
  | 'Suspended'
  | 'Unable to Verify'
  | 'Manual Review';

export type DuplicateStatus =
  | 'No Match'
  | 'Possible Match'
  | 'Exact Match'
  | 'Manual Review';

export interface Member {
  id: string;
  personId: string; // Canonical immutable internal PLU Person ID e.g. PLU-P-00001842
  applicationId: string;
  fullName: string;
  nin: string; // NIRA National ID format
  phone: string;
  email: string;
  gender: 'Male' | 'Female' | 'Other';
  dob: string;
  address: string;
  region: string;
  district: string;
  county: string;
  subcounty: string;
  ward: string;
  village: string;
  role: string;
  status: MembershipStatus;
  credentialType: 'National ID' | 'Passport' | 'Voter Card' | 'Cadre Certificate' | 'Student ID';
  credentialNumber: string;
  credentialIssueDate: string;
  credentialExpiryDate: string;
  credentialStatus: CredentialStatus;
  duplicateStatus: DuplicateStatus;
  duplicateOf?: string; // If retired duplicate, references canonical master PLU-P-XXXXXX
  mergedAt?: string;
  mergedBy?: string;
  mergeReason?: string;
  registrationSource: 'Mobilizer Field' | 'Community Meeting' | 'Office Walk-in' | 'Online Portal' | 'Diaspora Chapter' | 'Youth Mobilization';
  registeredBy: string;
  registeredByName: string;
  registeredAt: string;
  verifiedAt?: string;
  approvedAt?: string;
  reviewerNotes?: string;
  isStudent?: boolean;
  institution?: string;
  isDiaspora?: boolean;
  diasporaCountry?: string;
  diasporaChapter?: string;
  photoStorageId?: string;
  documents?: MemberDocument[];
  lastSyncedAt?: string;
  ledgerBlockIndex?: number;
}

export interface MemberDocument {
  id: string;
  memberId: string;
  title: string;
  documentType:
    | 'National ID'
    | 'Passport Bio-data'
    | 'Passport Photograph'
    | 'Voter Card'
    | 'Cadre Certificate'
    | 'Student ID'
    | 'Diaspora Proof'
    | 'Recommendation Letter'
    | 'Supporting Document'
    | 'Other Authorized Evidence';
  fileFormat: 'PDF' | 'JPEG' | 'PNG' | 'WebP';
  fileSize: string;
  originalFileName?: string;
  mimeType?: string;
  storageId?: string;
  referenceNumber: string;
  uploadedAt: string;
  uploadedBy: string;
  status: 'Verified' | 'Pending Review' | 'Expired' | 'Rejected';
  verifiedAt?: string;
  verifiedBy?: string;
  expiryDate?: string;
  encryptionStandard: string;
  checksumSha256: string;
  securityClassification: 'Restricted Official' | 'Cadre Protected' | 'Identity Biometric';
  previewUrl?: string;
  notes?: string;
}

export interface MembershipApplication {
  id: string; // e.g. APP-1042
  memberId: string;
  applicantName: string;
  nin: string;
  phone: string;
  region: string;
  district: string;
  ward: string;
  roleRequested: string;
  submittedBy: string;
  submittedByName: string;
  submittedAt: string;
  credentialStatus: CredentialStatus;
  duplicateStatus: DuplicateStatus;
  status: MembershipStatus;
  assignedReviewer: string;
  lastUpdated: string;
  notes?: string;
  rejectionReason?: string;
  correctionRequested?: string;
  ruleEvaluationResults?: {
    ruleName: string;
    passed: boolean;
    reason: string;
  }[];
}

export interface RecruitmentActivity {
  id: string;
  title: string;
  activityType: 'Community Meeting' | 'Youth Mobilization' | 'Market Outreach' | 'Office Registration' | 'Public Rally' | 'Diaspora Forum';
  location: string;
  district: string;
  ward: string;
  date: string;
  organizerId: string;
  organizerName: string;
  attendance: number;
  registrationsCount: number; // Submitted
  pendingCount: number;
  approvedCount: number;
  strategyId?: string;
  strategyName?: string;
  notes?: string;
}

export interface RecruitmentStrategy {
  id: string;
  name: string;
  description: string;
  targetMembers: number;
  submittedCount: number;
  pendingCount: number;
  approvedCount: number;
  startDate: string;
  endDate: string;
  coordinator: string;
  status: 'Draft' | 'Active' | 'Paused' | 'Completed';
  activitiesCount: number;
  leadDistrict: string;
}

export interface Notification {
  id: string;
  type: 'membership' | 'credential' | 'system' | 'workflow' | 'announcement' | 'message';
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  priority: 'low' | 'normal' | 'high';
  actor: string;
  relatedMessageId?: string;
  actionUrl?: string;
  applicationId?: string;
}

export interface Message {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: string;
  recipientId: string;
  recipientName: string;
  subject: string;
  body: string;
  createdAt: string;
  read: boolean;
  priority: 'normal' | 'urgent';
  tags?: string[];
  relatedNotificationId?: string;
  relatedApplicationId?: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  userRole: string;
  action: string;
  targetType: 'Member' | 'Application' | 'Credential' | 'Strategy' | 'System' | 'Ledger';
  targetId: string;
  details: string;
  previousStatus?: string;
  newStatus?: string;
  ipAddress: string;
}

export interface StatisticalLedgerBlock {
  index: number;
  timestamp: string;
  eventType:
    | 'REGISTRATION_SUBMITTED'
    | 'REGISTRATION_APPROVED'
    | 'REGISTRATION_REJECTED'
    | 'CREDENTIAL_VERIFIED'
    | 'STATUS_CHANGED'
    | 'SNAPSHOT_CREATED'
    | 'HISTORICAL_CORRECTION'
    | 'DUPLICATE_MERGED'
    | 'LEDGER_INTEGRITY_CHECK';
  eventId: string;
  targetId: string;
  payloadSummary: string;
  previousHash: string;
  hash: string;
  verifiedBy: string;
  confirmedCount: number;
  pendingCount: number;
}

export interface StatisticalSnapshot {
  snapshotId: string;
  timestamp: string;
  confirmedMembership: number;
  pendingRegistrations: number;
  recruitmentActivity: number;
  districtsCovered: number;
  blockHeight: number;
  integrityHash: string;
  generatedBy: string;
}

export interface OfflineRegistrationPayload {
  tempId: string;
  formData: Omit<Member, 'id' | 'applicationId' | 'status' | 'credentialStatus' | 'duplicateStatus' | 'registeredAt'>;
  queuedAt: string;
  mobilizerId: string;
  mobilizerName: string;
}

export interface OrganizationalVacancy {
  id: string;
  position: string;
  region: string;
  district: string;
  unit: string;
  status: 'Filled' | 'Vacant' | 'Acting' | 'Pending Appointment';
  incumbent?: string;
  actingOfficer?: string;
  sinceDate: string;
}

export interface MeetingRecord {
  id: string;
  title: string;
  date: string;
  location: string;
  attendeesCount: number;
  chairperson: string;
  minuteTaker: string;
  agendaSummary: string;
  resolutions: string[];
  status: 'Scheduled' | 'Completed' | 'Adjourned';
}

export interface DocumentRecord {
  id: string;
  title: string;
  category: 'Constitutional' | 'Mobilization Directive' | 'Verification SOP' | 'Minutes' | 'Financial Report' | 'Cadre Circular';
  dateUploaded: string;
  fileSize: string;
  uploadedBy: string;
  securityClassification: 'Public' | 'Internal Cadre' | 'Executive Confidential';
}

export interface FinanceAccount {
  id: string;
  accountName: string;
  accountNumber: string;
  bankName: string;
  currency: string;
  balance: number;
  lastReconciled: string;
}

export interface FinanceTransaction {
  id: string;
  date: string;
  type: 'Income' | 'Expense' | 'Cadre Dues' | 'Logistics Allocation';
  category: string;
  amount: number;
  description: string;
  recordedBy: string;
  status: 'Approved' | 'Pending Audit' | 'Reconciled';
}

export interface ProgrammeEvent {
  id: string; // e.g. PROG-2026-088
  title: string;
  category:
    | 'Campaign'
    | 'Community Meeting'
    | 'Cadre Training'
    | 'National Conference'
    | 'Youth Mobilization'
    | 'Secretariat Caucus'
    | 'Diaspora Symposium'
    | 'Meeting'
    | 'Training'
    | 'Conference'
    | 'Community Activity'
    | 'Deadline';
  date: string; // e.g. '2026-10-05'
  time: string; // e.g. '09:00 AM - 01:00 PM'
  endDate?: string;
  location: string;
  venue: string;
  district: string;
  region: string;
  organizingUnit: string;
  organizerName: string;
  status: 'Upcoming' | 'In Progress' | 'Completed' | 'Postponed';
  description: string;
  objectives: string[];
  targetParticipants: number;
  registeredCount: number;
  actualAttendance?: number;
  schedule: { time: string; activity: string; speaker?: string }[];
  documents?: { name: string; size: string }[];
  images?: string[];
  attendeeMemberIds?: string[];
  reports?: { id: string; title: string; summary: string; date: string }[];
  outcomes?: string[];
  notes?: string;
  activityHistory?: { timestamp: string; action: string; actor: string }[];
}
