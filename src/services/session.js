import api from './api';

// Decides where to go once we know whether the user is signed in:
//   not signed in        → Login
//   signed in, no name / mobile number → ProfileSetup (registration)
//   profile complete                   → Layout (Home)
export const routeAfterAuth = async (navigation, setUser) => {
  if (!api.isSignedIn()) {
    navigation.replace('Login');
    return;
  }
  try {
    const profile = await api.getProfile();
    if (profile?.name && profile?.phone) {
      setUser(profile);
      navigation.reset({ index: 0, routes: [{ name: 'Layout' }] });
      api.enablePush(); // push on this device if notifications were allowed (the first-open card asks)
    } else {
      navigation.reset({ index: 0, routes: [{ name: 'ProfileSetup' }] });
    }
  } catch (e) {
    console.warn('Could not load profile:', e.message);
    // Web: the saved login was rejected (signed out above) → log in again.
    if (!api.isSignedIn()) {
      navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
      return;
    }
    navigation.reset({ index: 0, routes: [{ name: 'ProfileSetup' }] });
  }
};
