# PosBunda Mobile (Expo Snack)

This is a native React Native app for Expo Snack. It is not a website wrapper and
uses only React Native components included with Expo, so it needs no extra
Snack dependencies.

## Run on a phone with Expo Snack

1. Open [snack.expo.dev](https://snack.expo.dev/) and create a new Snack.
2. In Snack's file list, open the **root-level `App.js`** (not a file inside a
   `mobile` folder). Replace its contents with everything from
   [`mobile/App.js`](./App.js) in this repository.
3. Leave Snack's root-level `package.json` in place. This app uses only built-in
   React Native components and requires no additional packages.
4. Open the Snack in Expo Go on your phone, or use Snack's QR code.
5. In the app, tap the gear icon and enter the base URL of the deployed PosBunda
   server, for example `https://your-domain.example`. Do not add `/api` at the
   end.
6. Return to Beranda and pull down to refresh the schedule and articles.

The app reads the existing `GET /api/jadwal`, `GET /api/artikel`, and
`GET /api/kms-online?nik=...` endpoints. The KMS screen requires the registered
child's 16-digit NIK. The NIK is sent only to the configured server to fetch
the result and is not stored in the app.

For local development, the phone and computer must be on the same Wi-Fi; use
the computer's LAN IP and the port serving PosBunda rather than `localhost`.
For normal use, deploy the server behind HTTPS. The server must allow requests
from the Expo app and be reachable from the phone.

The server URL entered in settings is kept in memory only and needs to be
entered again after the app restarts.
