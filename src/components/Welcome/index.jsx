import React, { useEffect, useRef, useContext, useState } from 'react';
import {
  Animated,
  Image,
  StyleSheet,
  Text,
  View,
  Alert,
  Platform,
} from 'react-native';
import logo from '../../assets/logo.png';
// @react-native-community/geolocation works with the current Google Play location
// library. (react-native-geolocation-service crashed the app on start-up.)
import Geolocation from '@react-native-community/geolocation';
import {
  check,
  request,
  PERMISSIONS,
  RESULTS,
  openSettings,
} from 'react-native-permissions';
import { LocationContext } from '../LocationContext/LocationContext.js';
import { useNavigation } from '@react-navigation/native';
import { useApp } from '../../context/AppContext';
import { routeAfterAuth } from '../../services/session';

const Welcome = () => {

  const navigation = useNavigation()
  
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;

  const { setLocation } = useContext(LocationContext);
  const { setUser } = useApp();
  const [locationData, setLocationData] = useState({ latitude: null, longitude: null });

  useEffect(() => {
    const initialize = async () => {
      const locationGranted = await requestLocationPermissions();
      let coords = { latitude: null, longitude: null };

      if (locationGranted) {
        const coords = await getCurrentLocation();
        setLocation(coords);
        setLocationData(coords);
        // Signed-in users go straight to Home; others to Login.
        await routeAfterAuth(navigation, setUser);
      } else {
        Alert.alert(
          'Permission Required',
          'Location permission is required to continue.',
          [{ text: 'OK' }]
        );
      }
    };

    initialize();
  }, []);

  const requestLocationPermissions = async () => {
    const permission =
      Platform.OS === 'android'
        ? PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION
        : PERMISSIONS.IOS.LOCATION_WHEN_IN_USE;

    const askAgain = async () => {
      const newStatus = await request(permission);

      if (newStatus === RESULTS.GRANTED) return true;

      if (newStatus === RESULTS.BLOCKED) {
        Alert.alert(
          'Location Permission Required',
          'Please enable location permission from settings to proceed.',
          [{ text: 'Open Settings', onPress: () => openSettings() }]
        );
        return false;
      }

      return new Promise((resolve) => {
        Alert.alert(
          'Location Required',
          'This app requires location access to continue.',
          [
            {
              text: 'Try Again',
              onPress: async () => {
                const result = await askAgain();
                resolve(result);
              },
            },
            {
              text: 'Cancel',
              style: 'cancel',
              onPress: () => resolve(false),
            },
          ]
        );
      });
    };

    const result = await check(permission);
    if (result === RESULTS.GRANTED) return true;
    return await askAgain();
  };
  
  const getCurrentLocation = () => {
    return new Promise((resolve) => {
      Geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          resolve({ latitude, longitude });
        },
        (error) => {
          Alert.alert('Location Error', error.message);
          resolve({ latitude: null, longitude: null });
        },
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 10000,
        }
      );
    });
  };

  useEffect(() => {
    // Logo animation
    Animated.timing(scaleAnim, {
      toValue: 1,
      duration: 2000,
      useNativeDriver: true,
    }).start(() => {
      // Text fade-in
      Animated.timing(textOpacity, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }).start();
    });
  }, []);

  return (
    <View style={styles.container}>
      <Animated.Image
        source={logo}
        style={[
          styles.image,
          { transform: [{ scale: scaleAnim }] },
        ]}
      />
      <Animated.Text style={[styles.text, { opacity: textOpacity }]}>
        MyDriver
      </Animated.Text>
    </View>
  );
};

export default Welcome;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  image: {
    height: 200,
    width: 200,
    marginBottom: 20,
  },
  text: {
    fontSize: 40,
    fontWeight: 'bold',
    color: '#003366',
  },
});