import {Alert, Linking, PermissionsAndroid, Platform} from 'react-native';
import {brandConfig} from '../../brands';
import {
  launchCamera,
  launchImageLibrary,
  type Asset,
  type ImageLibraryOptions,
  type PhotoQuality,
} from 'react-native-image-picker';

const PICKER_OPTS: ImageLibraryOptions = {
  mediaType: 'photo',
  selectionLimit: 1,
  quality: 0.8 as PhotoQuality,
  maxWidth: 2000,
  maxHeight: 2000,
  includeBase64: false,
  includeExtra: true,
};

const MAX_BYTES = 10 * 1024 * 1024;

const ALLOWED_MIME = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
]);

const ALLOWED_EXT = new Set([
  'jpg',
  'jpeg',
  'png',
  'webp',
  'heic',
  'heif',
]);

export type PickedDocumentImage = {
  uri: string;
  fileName?: string;
  mimeType?: string;
};

function extOf(name?: string): string {
  return (name || '').split('.').pop()?.toLowerCase() || '';
}

function mimeFromName(name?: string, fallback = 'image/jpeg'): string {
  const ext = extOf(name);
  if (ext === 'png') {
    return 'image/png';
  }
  if (ext === 'webp') {
    return 'image/webp';
  }
  if (ext === 'heic' || ext === 'heif') {
    return 'image/heic';
  }
  if (ext === 'jpg' || ext === 'jpeg') {
    return 'image/jpeg';
  }
  return fallback;
}

function normalizeUri(uri: string): string {
  if (Platform.OS === 'android' && uri.startsWith('/')) {
    return `file://${uri}`;
  }
  return uri;
}

function validateAsset(
  asset?: Asset | null,
  fromCamera = false,
): PickedDocumentImage | null {
  if (!asset?.uri) {
    return null;
  }
  const uri = normalizeUri(asset.uri);
  const fileName = asset.fileName || (fromCamera ? 'delivery.jpg' : undefined);
  const mime = (asset.type || mimeFromName(fileName || uri)).toLowerCase();
  const ext = extOf(fileName || uri);
  const mimeOk = ALLOWED_MIME.has(mime);
  const extOk = ALLOWED_EXT.has(ext);
  if (!mimeOk && !extOk && !fromCamera) {
    Alert.alert(
      'Unsupported file',
      'Please upload a JPG, JPEG, PNG, WEBP, or HEIC image.',
    );
    return null;
  }
  if (typeof asset.fileSize === 'number' && asset.fileSize > MAX_BYTES) {
    Alert.alert('File too large', 'Please use an image smaller than 10 MB.');
    return null;
  }
  return {
    uri,
    fileName: fileName || 'delivery.jpg',
    mimeType: mimeOk ? mime : 'image/jpeg',
  };
}

export function openAppSettings(): void {
  void Linking.openSettings();
}

/** Android only opens the camera when CAMERA is both declared and granted. */
export async function ensureCameraPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') {
    return true;
  }
  const already = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.CAMERA);
  if (already) {
    return true;
  }
  const result = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA, {
    title: 'Camera access',
    message: 'Allow the camera so you can photograph the delivered package.',
    buttonPositive: 'Allow',
    buttonNegative: 'Not now',
  });
  if (result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
    Alert.alert(
      'Camera access is off',
      `Turn on camera access for ${brandConfig.name} in Settings, then take the delivery photo.`,
      [
        {text: 'Not now', style: 'cancel'},
        {text: 'Open Settings', onPress: openAppSettings},
      ],
    );
  }
  return result === PermissionsAndroid.RESULTS.GRANTED;
}

/** Opens the camera directly. Used for proof of delivery, where a chooser dialog blocks the camera on Android. */
export async function captureCameraPhoto(): Promise<PickedDocumentImage | null> {
  const allowed = await ensureCameraPermission();
  if (!allowed) {
    Alert.alert(
      'Permission needed',
      'Allow camera access in Settings to photograph the delivery.',
    );
    return null;
  }
  return fromCamera();
}

async function fromCamera(): Promise<PickedDocumentImage | null> {
  const allowed = await ensureCameraPermission();
  if (!allowed) {
    return null;
  }
  const result = await launchCamera({
    mediaType: 'photo',
    cameraType: 'back',
    saveToPhotos: false,
    quality: 0.8 as PhotoQuality,
    maxWidth: 1600,
    maxHeight: 1600,
    includeBase64: false,
  });
  if (result.didCancel) {
    return null;
  }
  if (result.errorCode) {
    if (result.errorCode === 'permission' || /permission/i.test(result.errorMessage || '')) {
      Alert.alert(
        'Camera access is off',
        `Allow camera access for ${brandConfig.name}, then take the delivery photo.`,
        [
          {text: 'Not now', style: 'cancel'},
          {text: 'Open Settings', onPress: openAppSettings},
        ],
      );
    } else if (result.errorMessage) {
      Alert.alert('Camera', result.errorMessage);
    }
    return null;
  }
  return validateAsset(result.assets?.[0], true);
}

async function fromGallery(): Promise<PickedDocumentImage | null> {
  const result = await launchImageLibrary(PICKER_OPTS);
  if (result.didCancel || result.errorCode) {
    if (result.errorCode === 'permission') {
      Alert.alert(
        'Permission needed',
        'Allow photo library access in Settings to upload documents.',
      );
    } else if (result.errorMessage) {
      Alert.alert('Gallery', result.errorMessage);
    }
    return null;
  }
  return validateAsset(result.assets?.[0]);
}

/** Shows Camera / Gallery chooser and returns the selected image, or null if cancelled. */
export function pickDocumentImage(
  title = 'Upload document',
): Promise<PickedDocumentImage | null> {
  return new Promise(resolve => {
    const buttons = [
      {
        text: 'Take photo',
        onPress: () => {
          void fromCamera().then(resolve);
        },
      },
      {
        text: 'Choose from gallery',
        onPress: () => {
          void fromGallery().then(resolve);
        },
      },
      {
        text: 'Cancel',
        style: 'cancel' as const,
        onPress: () => resolve(null),
      },
    ];

    Alert.alert(
      title,
      Platform.OS === 'ios'
        ? 'JPG, PNG, WEBP, or HEIC · max 10 MB'
        : 'JPG, PNG, WEBP, or HEIC · max 10 MB',
      buttons,
    );
  });
}
