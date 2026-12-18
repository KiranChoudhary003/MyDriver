import React from 'react';
import { StyleSheet, View } from 'react-native';
import { createNavigatorFactory, StackRouter, useNavigationBuilder } from '@react-navigation/native';

// createStackNavigator() for the web, built on React Navigation's own StackRouter.
// navigate / replace / reset / goBack / nested navigators behave exactly as in the
// phone app; screens just switch without the native slide animation.
// Screens underneath stay mounted (as in a real stack) and are hidden.
function StackNavigator({ id, initialRouteName, children, layout, screenListeners, screenOptions, screenLayout, UNSTABLE_router, ...rest }) {
  const { state, descriptors, NavigationContent } = useNavigationBuilder(StackRouter, {
    id,
    initialRouteName,
    children,
    layout,
    screenListeners,
    screenOptions,
    screenLayout,
    UNSTABLE_router,
  });

  return (
    <NavigationContent>
      <View style={styles.container}>
        {state.routes.map((route, index) => {
          const descriptor = descriptors[route.key];
          const focused = index === state.index;
          return (
            <View
              key={route.key}
              aria-hidden={!focused}
              style={[StyleSheet.absoluteFill, descriptor.options.cardStyle, !focused && styles.hidden]}
            >
              {descriptor.render()}
            </View>
          );
        })}
      </View>
    </NavigationContent>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, overflow: 'hidden' },
  hidden: { display: 'none' },
});

export const createStackNavigator = createNavigatorFactory(StackNavigator);
export default createStackNavigator;
