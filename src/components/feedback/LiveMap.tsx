import React, {Component, useEffect, useMemo, useRef, useState} from 'react';
import {
  Platform,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import {WebView} from 'react-native-webview';
import {hasGoogleMapsKey} from '../../config/environment';
import MapView, {
  Marker,
  Polyline,
  PROVIDER_GOOGLE,
  type LatLng,
  type Region,
} from 'react-native-maps';
import {
  getCurrentPosition,
  getLastGpsPoint,
  requestLocationPermission,
  watchGps,
  type GpsPoint,
} from '../../services/location/locationTracker';
import {
  fetchDrivingRoute,
  movedFarEnough,
  type RouteInfo,
} from '../../services/maps/directions';
import {colors} from '../../theme';
import {MapPlaceholder} from './MapPlaceholder';
import {BikeMarkerView} from './BikeMarker';
import {
  curvedPath,
  densifyRoute,
  headingBetween,
  positionOnRoute,
} from '../../utils/bikeAnim';

export type LiveMapDirection = 'toStore' | 'toCustomer';

export interface LiveMapProps {
  height?: number;
  /** Stretch to fill remaining screen (Nav / out-for-delivery). */
  fill?: boolean;
  accent?: string;
  direction?: LiveMapDirection;
  /** Destination pin (store or customer). */
  destination?: LatLng | null;
  /** Pin title, e.g. Store or Customer. */
  destinationLabel?: string;
  /** Optional fixed origin; otherwise live GPS is used. */
  origin?: LatLng | null;
  /** When true, a delivery bike rides the route toward the destination (loops). */
  animateBike?: boolean;
  onRouteInfo?: (info: RouteInfo | null) => void;
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

type MapBoundaryProps = {
  fallback: React.ReactNode;
  children: React.ReactNode;
};

type MapBoundaryState = {hasError: boolean};

/** Prevents a MapView native crash from taking down the whole screen. */
class MapErrorBoundary extends Component<MapBoundaryProps, MapBoundaryState> {
  state: MapBoundaryState = {hasError: false};

  static getDerivedStateFromError(): MapBoundaryState {
    return {hasError: true};
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

const BANGALORE: Region = {
  latitude: 12.9716,
  longitude: 77.5946,
  latitudeDelta: 0.05,
  longitudeDelta: 0.05,
};

function isValidCoord(p?: LatLng | null): p is LatLng {
  return (
    !!p &&
    Number.isFinite(p.latitude) &&
    Number.isFinite(p.longitude) &&
    Math.abs(p.latitude) <= 90 &&
    Math.abs(p.longitude) <= 180
  );
}

function regionFor(points: LatLng[]): Region {
  if (points.length === 0) {
    return BANGALORE;
  }
  if (points.length === 1) {
    return {
      latitude: points[0].latitude,
      longitude: points[0].longitude,
      latitudeDelta: 0.02,
      longitudeDelta: 0.02,
    };
  }
  const lats = points.map(p => p.latitude);
  const lngs = points.map(p => p.longitude);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  const latPad = Math.max((maxLat - minLat) * 0.35, 0.01);
  const lngPad = Math.max((maxLng - minLng) * 0.35, 0.01);
  return {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLng + maxLng) / 2,
    latitudeDelta: maxLat - minLat + latPad * 2,
    longitudeDelta: maxLng - minLng + lngPad * 2,
  };
}

function roundMapCoord(n: number): number {
  return Math.round(n * 1e3) / 1e3;
}

/** OSM map used when Android has no Google Maps key (native MapView stays blank). */
function WebFallbackMap({
  rider,
  destination,
}: {
  rider: LatLng | null;
  destination: LatLng | null;
}) {
  const riderLat = rider ? roundMapCoord(rider.latitude) : null;
  const riderLng = rider ? roundMapCoord(rider.longitude) : null;
  const destLat = destination ? roundMapCoord(destination.latitude) : null;
  const destLng = destination ? roundMapCoord(destination.longitude) : null;
  const html = useMemo(
    () => buildOsmHtml(riderLat, riderLng, destLat, destLng),
    [riderLat, riderLng, destLat, destLng],
  );
  return (
    <WebView
      style={StyleSheet.absoluteFill}
      originWhitelist={['*']}
      source={{html}}
      scrollEnabled={false}
      javaScriptEnabled
      setSupportMultipleWindows={false}
    />
  );
}

function buildOsmHtml(
  riderLat: number | null,
  riderLng: number | null,
  destLat: number | null,
  destLng: number | null,
): string {
  const rider =
    riderLat != null && riderLng != null
      ? `[${riderLat},${riderLng}]`
      : 'null';
  const dest =
    destLat != null && destLng != null ? `[${destLat},${destLng}]` : 'null';
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>html,body,#map{height:100%;margin:0;background:#e6ede6}</style>
</head>
<body>
<div id="map"></div>
<script>
  var rider = ${rider};
  var dest = ${dest};
  var map = L.map('map', {zoomControl: false, attributionControl: false});
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom: 19}).addTo(map);
  var pts = [];
  if (rider) {
    L.circleMarker(rider, {radius: 8, color: '#fff', weight: 2, fillColor: '${colors.primary}', fillOpacity: 1}).addTo(map);
    pts.push(rider);
  }
  if (dest) {
    L.marker(dest).addTo(map);
    pts.push(dest);
  }
  if (pts.length >= 2) {
    L.polyline(pts, {color: '${colors.primary}', weight: 4}).addTo(map);
    map.fitBounds(pts, {padding: [48, 48]});
  } else if (pts.length === 1) {
    map.setView(pts[0], 15);
  } else {
    map.setView([13.0067, 80.2206], 12);
  }
</script>
</body>
</html>`;
}

/**
 * Live map with rider GPS + destination pin + driving route.
 * Android without a Google Maps key uses an OpenStreetMap WebView, because
 * the native MapView renders a blank tile grid. Missing coordinates fall
 * back to the design placeholder.
 */
export function LiveMap({
  height,
  fill = false,
  accent = colors.primary,
  direction = 'toStore',
  destination,
  destinationLabel,
  origin,
  animateBike = false,
  onRouteInfo,
  children,
  style,
}: LiveMapProps) {
  const mapRef = useRef<MapView | null>(null);
  const lastRouteOrigin = useRef<LatLng | null>(null);
  const fittedKey = useRef('');
  const followFrom = useRef<LatLng | null>(null);
  const onRouteInfoRef = useRef(onRouteInfo);
  onRouteInfoRef.current = onRouteInfo;
  const [mapReady, setMapReady] = useState(false);
  const [rider, setRider] = useState<GpsPoint | null>(
    () => getLastGpsPoint() || null,
  );
  const [route, setRoute] = useState<RouteInfo | null>(null);
  const [bike, setBike] = useState<{
    coord: LatLng;
    heading: number;
  } | null>(null);
  const dest = isValidCoord(destination) ? destination : null;
  const fixedOrigin = isValidCoord(origin) ? origin : null;

  useEffect(() => {
    if (fixedOrigin) {
      return;
    }
    let cancelled = false;
    let stopWatch: (() => void) | null = null;

    (async () => {
      const allowed = await requestLocationPermission();
      if (!allowed || cancelled) {
        return;
      }
      try {
        const point = await getCurrentPosition();
        if (!cancelled) {
          setRider(point);
        }
      } catch {
        // Keep last known / destination-only view.
      }
      if (cancelled) {
        return;
      }
      stopWatch = watchGps(point => {
        if (!cancelled) {
          setRider(point);
        }
      });
    })();

    return () => {
      cancelled = true;
      if (stopWatch) {
        stopWatch();
      }
    };
  }, [fixedOrigin]);

  const riderPoint = useMemo<LatLng | null>(() => {
    if (fixedOrigin) {
      return fixedOrigin;
    }
    if (!rider) {
      return null;
    }
    return {latitude: rider.latitude, longitude: rider.longitude};
  }, [fixedOrigin, rider]);

  useEffect(() => {
    fittedKey.current = '';
    followFrom.current = null;
    lastRouteOrigin.current = null;
    setRoute(null);
  }, [dest?.latitude, dest?.longitude]);

  useEffect(() => {
    if (!riderPoint || !dest) {
      setRoute(null);
      onRouteInfoRef.current?.(null);
      return;
    }
    if (
      lastRouteOrigin.current &&
      !movedFarEnough(lastRouteOrigin.current, riderPoint, 70)
    ) {
      return;
    }
    let cancelled = false;
    lastRouteOrigin.current = riderPoint;
    (async () => {
      const next = await fetchDrivingRoute(riderPoint, dest);
      if (cancelled) {
        return;
      }
      setRoute(next);
      onRouteInfoRef.current?.(next);
    })();
    return () => {
      cancelled = true;
    };
  }, [riderPoint, dest]);

  const routePoints = useMemo(() => {
    if (route?.points && route.points.length >= 2) {
      return route.points;
    }
    if (riderPoint && dest && animateBike) {
      return curvedPath(riderPoint, dest);
    }
    const pts: LatLng[] = [];
    if (riderPoint) {
      pts.push(riderPoint);
    }
    if (dest) {
      pts.push(dest);
    }
    return pts;
  }, [riderPoint, dest, route, animateBike]);

  const initialRegion = useMemo(() => regionFor(routePoints), [routePoints]);

  useEffect(() => {
    if (!animateBike || routePoints.length < 2) {
      setBike(null);
      return;
    }
    const dense = densifyRoute(routePoints, 14);
    if (dense.length < 2) {
      return;
    }
    let i = 0;
    setBike(positionOnRoute(dense, 0));
    const tickMs = Math.max(
      28,
      Math.min(90, Math.round(20000 / dense.length)),
    );
    const id = setInterval(() => {
      i += 1;
      if (i >= dense.length) {
        i = 0;
      }
      setBike(positionOnRoute(dense, i));
    }, tickMs);
    return () => clearInterval(id);
  }, [animateBike, routePoints]);

  const fitFrame = (points: LatLng[]) => {
    const map = mapRef.current;
    if (!map || points.length === 0) {
      return;
    }
    if (points.length === 1) {
      map.animateToRegion(regionFor(points), 450);
      return;
    }
    map.fitToCoordinates(points, {
      edgePadding: {top: 88, right: 56, bottom: 190, left: 56},
      animated: true,
    });
  };

  // Overview of rider + destination once the map is ready and again when the
  // drop changes (store, then customer). Later GPS ticks must not refit.
  useEffect(() => {
    if (!mapReady || !mapRef.current) {
      return;
    }
    const frame: LatLng[] = [];
    if (riderPoint) {
      frame.push(riderPoint);
    }
    if (dest) {
      frame.push(dest);
    }
    if (frame.length === 0) {
      return;
    }
    const key = `${dest?.latitude ?? 'x'},${dest?.longitude ?? 'x'}|${
      riderPoint ? 'gps' : 'none'
    }`;
    if (fittedKey.current === key) {
      return;
    }
    fittedKey.current = key;
    followFrom.current = riderPoint;
    fitFrame(frame);
    // riderPoint identity changes every GPS tick; only the first fix should fit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapReady, dest?.latitude, dest?.longitude, riderPoint ? 1 : 0]);

  // After the rider actually moves, follow them at street zoom toward the pin.
  // animateCamera without an explicit zoom resets the map to the whole world.
  useEffect(() => {
    if (!mapReady || animateBike || !riderPoint || !followFrom.current) {
      return;
    }
    if (!movedFarEnough(followFrom.current, riderPoint, 40)) {
      return;
    }
    followFrom.current = riderPoint;
    const bearing =
      rider &&
      rider.speed != null &&
      rider.speed > 0.8 &&
      rider.heading != null
        ? rider.heading
        : dest
          ? headingBetween(riderPoint, dest)
          : 0;
    mapRef.current?.animateCamera(
      {center: riderPoint, zoom: 16, heading: bearing, pitch: 0},
      {duration: 700},
    );
  }, [
    mapReady,
    animateBike,
    riderPoint,
    rider,
    dest,
  ]);

  const wrapStyle: StyleProp<ViewStyle> = fill
    ? [styles.wrap, styles.fill, style]
    : [styles.wrap, {height: height ?? 340}, style];

  const placeholder = (
    <MapPlaceholder
      height={fill ? undefined : height ?? 340}
      accent={accent}
      direction={direction}
      style={fill ? styles.fill : style}>
      {children}
    </MapPlaceholder>
  );

  if (!dest && !riderPoint) {
    return placeholder;
  }

  const mapShell = (
    <View style={wrapStyle} collapsable={false} pointerEvents="box-none">
      <WebFallbackMap rider={riderPoint} destination={dest} />
      {children}
    </View>
  );

  // Android MapView with an empty GOOGLE_MAPS_API_KEY draws a blank grid and
  // hides the darkstore pin. OpenStreetMap still shows the location.
  if (Platform.OS === 'android' && !hasGoogleMapsKey()) {
    return mapShell;
  }

  const storeIsDest = direction === 'toStore';
  const riderHeading =
    rider && rider.speed != null && rider.speed > 0.8 && rider.heading != null
      ? rider.heading
      : riderPoint && dest
        ? headingBetween(riderPoint, dest)
        : 0;

  return (
    <MapErrorBoundary fallback={mapShell}>
      <View style={wrapStyle} collapsable={false} pointerEvents="box-none">
        <MapView
          key={
            dest
              ? `${dest.latitude.toFixed(5)},${dest.longitude.toFixed(5)}`
              : 'gps'
          }
          ref={mapRef}
          style={StyleSheet.absoluteFill}
          provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
          initialRegion={initialRegion}
          onMapReady={() => setMapReady(true)}
          showsUserLocation={false}
          showsMyLocationButton={false}
          showsCompass={false}
          toolbarEnabled={false}
          rotateEnabled
          pitchEnabled={false}
          followsUserLocation={false}
          moveOnMarkerPress={false}>
          {animateBike && bike ? (
            <Marker
              coordinate={bike.coord}
              title="Delivery bike"
              anchor={{x: 0.5, y: 0.5}}
              rotation={bike.heading}
              flat
              zIndex={10}
              tracksViewChanges={Platform.OS === 'android'}
              identifier="bike">
              <BikeMarkerView />
            </Marker>
          ) : riderPoint ? (
            <Marker
              coordinate={riderPoint}
              title="You"
              anchor={{x: 0.5, y: 0.5}}
              rotation={riderHeading - 90}
              flat
              zIndex={8}
              tracksViewChanges={Platform.OS === 'android'}
              identifier="rider">
              <BikeMarkerView />
            </Marker>
          ) : null}
          {dest ? (
            <Marker
              coordinate={dest}
              title={destinationLabel || (storeIsDest ? 'Store' : 'Customer')}
              pinColor={colors.dangerBright}
              identifier="destination"
            />
          ) : null}
          {routePoints.length >= 2 ? (
            <Polyline
              coordinates={routePoints}
              strokeColor={accent}
              strokeWidth={5}
            />
          ) : null}
        </MapView>
        {children}
      </View>
    </MapErrorBoundary>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'relative',
    backgroundColor: '#e6ede6',
    borderBottomWidth: 1,
    borderBottomColor: colors.neutralTile,
  },
  fill: {flex: 1, minHeight: 260},
});
