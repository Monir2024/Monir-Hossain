# SHOTTOBARTA24 Firestore Security Specification

## 1. Data Invariants
1. **Global Default-Deny:** Any unlisted path defaults to `allow read, write: if false;`.
2. **Path Variable Guard (`isValidId`):** Every single-document operation validates `{docId}` against `^[a-zA-Z0-9_-]+$` and length `<= 128`. List rules never invoke `isValidId()` or `get()`/`exists()`.
3. **Verified Identity Enforcement:** All authenticated admin/staff writes require `request.auth != null && request.auth.token.email_verified == true`.
4. **Bootstrapped Super Admin & DB-Backed RBAC:** Owner (`monir.lakshmipur34@gmail.com` with `email_verified == true`) is bootstrapped as Super Admin; additional admins/staff are verified exclusively via `/admins/{uid}` and `/staff_members/{uid}` DB documents (never mutable client claims).
5. **Strict Schema & Anti-Shadow Update:** Every `create` checks `hasAll` + `hasOnly`; every `update` wraps `isValid[Entity](incoming())` and validates `affectedKeys().hasOnly(...)` + immutable `authorUid` & `createdAt` + `updatedAt == request.time`.
6. **PII Isolation:**
   - Reporter emails and phones are isolated in `/reporters/{reporterId}/private/contact` (admin-only).
   - Commenter emails are isolated in `/comments/{commentId}/private/info` (staff/admin-only).
   - `/staff_users/{userId}` (containing staff emails, phones, roles, and password hashes) is strictly readable and writable only by verified Super Admin.
7. **Public Comment Safety:** Visitors may `create` comments only with `status == 'pending'` and bounded field sizes; visitors may never set `status == 'approved'` or read pending/spam comments or commenter emails.
8. **Safe Public View Counter:** Visitors may increment `viewsCount` on published `/news/{newsId}` only by `+1` (`incoming().viewsCount == existing().viewsCount + 1`) with no other fields altered.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Unauthenticated News Creation:** `POST /news/news-x` with `request.auth == null` -> `PERMISSION_DENIED`.
2. **Draft Leak via Public Read:** Unauthenticated `GET /news/draft-1` where `status == 'draft'` -> `PERMISSION_DENIED`.
3. **Blanket List of Drafts:** Unauthenticated `LIST /news` without `where('status', '==', 'published')` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection on News Update:** Verified staff sends `{ isVerified: true }` or `{ extraField: 'hack' }` in `UPDATE /news/news-1` -> rejected by `affectedKeys().hasOnly(...)` & `hasOnly(...)`.
5. **Email Spoofing Attack:** Authenticated user with `token.email == 'monir.lakshmipur34@gmail.com'` and `token.email_verified == false` attempts to read `/staff_users` -> `PERMISSION_DENIED`.
6. **PII Blanket Read on Staff Users:** Verified non-admin staff or visitor attempts `GET /staff_users/usr-2` -> `PERMISSION_DENIED`.
7. **Self-Approved Comment Creation:** Visitor creates `/comments/c-1` with `status: 'approved'` -> `PERMISSION_DENIED`.
8. **Comment Email Scraping:** Visitor attempts `GET /comments/c-1/private/info` -> `PERMISSION_DENIED`.
9. **ID Poisoning Attack:** Attacker attempts `GET /news/${'a'.repeat(500)}` -> rejected by `isValidId()`.
10. **Immutable Field Tampering:** Staff updates `/news/news-1` trying to alter `createdAt` or `authorUid` -> `PERMISSION_DENIED`.
11. **Timestamp Forgery:** Verified admin creates `/news/news-2` with client-forged past `createdAt` instead of `request.time` -> `PERMISSION_DENIED`.
12. **Privilege Escalation via `/admins/{uid}`:** Non-admin user writes `{ uid: auth.uid, role: 'super_admin' }` to `/admins/${auth.uid}` -> `PERMISSION_DENIED`.
