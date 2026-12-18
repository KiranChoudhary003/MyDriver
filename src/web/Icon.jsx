import React from 'react';
import { Text } from 'react-native';
import glyphMap from 'react-native-vector-icons/glyphmaps/MaterialCommunityIcons.json';
import fontUrl from 'react-native-vector-icons/Fonts/MaterialCommunityIcons.ttf?url';

// <Icon name="home" size={24} color="#000" /> for the web, drawn from the same
// MaterialCommunityIcons font the phone app uses.
if (typeof document !== 'undefined' && !document.getElementById('mdi-font')) {
  const style = document.createElement('style');
  style.id = 'mdi-font';
  style.textContent = `@font-face{font-family:MaterialCommunityIcons;src:url(${fontUrl}) format('truetype');font-display:block}`;
  document.head.appendChild(style);
}

const Icon = ({ name, size = 12, color, style, ...rest }) => {
  const code = glyphMap[name];
  return (
    <Text
      {...rest}
      selectable={false}
      style={[
        { fontFamily: 'MaterialCommunityIcons', fontSize: size, lineHeight: size, color, fontWeight: 'normal', fontStyle: 'normal' },
        style,
      ]}
    >
      {code ? String.fromCodePoint(code) : '?'}
    </Text>
  );
};

Icon.glyphMap = glyphMap;
export default Icon;
