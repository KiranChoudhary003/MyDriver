import { useCallback, useEffect, useRef } from 'react';

// Makes the browser / Android back button go back one screen, like the phone app.
// Each screen opened adds a browser history entry; going back in the app removes it.
const depthOf = (state) => {
  if (!state?.routes) return 0;
  const focused = state.routes[state.index ?? state.routes.length - 1];
  return state.routes.length - 1 + depthOf(focused?.state);
};

export function useBrowserBackButton(navigationRef) {
  const depth = useRef(0);
  const skipPops = useRef(0);

  useEffect(() => {
    const onPop = () => {
      if (skipPops.current > 0) {
        skipPops.current -= 1;
        return;
      }
      if (navigationRef.isReady() && navigationRef.canGoBack()) {
        depth.current = Math.max(0, depth.current - 1);
        navigationRef.goBack();
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [navigationRef]);

  // Pass as <NavigationContainer onStateChange={...}>
  return useCallback((state) => {
    const next = depthOf(state);
    if (next > depth.current) {
      for (let i = depth.current; i < next; i += 1) window.history.pushState({ screen: i + 1 }, '');
    } else if (next < depth.current) {
      skipPops.current += 1;
      window.history.go(next - depth.current);
    }
    depth.current = next;
  }, []);
}
