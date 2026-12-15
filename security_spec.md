# Security Specification — Timberline Reserve Cloud Saves

## 1. Data Invariants
1. A `SaveFile` at `/users/{userId}/saves/{saveId}` can only exist under an existing `/users/{userId}` document whose `ownerId == request.auth.uid`.
2. Every `UserProfile` and `SaveFile` requires `request.auth != null && request.auth.token.email_verified == true` for writes.
3. Both `ownerId` and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.
4. All path variables (`userId`, `saveId`) are checked by `isValidId()` on single-document `get`, `create`, `update`, and `delete` operations.
5. `allow list` on `/users/{userId}/saves` explicitly validates `resource.data.ownerId == request.auth.uid` in addition to path `userId == request.auth.uid`.
6. Every string has an explicit `.size()` bound, every array has a `.size()` bound, `reserveId` (when present) is strictly `'timberline'`, `'glacier_basin'`, or `'tian_shan'`, and `screenshotDataUrl` is nullable (`null` or string `<= 120000` bytes).

## 2. Adversarial Test Vectors ("Dirty Dozen")
1. Unauthenticated `get` / `list` / `create` on `/users/{userId}/saves/{saveId}` -> `PERMISSION_DENIED`.
2. Unverified email (`email_verified: false`) writing to `/users/{userId}` or `/users/{userId}/saves/{saveId}` -> `PERMISSION_DENIED`.
3. Cross-user read (`auth.uid != userId`) on `/users/{userId}/saves/{saveId}` -> `PERMISSION_DENIED`.
4. Shadow field injection (`extraAdminFlag: true`) on create -> `PERMISSION_DENIED` (`hasOnly` check).
5. Identity spoofing (`ownerId != request.auth.uid`) on create -> `PERMISSION_DENIED`.
6. Orphaned save creation when `/users/{userId}` does not exist -> `PERMISSION_DENIED` (`exists()` / `get()` Master Gate).
7. Oversized `locationName` (`> 80` chars) or `screenshotDataUrl` (`> 120000` chars) -> `PERMISSION_DENIED`.
8. Invalid path ID (`saveId` containing `/` or `> 128` chars) -> `PERMISSION_DENIED`.
9. Client-forged `createdAt` or `updatedAt` != `request.time` -> `PERMISSION_DENIED`.
10. Modifying immutable `ownerId` or `createdAt` on update -> `PERMISSION_DENIED`.
11. Unbounded `trophies` (`> 60` items) or wrong `hotbar` size (`!= 6`) -> `PERMISSION_DENIED`.
12. Blanket `list` query across another user's `/users/{otherUid}/saves` -> `PERMISSION_DENIED`.
