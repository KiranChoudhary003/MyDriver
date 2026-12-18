import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { WebView } from 'react-native-webview';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { LocationContext } from '../LocationContext/LocationContext';
import { coordsLabel, reverseGeocode, searchPlaces } from '../../services/geocode';
import { deliverPick } from '../../services/mapPicker';
import { colors, shadow } from '../../theme';
import { DEFAULT_CENTER } from '../../utils/constants';
import { AppButton, Screen } from '../common';

// Leaflet map with free OpenStreetMap/CARTO tiles. The pin stays fixed in the
// centre; the user moves the map underneath it.
const mapHtml = (lat, lng) => `<!DOCTYPE html>
<html><head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
<style>
  html, body, #map { height: 100%; margin: 0; padding: 0; background: #e8eef5; }
  .pin { position: absolute; left: 50%; top: 50%; z-index: 1000; pointer-events: none;
         transform: translate(-50%, -100%); filter: drop-shadow(0 2px 2px rgba(0,0,0,.3)); }
  .shadow { position: absolute; left: 50%; top: 50%; width: 10px; height: 4px; margin: -2px 0 0 -5px;
            border-radius: 50%; background: rgba(0,0,0,.3); z-index: 999; pointer-events: none; }
</style>
<script>
  function send(o) { if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(o)); }
</script>
</head><body>
<div id="map"></div>
<div class="shadow"></div>
<svg class="pin" width="40" height="52" viewBox="0 0 40 52">
  <path d="M20 0C9 0 0 9 0 20c0 14 20 32 20 32s20-18 20-32C40 9 31 0 20 0z" fill="#34495e"/>
  <circle cx="20" cy="20" r="7" fill="#fff"/>
</svg>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" onerror="send({type:'error'})"></script>
<script>
  if (window.L) {
    var map = L.map('map', { zoomControl: false }).setView([${lat}, ${lng}], 16);
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      maxZoom: 19, subdomains: 'abcd',
      attribution: '&copy; OpenStreetMap contributors &copy; CARTO'
    }).addTo(map);
    map.on('movestart', function () { send({ type: 'movestart' }); });
    map.on('moveend', function () { var c = map.getCenter(); send({ type: 'move', lat: c.lat, lng: c.lng }); });
    window.flyTo = function (lat, lng) { map.flyTo([lat, lng], 17, { duration: 0.6 }); };
    send({ type: 'ready' });
  }
</script>
</body></html>`;

