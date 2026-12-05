export const RETAIL_BARCODE_FORMATS = ['ean_13', 'ean_8', 'upc_a', 'upc_e']

/**
 * Check whether the current browser context can access a camera stream.
 */
export function checkScannerCapabilities() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      supported: false,
      reason: 'unsupported',
      message:
        'Camera scanning is not available in this environment. Enter the barcode manually below.',
    }
  }

  if (window.isSecureContext === false) {
    return {
      supported: false,
      reason: 'insecure_context',
      message:
        'Camera access requires a secure HTTPS connection (or localhost). Enter the barcode manually below.',
    }
  }

  if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
    return {
      supported: false,
      reason: 'unsupported',
      message:
        'This browser does not support camera barcode scanning. Enter the barcode manually below.',
    }
  }

  return {
    supported: true,
    reason: null,
    message: '',
  }
}

/**
 * Create a BarcodeDetector instance, preferring the native browser API when
 * all retail barcode formats are supported and falling back to the ZXing-C++
 * WebAssembly ponyfill otherwise.
 */
export async function createBarcodeDetector() {
  if (
    typeof window !== 'undefined' &&
    typeof window.BarcodeDetector === 'function'
  ) {
    try {
      const supportedFormats =
        typeof window.BarcodeDetector.getSupportedFormats === 'function'
          ? await window.BarcodeDetector.getSupportedFormats()
          : RETAIL_BARCODE_FORMATS

      const formats = RETAIL_BARCODE_FORMATS.filter((format) =>
        supportedFormats.includes(format),
      )

      if (formats.length === RETAIL_BARCODE_FORMATS.length) {
        return {
          detector: new window.BarcodeDetector({ formats }),
          engine: 'native',
        }
      }
    } catch {
      // Fall through to the WASM ponyfill when native capability probing fails.
    }
  }

  const { BarcodeDetector: PonyfillBarcodeDetector } = await import(
    'barcode-detector/ponyfill'
  )

  return {
    detector: new PonyfillBarcodeDetector({ formats: RETAIL_BARCODE_FORMATS }),
    engine: 'zxing-wasm',
  }
}

/**
 * Map a getUserMedia / camera error to a user-facing fallback reason and message.
 */
export function classifyCameraError(error) {
  const name = error?.name || ''

  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return {
      reason: 'permission_denied',
      message:
        'Camera permission was denied. Allow camera access in your browser settings to scan, or enter the barcode manually below.',
    }
  }

  if (
    name === 'NotFoundError' ||
    name === 'DevicesNotFoundError' ||
    name === 'OverconstrainedError'
  ) {
    return {
      reason: 'no_camera',
      message:
        'No usable camera was found on this device. Enter the barcode manually below.',
    }
  }

  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return {
      reason: 'camera_in_use',
      message:
        'Your camera is currently busy or could not be opened. Close other apps using the camera or enter the barcode manually below.',
    }
  }

  if (name === 'SecurityError') {
    return {
      reason: 'insecure_context',
      message:
        'Camera access requires HTTPS or localhost. Enter the barcode manually below.',
    }
  }

  return {
    reason: 'camera_error',
    message:
      'Unable to start the camera scanner right now. Enter the barcode manually below.',
  }
}

/**
 * Stop all active MediaStream tracks cleanly.
 */
export function stopMediaStream(stream) {
  if (!stream || typeof stream.getTracks !== 'function') {
    return
  }

  for (const track of stream.getTracks()) {
    try {
      track.stop()
    } catch {
      // Ignore already-ended tracks.
    }
  }
}
