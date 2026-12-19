import {Alert, Linking, PermissionsAndroid, Platform} from 'react-native';
import {
  launchCamera,
  launchImageLibrary,
  type Asset,
  type CameraType,
  type ImageLibraryOptions,
  type PhotoQuality,
} from 'react-native-image-picker';
import {getToken} from '../api/client';
import {isReviewDemoToken} from '../../demo/reviewDemo';

const PICKER_OPTS: ImageLibraryOptions = {
  mediaType: 'photo',
  selectionLimit: 1,
  quality: 0.8 as PhotoQuality,
  maxWidth: 2000,
  maxHeight: 2000,
  includeBase64: false,
  // Must be undefined, not false: the iOS library only checks that the key is
  // present, and then asks for full photo library access we do not need.
  includeExtra: undefined,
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

/** Production-safe camera diagnostics (no photo bytes / URIs / PII). */
function cameraLog(event: string, detail?: Record<string, string | boolean | number | undefined>) {
  const parts = Object.entries(detail || {})
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => `${k}=${String(v)}`)
    .join(' ');
  console.warn(`[Camera] ${event}${parts ? ` ${parts}` : ''}`);
}

/**
 * Android Alert / permission dialogs leave the Activity mid-transition.
 * launchCamera during that window fails silently or returns "Activity error"
 * more often in release builds than in debug.
 * Use setTimeout only — InteractionManager was removed in newer RN versions.
 */
function waitForUiSettle(ms = 280): Promise<void> {
  return new Promise(resolve => {
    setTimeout(resolve, ms);
  });
}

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
  fromCameraCapture = false,
): PickedDocumentImage | null {
  if (!asset?.uri) {
    return null;
  }
  const uri = normalizeUri(asset.uri);
  const fileName = asset.fileName || (fromCameraCapture ? 'delivery.jpg' : undefined);
  const mime = (asset.type || mimeFromName(fileName || uri)).toLowerCase();
  const ext = extOf(fileName || uri);
  const mimeOk = ALLOWED_MIME.has(mime);
  const extOk = ALLOWED_EXT.has(ext);
  if (!mimeOk && !extOk && !fromCameraCapture) {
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

function isCameraPermissionError(errorCode?: string, errorMessage?: string): boolean {
  return (
    errorCode === 'permission' ||
    /permission\.CAMERA|camera permission|obtain the same/i.test(errorMessage || '')
  );
}

function isTransientActivityError(errorCode?: string, errorMessage?: string): boolean {
  return /activity error|current activity|null activity/i.test(
    `${errorCode || ''} ${errorMessage || ''}`,
  );
}

/**
 * Android only opens the camera when CAMERA is both declared and granted.
 * react-native-image-picker blocks launchCamera otherwise (release APKs hit this).
 */
export async function ensureCameraPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') {
    return true;
  }
  try {
    const permission = PermissionsAndroid.PERMISSIONS.CAMERA;
    const already = await PermissionsAndroid.check(permission);
    cameraLog('permission_check', {granted: already});
    if (already) {
      return true;
    }

    const result = await PermissionsAndroid.request(permission, {
      title: 'Camera access',
      message: 'Allow the camera so you can photograph documents and deliveries.',
      buttonPositive: 'Allow',
      buttonNegative: 'Not now',
    });
    cameraLog('permission_request', {result});

    if (result === PermissionsAndroid.RESULTS.GRANTED) {
      // Native ActivityCompat visibility lags the JS promise on some OEMs.
      await waitForUiSettle(200);
      return true;
    }

    if (result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
      Alert.alert(
        'Camera access is off',
        'Turn on camera access for Selorg in Settings, then take the photo.',
        [
          {text: 'Not now', style: 'cancel'},
          {text: 'Open Settings', onPress: openAppSettings},
        ],
      );
    }
    return false;
  } catch (err) {
    cameraLog('permission_error', {
      message: err instanceof Error ? err.message : 'unknown',
    });
    return false;
  }
}

/** Opens the camera directly. Used for proof of delivery, where a chooser dialog blocks the camera on Android. */
export async function captureCameraPhoto(
  cameraType: CameraType = 'back',
): Promise<PickedDocumentImage | null> {
  // fromCamera owns permission + settle timing; keep a single launch path.
  return fromCamera(cameraType);
}

/** Face / selfie capture — prefers the front camera. */
export function captureFacePhoto(): Promise<PickedDocumentImage | null> {
  return fromCamera('front');
}

async function launchCameraSafe(cameraType: CameraType) {
  const opts = {
    mediaType: 'photo' as const,
    cameraType,
    saveToPhotos: false,
    quality: 0.8 as PhotoQuality,
    maxWidth: 1600,
    maxHeight: 1600,
    includeBase64: false,
  };

  cameraLog('launch', {cameraType, platform: Platform.OS});
  let result = await launchCamera(opts);

  // First attempt after permission / Alert dismiss can miss currentActivity.
  if (
    !result.didCancel &&
    result.errorCode &&
    isTransientActivityError(result.errorCode, result.errorMessage)
  ) {
    cameraLog('launch_retry', {reason: result.errorMessage || result.errorCode});
    await waitForUiSettle(350);
    result = await launchCamera(opts);
  }

  return result;
}

async function fromCamera(cameraType: CameraType = 'back'): Promise<PickedDocumentImage | null> {
  try {
    await waitForUiSettle();
    const allowed = await ensureCameraPermission();
    if (!allowed) {
      cameraLog('launch_blocked', {reason: 'permission_denied'});
      return null;
    }

    const result = await launchCameraSafe(cameraType);
    if (result.didCancel) {
      cameraLog('cancelled');
      return null;
    }
    if (result.errorCode) {
      cameraLog('launch_error', {
        code: result.errorCode,
        message: result.errorMessage,
      });
      if (result.errorCode === 'camera_unavailable') {
        // No camera hardware (the iOS simulator). Debug builds and the review
        // demo may use the library instead; real riders may not, because proof
        // of delivery has to be photographed at the door.
        if (__DEV__ || isReviewDemoToken(getToken())) {
          return await fromGallery();
        }
        Alert.alert('Camera not available', 'This device has no camera available.');
      } else if (isCameraPermissionError(result.errorCode, result.errorMessage)) {
        Alert.alert(
          'Camera access is off',
          'Allow camera access for Selorg, then take the photo.',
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

    const picked = validateAsset(result.assets?.[0], true);
    cameraLog('capture_ok', {hasAsset: !!picked});
    return picked;
  } catch (err) {
    cameraLog('launch_exception', {
      message: err instanceof Error ? err.message : 'unknown',
    });
    Alert.alert('Camera', 'Could not open the camera. Please try again.');
    return null;
  }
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
          // Defer past Alert dismiss so permission + camera intents can attach.
          void (async () => {
            await waitForUiSettle();
            resolve(await fromCamera('back'));
          })();
        },
      },
      {
        text: 'Choose from gallery',
        onPress: () => {
          void (async () => {
            await waitForUiSettle();
            resolve(await fromGallery());
          })();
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
      'JPG, PNG, WEBP, or HEIC · max 10 MB',
      buttons,
    );
  });
}