const MapPicker = ({ navigation, route }) => {
  const { title = 'Choose location', initial } = route?.params || {};
  const { location } = useContext(LocationContext);
  const gps = location?.latitude != null ? { lat: location.latitude, lng: location.longitude } : null;

  // Where the map opens: the place picked before, else the phone's location, else Jaipur.
  const start = useMemo(
    () => (initial?.lat != null ? { lat: initial.lat, lng: initial.lng } : gps || DEFAULT_CENTER),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );
  const html = useMemo(() => mapHtml(start.lat, start.lng), [start]);

  const webRef = useRef(null);
  const lookupTimer = useRef(null);
  const lookupId = useRef(0);
  const [center, setCenter] = useState(start);
  const [address, setAddress] = useState(initial?.address || '');
  const [resolving, setResolving] = useState(!initial?.address);
  const [mapError, setMapError] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);

  // Turn the pin position into an address, once the map has stopped moving.
  const lookup = useCallback((lat, lng) => {
    clearTimeout(lookupTimer.current);
    setResolving(true);
    lookupTimer.current = setTimeout(async () => {
      const id = ++lookupId.current;
      try {
        const r = await reverseGeocode(lat, lng);
        if (id === lookupId.current) setAddress(r.address || coordsLabel(lat, lng));
      } catch (e) {
        if (id === lookupId.current) setAddress(coordsLabel(lat, lng));
      } finally {
        if (id === lookupId.current) setResolving(false);
      }
    }, 700);
  }, []);

  useEffect(() => {
    if (!initial?.address) lookup(start.lat, start.lng);
    return () => clearTimeout(lookupTimer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onMessage = (event) => {
    let msg;
    try {
      msg = JSON.parse(event.nativeEvent.data);
    } catch (e) {
      return;
    }
    if (msg.type === 'movestart') setResolving(true);
    if (msg.type === 'move') {
      setCenter({ lat: msg.lat, lng: msg.lng });
      lookup(msg.lat, msg.lng);
    }
    if (msg.type === 'error') setMapError(true);
  };

  const flyTo = (lat, lng) => {
    webRef.current?.injectJavaScript(`window.flyTo && window.flyTo(${lat}, ${lng}); true;`);
    // If the map can't load, still move the chosen point.
    if (mapError) {
      setCenter({ lat, lng });
      lookup(lat, lng);
    }
  };

  const search = async () => {
    const q = query.trim();
    if (q.length < 3) return;
    Keyboard.dismiss();
    setSearching(true);
    try {
      const list = await searchPlaces(q, gps || center);
      setResults(list.length ? list : [{ id: 'none', title: 'No places found', subtitle: 'Try another name or area' }]);
    } catch (e) {
      setResults([{ id: 'none', title: 'Search failed', subtitle: 'Check your internet connection and try again' }]);
    } finally {
      setSearching(false);
    }
  };

  const pickResult = (r) => {
    if (r.id === 'none') return;
    setResults([]);
    setQuery('');
    setAddress(r.title);
    flyTo(r.lat, r.lng);
  };

  const confirm = () => {
    deliverPick({ address: address || coordsLabel(center.lat, center.lng), lat: center.lat, lng: center.lng });
    navigation.goBack();
  };

  return (
    <Screen title={title}>
      {/* Search */}
      <View style={styles.searchBar}>
        <Icon name="magnify" size={22} color={colors.muted} />
        <TextInput
          value={query}
          onChangeText={(t) => {
            setQuery(t);
            if (!t) setResults([]);
          }}
          placeholder="Search area, landmark or address"
          placeholderTextColor={colors.muted}
          style={styles.searchInput}
          returnKeyType="search"
          onSubmitEditing={search}
        />
        {searching ? (
          <ActivityIndicator color={colors.primary} />
        ) : query.length >= 3 ? (
          <TouchableOpacity onPress={search} style={styles.searchBtn}>
            <Text style={styles.searchBtnText}>Search</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <View style={{ flex: 1 }}>
        <WebView
          ref={webRef}
          originWhitelist={['*']}
          source={{ html, baseUrl: 'https://mydriver.app/' }}
          onMessage={onMessage}
          onError={() => setMapError(true)}
          style={{ flex: 1 }}
          setSupportMultipleWindows={false}
        />

        {mapError && (
          <View style={styles.mapError}>
            <Icon name="map-marker-off-outline" size={28} color={colors.muted} />
            <Text style={styles.mapErrorText}>Map couldn't load. Check your internet connection, or search for a place above.</Text>
          </View>
        )}

        {results.length > 0 && (
          <View style={styles.results}>
            <FlatList
              data={results}
              keyExtractor={(r) => r.id}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) => (
                <TouchableOpacity style={styles.result} onPress={() => pickResult(item)} disabled={item.id === 'none'}>
                  <Icon name={item.id === 'none' ? 'information-outline' : 'map-marker-outline'} size={20} color={colors.primary} />
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <Text style={styles.resultTitle} numberOfLines={1}>{item.title}</Text>
                    <Text style={styles.resultSub} numberOfLines={1}>{item.subtitle}</Text>
                  </View>
                </TouchableOpacity>
              )}
            />
          </View>
        )}

        {gps && (
          <TouchableOpacity
            style={styles.locateBtn}
            onPress={() => flyTo(gps.lat, gps.lng)}
            accessibilityLabel="Go to my current location"
          >
            <Icon name="crosshairs-gps" size={24} color={colors.primary} />
          </TouchableOpacity>
        )}
      </View>

      {/* Chosen place */}
      <View style={styles.sheet}>
        <Text style={styles.sheetLabel}>Driver will pick you up and drop you back here</Text>
        <View style={styles.addressRow}>
          <Icon name="map-marker" size={24} color={colors.success} />
          {resolving ? (
            <View style={styles.resolving}>
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={styles.resolvingText}>Finding address…</Text>
            </View>
          ) : (
            <Text style={styles.address} numberOfLines={2}>
              {address || coordsLabel(center.lat, center.lng)}
            </Text>
          )}
        </View>
        <AppButton title="Confirm location" icon="check" onPress={confirm} disabled={resolving && !address} />
      </View>
    </Screen>
  );
};

export default MapPicker;

const styles = StyleSheet.create({
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    margin: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    height: 48,
  },
  searchInput: { flex: 1, fontSize: 15, color: colors.text, marginLeft: 8 },
  searchBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, backgroundColor: colors.soft },
  searchBtnText: { color: colors.primary, fontWeight: '700' },
  results: {
    position: 'absolute',
    top: 0,
    left: 12,
    right: 12,
    maxHeight: 300,
    backgroundColor: colors.white,
    borderRadius: 12,
    ...shadow,
    elevation: 6,
  },
  result: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  resultTitle: { fontSize: 15, fontWeight: '600', color: colors.text },
  resultSub: { fontSize: 12, color: colors.muted, marginTop: 2 },
  locateBtn: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadow,
    elevation: 4,
  },
  mapError: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  mapErrorText: { color: colors.muted, textAlign: 'center', marginTop: 8, lineHeight: 20 },
  sheet: {
    backgroundColor: colors.white,
    padding: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  sheetLabel: { fontSize: 12, fontWeight: '700', color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.4 },
  addressRow: { flexDirection: 'row', alignItems: 'center', minHeight: 52, marginVertical: 8 },
  address: { flex: 1, marginLeft: 10, fontSize: 16, fontWeight: '600', color: colors.text },
  resolving: { flex: 1, flexDirection: 'row', alignItems: 'center', marginLeft: 10 },
  resolvingText: { marginLeft: 8, color: colors.muted },
});
