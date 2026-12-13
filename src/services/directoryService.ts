import {
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  increment,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { DEFAULT_CATEGORIES, slugifyId } from '../constants';
import { auth, db, handleFirestoreError, OperationType, storage } from '../firebase';
import {
  FIELD_LIMITS,
  type CategoryItem,
  type ReportStatus,
  type SiteValidationResult,
  type UserProfile,
  type UserRole,
  type UserStatus,
  type WebsiteFormValues,
  type WebsiteListing,
  type WebsitePrivateMeta,
  type WebsiteReport,
  type WebsiteStatus,
} from '../types';

function sortTimestampDesc(a: Timestamp | null, b: Timestamp | null): number {
  const aMs = a && typeof a.toMillis === 'function' ? a.toMillis() : 0;
  const bMs = b && typeof b.toMillis === 'function' ? b.toMillis() : 0;
  return bMs - aMs;
}

function generateId(prefix: string): string {
  const rand = typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
    : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${rand}`.slice(0, 128);
}

export async function validateSiteOnServer(
  websiteUrl: string,
  logoUrl?: string,
): Promise<SiteValidationResult> {
  const response = await fetch('/api/validate-site', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ websiteUrl, logoUrl: logoUrl || '' }),
  });
  const data = (await response.json()) as SiteValidationResult;
  if (!response.ok || !data.valid) {
    throw new Error(data.error || 'Website URL validation failed.');
  }
  return data;
}

export async function checkDuplicateUrlHash(urlHash: string): Promise<boolean> {
  const path = `url_index/${urlHash}`;
  try {
    const snap = await getDoc(doc(db, 'url_index', urlHash));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function uploadWebsiteLogoFile(uid: string, file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please upload an image file (PNG, JPG, WebP, or SVG).');
  }
  if (file.size > 2 * 1024 * 1024) {
    throw new Error('Logo image must be 2 MB or smaller.');
  }
  const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 60);
  const storageRef = ref(storage, `logos/${uid}/${Date.now()}_${cleanName}`);
  await uploadBytes(storageRef, file, { contentType: file.type });
  return getDownloadURL(storageRef);
}

export async function fetchCategories(): Promise<CategoryItem[]> {
  const path = 'categories';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    const customMap = new Map<string, CategoryItem>();
    snap.forEach((docSnap) => {
      const data = docSnap.data() as CategoryItem;
      customMap.set(docSnap.id, { ...data, id: docSnap.id, isDefault: false });
    });

    const merged = DEFAULT_CATEGORIES.map((def) => {
      const override = customMap.get(def.id);
      if (override) {
        customMap.delete(def.id);
        return override;
      }
      return def;
    });

    const extra = Array.from(customMap.values());
    return [...merged, ...extra].sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchApprovedWebsites(maxRows = 120): Promise<WebsiteListing[]> {
  const path = 'websites';
  try {
    const q = query(
      collection(db, path),
      where('status', '==', 'approved'),
      limit(maxRows),
    );
    const snap = await getDocs(q);
    const items: WebsiteListing[] = [];
    snap.forEach((docSnap) => {
      items.push({ ...(docSnap.data() as WebsiteListing), id: docSnap.id });
    });
    return items.sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      return sortTimestampDesc(a.createdAt, b.createdAt);
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchMyWebsites(uid: string): Promise<WebsiteListing[]> {
  const path = 'websites';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(100),
    );
    const snap = await getDocs(q);
    const items: WebsiteListing[] = [];
    snap.forEach((docSnap) => {
      items.push({ ...(docSnap.data() as WebsiteListing), id: docSnap.id });
    });
    return items.sort((a, b) => sortTimestampDesc(a.createdAt, b.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchWebsitePrivateMeta(websiteId: string): Promise<WebsitePrivateMeta | null> {
  const path = `websites/${websiteId}/private/meta`;
  try {
    const snap = await getDoc(doc(db, 'websites', websiteId, 'private', 'meta'));
    return snap.exists() ? (snap.data() as WebsitePrivateMeta) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function submitNewWebsite(
  uid: string,
  ownerName: string,
  form: WebsiteFormValues,
  validation: SiteValidationResult,
): Promise<string> {
  if (!validation.canonicalUrl || !validation.normalizedUrl || !validation.urlHash) {
    throw new Error('Missing validated URL metadata.');
  }

  const websiteId = generateId('site');
  const now = serverTimestamp();

  const listingPayload = {
    id: websiteId,
    ownerId: uid,
    ownerName: ownerName.trim().slice(0, FIELD_LIMITS.fullNameMax) || 'Publisher',
    websiteName: form.websiteName.trim().slice(0, FIELD_LIMITS.websiteNameMax),
    websiteUrl: validation.canonicalUrl.slice(0, FIELD_LIMITS.websiteUrlMax),
    normalizedUrl: validation.normalizedUrl.slice(0, FIELD_LIMITS.websiteUrlMax),
    urlHash: validation.urlHash,
    logoUrl: form.logoUrl.trim().slice(0, FIELD_LIMITS.logoUrlMax),
    brandName: form.brandName.trim().slice(0, FIELD_LIMITS.brandNameMax),
    category: form.category.trim().slice(0, FIELD_LIMITS.categoryMax),
    description: form.description.trim().slice(0, FIELD_LIMITS.descriptionMax),
    language: form.language.trim().slice(0, FIELD_LIMITS.languageMax),
    country: form.country.trim().slice(0, FIELD_LIMITS.countryMax),
    status: 'pending' as WebsiteStatus,
    featured: false,
    frameable: Boolean(validation.frameable),
    rejectionReason: '',
    clicks: 0,
    keywords: form.keywords.trim().slice(0, FIELD_LIMITS.keywordsMax),
    isSuspicious: Boolean(validation.isSuspicious),
    safetyWarning: (validation.safetyWarning || '').slice(0, 400),
    threatLevel: validation.threatLevel || 'safe',
    createdAt: now,
    updatedAt: now,
  };

  const privatePayload = {
    ownerId: uid,
    contactEmail: form.contactEmail.trim().slice(0, FIELD_LIMITS.contactEmailMax),
    safetySummary: (validation.safetySummary || 'Verified public URL').slice(0, 500),
    updatedAt: now,
  };

  const urlIndexPayload = {
    websiteId,
    ownerId: uid,
    normalizedUrl: validation.normalizedUrl.slice(0, FIELD_LIMITS.websiteUrlMax),
    createdAt: now,
  };

  const batch = writeBatch(db);
  batch.set(doc(db, 'websites', websiteId), listingPayload);
  batch.set(doc(db, 'websites', websiteId, 'private', 'meta'), privatePayload);
  batch.set(doc(db, 'url_index', validation.urlHash), urlIndexPayload);

  try {
    await batch.commit();
    return websiteId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `websites/${websiteId}`);
  }
}

export async function updateOwnedWebsite(
  existing: WebsiteListing,
  form: WebsiteFormValues,
  validation: SiteValidationResult,
): Promise<void> {
  if (!validation.canonicalUrl || !validation.normalizedUrl || !validation.urlHash) {
    throw new Error('Missing validated URL metadata.');
  }

  const urlChanged = existing.urlHash !== validation.urlHash;
  if (urlChanged) {
    const duplicate = await checkDuplicateUrlHash(validation.urlHash);
    if (duplicate) {
      throw new Error('Another directory listing already uses this website URL.');
    }
  }

  const now = serverTimestamp();
  const batch = writeBatch(db);

  batch.update(doc(db, 'websites', existing.id), {
    websiteName: form.websiteName.trim().slice(0, FIELD_LIMITS.websiteNameMax),
    websiteUrl: validation.canonicalUrl.slice(0, FIELD_LIMITS.websiteUrlMax),
    normalizedUrl: validation.normalizedUrl.slice(0, FIELD_LIMITS.websiteUrlMax),
    urlHash: validation.urlHash,
    logoUrl: form.logoUrl.trim().slice(0, FIELD_LIMITS.logoUrlMax),
    brandName: form.brandName.trim().slice(0, FIELD_LIMITS.brandNameMax),
    category: form.category.trim().slice(0, FIELD_LIMITS.categoryMax),
    description: form.description.trim().slice(0, FIELD_LIMITS.descriptionMax),
    language: form.language.trim().slice(0, FIELD_LIMITS.languageMax),
    country: form.country.trim().slice(0, FIELD_LIMITS.countryMax),
    frameable: Boolean(validation.frameable),
    keywords: form.keywords.trim().slice(0, FIELD_LIMITS.keywordsMax),
    isSuspicious: Boolean(validation.isSuspicious),
    safetyWarning: (validation.safetyWarning || '').slice(0, 400),
    threatLevel: validation.threatLevel || 'safe',
    status: 'pending',
    featured: false,
    rejectionReason: '',
    updatedAt: now,
  });

  batch.update(doc(db, 'websites', existing.id, 'private', 'meta'), {
    contactEmail: form.contactEmail.trim().slice(0, FIELD_LIMITS.contactEmailMax),
    safetySummary: (validation.safetySummary || 'Re-verified public URL').slice(0, 500),
    updatedAt: now,
  });

  if (urlChanged) {
    batch.delete(doc(db, 'url_index', existing.urlHash));
    batch.set(doc(db, 'url_index', validation.urlHash), {
      websiteId: existing.id,
      ownerId: existing.ownerId,
      normalizedUrl: validation.normalizedUrl.slice(0, FIELD_LIMITS.websiteUrlMax),
      createdAt: now,
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `websites/${existing.id}`);
  }
}

export async function deleteWebsiteListing(website: WebsiteListing): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'websites', website.id, 'private', 'meta'));
  batch.delete(doc(db, 'url_index', website.urlHash));
  batch.delete(doc(db, 'websites', website.id));

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `websites/${website.id}`);
  }
}

export async function recordWebsiteVisit(websiteId: string): Promise<void> {
  if (!auth.currentUser) return;
  try {
    await updateDoc(doc(db, 'websites', websiteId), {
      clicks: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking telemetry increment
  }
}

export async function submitWebsiteReport(
  website: WebsiteListing,
  reporterId: string,
  reason: string,
): Promise<void> {
  const reportId = generateId('rep');
  const now = serverTimestamp();
  const path = `reports/${reportId}`;
  try {
    await setDoc(doc(db, 'reports', reportId), {
      id: reportId,
      websiteId: website.id,
      websiteName: website.websiteName.slice(0, FIELD_LIMITS.websiteNameMax),
      websiteUrl: website.websiteUrl.slice(0, FIELD_LIMITS.websiteUrlMax),
      reporterId,
      reason: reason.trim().slice(0, FIELD_LIMITS.reasonMax),
      status: 'open' as ReportStatus,
      adminNotes: '',
      createdAt: now,
      updatedAt: now,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// ---------------------------------------------------------------------------
// Admin Panel Operations
// ---------------------------------------------------------------------------

export async function fetchAllWebsitesAdmin(): Promise<WebsiteListing[]> {
  const path = 'websites';
  try {
    const snap = await getDocs(query(collection(db, path), limit(250)));
    const items: WebsiteListing[] = [];
    snap.forEach((docSnap) => {
      items.push({ ...(docSnap.data() as WebsiteListing), id: docSnap.id });
    });
    return items.sort((a, b) => sortTimestampDesc(a.createdAt, b.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function setWebsiteStatusAdmin(
  websiteId: string,
  status: WebsiteStatus,
  rejectionReason = '',
): Promise<void> {
  const path = `websites/${websiteId}`;
  const payload: Record<string, unknown> = {
    status,
    rejectionReason: status === 'rejected' ? rejectionReason.trim().slice(0, 300) : '',
    updatedAt: serverTimestamp(),
  };
  if (status !== 'approved') {
    payload.featured = false;
  }
  try {
    await updateDoc(doc(db, 'websites', websiteId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleWebsiteFeaturedAdmin(
  websiteId: string,
  featured: boolean,
): Promise<void> {
  const path = `websites/${websiteId}`;
  try {
    await updateDoc(doc(db, 'websites', websiteId), {
      featured,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchAllUsersAdmin(): Promise<UserProfile[]> {
  const path = 'users';
  try {
    const snap = await getDocs(query(collection(db, path), limit(250)));
    const items: UserProfile[] = [];
    snap.forEach((docSnap) => {
      items.push({ ...(docSnap.data() as UserProfile), uid: docSnap.id });
    });
    return items.sort((a, b) => sortTimestampDesc(a.createdAt, b.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateUserStandingAdmin(
  targetUser: UserProfile,
  nextRole: UserRole,
  nextStatus: UserStatus,
  grantedByUid: string,
): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'users', targetUser.uid), {
    role: nextRole,
    status: nextStatus,
    updatedAt: serverTimestamp(),
  });

  if (nextRole === 'admin') {
    batch.set(doc(db, 'admins', targetUser.uid), {
      uid: targetUser.uid,
      email: targetUser.email,
      grantedBy: grantedByUid,
      createdAt: serverTimestamp(),
    });
  } else {
    batch.delete(doc(db, 'admins', targetUser.uid));
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${targetUser.uid}`);
  }
}

