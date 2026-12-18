// @react-native-firebase/auth is a phone-only library. In the web app sign-in goes
// through the MyDriver backend (POST /auth/otp, /auth/verify), so Firebase is never
// signed in here.
const auth = {
  currentUser: null,
  signInWithPhoneNumber: async () => {
    throw new Error('Firebase phone sign-in is not available in the web app.');
  },
  signOut: async () => {},
  onAuthStateChanged: (callback) => {
    callback(null);
    return () => {};
  },
};

export default function getAuth() {
  return auth;
}
