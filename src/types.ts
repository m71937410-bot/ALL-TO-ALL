import type { Timestamp } from 'firebase/firestore';

export type PageRoute =
  | 'home'
  | 'browse'
  | 'categories'
  | 'publish'
  | 'live'
  | 'login'
  | 'signup'
  | 'dashboard'
  | 'admin';

export type WebsiteStatus = 'pending' | 'approved' | 'rejected';
export type UserRole = 'user' | 'admin';
export type UserStatus = 'active' | 'suspended';
export type ReportStatus = 'open' | 'resolved' | 'dismissed';

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
  lastLoginAt?: Timestamp | null;
  loginCount?: number;
  authProvider?: string;
}

export interface CategoryItem {
  id: string;
  name: string;
  description: string;
  isActive: boolean;
  sortOrder: number;
  isDefault?: boolean;
}

export interface WebsiteListing {
  id: string;
  ownerId: string;
  ownerName: string;
  websiteName: string;
  websiteUrl: string;
  normalizedUrl: string;
  urlHash: string;
  logoUrl: string;
  brandName: string;
  category: string;
  description: string;
  language: string;
  country: string;
  status: WebsiteStatus;
  featured: boolean;
  frameable: boolean;
  rejectionReason: string;
  clicks: number;
  keywords: string;
  isSuspicious: boolean;
  safetyWarning: string;
  threatLevel: 'safe' | 'low' | 'medium' | 'high';
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface WebsitePrivateMeta {
  ownerId: string;
  contactEmail: string;
  safetySummary: string;
  updatedAt: Timestamp | null;
}

export interface WebsiteReport {
  id: string;
  websiteId: string;
  websiteName: string;
  websiteUrl: string;
  reporterId: string;
  reason: string;
  status: ReportStatus;
  adminNotes: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface SiteValidationResult {
  valid: boolean;
  canonicalUrl?: string;
  normalizedUrl?: string;
  urlHash?: string;
  reachable?: boolean;
  statusCode?: number | null;
  frameable?: boolean;
  safetySummary?: string;
  isSuspicious?: boolean;
  safetyWarning?: string;
  threatLevel?: 'safe' | 'low' | 'medium' | 'high';
  alertNotice?: string;
  error?: string;
}

export interface WebsiteFormValues {
  websiteName: string;
  websiteUrl: string;
  logoUrl: string;
  brandName: string;
  category: string;
  description: string;
  keywords: string;
  language: string;
  country: string;
  contactEmail: string;
}

export const FIELD_LIMITS = {
  fullNameMax: 100,
  websiteNameMin: 2,
  websiteNameMax: 120,
  websiteUrlMin: 10,
  websiteUrlMax: 500,
  logoUrlMax: 500,
  brandNameMin: 1,
  brandNameMax: 100,
  categoryMax: 50,
  descriptionMin: 10,
  descriptionMax: 1000,
  keywordsMax: 400,
  languageMax: 50,
  countryMax: 80,
  contactEmailMax: 200,
  reasonMin: 5,
  reasonMax: 500,
} as const;
