import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// The screens are the same React Native components as the phone app. They run in the
// browser through react-native-web; the few phone-only libraries are swapped for the
// small web versions in src/web/.
const web = (file) => fileURLToPath(new URL(`./src/web/${file}`, import.meta.url));
const extensions = ['.web.mjs', '.web.js', '.web.jsx', '.mjs', '.js', '.jsx', '.json'];

export default defineConfig(({ mode }) => ({
  plugins: [
    react({ include: /\.(js|jsx)$/ }),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.png', 'apple-touch-icon.png'],
      manifest: {
        name: 'MyDriver',
        short_name: 'MyDriver',
        description: 'Book trusted, verified drivers for a round trip from your door.',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#f4f6fa',
        theme_color: '#22313f',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,ttf,woff2}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        // API calls always go to the server; only the app itself is cached.
        navigateFallbackDenylist: [/^\/api\//],
      },
      devOptions: { enabled: false },
    }),
  ],
  resolve: {
    extensions,
    alias: [
      { find: /^react-native$/, replacement: web('react-native.js') },
      { find: /^@react-navigation\/stack$/, replacement: web('stack.jsx') },
      { find: /^react-native-safe-area-context$/, replacement: web('safeArea.jsx') },
      { find: /^react-native-vector-icons\/MaterialCommunityIcons$/, replacement: web('Icon.jsx') },
      { find: /^@react-native-community\/geolocation$/, replacement: web('geolocation.js') },
      { find: /^react-native-permissions$/, replacement: web('permissions.js') },
      { find: /^react-native-webview$/, replacement: web('WebView.jsx') },
      { find: /^react-native-image-picker$/, replacement: web('imagePicker.js') },
      { find: /^@react-native-firebase\/auth$/, replacement: web('firebaseAuth.js') },
    ],
  },
  define: {
    __DEV__: JSON.stringify(mode !== 'production'),
    global: 'globalThis',
  },
  // The copied React Native files use JSX inside .js files too.
  esbuild: { loader: 'jsx', include: /src\/.*\.jsx?$/, exclude: [] },
  optimizeDeps: {
    esbuildOptions: {
      resolveExtensions: extensions,
      loader: { '.js': 'jsx' },
      define: { global: 'globalThis' },
    },
  },
  server: { port: 5180, strictPort: true, host: true }, // own port: browsers keep notifications, logins and installed apps per address
  preview: { port: 6180, strictPort: true, host: true },
}));
