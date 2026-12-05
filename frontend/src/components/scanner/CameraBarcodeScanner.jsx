import { useCallback, useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  Camera,
  CameraOff,
  Loader2,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { validateBarcodeClient } from '@/utils/barcode'
import {
  checkScannerCapabilities,
  classifyCameraError,
  createBarcodeDetector,
  stopMediaStream,
} from '@/utils/barcodeScanner'

const DETECTION_INTERVAL_MS = 200
const DUPLICATE_COOLDOWN_MS = 1500

const ENGINE_LABELS = {
  native: 'Native BarcodeDetector',
  'zxing-wasm': 'ZXing WebAssembly fallback',
}

function getFallbackTitle(reason) {
  switch (reason) {
    case 'permission_denied':
      return 'Camera permission denied'
    case 'no_camera':
      return 'No camera detected'
    case 'insecure_context':
      return 'HTTPS or localhost required'
    case 'unsupported':
      return 'Browser camera scanning unsupported'
    case 'camera_in_use':
      return 'Camera unavailable'
    default:
      return 'Camera scanner unavailable'
  }
}

export function CameraBarcodeScanner({
  onDetected,
  onFallbackToManual,
  autoStart = true,
}) {
  const initialCapability = checkScannerCapabilities()

  const [status, setStatus] = useState(() =>
    initialCapability.supported
      ? autoStart
        ? 'starting'
        : 'idle'
      : 'fallback',
  )
  const [fallbackInfo, setFallbackInfo] = useState(() =>
    initialCapability.supported
      ? null
      : {
          reason: initialCapability.reason,
          message: initialCapability.message,
        },
  )
  const [engine, setEngine] = useState(null)
  const [scanWarning, setScanWarning] = useState(null)
  const [sessionId, setSessionId] = useState(() =>
    initialCapability.supported && autoStart ? 1 : 0,
  )

  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const timeoutRef = useRef(null)
  const onDetectedRef = useRef(onDetected)
  const lastInvalidRef = useRef({ value: '', timestamp: 0 })
  const acceptedRef = useRef(false)

  useEffect(() => {
    onDetectedRef.current = onDetected
  }, [onDetected])

  const cleanupScanner = useCallback(() => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current)
      timeoutRef.current = null
    }
    if (streamRef.current) {
      stopMediaStream(streamRef.current)
      streamRef.current = null
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
  }, [])

  const stopCamera = useCallback(() => {
    cleanupScanner()
    setSessionId(0)
    setStatus('idle')
    setScanWarning(null)
  }, [cleanupScanner])

  const startCamera = useCallback(() => {
    const capability = checkScannerCapabilities()
    if (!capability.supported) {
      cleanupScanner()
      setFallbackInfo({
        reason: capability.reason,
        message: capability.message,
      })
      setStatus('fallback')
      return
    }

    acceptedRef.current = false
    lastInvalidRef.current = { value: '', timestamp: 0 }
    setFallbackInfo(null)
    setScanWarning(null)
    setStatus('starting')
    setSessionId((prev) => prev + 1)
  }, [cleanupScanner])

  useEffect(() => {
    if (sessionId === 0) {
      return undefined
    }

    let cancelled = false

    async function runScannerSession() {
      let stream = null

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'environment' },
          },
          audio: false,
        })

        if (cancelled) {
          stopMediaStream(stream)
          return
        }

        const { detector, engine: detectedEngine } =
          await createBarcodeDetector()

        if (cancelled) {
          stopMediaStream(stream)
          return
        }

        streamRef.current = stream
        setEngine(detectedEngine)

        if (videoRef.current) {
          videoRef.current.srcObject = stream
          if (typeof videoRef.current.play === 'function') {
            try {
              await videoRef.current.play()
            } catch {
              // Ignore autoplay rejections or environments without video playback.
            }
          }
        }

        if (cancelled) {
          cleanupScanner()
          return
        }

        setStatus('scanning')

        const pollDetection = async () => {
          if (cancelled || acceptedRef.current) {
            return
          }

          const videoEl = videoRef.current
          if (videoEl) {
            try {
              const barcodes = await detector.detect(videoEl)
              if (cancelled || acceptedRef.current) {
                return
              }

              if (Array.isArray(barcodes) && barcodes.length > 0) {
                const rawValue = String(barcodes[0]?.rawValue ?? '').trim()
                if (rawValue) {
                  const validation = validateBarcodeClient(rawValue)
                  const now = Date.now()

                  if (validation.valid) {
                    acceptedRef.current = true
                    cleanupScanner()
                    setSessionId(0)
                    setStatus('detected')
                    onDetectedRef.current?.(validation.barcode)
                    return
                  }

                  const isDuplicateInvalid =
                    lastInvalidRef.current.value === rawValue &&
                    now - lastInvalidRef.current.timestamp <
                      DUPLICATE_COOLDOWN_MS

                  if (!isDuplicateInvalid) {
                    lastInvalidRef.current = {
                      value: rawValue,
                      timestamp: now,
                    }
                    setScanWarning(
                      `Scanned "${rawValue}", which is not a supported retail barcode (${validation.error}). Hold steady or use manual entry below.`,
                    )
                  }
                }
              }
            } catch {
              // Ignore transient frame decoding errors while the stream warms up.
            }
          }

          if (!cancelled && !acceptedRef.current) {
            timeoutRef.current = window.setTimeout(
              pollDetection,
              DETECTION_INTERVAL_MS,
            )
          }
        }

        timeoutRef.current = window.setTimeout(
          pollDetection,
          DETECTION_INTERVAL_MS,
        )
      } catch (error) {
        if (stream) {
          stopMediaStream(stream)
        }
        if (cancelled) {
          return
        }
        cleanupScanner()
        setSessionId(0)
        setFallbackInfo(classifyCameraError(error))
        setStatus('fallback')
      }
    }

    runScannerSession()

    return () => {
      cancelled = true
      cleanupScanner()
    }
  }, [sessionId, cleanupScanner])

  const isRetryableFallback =
    fallbackInfo?.reason !== 'unsupported' &&
    fallbackInfo?.reason !== 'insecure_context'

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Badge variant={status === 'scanning' ? 'default' : 'secondary'}>
            {status === 'scanning'
              ? 'Camera Active'
              : status === 'starting'
                ? 'Starting Camera'
                : status === 'fallback'
                  ? 'Manual Entry Fallback'
                  : status === 'detected'
                    ? 'Barcode Detected'
                    : 'Camera Paused'}
          </Badge>
          {engine && (status === 'scanning' || status === 'detected') && (
            <span className="text-xs text-muted-foreground">
              {ENGINE_LABELS[engine] || engine}
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {(status === 'scanning' || status === 'starting') && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={stopCamera}
            >
              <CameraOff className="h-4 w-4" aria-hidden="true" />
              Stop Camera
            </Button>
          )}
          {(status === 'idle' || status === 'detected') && (
            <Button
              type="button"
              size="sm"
              className="min-h-11"
              onClick={startCamera}
            >
              <Camera className="h-4 w-4" aria-hidden="true" />
              {status === 'detected' ? 'Scan Another' : 'Start Camera Scan'}
            </Button>
          )}
        </div>
      </div>

      {status === 'fallback' && fallbackInfo ? (
        <div
          role="alert"
          aria-live="polite"
          className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100"
        >
          <div className="flex items-start gap-3">
            <ShieldAlert
              className="mt-0.5 h-5 w-5 shrink-0 text-amber-700 dark:text-amber-300"
              aria-hidden="true"
            />
            <div className="space-y-3">
              <div>
                <p className="font-semibold">
                  {getFallbackTitle(fallbackInfo.reason)}
                </p>
                <p className="mt-1 text-amber-900 dark:text-amber-200">
                  {fallbackInfo.message}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {isRetryableFallback && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="min-h-11 bg-background"
                    onClick={startCamera}
                  >
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                    Retry Camera
                  </Button>
                )}
                {typeof onFallbackToManual === 'function' && (
                  <Button
                    type="button"
                    size="sm"
                    className="min-h-11"
                    onClick={onFallbackToManual}
                  >
                    Focus Manual Entry
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="relative overflow-hidden rounded-lg border bg-muted/60">
          <div className="relative aspect-video w-full bg-black/90">
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              aria-label="Camera barcode scanner preview"
              className={`h-full w-full object-cover ${
                status === 'scanning' ? 'opacity-100' : 'opacity-25'
              }`}
            />

            {status === 'scanning' && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center p-6"
              >
                <div className="h-28 w-full max-w-xs rounded-lg border-2 border-primary/90 shadow-[0_0_0_9999px_rgba(0,0,0,0.3)]" />
              </div>
            )}

            {status === 'starting' && (
              <div
                aria-live="polite"
                className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-background/80 p-4 text-center"
              >
                <Loader2
                  className="h-6 w-6 animate-spin text-primary"
                  aria-hidden="true"
                />
                <p className="text-sm font-medium">
                  Requesting camera access...
                </p>
              </div>
            )}

            {status === 'idle' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-background/85 p-4 text-center">
                <Camera
                  className="h-7 w-7 text-muted-foreground"
                  aria-hidden="true"
                />
                <p className="text-sm font-medium">Camera preview paused</p>
                <p className="max-w-sm text-xs text-muted-foreground">
                  Start the camera to scan EAN-8, EAN-13, UPC-A, or UPC-E
                  barcodes on packaging.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      <div aria-live="polite" className="min-h-5">
        {scanWarning && (
          <p className="flex items-start gap-2 text-xs text-amber-700 dark:text-amber-300">
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0"
              aria-hidden="true"
            />
            <span>{scanWarning}</span>
          </p>
        )}
        {!scanWarning && status === 'scanning' && (
          <p className="text-xs text-muted-foreground">
            Point your camera at a packaged food barcode (EAN-8, EAN-13, UPC-A,
            or UPC-E). Frames are processed locally in your browser.
          </p>
        )}
      </div>
    </div>
  )
}
