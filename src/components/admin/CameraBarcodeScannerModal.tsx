"use client";

import {
  Component,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Flashlight, RefreshCw, X } from "lucide-react";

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
              The camera scanner encountered a hardware error. You can still
              scan with a USB scanner or tap products directly.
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

function releaseAllVideoStreams(containerId: string) {
  try {
    const container = document.getElementById(containerId);
    if (!container) return;
    const videos = container.querySelectorAll("video");
    videos.forEach((video) => {
      const stream = video.srcObject as MediaStream | null;
      if (stream) {
        stream.getTracks().forEach((track) => {
          try {
            track.stop();
          } catch {
            // Ignore
          }
        });
      }
      video.srcObject = null;
    });
  } catch {
    // Ignore DOM cleanup errors
  }
}

function classifyCameraError(err: unknown): string {
  const name =
    err && typeof err === "object" && "name" in err
      ? String((err as { name: unknown }).name)
      : "";
  const msg =
    err && typeof err === "object" && "message" in err
      ? String((err as { message: unknown }).message)
      : String(err ?? "");

  if (name === "NotAllowedError" || /permission|denied/i.test(msg)) {
    return "Camera permission was denied. Tap the lock icon in your browser address bar, allow Camera access, then tap Retry Camera.";
  }
  if (name === "NotReadableError" || /in use|busy|readable/i.test(msg)) {
    return "Camera is temporarily busy (held by another app or previous tab). Close other camera apps and tap Retry Camera.";
  }
  if (name === "NotFoundError" || /no camera|not found/i.test(msg)) {
    return "No camera was found on this device. You can use a USB scanner or pair a phone scanner instead.";
  }
  return "Could not start the selected camera. Try switching lenses above or tap Retry Camera.";
}

function CameraBarcodeScannerInner({
  onDetected,
  onClose,
  readerId = "dreevv-camera-reader",
  inline = false,
}: {
  onDetected: (code: string) => void;
  onClose?: () => void;
  readerId?: string;
  inline?: boolean;
}) {
  const [cameras, setCameras] = useState<CameraDeviceOption[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string>("");
  const [retryCounter, setRetryCounter] = useState(0);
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
    if (inst) {
      try {
        await inst.stop();
      } catch {
        // Ignore if already stopped
      }
      try {
        inst.clear();
      } catch {
        // Ignore DOM clear errors
      }
    }
    releaseAllVideoStreams(readerId);
  }, [readerId]);

  // Stop hardware stream cleanly when tab goes to background (Android Chrome fix)
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) {
        void safeStopScanner();
      } else if (isMountedRef.current && selectedCameraId) {
        setRetryCounter((c) => c + 1);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [safeStopScanner, selectedCameraId]);

  // Enumerate cameras on mount/retry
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
          setError(classifyCameraError({ name: "NotFoundError" }));
          return;
        }

        const mapped = list.map((d) => ({
          id: d.id,
          label: d.label || `Camera ${d.id.slice(0, 6)}`,
        }));
        setCameras(mapped);

        if (!selectedCameraId) {
          const rear = mapped.find((c) =>
            /back|rear|environment/i.test(c.label)
          );
          const nonObs = mapped.find((c) => !/obs|virtual/i.test(c.label));
          setSelectedCameraId((rear ?? nonObs ?? mapped[0]).id);
        }
      } catch (err) {
        if (isMountedRef.current) {
          setError(classifyCameraError(err));
        }
      }
    })();

    return () => {
      isMountedRef.current = false;
      void safeStopScanner();
    };
  }, [safeStopScanner, selectedCameraId, retryCounter]);

  // Start scanner with 250ms hardware release delay (prevents Android Chrome reopen lock)
  useEffect(() => {
    if (!selectedCameraId) return;

    let cancelled = false;
    setError(null);
    setTorchSupported(false);
    setTorchOn(false);

    const timer = window.setTimeout(() => {
      void (async () => {
        await safeStopScanner();
        if (cancelled || !isMountedRef.current) return;

        try {
          const { Html5Qrcode, Html5QrcodeSupportedFormats } = await import(
            "html5-qrcode"
          );
          if (cancelled || !isMountedRef.current) return;

          const scanner = new Html5Qrcode(readerId, {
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
            { deviceId: { exact: selectedCameraId } },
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
            () => {}
          );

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
            // Torch not supported
          }
        } catch (err) {
          if (!cancelled && isMountedRef.current) {
            setError(classifyCameraError(err));
          }
        }
      })();
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      void safeStopScanner();
    };
  }, [selectedCameraId, retryCounter, onDetected, safeStopScanner, readerId]);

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
      // Ignore
    }
  };

  const content = (
    <div className="space-y-3">
      {cameras.length > 0 && (
        <div className="flex items-center gap-2">
          <select
            value={selectedCameraId}
            onChange={(e) => setSelectedCameraId(e.target.value)}
            className="h-9 flex-1 rounded-md border border-neutral-300 bg-white px-2.5 font-mono text-xs text-[#0A0A0A]"
          >
            {cameras.map((cam) => (
              <option key={cam.id} value={cam.id}>
                {cam.label}
              </option>
            ))}
          </select>
          {torchSupported && (
            <button
              type="button"
              onClick={toggleTorch}
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md border ${
                torchOn
                  ? "border-[#E11D2E] bg-[#E11D2E] text-white"
                  : "border-neutral-300 bg-white text-neutral-700"
              }`}
              title="Toggle Flashlight"
            >
              <Flashlight className="h-4 w-4" />
            </button>
          )}
        </div>
      )}

      {error ? (
        <div className="space-y-3 rounded-md border border-[#E11D2E]/30 bg-[#FFF5F6] p-4 text-xs text-[#C8102E]">
          <p>{error}</p>
          <button
            type="button"
            onClick={() => setRetryCounter((c) => c + 1)}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#0A0A0A] px-3.5 py-2 font-mono text-[11px] font-bold text-white uppercase hover:bg-[#E11D2E]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Retry Camera</span>
          </button>
        </div>
      ) : (
        <div className="relative overflow-hidden rounded-md bg-black">
          <div id={readerId} className="min-h-[260px] w-full" />
          {flashHit && (
            <div className="pointer-events-none absolute inset-0 border-4 border-emerald-400 bg-emerald-400/25" />
          )}
        </div>
      )}

      <p className="text-center font-sans text-xs text-neutral-500">
        Align the Code-128 barcode horizontally inside the wide guide box.
      </p>
    </div>
  );

  if (inline) {
    return content;
  }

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
          <button
            type="button"
            onClick={() => {
              void safeStopScanner().finally(() => onClose?.());
            }}
            aria-label="Close camera scanner"
            className="flex h-8 w-8 items-center justify-center rounded-full text-neutral-600 hover:bg-neutral-100"
          >
            <X className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>
        <div className="p-4">{content}</div>
      </div>
    </div>
  );
}

export function CameraBarcodeScannerModal({
  onDetected,
  onClose,
  inline = false,
  readerId,
}: {
  onDetected: (code: string) => void;
  onClose?: () => void;
  inline?: boolean;
  readerId?: string;
}) {
  return (
    <ScannerErrorBoundary onClose={() => onClose?.()}>
      <CameraBarcodeScannerInner
        onDetected={onDetected}
        onClose={onClose}
        inline={inline}
        readerId={readerId}
      />
    </ScannerErrorBoundary>
  );
}
