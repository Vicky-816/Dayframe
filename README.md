# Dayframe
Deploy on Vercel with the owner configuration below. Opening the planner needs the same-origin API and a valid owner session. Plans and progress are encrypted in each browser. Run `npm ci` and `npm test` for the Calendar backend.

## Private Google Calendar connection

Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and the owner’s exact Google OpenID Connect `sub` as `GOOGLE_ALLOWED_SUB` in Vercel Production only. Never use an email address or a number conversion for the subject. Attach a private Vercel Blob store to Production only with `BLOB_STORE_ID` and project OIDC. Never commit credentials. Enable Google Calendar API and authorize `https://dayframe-eta.vercel.app/api/google` as the web client callback.

The server checks Google UserInfo on sign-in and renewal. It encrypts the grant using a key derived from the client secret. Browser cookies hold an encrypted owner and session generation, expire after a year, and renew on planner opens and Calendar requests. Disconnect revokes the shared grant for all sessions. Before rotating the client secret, export a backup from every device. Local encryption keys depend on this secret, the owner ID and a random identifier in each saved record. After client secret rotation, remove the old encrypted grant before reconnecting. Google may require fresh consent after revocation or prolonged inactivity.

Single click to edit. Double-click an unlocked session to remove it. Use Review to mark sessions finished or pending. Open Insights to filter by activity and select a heatmap day. Data stays in browser storage. Use Settings → Download backup and Restore backup to transfer progress between origins. Only restore trusted backups.

The bundled Git history excludes private calendar data. Clone it with git clone Dayframe.bundle Dayframe. The second commit isolates drag feedback and can be reverted on its own.

## The Change

- Hold a free time briefly or use the search button (Ctrl+K or /) for blocks, notes and saved sessions. Try `DSA 10-12 tomorrow` in 24-hour time. Review the times before saving.
- Swipe over sessions to scroll. Hold a session to move it. Use the arrow keys on a focused session to move by one snap, or Shift plus arrows to resize. Locked and completed sessions block automatic shifts.
- Use Review to record progress. The monthly heatmap uses logged time. A session marked complete with no actual time uses its scheduled length.
- Google refreshes the visible dates. Draft is the default at each launch. Live gives a six-second undo window for new edits in view. Publishing or merging Google changes clears local undo history.
- Each browser keeps its own progress, drafts and templates. Export before changing devices. Backups contain readable calendar data. Restoring stops any active timer and switches to Draft.

Run `npm test` and `node build.mjs` before deploying. Tests use simulated data and require no Google credentials.

## Daily review and Android companion

Hold empty space for 230 ms to schedule. Hold free time and choose Fill with break. A gap up to 40 minutes fills completely. Longer gaps get 15 minutes after the earlier session. Breaks stay out of completion totals. Tap a break to remove it. Choose Cut under Settings → On conflict to trim overlaps while keeping the rest of the day at its existing times. Review marks work as finished, pending or skipped. Moving pending work to tomorrow shows a preview before trimming overlapping sessions. Fully covered local drafts go to Unscheduled. Protected work and fully covered Google events block the change. Publish the next day separately if you use Google Calendar.

Settings → Android widgets enables a read-only feed from one browser. Pairing replaces the existing reader code. It sends the next seven days already loaded in this browser, including drafts. Open Week view to load Google sessions. The Android 12+ companion uses periodic background refresh and a silent 25/5 timer. Android can delay widget refresh and interval transitions. No notification permission is used. Review is manual.

The Android source lives in android/. For a standalone build, set SDK to a directory with Android platform 35 at android-35, Build Tools 35.0.0 at android-15 and Eclipse ECJ 3.39.0 at ecj.jar. Provide KEYSTORE and STOREPASS outside the repository and run bash android/build.sh. The script uses Java 21 and Python 3. The signed APK is written to the SDK directory.
