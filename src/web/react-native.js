// "react-native" for the web build.
// Vite points every `import ... from 'react-native'` here (see vite.config.js), so the
// screens copied from the phone app run unchanged on top of react-native-web.
// Only the parts react-native-web leaves empty are replaced.
export * from 'react-native-web';
export { Alert } from './Alert';
