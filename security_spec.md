# Security Specification — ALL TO ALL WEBSITE

## 1. Data Invariants
1. **User Role Integrity**: A newly registered user in `/users/{userId}` can only create their own document (`uid == request.auth.uid`) with `role == "user"` and `status == "active"`. Self-escalation to `"admin"` is strictly denied.
2. **PII Isolation**: User email addresses (`/users/{userId}`) and website submission contact emails (`/websites/{websiteId}/private/meta`) are isolated from public directory reads and are readable only by the document owner or a verified administrator.
3. **Directory Approval Gate**: Public directory queries and reads on `/websites/{websiteId}` only return documents with `status == "approved"`, unless the caller is the submission's `ownerId` or an administrator. Users cannot self-approve (`status` on create must be `"pending"`, and non-admin edits reset `status` to `"pending"`).
4. **URL Deduplication Atomicity**: Creating a `/websites/{websiteId}` record requires an atomic `/url_index/{urlHash}` document creation (`existsAfter` / `getAfter`) so duplicate website URLs cannot bypass client checks.
5. **Suspended Account Blocking**: Suspended users (`users/{uid}.status == "suspended"`) are blocked from creating new website submissions or reports.
6. **Immutable Ownership & Timestamps**: `ownerId`, `createdAt`, and document `id` are immutable after creation; all `createdAt` and `updatedAt` fields must equal `request.time`.
7. **Admin Bootstrapping with Email Verification**: The bootstrapped administrator email (`saimuma80@gmail.com`) is only recognized as admin when `request.auth.token.email_verified == true`, preventing unverified email spoofing.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Admin Creation**: `create /users/u1` with `{ uid: "u1", role: "admin", ... }` -> **Expected: PERMISSION_DENIED**
2. **Self-Approval on Submit**: `create /websites/w1` with `{ ownerId: "u1", status: "approved", featured: true, ... }` -> **Expected: PERMISSION_DENIED**
3. **Owner Spoofing**: `create /websites/w1` by `u1` with `{ ownerId: "u2", ... }` -> **Expected: PERMISSION_DENIED**
4. **Ghost Field Shadow Update**: `update /websites/w1` by owner `u1` with `{ websiteName: "New", isVerified: true }` -> **Expected: PERMISSION_DENIED**
5. **Non-Admin Approval Bypass**: `update /websites/w1` by owner `u1` changing `{ status: "approved", featured: true }` -> **Expected: PERMISSION_DENIED**
6. **Unverified Admin Email Spoof**: Request with `email: "saimuma80@gmail.com"` and `email_verified: false` reading `/users` -> **Expected: PERMISSION_DENIED**
7. **PII Blanket Read on Users**: `get /users/u2` or `list /users` by non-admin `u1` -> **Expected: PERMISSION_DENIED**
8. **Private Contact Email Leak**: `get /websites/w1/private/meta` by non-owner, non-admin `u2` -> **Expected: PERMISSION_DENIED**
9. **Path Variable ID Poisoning**: `create /websites/invalid$id!with/slash` or >128 chars -> **Expected: PERMISSION_DENIED**
10. **URL Scheme Injection**: `create /websites/w1` with `{ websiteUrl: "javascript:alert(1)" }` -> **Expected: PERMISSION_DENIED**
11. **Backdated Timestamp Spoofing**: `create /websites/w1` with `createdAt` != `request.time` -> **Expected: PERMISSION_DENIED**
12. **Blanket Query Scraping on Reports/Websites**: `list /reports` or `list /websites` (without `status == 'approved'` or `ownerId == uid`) by `u1` -> **Expected: PERMISSION_DENIED**
