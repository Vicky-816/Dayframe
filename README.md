# Dayframe
Deploy on Vercel with the owner configuration below. Opening the planner needs the same-origin API and a valid owner session. Plans and progress are encrypted in each browser. Run `npm ci` and `npm test` for the Calendar backend.

## Private Google Calendar connection

Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and the owner’s exact Google OpenID Connect `sub` as `GOOGLE_ALLOWED_SUB` in Vercel Production only. Never use an email address or a number conversion for the subject. Attach a private Vercel Blob store to Production only with `BLOB_STORE_ID` and project OIDC. Never commit credentials. Enable Google Calendar API and authorize `https://dayframe-eta.vercel.app/api/google` as the web client callback.

The server checks Google UserInfo on sign-in and renewal. It encrypts the grant using a key derived from the client secret. Browser cookies hold an encrypted owner and session generation, expire after a year, and renew on planner opens and Calendar requests. Disconnect revokes the shared grant for all sessions. Before rotating the client secret, export a backup from every device. Local encryption keys depend on this secret, the owner ID and a random identifier in each saved record. After client secret rotation, remove the old encrypted grant before reconnecting. Google may require fresh consent after revocation or prolonged inactivity.

Single click to edit. Double-click an unlocked session to remove it. Check the circle to mark it complete. Open Insights to filter by activity and select a heatmap day. Data stays in browser storage. Use Settings → Download backup and Restore backup to transfer progress between origins. Only restore trusted backups.

The bundled Git history excludes private calendar data. Clone it with git clone Dayframe.bundle Dayframe. The second commit isolates drag feedback and can be reverted on its own.