export async function saveCategoryAdmin(
  name: string,
  description: string,
  sortOrder: number,
  isActive = true,
  existingId?: string,
): Promise<void> {
  const categoryId = existingId || slugifyId(name);
  const path = `categories/${categoryId}`;
  const now = serverTimestamp();

  try {
    const existingSnap = await getDoc(doc(db, 'categories', categoryId));
    if (existingSnap.exists()) {
      await updateDoc(doc(db, 'categories', categoryId), {
        name: name.trim().slice(0, 50),
        description: description.trim().slice(0, 240),
        isActive,
        sortOrder,
        updatedAt: now,
      });
    } else {
      await setDoc(doc(db, 'categories', categoryId), {
        id: categoryId,
        name: name.trim().slice(0, 50),
        description: description.trim().slice(0, 240),
        isActive,
        sortOrder,
        createdAt: now,
        updatedAt: now,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCategoryAdmin(categoryId: string): Promise<void> {
  const path = `categories/${categoryId}`;
  try {
    await deleteDoc(doc(db, 'categories', categoryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchAllReportsAdmin(): Promise<WebsiteReport[]> {
  const path = 'reports';
  try {
    const snap = await getDocs(query(collection(db, path), limit(250)));
    const items: WebsiteReport[] = [];
    snap.forEach((docSnap) => {
      items.push({ ...(docSnap.data() as WebsiteReport), id: docSnap.id });
    });
    return items.sort((a, b) => sortTimestampDesc(a.createdAt, b.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateReportStatusAdmin(
  reportId: string,
  status: ReportStatus,
  adminNotes: string,
): Promise<void> {
  const path = `reports/${reportId}`;
  try {
    await updateDoc(doc(db, 'reports', reportId), {
      status,
      adminNotes: adminNotes.trim().slice(0, 500),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchApprovedWebsiteCount(): Promise<number> {
  try {
    const agg = await getCountFromServer(
      query(collection(db, 'websites'), where('status', '==', 'approved')),
    );
    return agg.data().count;
  } catch {
    return 0;
  }
}
