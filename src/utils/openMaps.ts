import {Linking, Platform} from 'react-native';

export interface MapTarget {
  latitude: number;
  longitude: number;
  label?: string;
}

/**
 * Opens turn-by-turn navigation in Google Maps (preferred) with Apple Maps
 * as the fallback on iOS. Passes the destination as a lat/lng pin.
 */
export async function openMapsNavigation(target: MapTarget): Promise<void> {
  const {latitude, longitude, label} = target;
  const encodedLabel = label ? encodeURIComponent(label) : 'Destination';

  const googleUrl =
    Platform.OS === 'ios'
      ? `comgooglemaps://?daddr=${latitude},${longitude}&directionsmode=driving`
      : `google.navigation:q=${latitude},${longitude}`;

  const appleUrl = `maps://?daddr=${latitude},${longitude}&dirflg=d`;

  const fallbackUrl = `https://maps.google.com/maps?daddr=${latitude},${longitude}&q=${encodedLabel}`;

  if (Platform.OS === 'android') {
    try {
      await Linking.openURL(googleUrl);
      return;
    } catch {
      // Google Maps not installed — open in browser
      await Linking.openURL(fallbackUrl);
    }
    return;
  }

  // iOS: try Google Maps first, fall back to Apple Maps
  const canGoogle = await Linking.canOpenURL('comgooglemaps://').catch(() => false);
  if (canGoogle) {
    await Linking.openURL(googleUrl);
  } else {
    await Linking.openURL(appleUrl);
  }
}
