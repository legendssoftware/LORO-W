export type KnowledgeDocumentKind = 'policy' | 'datasheet';
export type KnowledgeDocumentStatus = 'draft' | 'published' | 'archived';
export type KnowledgeAudience = 'all' | 'departments';
export type KnowledgeAckStatus = 'required' | 'acknowledged' | 'not_required';

export interface KnowledgeVersion {
  uid: number;
  versionLabel: string;
  changeSummary: string | null;
  publishedAt: string;
  docUid: number;
}

export interface KnowledgeDocument {
  uid: number;
  kind: KnowledgeDocumentKind;
  title: string;
  code: string | null;
  description: string | null;
  departmentUid: number;
  departmentName: string;
  company: string | null;
  category: string | null;
  audience: KnowledgeAudience;
  audienceDepartmentUids: number[];
  requiresAcknowledgement: boolean;
  status: KnowledgeDocumentStatus;
  currentVersion: KnowledgeVersion | null;
  updatedAt: string;
  ackStatus: KnowledgeAckStatus;
  acknowledgedAt: string | null;
  canManage: boolean;
}

export interface KnowledgeDocumentDetail extends KnowledgeDocument {
  versions: KnowledgeVersion[];
  hasViewedCurrentVersion: boolean;
}

export interface KnowledgeSummary {
  policies: number;
  datasheets: number;
  pendingAcknowledgements: number;
  recentlyUpdated: KnowledgeDocument[];
}

export interface KnowledgeFileUrl {
  url: string;
  fileName: string;
  mimeType: string;
  versionUid: number;
}

export interface KnowledgePublisher {
  uid: number;
  clerkUserId: string;
  name: string;
  email: string | null;
}

export interface KnowledgeDepartment {
  uid: number;
  name: string;
  code: string;
  isActive: boolean;
  publishers: KnowledgePublisher[];
}

export interface KnowledgeManageContext {
  canManageAll: boolean;
  manageableDepartmentUids: number[];
}

export interface KnowledgeComplianceOverviewItem {
  documentUid: number;
  title: string;
  departmentName: string;
  versionLabel: string | null;
  publishedAt: string | null;
  totalAudience: number;
  acknowledgedCount: number;
  pendingCount: number;
}

export interface KnowledgeComplianceUser {
  clerkUserId: string;
  name: string;
  email: string | null;
  department: string | null;
  viewedAt: string | null;
  acknowledgedAt: string | null;
}

export interface KnowledgeCompliance extends KnowledgeComplianceOverviewItem {
  versionUid: number | null;
  users: KnowledgeComplianceUser[];
}

export interface KnowledgeDocumentFilters {
  kind?: KnowledgeDocumentKind;
  departmentUid?: number;
  company?: string;
  category?: string;
  search?: string;
  status?: KnowledgeDocumentStatus;
}

export interface KnowledgeDocumentInput {
  kind: KnowledgeDocumentKind;
  title: string;
  code?: string;
  description?: string;
  departmentUid: number;
  company?: string;
  category?: string;
  audience?: KnowledgeAudience;
  audienceDepartmentUids?: number[];
  requiresAcknowledgement?: boolean;
}

export interface KnowledgePublishVersionInput {
  docUid: number;
  versionLabel: string;
  changeSummary?: string;
}
