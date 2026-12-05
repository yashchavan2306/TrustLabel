import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useParams } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CameraBarcodeScanner } from '@/components/scanner/CameraBarcodeScanner'
import { ScannerPage } from '@/pages/ScannerPage'

const ponyfillDetectMock = vi.fn()

vi.mock('barcode-detector/ponyfill', () => ({
  BarcodeDetector: class MockPonyfillBarcodeDetector {
    detect(source) {
      return ponyfillDetectMock(source)
    }
  },
}))

function ProductRouteSpy() {
  const { barcode } = useParams()
  return <div data-testid="product-route">Product route: {barcode}</div>
}

function renderScannerRoute() {
  return render(
    <MemoryRouter initialEntries={['/scanner']}>
      <Routes>
        <Route path="/scanner" element={<ScannerPage />} />
        <Route path="/product/:barcode" element={<ProductRouteSpy />} />
      </Routes>
    </MemoryRouter>,
  )
}

function createDomError(name, message = name) {
  const error = new Error(message)
  error.name = name
  return error
}

describe('CameraBarcodeScanner and ScannerPage', () => {
  const originalMediaDevices = navigator.mediaDevices
  const originalBarcodeDetector = window.BarcodeDetector
  const originalIsSecureContext = window.isSecureContext
  const originalPlay = HTMLMediaElement.prototype.play

  beforeEach(() => {
    vi.restoreAllMocks()
    ponyfillDetectMock.mockReset()
    Object.defineProperty(window, 'isSecureContext', {
      configurable: true,
      writable: true,
      value: true,
    })
    HTMLMediaElement.prototype.play = vi.fn().mockResolvedValue(undefined)
  })

  afterEach(() => {
    vi.useRealTimers()
    HTMLMediaElement.prototype.play = originalPlay
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      writable: true,
      value: originalMediaDevices,
    })
    Object.defineProperty(window, 'BarcodeDetector', {
      configurable: true,
      writable: true,
      value: originalBarcodeDetector,
    })
    Object.defineProperty(window, 'isSecureContext', {
      configurable: true,
      writable: true,
      value: originalIsSecureContext,
    })
  })

  it('shows permission denied fallback and allows manual barcode entry', async () => {
    const user = userEvent.setup()
    const getUserMedia = vi
      .fn()
      .mockRejectedValue(createDomError('NotAllowedError', 'Permission denied'))

    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      writable: true,
      value: { getUserMedia },
    })

    renderScannerRoute()

    expect(
      await screen.findByText('Camera permission denied'),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/Camera permission was denied/i),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /Retry Camera/i }),
    ).toBeInTheDocument()

    const input = screen.getByLabelText(/Enter product barcode/i)
    await user.type(input, '3017620422003')
    await user.click(screen.getByRole('button', { name: /Look up product/i }))

    expect(await screen.findByTestId('product-route')).toHaveTextContent(
      'Product route: 3017620422003',
    )
  })

  it('shows unsupported browser fallback when mediaDevices is unavailable', async () => {
    const user = userEvent.setup()
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      writable: true,
      value: undefined,
    })

    renderScannerRoute()

    expect(
      screen.getByText('Browser camera scanning unsupported'),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/does not support camera barcode scanning/i),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /Retry Camera/i }),
    ).not.toBeInTheDocument()

    const input = screen.getByLabelText(/Enter product barcode/i)
    await user.type(input, '3017620422003')
    await user.click(screen.getByRole('button', { name: /Look up product/i }))

    expect(await screen.findByTestId('product-route')).toHaveTextContent(
      'Product route: 3017620422003',
    )
  })

  it('shows no camera fallback when no video device is found', async () => {
    const getUserMedia = vi
      .fn()
      .mockRejectedValue(
        createDomError('NotFoundError', 'Requested device not found'),
      )

    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      writable: true,
      value: { getUserMedia },
    })

    renderScannerRoute()

    expect(await screen.findByText('No camera detected')).toBeInTheDocument()
    expect(screen.getByText(/No usable camera was found/i)).toBeInTheDocument()
  })

  it('validates barcodes, ignores duplicates, stops stream, and navigates on a successful scan', async () => {
    const stopTrack = vi.fn()
    const stream = {
      getTracks: () => [{ stop: stopTrack }],
    }
    const getUserMedia = vi.fn().mockResolvedValue(stream)

    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      writable: true,
      value: { getUserMedia },
    })

    const detectMock = vi
      .fn()
      .mockResolvedValueOnce([{ rawValue: '123' }])
      .mockResolvedValue([{ rawValue: '3017620422003' }])

    class MockBarcodeDetector {
      static async getSupportedFormats() {
        return ['ean_13', 'ean_8', 'upc_a', 'upc_e']
      }
      detect = detectMock
    }

    Object.defineProperty(window, 'BarcodeDetector', {
      configurable: true,
      writable: true,
      value: MockBarcodeDetector,
    })

    renderScannerRoute()

    expect(await screen.findByText('Camera Active')).toBeInTheDocument()
    expect(await screen.findByText(/Scanned "123"/i)).toBeInTheDocument()

    await waitFor(
      () => {
        expect(screen.getByTestId('product-route')).toHaveTextContent(
          'Product route: 3017620422003',
        )
      },
      { timeout: 2000 },
    )

    expect(detectMock).toHaveBeenCalledTimes(2)
    expect(stopTrack).toHaveBeenCalled()
  })

  it('falls back to barcode-detector ponyfill when native BarcodeDetector is missing', async () => {
    const stopTrack = vi.fn()
    const stream = {
      getTracks: () => [{ stop: stopTrack }],
    }
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      writable: true,
      value: { getUserMedia: vi.fn().mockResolvedValue(stream) },
    })
    Object.defineProperty(window, 'BarcodeDetector', {
      configurable: true,
      writable: true,
      value: undefined,
    })

    ponyfillDetectMock.mockResolvedValue([{ rawValue: '3017620422003' }])

    const onDetected = vi.fn()
    render(<CameraBarcodeScanner onDetected={onDetected} />)

    expect(
      await screen.findByText('ZXing WebAssembly fallback'),
    ).toBeInTheDocument()

    await waitFor(
      () => {
        expect(onDetected).toHaveBeenCalledTimes(1)
        expect(onDetected).toHaveBeenCalledWith('3017620422003')
      },
      { timeout: 2000 },
    )
    expect(stopTrack).toHaveBeenCalled()
  })

  it('stops active camera tracks when unmounted mid-scan', async () => {
    const stopTrack = vi.fn()
    const stream = {
      getTracks: () => [{ stop: stopTrack }],
    }
    const getUserMedia = vi.fn().mockResolvedValue(stream)

    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      writable: true,
      value: { getUserMedia },
    })

    class MockBarcodeDetector {
      static async getSupportedFormats() {
        return ['ean_13', 'ean_8', 'upc_a', 'upc_e']
      }
      detect = vi.fn().mockResolvedValue([])
    }

    Object.defineProperty(window, 'BarcodeDetector', {
      configurable: true,
      writable: true,
      value: MockBarcodeDetector,
    })

    const onDetected = vi.fn()
    const { unmount } = render(<CameraBarcodeScanner onDetected={onDetected} />)

    expect(await screen.findByText('Camera Active')).toBeInTheDocument()

    await act(async () => {
      unmount()
    })

    expect(stopTrack).toHaveBeenCalledTimes(1)
    expect(onDetected).not.toHaveBeenCalled()
  })
})
