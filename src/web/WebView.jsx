import React, { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from 'react';
import { View } from 'react-native';

// react-native-webview for the web: the page is shown in an <iframe>.
// Messages work the same way as on the phone:
//   page → app:  window.ReactNativeWebView.postMessage(text)  → onMessage({ nativeEvent: { data } })
//   app → page:  ref.current.injectJavaScript(code)
const BRIDGE =
  '<script>window.ReactNativeWebView={postMessage:function(d){parent.postMessage({__rnWebView:true,data:String(d)},"*")}};</script>';

const withBridge = (html) => {
  if (/<head[^>]*>/i.test(html)) return html.replace(/<head[^>]*>/i, (m) => m + BRIDGE);
  return BRIDGE + html;
};

export const WebView = forwardRef(function WebView({ source, onMessage, onLoad, onLoadEnd, style }, ref) {
  const frame = useRef(null);
  const html = useMemo(() => (source?.html != null ? withBridge(source.html) : null), [source?.html]);

  useImperativeHandle(ref, () => ({
    injectJavaScript: (code) => {
      try {
        frame.current?.contentWindow?.eval(code);
      } catch (e) {
        console.warn('WebView.injectJavaScript failed:', e);
      }
    },
    reload: () => frame.current?.contentWindow?.location.reload(),
  }));

  useEffect(() => {
    const listener = (event) => {
      if (event.source !== frame.current?.contentWindow || !event.data?.__rnWebView) return;
      onMessage?.({ nativeEvent: { data: event.data.data } });
    };
    window.addEventListener('message', listener);
    return () => window.removeEventListener('message', listener);
  }, [onMessage]);

  const loaded = () => {
    onLoad?.({ nativeEvent: {} });
    onLoadEnd?.({ nativeEvent: {} });
  };

  return (
    <View style={[{ flex: 1, overflow: 'hidden' }, style]}>
      <iframe
        ref={frame}
        title="map"
        srcDoc={html ?? undefined}
        src={html == null ? source?.uri : undefined}
        onLoad={loaded}
        allow="geolocation"
        style={{ border: 0, width: '100%', height: '100%', display: 'block' }}
      />
    </View>
  );
});

export default WebView;
