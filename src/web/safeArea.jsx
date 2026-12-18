import React from 'react';
import { View } from 'react-native';

// react-native-safe-area-context for the web. When the app is installed on a phone with a
// notch, the browser reports the safe area through CSS env(safe-area-inset-*).
const inset = (side) => `env(safe-area-inset-${side}, 0px)`;
const PADDING = { top: 'paddingTop', bottom: 'paddingBottom', left: 'paddingLeft', right: 'paddingRight' };

export const SafeAreaProvider = ({ children }) => children;

export const SafeAreaView = ({ edges = ['top', 'bottom', 'left', 'right'], style, ...rest }) => {
  const padding = {};
  edges.forEach((edge) => {
    padding[PADDING[edge]] = inset(edge);
  });
  return <View {...rest} style={[style, padding]} />;
};

const zero = { top: 0, bottom: 0, left: 0, right: 0 };
export const useSafeAreaInsets = () => zero;
export const initialWindowMetrics = null;
