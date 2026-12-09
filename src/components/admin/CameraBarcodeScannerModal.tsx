"use client";

import {
  Component,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Camera, Flashlight, RefreshCw, X } from "lucide-react";

interface CameraDeviceOption {
  id: string;
  label: string;
}

interface ScannerInstance {
  stop: () => Promise<void>;
  clear: () => void;
  getRunningTrackCameraCapabilities?: () => {
    torchFeature?: () => {
      isSupported: () => boolean;
      apply: (on: boolean) => Promise<void>;
    };
  };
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
          <div className="w-full max-w-md rounded-3xl border border-[#ECEEF2] bg-white p-6 text-center shadow-2xl">
            <p className="font-mono text-xs font-bold text-[#E11D2E] uppercase">
              Camera Unavailable
            </p>
            <p className="mt-2 font-sans text-xs text-[#6B7280]">
              The camera scanner encountered a hardware error. You can still
              scan with a USB scanner or tap products directly.
            </p>
            <button
              type="button"
              onClick={this.props.onClose}
              className="mt-4 rounded-full bg-[#111111] px-5 py-2 font-sans text-xs font-semibold text-white hover:bg-[#E11D2E]"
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
            // Ignore track stop errors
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
    return "Camera permission was denied. Allow Camera access in your browser address bar, then tap Start / Retry Camera.";
  }
  if (name === "NotReadableError" || /in use|busy|readable/i.test(msg)) {
    return "Camera is temporarily busy on this device. Close any other camera app/tab and tap Start / Retry Camera.";
  }
  if (name === "NotFoundError" || /no camera|not found/i.test(msg)) {
    return "No camera was found on this device. You can use a USB scanner or tap products directly.";
  }
  return "Could not start the camera automatically. Tap Start / Retry Camera below to unlock it.";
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
  const [selectedCameraId, setSelectedCameraId] = useState<string>("AUTO_REAR");
  const [status, setStatus] = useState<"idle" | "starting" | "running" | "error">(
    "idle"
  );
  const [error, setError] = useState<string | null>(null);
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [flashHit, setFlashHit] = useState(false);

  const scannerRef = useRef<ScannerInstance | null>(null);
  const lastScanRef = useRef<{ code: string; at: number }>({ code: "", at: 0 });
  const isMountedRef = useRef(true);
  // Single mutex + monotonic run token prevents concurrent getUserMedia calls (React StrictMode / Android Chrome fix)
  const mutexRef = useRef<Promise<void>>(Promise.resolve());
  const runIdRef = useRef(0);
  const onDetectedRef = useRef(onDetected);

  useEffect(() => {
    onDetectedRef.current = onDetected;
  }, [onDetected]);

  const stopInternal = useCallback(async () => {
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
    if (isMountedRef.current) {
      setTorchSupported(false);
      setTorchOn(false);
    }
  }, [readerId]);

  const safeStopScanner = useCallback(() => {
    runIdRef.current += 1;
    mutexRef.current = mutexRef.current.then(() => stopInternal());
    return mutexRef.current;
  }, [stopInternal]);

  const startScanner = useCallback(
    (cameraChoice: string) => {
      const myRunId = ++runIdRef.current;

      mutexRef.current = mutexRef.current.then(async () => {
        // Always fully release any prior stream first
        await stopInternal();
        // Give Android Chrome HAL 200ms to release hardware cleanly
        await new Promise((r) => window.setTimeout(r, 200));

        if (!isMountedRef.current || runIdRef.current !== myRunId) return;

        if (
          typeof navigator === "undefined" ||
          !navigator.mediaDevices?.getUserMedia
        ) {
          setStatus("error");
          setError(
            "Camera access requires HTTPS (or localhost) and a supported browser."
          );
          return;
        }

        setStatus("starting");
        setError(null);

        try {
          const { Html5Qrcode, Html5QrcodeSupportedFormats } = await import(
            "html5-qrcode"
          );
          if (!isMountedRef.current || runIdRef.current !== myRunId) return;

          const container = document.getElementById(readerId);
          if (!container) return;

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
          scannerRef.current = scanner as unknown as ScannerInstance;

          // Start directly with simple rear-facing constraint first (avoids NotReadableError on multi-lens Android phones)
          const cameraConfig: MediaTrackConstraints =
            cameraChoice === "AUTO_REAR"
              ? { facingMode: { ideal: "environment" } }
              : { deviceId: { exact: cameraChoice } };

          await scanner.start(
            cameraConfig,
            {
              fps: 15,
              disableFlip: false,
              qrbox: (viewfinderWidth: number) => ({
                width: Math.max(200, Math.floor(viewfinderWidth * 0.85)),
                height: 120,
              }),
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
              onDetectedRef.current(decodedText);
            },
            () => {}
          );

          // If cancelled/unmounted while starting, immediately tear down
          if (!isMountedRef.current || runIdRef.current !== myRunId) {
            await stopInternal();
            return;
          }

          setStatus("running");

          // Detect torch support safely
          try {
            const caps = (
              scanner as unknown as ScannerInstance
            ).getRunningTrackCameraCapabilities?.();
            if (caps?.torchFeature?.().isSupported()) {
              setTorchSupported(true);
            }
          } catch {
            // Torch unsupported
          }

          // Enumerate cameras ONLY AFTER stream is cleanly active (never calls a second getUserMedia!)
          try {
            if (navigator.mediaDevices?.enumerateDevices) {
              const devices = await navigator.mediaDevices.enumerateDevices();
              if (!isMountedRef.current || runIdRef.current !== myRunId) return;
              const videoInputs = devices
                .filter((d) => d.kind === "videoinput" && d.deviceId)
                .map((d, idx) => ({
                  id: d.deviceId,
                  label: d.label || `Camera ${idx + 1}`,
                }));
              if (videoInputs.length > 0) {
                setCameras(videoInputs);
              }
            }
          } catch {
            // Device enumeration optional
          }
        } catch (err) {
          await stopInternal();
          if (isMountedRef.current && runIdRef.current === myRunId) {
            setStatus("error");
            setError(classifyCameraError(err));
          }
        }
      });
    },
    [readerId, stopInternal]
  );

  // Single mount lifecycle — guarded by mutexRef + runIdRef so StrictMode never races two streams
  useEffect(() => {
    isMountedRef.current = true;
    startScanner("AUTO_REAR");

    const onVisibility = () => {
      if (document.hidden) {
        void safeStopScanner();
        if (isMountedRef.current) setStatus("idle");
      } else if (isMountedRef.current) {
        startScanner(selectedCameraId);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      isMountedRef.current = false;
      document.removeEventListener("visibilitychange", onVisibility);
      void safeStopScanner();
    };
    // Only run on mount/unmount; explicit lens switches call startScanner directly
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCameraSwitch = (nextId: string) => {
    setSelectedCameraId(nextId);
    startScanner(nextId);
  };

  const handleManualStartOrRetry = () => {
    startScanner(selectedCameraId);
  };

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
      // Ignore torch errors
    }
  };

  const content = (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <select
          value={selectedCameraId}
          onChange={(e) => handleCameraSwitch(e.target.value)}
          className="h-9 flex-1 rounded-full border border-[#ECEEF2] bg-[#F6F7F9] px-3.5 font-sans text-xs font-medium text-[#111111] focus:border-[#111111] focus:bg-white focus:outline-none"
        >
          <option value="AUTO_REAR">Auto Rear Camera (Recommended)</option>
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
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors ${
              torchOn
                ? "border-[#E11D2E] bg-[#E11D2E] text-white"
                : "border-[#ECEEF2] bg-white text-[#6B7280] hover:text-[#111111]"
            }`}
            title="Toggle Flashlight"
          >
            <Flashlight className="h-4 w-4" />
          </button>
        )}

        <button
          type="button"
          onClick={handleManualStartOrRetry}
          title="Start / Retry Camera"
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[#111111] px-3.5 font-sans text-xs font-semibold text-white transition-colors hover:bg-[#E11D2E]"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${status === "starting" ? "animate-spin" : ""}`}
          />
          <span className="hidden sm:inline">
            {status === "running" ? "Restart" : "Start"}
          </span>
        </button>
      </div>

      {error ? (
        <div className="space-y-3 rounded-2xl border border-[#E11D2E]/25 bg-[#FFF1F2] p-4 text-center">
          <p className="font-sans text-xs font-medium text-[#C81626]">{error}</p>
          <button
            type="button"
            onClick={handleManualStartOrRetry}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#E11D2E] px-5 py-2 font-sans text-xs font-semibold text-white transition-colors hover:bg-[#C81626]"
          >
            <Camera className="h-3.5 w-3.5" />
            <span>Start / Retry Camera</span>
          </button>
        </div>
      ) : (
        <div className="relative overflow-hidden rounded-2xl bg-[#111111]">
          <div id={readerId} className="min-h-[260px] w-full" />
          {status === "starting" && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/50 font-sans text-xs font-semibold text-white">
              Starting camera...
            </div>
          )}
          {flashHit && (
            <div className="pointer-events-none absolute inset-0 rounded-2xl border-4 border-emerald-400 bg-emerald-400/20" />
          )}
        </div>
      )}

      <p className="text-center font-sans text-[11px] text-[#6B7280]">
        Hold the Code-128 barcode horizontally inside the wide guide box.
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
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-[#ECEEF2] bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#ECEEF2] px-5 py-3.5">
          <span className="font-sans text-sm font-bold text-[#111111]">
            Camera Barcode Scanner
          </span>
          <button
            type="button"
            onClick={() => {
              void safeStopScanner();
              onClose?.();
            }}
            aria-label="Close scanner"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F6F7F9] text-[#6B7280] hover:bg-[#111111] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-4">{content}</div>
      </div>
    </div>
  );
}

export function CameraBarcodeScannerModal(props: {
  onDetected: (code: string) => void;
  onClose?: () => void;
  readerId?: string;
  inline?: boolean;
}) {
  return (
    <ScannerErrorBoundary onClose={props.onClose ?? (() => {})}>
      <CameraBarcodeScannerInner {...props} />
    </ScannerErrorBoundary>
  );
}
