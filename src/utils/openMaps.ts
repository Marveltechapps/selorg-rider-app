import {Linking, Platform} from 'react-native';

export interface MapTarget {
  latitude: number;
  longitude: number;
  label?: string;
}

async function tryOpen(url: string): Promise<boolean> {
  try {
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
}

/**
 * Opens turn-by-turn navigation in Google Maps, then the platform maps app,
 * then the Google Maps website. Android 11+ needs the schemes declared in
 * the manifest or every custom-scheme open fails silently.
 */
export async function openMapsNavigation(target: MapTarget): Promise<void> {
  const {latitude, longitude, label} = target;
  const dest = `${latitude},${longitude}`;
  const encodedLabel = encodeURIComponent(label || 'Destination');
  const web = `https://www.google.com/maps/dir/?api=1&destination=${dest}&travelmode=driving&dir_action=navigate`;

  const candidates =
    Platform.OS === 'android'
      ? [
          `google.navigation:q=${dest}&mode=d`,
          `geo:${dest}?q=${dest}(${encodedLabel})`,
          web,
        ]
      : [
          `comgooglemaps://?daddr=${dest}&directionsmode=driving`,
          `maps://?daddr=${dest}&dirflg=d`,
          web,
        ];

  for (const url of candidates) {
    if (await tryOpen(url)) {
      return;
    }
  }
}
