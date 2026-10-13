import React, {Component, useEffect, useMemo, useRef, useState} from 'react';
import {
  Platform,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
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
import {WebLiveMap} from './WebLiveMap';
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

/**
 * Live Google/Apple map with rider GPS + destination pin + driving route.
 * Falls back to a WebView Google Map, then the design SVG, if native maps
 * are not linked or coordinates are missing.
 */
export function LiveMap({
  height,
  fill = false,
  accent = colors.primaryText,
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

  const riderPoint: LatLng | null = fixedOrigin
    ? fixedOrigin
    : rider
      ? {latitude: rider.latitude, longitude: rider.longitude}
      : null;

  useEffect(() => {
    fittedKey.current = '';
    followFrom.current = null;
    lastRouteOrigin.current = null;
    setRoute(null);
  }, [dest?.latitude, dest?.longitude]);

  useEffect(() => {
    if (!riderPoint || !dest) {
      setRoute(null);
      onRouteInfo?.(null);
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
      onRouteInfo?.(next);
    })();
    return () => {
      cancelled = true;
    };
    // onRouteInfo is optional UI glue; omit from deps to avoid refetch loops.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [riderPoint?.latitude, riderPoint?.longitude, dest?.latitude, dest?.longitude]);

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
    riderPoint?.latitude,
    riderPoint?.longitude,
    rider?.heading,
    rider?.speed,
    dest?.latitude,
    dest?.longitude,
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

  const webFallback = (
    <View style={wrapStyle} pointerEvents="box-none">
      <WebLiveMap
        origin={riderPoint}
        destination={dest}
        accent={accent}
        animateBike={animateBike}
        style={StyleSheet.absoluteFill}>
        {children}
      </WebLiveMap>
    </View>
  );

  if (!dest && !riderPoint) {
    return placeholder;
  }

  const storeIsDest = direction === 'toStore';
  const riderHeading =
    rider && rider.speed != null && rider.speed > 0.8 && rider.heading != null
      ? rider.heading
      : riderPoint && dest
        ? headingBetween(riderPoint, dest)
        : 0;

  return (
    <MapErrorBoundary fallback={webFallback}>
      <View style={wrapStyle} collapsable={false} pointerEvents="box-none">
        <MapView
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
  fill: {flex: 1},
});
