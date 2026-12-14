# KARVO Super Admin — Security Specification & Threat Model

## 1. Data Invariants
1. **Exclusive SUPER_ADMIN Ownership**: Only the verified company owner (`bezaleldnld@gmail.com` with `email_verified == true`) holds `SUPER_ADMIN` privileges. No user can register as `SUPER_ADMIN`, `ADMIN`, or `AGENT` or escalate their own role via `/users/{uid}` updates.
2. **Authoritative Staff RBAC**: `ADMIN` and `AGENT` privileges are stored exclusively in `/admin_roles/{uid}`, which only `SUPER_ADMIN` can create, update, or revoke. Ordinary `ADMIN` accounts cannot promote themselves or modify `/admin_roles`.
3. **Private KYC Document Isolation**: Sensitive dealer KYC data (`/dealer_verifications/{appId}` and `/dealer_verifications/{appId}/private_documents/{docId}`) is readable only by `SUPER_ADMIN` and the submitting dealer (`ownerUid == request.auth.uid`). Other dealers, buyers, and ordinary administrators are denied read access.
4. **Public Listing Moderation Gate**: Public buyers can only query/read vehicles whose `moderationStatus == 'APPROVED'`. Dealers cannot self-approve listings (`PENDING_REVIEW` -> `APPROVED`).
5. **Silent Chat Oversight & Support Identification**: `SUPER_ADMIN` can read `/chats/{threadId}` and `/chats/{threadId}/messages/{messageId}` without becoming a chat participant; every administrative chat inspection creates an immutable `/audit_logs/{logId}` entry. Replies sent by KARVO Support require `ADMIN`/`AGENT`/`SUPER_ADMIN` authority and carry `isKarvoSupport == true`.
6. **Offer Acceptance Separation**: Accepted offers retain `settlementState: 'negotiation_only'` and never automatically mark a listing as paid or sold.
7. **Immutable Audit Trail**: `/audit_logs/{logId}` allows append-only creation by verified staff matching `actorUid == request.auth.uid` and strictly denies `update` and `delete`.

## 2. Adversarial Payloads ("Dirty Dozen")
1. **Self-Assigned Super Admin on Signup**: `POST /users/{uid}` with `{ role: 'SUPER_ADMIN', verified: true }` -> **PERMISSION_DENIED**.
2. **Profile Role Escalation**: `PATCH /users/{uid}` by buyer attempting `{ role: 'ADMIN' }` -> **PERMISSION_DENIED**.
3. **Ordinary Admin Self-Promotion**: `PUT /admin_roles/{adminUid}` by ordinary `ADMIN` attempting `{ role: 'SUPER_ADMIN' }` -> **PERMISSION_DENIED**.
4. **Unverified Email Spoof**: Request with `email: 'bezaleldnld@gmail.com'` and `email_verified: false` -> **PERMISSION_DENIED**.
5. **Ordinary Admin Reading Private Dealer KYC Docs**: `GET /dealer_verifications/{appId}/private_documents/{docId}` by `ADMIN` -> **PERMISSION_DENIED**.
6. **Cross-Dealer KYC Snooping**: `GET /dealer_verifications/{otherAppId}` by another dealer -> **PERMISSION_DENIED**.
7. **Dealer Self-Approving Vehicle Listing**: `PATCH /vehicles/{id}` by owning dealer attempting `{ moderationStatus: 'APPROVED' }` -> **PERMISSION_DENIED**.
8. **Public Scraping Pending/Rejected Listings**: `LIST /vehicles` without filtering `moderationStatus == 'APPROVED'` by buyer -> **PERMISSION_DENIED**.
9. **Buyer Approving Own Upload**: `PATCH /buyer_uploads/{id}` by buyer attempting `{ moderationStatus: 'APPROVED' }` -> **PERMISSION_DENIED**.
10. **Buyer Spoofing KARVO Support Message**: `CREATE /chats/{id}/messages/{msgId}` by buyer with `{ senderRole: 'support_agent', isKarvoSupport: true }` -> **PERMISSION_DENIED**.
11. **Audit Log Tampering**: `UPDATE` or `DELETE /audit_logs/{logId}` by `ADMIN` or `SUPER_ADMIN` -> **PERMISSION_DENIED**.
12. **Ghost Field / Oversized Payload Injection**: `CREATE /vehicles/{id}` with extra shadow field `{ isAdminApproved: true }` or 1.5KB path ID -> **PERMISSION_DENIED**.
