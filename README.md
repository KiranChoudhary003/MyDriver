# MyDriver — web app (PWA)

The customer app as an installable web app (PWA), built with React + Vite.
It has exactly the same screens as the React Native app in `../MyDriver`: the components in
`src/components` are the same files, running in the browser through
[react-native-web](https://necolas.github.io/react-native-web/). It talks to the same backend
(`../MyDriverBackend`) as the phone apps and the admin panel.

## Run it

```
# 1. backend (one terminal)
cd C:\Users\Admin\Documents\MyDriverBackend
npm start

# 2. this app (another terminal)
cd C:\Users\Admin\Documents\MyDriverPWA
npm install --legacy-peer-deps
npm run dev
```

`--legacy-peer-deps` is needed once: the React Native libraries ask for `react-native`, which the
web app replaces with `react-native-web`.

Open http://localhost:5180. (MyDriverPartnerPWA runs on http://localhost:5174.)

Demo login — Customer: **9876501234** (Ritika), OTP: any 6 digits.

## Open it on your phone

`npm run dev` also prints a **Network** address such as `http://192.168.1.10:5180`. Open it on a
phone on the same Wi-Fi (allow Node through Windows Firewall). The app finds the backend on
the same computer at port 5000 automatically.

Two things only work on **https://** (or on `localhost`), because browsers require it:

- **Install / Add to Home screen** and offline start
- **Your current location** (on plain http the app still works: pick the place on the map)

For real use, deploy it (below). To try https from your PC, a tunnel such as
`npx cloudflared tunnel --url http://localhost:5180` gives you an https link.

## Build and deploy

```
npm run build      # production files in dist/
npm run preview    # check the build at http://localhost:6173
```

Upload `dist/` to any static host (Netlify, Vercel, Firebase Hosting, cPanel…). Set the backend
address before building, in a `.env.local` file:

```
VITE_API_URL=https://api.your-domain.com/api
```

The backend must also be on **https** when the app is.

## How it works

`vite.config.js` points the phone-only libraries to small web versions in `src/web/`:

| File | Replaces |
|---|---|
| `src/web/react-native.js` | `react-native` → react-native-web, plus a real `Alert.alert` dialog |
| `src/web/Alert.jsx` | The Alert dialog (same buttons as on the phone) |
| `src/web/stack.jsx` | `createStackNavigator` on React Navigation's own StackRouter (no native animations) |
| `src/web/safeArea.jsx` | `react-native-safe-area-context` using the phone's CSS safe-area insets |
| `src/web/Icon.jsx` | `MaterialCommunityIcons` drawn from the same icon font |
| `src/web/geolocation.js` | `@react-native-community/geolocation` on the browser's location |
| `src/web/permissions.js` | `react-native-permissions` (the browser asks for location itself) |
| `src/web/WebView.jsx` | `react-native-webview` as an iframe, with the same `postMessage` / `injectJavaScript` |
| `src/web/imagePicker.js` | `react-native-image-picker` using the phone camera / gallery picker |
| `src/web/polyfills.js` | Lets `FormData` uploads send the picked photo |
| `src/web/backButton.js` | Browser / Android back button goes back one screen |
| `src/web/storage.js` | Keeps the login after a page reload |
| `src/web/firebaseAuth.js` | Stand-in for `@react-native-firebase/auth` (sign-in uses the backend) |

Files that differ from the phone app (each change is marked `Web:` in the code):

- `src/App.jsx` — same screens; adds the browser back button
- `src/main.jsx`, `src/index.css`, `index.html` — web entry point and page shell
- `src/config.js` — backend address for the web (see below)
- `src/services/api.js` — keeps the login token in `localStorage`; a 401 from the server signs out
- `src/services/session.js` — goes to Login if the saved login was rejected

**When you change a screen in the phone app**, copy the file from `../MyDriver/src/components/...`
into `src/components/...` here. Keep `src/web/` and the files listed above.

Not in the web app: Firebase push notifications (phone only for now).
