# Security Specification — Rietweg 3 Dronten Participatieplatform

## Data Invariants
1. Only the verified Google account `vosqdevelopment@gmail.com` (`request.auth.token.email_verified == true && request.auth.token.firebase.sign_in_provider == 'google.com'`) may modify administrative data (`plangebied`, `mapConfig`, `projectSettings`, `events`, `news`) or read/moderate private data (`contactMessages`, `newsletters`, pending/rejected `mapIdeas`).
2. Public visitors may submit anonymous opinions (`/responses/{id}`), map ideas (`/mapIdeas/{id}` with `status: 'pending'`), direct contact questions (`/contactMessages/{id}`), and newsletter signups (`/newsletters/{id}`), and vote on approved map ideas (`votesCount` +/- 1 only).
3. PII (`email`) is strictly isolated into write-only-for-public, admin-only-read collections (`contactMessages`, `newsletters`). Publicly readable collections (`mapIdeas`, `responses`, `plangebied`, `mapConfig`, `projectSettings`, `events`, `news`) never store email addresses.
4. Every document ID matches `^[a-zA-Z0-9_\-]+$` (max 128 chars), every string enforces explicit `.size()` bounds, and every create/update enforces strict key allowlists (`hasAll` + `hasOnly` / `affectedKeys().hasOnly()`).

## Dirty Dozen Payloads (Must All Return PERMISSION_DENIED)
1. **Unauthenticated Plangebied overwrite**: Anonymous user writes `/plangebied/main` -> DENIED.
2. **Non-admin Google user Plangebied overwrite**: Signed-in Google user `other@gmail.com` writes `/plangebied/main` -> DENIED.
3. **Unverified email admin spoof**: Token with `email: 'vosqdevelopment@gmail.com'` and `email_verified: false` reads `/newsletters` -> DENIED.
4. **Shadow field on MapIdea**: Anonymous create on `/mapIdeas/idea-1` with extra field `authorEmail` or `isVerified: true` -> DENIED.
5. **Auto-approved MapIdea by anonymous user**: Anonymous create on `/mapIdeas/idea-2` with `status: 'approved'` -> DENIED.
6. **Vote stuffing on MapIdea**: Anonymous update on approved `/mapIdeas/idea-3` changing `votesCount` by `+10` -> DENIED.
7. **Content tampering via vote update**: Anonymous update on approved `/mapIdeas/idea-3` modifying `title` alongside `votesCount` -> DENIED.
8. **Pending idea leak**: Anonymous `get` or `list` on `/mapIdeas` where `status == 'pending'` -> DENIED.
9. **PII scrape on ContactMessages**: Anonymous or non-admin `get`/`list` on `/contactMessages` -> DENIED.
10. **PII scrape on Newsletters**: Anonymous or non-admin `get`/`list` on `/newsletters` -> DENIED.
11. **Oversized string / ID poisoning**: Create `/responses/resp-1` with `customText` > 3000 chars or document ID containing `/` or > 128 chars -> DENIED.
12. **Immutable field mutation**: Update `/mapIdeas/idea-3` changing `createdAt` or `id` -> DENIED.
