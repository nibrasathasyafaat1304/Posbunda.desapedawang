# PosBunda Mobile (Expo Snack)

This is a React Native app for Expo Snack. It supports offline-first CRUD for
Balita, Pertumbuhan, Imunisasi, and Data Ibu, and syncs queued changes to the
existing PosBunda API when the device is online and the user is signed in.

## Run on Expo Snack

1. Open [snack.expo.dev](https://snack.expo.dev/) and create a new Snack.
2. Replace the contents of Snack's **root-level `App.js`** with
   [`mobile/App.js`](./App.js) from this repository. Do not put it inside a
   `mobile` subfolder in Snack.
3. Keep Snack's root-level `package.json`. Add these dependencies using Snack's
   package/dependency panel:
   - `@react-native-async-storage/async-storage`
   - `@react-native-community/netinfo`
4. Open the Snack in Expo Go on your phone, or scan Snack's QR code.
5. In the app, set the PosBunda server base URL in Settings (do not add `/api`).
   Use a reachable HTTPS address for normal use.
6. Open **Data**, sign in as Admin or Petugas while online, and sync.

## Offline and online behavior

- Schedule and article data are cached on the device after they load online.
- On a fresh install, existing server records need to be downloaded after
  connecting and signing in once. A fresh install can still create local records
  while offline; those records upload after a connection and login are available.
- Balita, Pertumbuhan, Imunisasi, and Data Ibu can be created, edited, and
  deleted offline. Changes are saved locally and shown as pending.
- When internet returns, pending changes are sent to the server automatically
  after a valid Admin/Petugas session is available. You can also tap
  **Sinkronkan sekarang**.
- If login expires or the server rejects an item, the item stays in the queue;
  fix the data or sign in again, then retry synchronization.
- KMS lookup requires internet because its result is calculated by the server.
- If the same record is changed on the server while a mobile edit is still
  offline, syncing the mobile edit replaces the submitted fields. Avoid editing
  the same record in two places until synchronization completes.

CRUD uses the existing `GET/POST/DELETE /api/{balita|pertumbuhan|imunisasi|ibu}`
routes. For local development, the phone and computer must share Wi-Fi; use
the computer's LAN IP and the server port, not `localhost`.

Offline records, including NIK and health data, are stored in the app's local
device storage and are not encrypted by the app. Use a device screen lock and
avoid shared devices. The server URL and records remain on the device between
app restarts.
