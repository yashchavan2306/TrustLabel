import { useCallback, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Camera, Keyboard } from 'lucide-react'
import { CameraBarcodeScanner } from '@/components/scanner/CameraBarcodeScanner'
import { ManualBarcodeForm } from '@/components/scanner/ManualBarcodeForm'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

export function ScannerPage() {
  const navigate = useNavigate()
  const manualSectionRef = useRef(null)

  const handleBarcodeDetected = useCallback(
    (barcode) => {
      navigate(`/product/${barcode}`)
    },
    [navigate],
  )

  const handleFocusManualEntry = useCallback(() => {
    const input = manualSectionRef.current?.querySelector('input')
    if (input) {
      input.focus()
      input.scrollIntoView?.({ behavior: 'smooth', block: 'center' })
    }
  }, [])

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Barcode Scanner</h1>
        <p className="text-sm text-muted-foreground">
          Scan a packaged food barcode with your camera (requires HTTPS or
          localhost) or enter the digits manually below.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Camera className="h-5 w-5" aria-hidden="true" />
            Camera Scanner
          </CardTitle>
          <CardDescription>
            Supports EAN-8, EAN-13, UPC-A, and UPC-E barcodes directly in your
            browser.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CameraBarcodeScanner
            onDetected={handleBarcodeDetected}
            onFallbackToManual={handleFocusManualEntry}
          />
        </CardContent>
      </Card>

      <Card ref={manualSectionRef}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Keyboard className="h-5 w-5" aria-hidden="true" />
            Manual Barcode Entry
          </CardTitle>
          <CardDescription>
            Prefer typing, or camera access is unavailable? Enter an 8, 12, 13,
            or 14-digit barcode to inspect its label details.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ManualBarcodeForm />
        </CardContent>
      </Card>
    </div>
  )
}
