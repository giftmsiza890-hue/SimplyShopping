# Security Specification & Payload Test Plan (SimplyShopping)

## Data Invariants
1. `/admins/{userId}`: Read-only by admins; no client writes permitted.
2. `/deals/{dealId}`: Publicly readable deal hubs and listings. Only verified admins may create, update, or delete. Every `destinationUrl` must match `^https://...` and every string has strict size caps. `ownerId` and `createdAt` are immutable.
3. `/affiliateSettings/{merchantId}`: Publicly readable non-secret URL query tag settings so outbound retailer links apply affiliate parameters. Only verified admins may write. No secrets/PII allowed; `paramKey` must match `^[a-zA-Z0-9_-]*$`.
4. `/clickEvents/{eventId}`: Append-only non-PII click telemetry from verified signed-in users (`userId == request.auth.uid`, `createdAt == request.time`). Users may list only their own clicks; admins may list all clicks. Updates forbidden; deletes restricted to admins.
5. `/commissionLogs/{logId}`: Strictly private to verified admins for get, list, create, update, delete.
6. `/users/{userId}/savedDeals/{dealId}`: Strictly private to `request.auth.uid == userId` with verified email for writes; no cross-user access.

## The Dirty Dozen Adversarial Payloads
1. **Unauthenticated Deal Creation**: Anonymous client attempts `POST /deals/hack-1` -> DENIED.
2. **Non-Admin Deal Creation**: Regular verified user attempts `POST /deals/fake-1` -> DENIED.
3. **Spoofed Admin Email**: Unverified token with `email: "giftmsiza890@gmail.com", email_verified: false` attempts write to `/affiliateSettings/amazon` -> DENIED.
4. **Shadow Field Injection (Deal)**: Admin sends valid deal payload plus `isSponsored: true` ghost key -> DENIED (`hasOnly`).
5. **Unsafe Protocol URL**: Admin writes `destinationUrl: "javascript:alert(1)"` -> DENIED (`matches('^https://...')`).
6. **ID Poisoning**: Admin creates `/deals/<1500-char-string>` -> DENIED (`isValidId`).
7. **Timestamp Forgery**: Verified user writes `clickEvents` with client timestamp instead of `request.time` -> DENIED.
8. **Click Event Impersonation**: User A sends `clickEvents` with `userId: "<userB>"` -> DENIED.
9. **Blanket Click Listing**: Regular User A runs `list /clickEvents` without `where('userId', '==', uid)` -> DENIED.
10. **Non-Admin Commission Read**: Regular user reads `/commissionLogs/log-1` -> DENIED.
11. **Cross-User Saved Deal Read**: User A reads `/users/<userB>/savedDeals/nike-official-sale` -> DENIED.
12. **Commission Value Poisoning**: Admin updates `/commissionLogs/log-1` with `amount: "not-a-number"` or negative value -> DENIED (`isValidCommissionLog`).
