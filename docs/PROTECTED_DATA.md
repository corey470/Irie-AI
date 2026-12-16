# IRiE AI data recovery and rotation

## Before first start

Supply a fresh, random 32-byte key in standard base64 as `IRIE_DATA_KEY` to the application process. Use a different key for each environment. Keep a recoverable copy apart from the data snapshot. Inject it at runtime. Keep it out of build arguments, client configuration, worker environments, Git, command arguments and logs. Losing the last copy makes affected snapshots unreadable.

For a new local installation only, run these commands from `app`. The file lives outside the checkout and Vite root. Use the same file on subsequent starts.

```sh
umask 077
mkdir -p "$HOME/.config/irie-ai"
(set -C && openssl rand -base64 32 > "$HOME/.config/irie-ai/local.key")  # once
export IRIE_DATA_KEY="$(cat "$HOME/.config/irie-ai/local.key")"
node server/migrateData.js verify
npm start
```

The app verifies recognized stores before listening. Only absent files start empty. An unreadable file, an interrupted write, a missing key or a failed authentication check stops startup. Check the mount and key before recovery. Do not start an older plaintext writer against this volume.

## Existing data

Stop writers, keep the public launch hold on and take an encrypted snapshot. Verify restoration in an isolated directory, with outbound services disabled. Use the new server code, the intended volume as `./data` and the intended runtime key. Run each phase separately and review the counts.

1. Run `node server/migrateData.js migrate` to inspect legacy JSON and any already encrypted stores. A valid snapshot and an authenticated operator are essential because legacy JSON has no integrity tag.
2. Run `node server/migrateData.js migrate --apply` to encrypt legacy files. The command checks all stores before it writes and verifies each replacement. A filesystem error can leave mixed formats. Keep the writer stopped and resume with the same command and key. Resolve unexpected temporary files separately from the active volume after preserving the snapshot.
3. Run `node server/migrateData.js verify`. Check the number of stores against your inventory. Restart one application process, verify sign-in and connection status privately and test an encrypted restore. Never release the hold as part of migration.

## Key rotation

Keep the prior key in the recovery archive with a record of which snapshots use it. Stop writers and back up first. Supply the old key as `IRIE_PREVIOUS_DATA_KEY` only to the offline command and a new random key as `IRIE_DATA_KEY`. Run `node server/migrateData.js rotate`, then `node server/migrateData.js rotate --apply`. Rotation accepts files encrypted with either of the two keys. If interrupted, resume with both unchanged. Verify with only the new key and update the runtime secret before restart. The web process never tries the old key.

Restore a complete snapshot with its matching key and compatible code into an isolated volume. Restore only after verifying record counts and access. Rolling back to a plaintext release requires the matching pre-migration snapshot and would discard later changes. Preserve newer data and prefer a forward fix.

## Scope

The database, account provider settings, per-user fal files, Mia configuration and test calendars use AES-256-GCM with an independent random 12-byte nonce per write, a 16-byte tag and a versioned relative path as authenticated data. Files are written privately and replaced by rename. See [OWASP cryptographic storage guidance](https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html). The application can read decrypted values. Possession of both the key and volume allows decryption. File deletion and replay of an older valid file require separate operational controls.

The renderer needs its private transport credential only. Operator builds, media and review artifacts remain separate files. Keep the entire data volume in encrypted backups, excluding the transient review socket directory. When fulfilling a deletion request, check retained files and provider copies separately, and reapply deletions after a restore.
