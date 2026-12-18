import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native'
import { createStackNavigator } from '@react-navigation/stack'
import React from 'react'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import Welcome from './components/Welcome'
import Login from './components/Login'
import Verification from './components/Verification'
import ProfileSetup from './components/ProfileSetup'
import Layout from './components/Layout'
import BookRide from './components/BookRide'
import BookingDetail from './components/BookingDetail'
import RateDriver from './components/RateDriver'
import Notifications from './components/Notifications'
import Payments from './components/Payments'
import MapPicker from './components/MapPicker'
import PermanentDrivers from './components/PermanentDrivers'
import HireDriver from './components/HireDriver'
import MyHires from './components/MyHires'
import { LocationProvider } from './components/LocationContext/LocationContext'
import { AppProvider } from './context/AppContext'
import PushPrompt from './components/PushPrompt'
import { useBrowserBackButton } from './web/backButton'

const Stack = createStackNavigator()
const navigationRef = createNavigationContainerRef()

const App = () => {
  // Web: the browser / phone back button goes back one screen
  const onStateChange = useBrowserBackButton(navigationRef)

  return (
    <SafeAreaProvider>
      <LocationProvider>
        <AppProvider>
          <NavigationContainer ref={navigationRef} onStateChange={onStateChange}>
            <Stack.Navigator initialRouteName='Welcome' screenOptions={{ headerShown: false }}>
              {/* Sign-in flow */}
              <Stack.Screen name='Welcome' component={Welcome} />
              <Stack.Screen name='Login' component={Login} />
              <Stack.Screen name='Verification' component={Verification} />
              <Stack.Screen name='ProfileSetup' component={ProfileSetup} />

              {/* Main app: Home / Services / Activity / Account tabs */}
              <Stack.Screen name='Layout' component={Layout} />

              {/* Full-screen pages opened from the tabs */}
              <Stack.Screen name='BookRide' component={BookRide} />
              <Stack.Screen name='BookingDetail' component={BookingDetail} />
              <Stack.Screen name='RateDriver' component={RateDriver} />
              <Stack.Screen name='Notifications' component={Notifications} />
              <Stack.Screen name='Payments' component={Payments} />
              <Stack.Screen name='MapPicker' component={MapPicker} />
              <Stack.Screen name='PermanentDrivers' component={PermanentDrivers} />
              <Stack.Screen name='HireDriver' component={HireDriver} />
              <Stack.Screen name='MyHires' component={MyHires} />
            </Stack.Navigator>
          </NavigationContainer>
          {/* First open: ask to allow notifications */}
          <PushPrompt />
        </AppProvider>
      </LocationProvider>
    </SafeAreaProvider>
  )
}

export default App
