# Dayframe
Serve dist over localhost with python -m http.server 8080 -d dist or import the repository in Vercel. No dependencies are required. Google Calendar uses server-side OAuth. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in Vercel production only. The authorized redirect URI is https://dayframe-eta.vercel.app/api/google. The handler is restricted to this production hostname. Enable Google Calendar API for the client and authorize the intended test account. Never commit secrets. The planner opens in Draft mode and keeps progress in this browser.

Single click to edit. Double-click an unlocked session to remove it. Check the circle to mark it complete. Open Insights to filter by activity and select a heatmap day. Data stays in browser storage. Use Settings → Download backup and Restore backup to transfer progress between origins. Only restore trusted backups.

The bundled Git history excludes private calendar data. Clone it with git clone Dayframe.bundle Dayframe. The second commit isolates drag feedback and can be reverted on its own.
