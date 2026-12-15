import { useId, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { MOCK_BARCODE_DEMOS } from '@/mocks/productFixtures'
import { isUsingProductMocks } from '@/services/productService'
import { validateBarcodeClient } from '@/utils/barcode'

/**
 * Accessible manual barcode entry form with client-side GS1 validation.
 * Navigates to /product/:barcode when valid.
 */
export function ManualBarcodeForm({ initialValue = '' }) {
  const inputId = useId()
  const errorId = useId()
  const navigate = useNavigate()
  const [value, setValue] = useState(initialValue)
  const [validationError, setValidationError] = useState(null)

  const handleSubmit = (event) => {
    event.preventDefault()
    const result = validateBarcodeClient(value)
    if (!result.valid) {
      setValidationError(result.error)
      return
    }
    setValidationError(null)
    navigate(`/product/${result.barcode}`)
  }

  return (
    <div className="space-y-3">
      <form onSubmit={handleSubmit} noValidate className="space-y-2">
        <label htmlFor={inputId} className="block text-sm font-medium text-foreground">
          Enter product barcode (EAN-8, UPC-A, EAN-13, or GTIN-14)
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            id={inputId}
            type="text"
            inputMode="numeric"
            value={value}
            onChange={(e) => {
              setValue(e.target.value)
              if (validationError) setValidationError(null)
            }}
            placeholder="e.g. 8901234567890"
            aria-invalid={Boolean(validationError)}
            aria-describedby={validationError ? errorId : undefined}
            className="min-h-[44px] flex-1 rounded-md border border-input bg-background px-3 py-2 text-base text-foreground shadow-xs placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          />
          <Button type="submit" size="lg" className="min-h-[44px] sm:w-auto">
            <Search className="h-4 w-4" aria-hidden="true" />
            Look up product
          </Button>
        </div>
        {validationError && (
          <p id={errorId} role="alert" className="text-sm font-medium text-red-700">
            {validationError}
          </p>
        )}
      </form>

      {isUsingProductMocks() ? (
        <div className="rounded-lg border border-border bg-muted/40 p-3">
          <p className="text-xs font-medium text-muted-foreground">
            Mock mode active (`VITE_USE_MOCKS=true`) — try a sample state:
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {MOCK_BARCODE_DEMOS.map((demo) => (
              <button
                key={demo.barcode}
                type="button"
                onClick={() => {
                  setValue(demo.barcode)
                  setValidationError(null)
                  navigate(`/product/${demo.barcode}`)
                }}
                className="min-h-[44px] rounded-md border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <span className="font-mono">{demo.barcode}</span> · {demo.label}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="rounded-lg border border-border bg-muted/40 p-3">
          <p className="text-xs font-medium text-muted-foreground">
            Live backend mode — try a real Open Food Facts barcode:
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {[
              { barcode: '3017620422003', label: 'Nutella (live OFF)' },
              { barcode: '036000291452', label: 'Partial nutrition (live)' },
              { barcode: '8901234567814', label: 'Not found (404)' },
            ].map((demo) => (
              <button
                key={demo.barcode}
                type="button"
                onClick={() => {
                  setValue(demo.barcode)
                  setValidationError(null)
                  navigate(`/product/${demo.barcode}`)
                }}
                className="min-h-[44px] rounded-md border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <span className="font-mono">{demo.barcode}</span> · {demo.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
