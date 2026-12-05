import { ManualBarcodeForm } from '@/components/scanner/ManualBarcodeForm'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

export function ScannerPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Look Up Product by Barcode</CardTitle>
          <CardDescription>
            Enter a retail barcode manually below. Camera scanning will be added in the next task.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ManualBarcodeForm />
        </CardContent>
      </Card>
    </div>
  )
}
