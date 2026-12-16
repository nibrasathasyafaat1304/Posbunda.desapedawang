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
   - `expo-secure-store`
   - `react-native-safe-area-context`
4. Open the Snack in Expo Go on your phone, or scan Snack's QR code.
5. In the app, set the PosBunda server base URL in Settings (do not add `/api`).
   Use a reachable HTTPS address for normal use.
6. Open **Data**, sign in as Admin or Petugas while online, and sync.

## Sign-in and device storage

- Sign in once while online. The session token is stored in the phone's secure
  storage and renewed when the app is opened; closing the app or restarting the
  phone does not sign the user out.
- After upgrading from a version that did not store a secure mobile token, sign
  in once again to establish the persistent session.
- **Keluar** revokes the server session and removes the saved token. The app
  needs an internet connection to complete logout.
- Mobile sessions expire after one year without renewal. The website keeps its
  existing shorter session lifetime.

## Offline and online behavior

- Schedule and article data are cached on the device after they load online.
  Articles and CRUD tables are fetched only when their screens are opened to
  reduce startup data use.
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
device storage and are not encrypted by the app. The login token uses secure
device storage. Use a device screen lock and avoid shared devices. The server
URL and records remain on the device between app restarts.

The Snack source is small, but Expo Go itself is the main download on the
phone; Snack runs the app inside that shared Expo runtime.
