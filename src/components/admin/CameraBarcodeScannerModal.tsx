"use client";

import {
  Component,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Flashlight, X } from "lucide-react";

interface CameraDeviceOption {
  id: string;
  label: string;
}

class ScannerErrorBoundary extends Component<
  { children: ReactNode; onClose: () => void },
  { hasError: boolean }
> {
  constructor(props: { children: ReactNode; onClose: () => void }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md rounded-lg bg-white p-6 text-center shadow-2xl">
            <p className="font-mono text-xs font-bold text-[#E11D2E] uppercase">
              Camera Unavailable
            </p>
            <p className="mt-2 font-sans text-xs text-neutral-600">
              The camera scanner encountered an unexpected browser/hardware
              error. You can still scan with a USB scanner or search manually.
            </p>
            <button
              type="button"
              onClick={this.props.onClose}
              className="mt-4 rounded-md bg-[#0A0A0A] px-4 py-2 font-mono text-xs font-bold text-white uppercase"
            >
              Close
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function CameraBarcodeScannerInner({
  onDetected,
  onClose,
}: {
  onDetected: (code: string) => void;
  onClose: () => void;
}) {
  const [cameras, setCameras] = useState<CameraDeviceOption[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [flashHit, setFlashHit] = useState(false);

  const scannerRef = useRef<{
    stop: () => Promise<void>;
    clear: () => void;
    getRunningTrackCameraCapabilities?: () => {
      torchFeature?: () => {
        isSupported: () => boolean;
        apply: (on: boolean) => Promise<void>;
      };
    };
  } | null>(null);
  const lastScanRef = useRef<{ code: string; at: number }>({ code: "", at: 0 });
  const isMountedRef = useRef(true);

  const safeStopScanner = useCallback(async () => {
    const inst = scannerRef.current;
    scannerRef.current = null;
    if (!inst) return;
    try {
      await inst.stop();
    } catch {
      // Ignore if not running
    }
    try {
      inst.clear();
    } catch {
      // Ignore DOM cleanup errors
    }
  }, []);

  // Enumerate cameras cleanly on mount (avoiding OBS Virtual Camera by default)
  useEffect(() => {
    isMountedRef.current = true;
    void (async () => {
      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices?.getUserMedia
      ) {
        setError(
          "Camera access requires HTTPS (or localhost) and a supported browser."
        );
        return;
      }

      try {
        const { Html5Qrcode } = await import("html5-qrcode");
        const list = await Html5Qrcode.getCameras();
        if (!isMountedRef.current) return;

        if (!list || list.length === 0) {
          setError("No camera detected on this device.");
          return;
        }

        const mapped = list.map((d) => ({
          id: d.id,
          label: d.label || `Camera ${d.id.slice(0, 6)}`,
        }));
        setCameras(mapped);

        // Prefer rear/back camera and skip OBS Virtual Camera if alternatives exist
        const rear = mapped.find((c) =>
          /back|rear|environment/i.test(c.label)
        );
        const nonObs = mapped.find((c) => !/obs|virtual/i.test(c.label));
        setSelectedCameraId((rear ?? nonObs ?? mapped[0]).id);
      } catch {
        if (isMountedRef.current) {
          setError(
            "Camera permission denied or no camera available. Allow camera access in your browser settings."
          );
        }
      }
    })();

    return () => {
      isMountedRef.current = false;
      void safeStopScanner();
    };
  }, [safeStopScanner]);

  // Start / restart scanner whenever selectedCameraId changes
  useEffect(() => {
    if (!selectedCameraId) return;

    let cancelled = false;
    setError(null);
    setTorchSupported(false);
    setTorchOn(false);

    void (async () => {
      await safeStopScanner();
      if (cancelled || !isMountedRef.current) return;

      try {
        const { Html5Qrcode, Html5QrcodeSupportedFormats } = await import(
          "html5-qrcode"
        );
        if (cancelled || !isMountedRef.current) return;

        const scanner = new Html5Qrcode("dreevv-camera-reader", {
          verbose: false,
          formatsToSupport: [
            Html5QrcodeSupportedFormats.CODE_128,
            Html5QrcodeSupportedFormats.CODE_39,
            Html5QrcodeSupportedFormats.EAN_13,
            Html5QrcodeSupportedFormats.EAN_8,
            Html5QrcodeSupportedFormats.UPC_A,
            Html5QrcodeSupportedFormats.QR_CODE,
          ],
          experimentalFeatures: {
            useBarCodeDetectorIfSupported: true,
          },
        });
        scannerRef.current = scanner as unknown as typeof scannerRef.current;

        await scanner.start(
          {
            deviceId: { exact: selectedCameraId },
          },
          {
            fps: 15,
            disableFlip: false,
            qrbox: (viewfinderWidth: number) => ({
              width: Math.max(200, Math.floor(viewfinderWidth * 0.85)),
              height: 120,
            }),
            videoConstraints: {
              deviceId: { exact: selectedCameraId },
              width: { ideal: 1280 },
              height: { ideal: 720 },
            },
          },
          (decodedText: string) => {
            const now = Date.now();
            // 1.5s cooldown on identical code to prevent rapid duplicate adds
            if (
              lastScanRef.current.code === decodedText &&
              now - lastScanRef.current.at < 1500
            ) {
              return;
            }
            lastScanRef.current = { code: decodedText, at: now };
            setFlashHit(true);
            window.setTimeout(() => setFlashHit(false), 320);
            onDetected(decodedText);
          },
          () => {
            // Normal frame miss — ignore
          }
        );

        // Check Torch capability if supported
        try {
          const caps = (
            scanner as unknown as {
              getRunningTrackCameraCapabilities?: () => {
                torchFeature?: () => { isSupported: () => boolean };
              };
            }
          ).getRunningTrackCameraCapabilities?.();
          if (caps?.torchFeature?.().isSupported()) {
            setTorchSupported(true);
          }
        } catch {
          // Torch not available
        }
      } catch {
        if (!cancelled && isMountedRef.current) {
          setError(
            "Unable to start selected camera. Try choosing another lens in the dropdown above."
          );
        }
      }
    })();

    return () => {
      cancelled = true;
      void safeStopScanner();
    };
  }, [selectedCameraId, onDetected, safeStopScanner]);

  const toggleTorch = async () => {
    try {
      const next = !torchOn;
      const feature =
        scannerRef.current?.getRunningTrackCameraCapabilities?.().torchFeature?.();
      if (feature?.isSupported()) {
        await feature.apply(next);
        setTorchOn(next);
      }
    } catch {
      // Ignore torch error
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="1D Barcode Camera Scanner"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md overflow-hidden rounded-lg bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3">
          <span className="font-mono text-xs font-bold tracking-[0.12em] uppercase">
            1D Barcode Camera Scanner
          </span>
          <div className="flex items-center gap-1.5">
            {torchSupported && (
              <button
                type="button"
                onClick={toggleTorch}
                className={`flex h-8 w-8 items-center justify-center rounded-full border ${
                  torchOn
                    ? "border-[#E11D2E] bg-[#E11D2E] text-white"
                    : "border-neutral-300 text-neutral-700"
                }`}
                title="Toggle Flashlight"
                aria-label="Toggle Flashlight"
              >
                <Flashlight className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close camera scanner"
              className="flex h-8 w-8 items-center justify-center rounded-full text-neutral-600 hover:bg-neutral-100"
            >
              <X className="h-4 w-4" strokeWidth={2} />
            </button>
          </div>
        </div>

        <div className="space-y-3 p-4">
          {/* Camera Selector Dropdown (bypass OBS Virtual Camera / switch lens) */}
          {cameras.length > 0 && (
            <select
              value={selectedCameraId}
              onChange={(e) => setSelectedCameraId(e.target.value)}
              className="h-9 w-full rounded-md border border-neutral-300 bg-white px-2.5 font-mono text-xs"
            >
              {cameras.map((cam) => (
                <option key={cam.id} value={cam.id}>
                  {cam.label}
                </option>
              ))}
            </select>
          )}

          {error ? (
            <div className="rounded-md border border-[#E11D2E]/30 bg-[#FFF5F6] p-4 text-xs text-[#C8102E]">
              {error}
            </div>
          ) : (
            <div className="relative overflow-hidden rounded-md bg-black">
              <div
                id="dreevv-camera-reader"
                className="min-h-[260px] w-full"
              />
              {flashHit && (
                <div className="pointer-events-none absolute inset-0 border-4 border-emerald-400 bg-emerald-400/25" />
              )}
            </div>
          )}

          <p className="text-center font-sans text-xs text-neutral-500">
            Align the Code-128 barcode horizontally inside the wide guide box.
            (1.5s duplicate cooldown active)
          </p>
        </div>
      </div>
    </div>
  );
}

export function CameraBarcodeScannerModal({
  onDetected,
  onClose,
}: {
  onDetected: (code: string) => void;
  onClose: () => void;
}) {
  return (
    <ScannerErrorBoundary onClose={onClose}>
      <CameraBarcodeScannerInner onDetected={onDetected} onClose={onClose} />
    </ScannerErrorBoundary>
  );
}
