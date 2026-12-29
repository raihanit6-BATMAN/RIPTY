"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, Pause, Play, Plus, X } from "lucide-react";
import { formatPrice } from "@/src/config/store";
import { useCart } from "@/src/context/CartContext";
import type {
  LiveLook,
  LiveLookPiece,
} from "@/src/lib/lookbook";

const AUTOPLAY_MS = 5000;
const ORBIT_SLOT_COUNT = 8;
const WINDOW_OFFSETS = [-4, -3, -2, -1, 0, 1, 2, 3, 4] as const;
const MOBILE_WINDOW_OFFSETS = [-2, -1, 0, 1, 2] as const;
const DRAG_PIXELS_PER_SLOT = 275;
const MOBILE_DRAG_PIXELS_PER_SLOT = 200;
const MOBILE_AXIS_LOCK_PX = 8;
const CLICK_DRAG_LIMIT_PX = 6;
const CURSOR_SIZE_PX = 68;
const CURSOR_LERP_FACTOR = 0.22;
const ORBIT_DRAG_LERP = 0.34;
const ORBIT_SETTLE_LERP = 0.11;
const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;
const CARD_EXIT_BEAT_MS = 120;
const CURSOR_RELEASE_DOT_MS = 310;
const LOOK_AMBIENT_TINTS = [
  "#F4F4F5", // Look 1: Cool Studio Gray
  "#F5F2EE", // Look 2: Soft Warm Sand
  "#F2F4F2", // Look 3: Subtle Sage Mist
  "#F1F3F6", // Look 4: Soft Cool Slate
  "#F6F3F0", // Look 5: Warm Alabaster
  "#F3F3F5", // Look 6: Crisp Neutral Pearl
] as const;

interface AvatarFramingMetrics {
  bottomPadPct: number;
  heightBoost: number;
}

interface OrbitalSlotStyles {
  xPct: number;
  yPct: number;
  scale: number;
  blurPx: number;
  opacity: number;
  zIndex: number;
  interactive: boolean;
}

/**
 * Exact measured transparent margins for starter look PNGs so every avatar's
 * shoes align on one studio floor plane and each flipped floor reflection
 * touches the soles seamlessly with zero gap.
 */
function getAvatarFraming(src: string): AvatarFramingMetrics {
  if (src.includes("look-1.png") || src.includes("look-3.png")) {
    return { bottomPadPct: 4.55, heightBoost: 1.0 };
  }
  if (src.includes("look-2.png") || src.includes("look-4.png")) {
    return { bottomPadPct: 6.76, heightBoost: 1.08 };
  }
  if (src.includes("look-5.png")) {
    return { bottomPadPct: 6.29, heightBoost: 1.06 };
  }
  return { bottomPadPct: 4.0, heightBoost: 1.0 };
}

function wrapMod(index: number, length: number): number {
  return ((index % length) + length) % length;
}

function getCircularOffset(index: number, active: number, total: number): number {
  let diff = index - active;
  const half = Math.floor(total / 2);
  if (diff > half) diff -= total;
  if (diff < -half) diff += total;
  return diff;
}

function getDefaultSizeForPiece(piece: LiveLookPiece): string {
  const firstInStock = piece.sizes.find((s) => s.stock > 0);
  return firstInStock?.size ?? piece.sizes[0]?.size ?? "One Size";
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function samplePiecewiseSmooth(
  x: number,
  knots: readonly (readonly [number, number])[]
): number {
  if (x <= knots[0][0]) return knots[0][1];
  const last = knots[knots.length - 1];
  if (x >= last[0]) return last[1];

  for (let i = 0; i < knots.length - 1; i++) {
    const [x0, y0] = knots[i];
    const [x1, y1] = knots[i + 1];
    if (x >= x0 && x <= x1) {
      const t = smoothstep(x0, x1, x);
      return y0 + (y1 - y0) * t;
    }
  }
  return last[1];
}

// Smooth orbital depth curves for the 8-slot 360° ring
const SCALE_KNOTS = [
  [0, 1.0],
  [1, 0.85],
  [2, 0.74],
  [3, 0.63],
  [4, 0.56],
] as const;

const BLUR_KNOTS = [
  [0, 0],
  [0.35, 0],
  [1.0, 1.4],
  [2.0, 4.5],
  [3.0, 7.8],
  [4.0, 9.5],
] as const;

const OPACITY_KNOTS = [
  [0, 1.0],
  [1.0, 0.96],
  [1.25, 0.94],
  [2.0, 0.88],
  [2.65, 0.34],
  [3.0, 0.24],
  [3.45, 0.14],
  [3.85, 0],
  [4.0, 0],
] as const;

const MOBILE_X_KNOTS = [
  [-2.2, -115],
  [-1.0, -52],
  [0.0, -6],
  [1.0, 42],
  [2.2, 105],
] as const;

const MOBILE_SCALE_KNOTS = [
  [0, 1.0],
  [1.0, 0.68],
  [1.8, 0.56],
  [2.2, 0.5],
] as const;

const MOBILE_Y_KNOTS = [
  [0, 0],
  [1.0, -4],
  [2.0, -6],
] as const;

const MOBILE_BLUR_KNOTS = [
  [0, 0],
  [0.25, 0],
  [1.0, 0.5],
  [1.8, 2.5],
  [2.2, 4.0],
] as const;

const MOBILE_OPACITY_KNOTS = [
  [0, 1.0],
  [1.0, 0.9],
  [1.35, 0.72],
  [1.8, 0],
  [2.2, 0],
] as const;

function computeMobileSlotStyles(
  offset: number,
  framing: AvatarFramingMetrics,
  inspectProgress: number
): OrbitalSlotStyles {
  const clampedOffset = Math.max(-2.2, Math.min(2.2, offset));
  const absOffset = Math.abs(clampedOffset);
  const isFrontSlot = absOffset < 0.45;

  const baseX = samplePiecewiseSmooth(clampedOffset, MOBILE_X_KNOTS);
  const xPct = isFrontSlot ? baseX * (1 - inspectProgress) : baseX;
  const yPct = samplePiecewiseSmooth(absOffset, MOBILE_Y_KNOTS);

  const baseScale = samplePiecewiseSmooth(absOffset, MOBILE_SCALE_KNOTS);
  const inspectScale = isFrontSlot
    ? 1 + 0.03 * inspectProgress
    : 1 - 0.1 * inspectProgress;
  const scale = baseScale * framing.heightBoost * inspectScale;

  const baseBlur = samplePiecewiseSmooth(absOffset, MOBILE_BLUR_KNOTS);
  const blurPx = isFrontSlot ? baseBlur : baseBlur + inspectProgress * 4;

  const baseOpacity = samplePiecewiseSmooth(absOffset, MOBILE_OPACITY_KNOTS);
  const opacity = isFrontSlot
    ? baseOpacity
    : baseOpacity * (1 - inspectProgress);

  const zIndex = absOffset < 0.45 ? 20 : absOffset < 1.45 ? 10 : 4;
  const interactive = opacity > 0.35 && (isFrontSlot || inspectProgress < 0.2);

  return {
    xPct,
    yPct,
    scale,
    blurPx,
    opacity,
    zIndex,
    interactive,
  };
}

/**
 * Pure continuous 8-slot 360° orbital math driven by floating-point offset:
 * - Front center (0°): sharp, full scale, centered.
 * - Inner flanks (±45°): ±30.4%, crisp, scale 0.85.
 * - Outer edges (±90°): ±43%, rich Gaussian blur (4.2px), scale 0.74.
 * - Deep back ghost silhouettes (±135°): curve smoothly back inward (~±26.9%)
 *   directly behind the inner flanks' shoulders at soft 0.24 atmospheric opacity,
 *   emerging seamlessly on drag and fading to 0 before dead back (±180°).
 */
function computeOrbitalSlotStyles(
  offset: number,
  framing: AvatarFramingMetrics,
  inspectProgress: number
): OrbitalSlotStyles {
  const absOffset = Math.min(4, Math.abs(offset));
  const theta = (offset / ORBIT_SLOT_COUNT) * Math.PI * 2;
  const depth = (Math.cos(theta) + 1) / 2;

  const sinTheta = Math.sin(theta);
  const rearConvergence = Math.max(0, 0.5 - depth) * 14.5;
  const xPct = sinTheta * (43 - rearConvergence);
  const yPct = (1 - depth) * -7.2;

  const baseScale = samplePiecewiseSmooth(absOffset, SCALE_KNOTS);
  const isFrontSlot = absOffset < 0.35;
  const inspectScale = isFrontSlot
    ? 1 + 0.035 * inspectProgress
    : 1 - 0.12 * inspectProgress;
  const scale = baseScale * framing.heightBoost * inspectScale;

  const baseBlur = samplePiecewiseSmooth(absOffset, BLUR_KNOTS);
  const blurPx = isFrontSlot ? baseBlur : baseBlur + inspectProgress * 5;

  const baseOpacity = samplePiecewiseSmooth(absOffset, OPACITY_KNOTS);
  const opacity = isFrontSlot
    ? baseOpacity
    : baseOpacity * (1 - inspectProgress);

  const zIndex = Math.round(depth * 30);
  const interactive = opacity > 0.35 && (isFrontSlot || inspectProgress < 0.2);

  return {
    xPct,
    yPct,
    scale,
    blurPx,
    opacity,
    zIndex,
    interactive,
  };
}

export function ShopTheFitLookbook({
  liveLooks,
}: {
  liveLooks?: LiveLook[];
}) {
  if (!liveLooks || liveLooks.length === 0) {
    return null;
  }

  return <ShopTheFitLookbookInner liveLooks={liveLooks} />;
}

function ShopTheFitLookbookInner({ liveLooks }: { liveLooks: LiveLook[] }) {
  const looks = liveLooks;

  const { addToCart, addBundleToCart } = useCart();

  // Settled look state (never mutates mid-drag so right-side cards stay calm & flicker-free)
  const [activeIndex, setActiveIndex] = useState(0);
  const [displayedCardIndex, setDisplayedCardIndex] = useState(0);
  const [cardPhase, setCardPhase] = useState<"idle" | "exiting" | "entering">(
    "idle"
  );
  const [sweepKey, setSweepKey] = useState(0);
  // Sliding virtual window center (integer round of currentFloatIndex)
  const [baseSlot, setBaseSlot] = useState(0);

  const [inspectMode, setInspectMode] = useState(false);
  const [hoveredPinId, setHoveredPinId] = useState<string | null>(null);
  const [isUserPaused, setIsUserPaused] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isMobileDragging, setIsMobileDragging] = useState(false);
  const [sizePickerPieceId, setSizePickerPieceId] = useState<string | null>(
    null
  );
  const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>(
    {}
  );
  const [justAddedId, setJustAddedId] = useState<string | null>(null);

  // Mouse-following circular cursor state (idle | dragging | releasing black-dot shrink)
  const [cursorVisible, setCursorVisible] = useState(false);
  const [cursorMode, setCursorMode] = useState<"view" | "drag">("drag");
  const [cursorPhase, setCursorPhase] = useState<
    "idle" | "dragging" | "releasing"
  >("idle");

  // Direct-DOM orbital physics & cursor refs (60fps zero-React-render motion)
  const stageRef = useRef<HTMLDivElement>(null);
  const cursorElRef = useRef<HTMLDivElement>(null);
  const slotOuterMapRef = useRef<Map<number, HTMLDivElement>>(new Map());
  const slotInnerMapRef = useRef<Map<number, HTMLDivElement>>(new Map());
  const slotFramingMapRef = useRef<Map<number, AvatarFramingMetrics>>(
    new Map()
  );

  // Mobile (< lg) direct-DOM continuous slider slot refs
  const mobileSlotOuterMapRef = useRef<Map<number, HTMLDivElement>>(new Map());
  const mobileSlotInnerMapRef = useRef<Map<number, HTMLDivElement>>(new Map());
  const mobileSlotFramingMapRef = useRef<Map<number, AvatarFramingMetrics>>(
    new Map()
  );

  const currentFloatRef = useRef(0);
  const targetFloatRef = useRef(0);
  const baseSlotRef = useRef(0);
  const activeIndexRef = useRef(0);
  const inspectTargetRef = useRef(0);
  const inspectProgressRef = useRef(0);

  const pointerTargetRef = useRef({ x: 0, y: 0 });
  const pointerCurrRef = useRef({ x: 0, y: 0 });
  const cursorVisibleRef = useRef(false);
  const cursorPhaseRef = useRef<"idle" | "dragging" | "releasing">("idle");
  const cursorReleaseTimerRef = useRef<number | null>(null);
  const cardTransitionTimerRef = useRef<number | null>(null);

  // Active grab-and-rotate refs
  const isDraggingRef = useRef(false);
  const dragStartXRef = useRef(0);
  const dragStartFloatRef = useRef(0);
  const totalDragPxRef = useRef(0);
  const lastMoveXRef = useRef(0);
  const lastMoveTimeRef = useRef(0);
  const velocitySlotsPerSecRef = useRef(0);

  // Mobile 1:1 continuous touch/pointer drag + smart axis-lock refs
  const isMobileDraggingRef = useRef(false);
  const mobilePointerIdRef = useRef<number | null>(null);
  const mobileStartXRef = useRef(0);
  const mobileStartYRef = useRef(0);
  const mobileStartFloatRef = useRef(0);
  const mobileLastXRef = useRef(0);
  const mobileLastTimeRef = useRef(0);
  const mobileVelSlotsPerSecRef = useRef(0);
  const mobileTotalMoveRef = useRef(0);
  const mobileGestureLockRef = useRef<"horizontal" | "vertical" | null>(null);
  const mobileSuppressClickUntilRef = useRef(0);

  // Pause-aware remaining-time auto-play refs
  const remainingMsRef = useRef(AUTOPLAY_MS);
  const playStartAtRef = useRef<number | null>(null);

  // Unified rAF handle
  const rafIdRef = useRef<number | null>(null);

  const safeIndex = wrapMod(activeIndex, looks.length);
  const activeLook = looks[safeIndex];
  const displayedLook = looks[wrapMod(displayedCardIndex, looks.length)];
  const activeAmbientBg =
    LOOK_AMBIENT_TINTS[safeIndex % LOOK_AMBIENT_TINTS.length];
  const isEffectivelyPaused =
    isUserPaused || inspectMode || isDragging || isMobileDragging;

  // Apply orbital geometry directly to all mounted virtual slot DOM nodes
  const paintOrbitFrame = useCallback(() => {
    const currFloat = currentFloatRef.current;
    const inspectP = inspectProgressRef.current;

    slotOuterMapRef.current.forEach((outerEl, slotIndex) => {
      const innerEl = slotInnerMapRef.current.get(slotIndex);
      if (!innerEl) return;
      const framing = slotFramingMapRef.current.get(slotIndex) ?? {
        bottomPadPct: 4.0,
        heightBoost: 1.0,
      };
      const offset = slotIndex - currFloat;
      const s = computeOrbitalSlotStyles(offset, framing, inspectP);

      outerEl.style.zIndex = String(s.zIndex);
      outerEl.style.transform = `translate3d(${s.xPct.toFixed(3)}%, 0, 0)`;

      innerEl.style.transform = `translate3d(0, ${s.yPct.toFixed(3)}%, 0) scale(${s.scale.toFixed(4)})`;
      innerEl.style.filter =
        s.blurPx <= 0.05 ? "none" : `blur(${s.blurPx.toFixed(2)}px)`;
      innerEl.style.opacity = s.opacity.toFixed(3);
      innerEl.style.pointerEvents = s.interactive ? "auto" : "none";
    });

    // Paint mobile (< lg) continuous depth slots on the exact same 60fps rAF tick
    mobileSlotOuterMapRef.current.forEach((outerEl, slotIndex) => {
      const innerEl = mobileSlotInnerMapRef.current.get(slotIndex);
      if (!innerEl) return;
      const framing = mobileSlotFramingMapRef.current.get(slotIndex) ?? {
        bottomPadPct: 4.0,
        heightBoost: 1.0,
      };
      const offset = slotIndex - currFloat;
      const s = computeMobileSlotStyles(offset, framing, inspectP);

      outerEl.style.zIndex = String(s.zIndex);
      outerEl.style.transform = `translate3d(${s.xPct.toFixed(3)}%, 0, 0)`;

      innerEl.style.transform = `translate3d(0, ${s.yPct.toFixed(3)}%, 0) scale(${s.scale.toFixed(4)})`;
      innerEl.style.filter =
        s.blurPx <= 0.05 ? "none" : `blur(${s.blurPx.toFixed(2)}px)`;
      innerEl.style.opacity = s.opacity.toFixed(3);
      innerEl.style.pointerEvents = s.interactive ? "auto" : "none";
    });
  }, []);

  // Kick off unified 60fps rAF loop (stops cleanly when settled & cursor hidden)
  const ensureAnimationLoop = useCallback(() => {
    if (rafIdRef.current !== null) return;

    const halfCursor = CURSOR_SIZE_PX / 2;

    const tick = () => {
      const target = targetFloatRef.current;
      let curr = currentFloatRef.current;
      const diff = target - curr;
      const draggingNow = isDraggingRef.current || isMobileDraggingRef.current;
      const lerpFactor = draggingNow
        ? ORBIT_DRAG_LERP
        : ORBIT_SETTLE_LERP;

      let keepRunning = false;

      if (Math.abs(diff) > 0.0008) {
        curr += diff * lerpFactor;
        currentFloatRef.current = curr;
        keepRunning = true;
      } else if (diff !== 0 && !draggingNow) {
        curr = target;
        currentFloatRef.current = curr;
      }

      const inspectDiff = inspectTargetRef.current - inspectProgressRef.current;
      if (Math.abs(inspectDiff) > 0.002) {
        inspectProgressRef.current += inspectDiff * 0.16;
        keepRunning = true;
      } else if (inspectDiff !== 0) {
        inspectProgressRef.current = inspectTargetRef.current;
      }

      const roundedBase = Math.round(curr);
      if (roundedBase !== baseSlotRef.current) {
        baseSlotRef.current = roundedBase;
        setBaseSlot(roundedBase);
      }

      paintOrbitFrame();

      // Smooth floating cursor interpolation
      if (
        (cursorVisibleRef.current || cursorPhaseRef.current === "releasing") &&
        inspectTargetRef.current < 0.5
      ) {
        const c = pointerCurrRef.current;
        const t = pointerTargetRef.current;
        c.x += (t.x - c.x) * CURSOR_LERP_FACTOR;
        c.y += (t.y - c.y) * CURSOR_LERP_FACTOR;
        if (cursorElRef.current) {
          cursorElRef.current.style.transform = `translate3d(${(c.x - halfCursor).toFixed(2)}px, ${(c.y - halfCursor).toFixed(2)}px, 0)`;
        }
        keepRunning = true;
      }

      if (keepRunning || draggingNow) {
        rafIdRef.current = window.requestAnimationFrame(tick);
      } else {
        rafIdRef.current = null;
      }
    };

    rafIdRef.current = window.requestAnimationFrame(tick);
  }, [paintOrbitFrame]);

  // Sync inspectMode target into orbital animation loop
  useEffect(() => {
    inspectTargetRef.current = inspectMode ? 1 : 0;
    ensureAnimationLoop();
  }, [inspectMode, ensureAnimationLoop]);

  // Ensure newly mounted virtual slots paint immediately on baseSlot shift
  useEffect(() => {
    paintOrbitFrame();
  }, [baseSlot, paintOrbitFrame]);

  // Clean up rAF and transition timers on unmount
  useEffect(() => {
    return () => {
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      if (cardTransitionTimerRef.current !== null) {
        window.clearTimeout(cardTransitionTimerRef.current);
        cardTransitionTimerRef.current = null;
      }
      if (cursorReleaseTimerRef.current !== null) {
        window.clearTimeout(cursorReleaseTimerRef.current);
        cursorReleaseTimerRef.current = null;
      }
    };
  }, []);

  // Two-stage card swap: 120ms clean blank-shell exit fade -> sequential cascade entry
  const triggerCardCascadeTo = useCallback((nextLookIdx: number) => {
    if (cardTransitionTimerRef.current !== null) {
      window.clearTimeout(cardTransitionTimerRef.current);
      cardTransitionTimerRef.current = null;
    }
    setCardPhase("exiting");
    cardTransitionTimerRef.current = window.setTimeout(() => {
      cardTransitionTimerRef.current = null;
      setDisplayedCardIndex(nextLookIdx);
      setSweepKey((k) => k + 1);
      setCardPhase("entering");
    }, CARD_EXIT_BEAT_MS);
  }, []);

  const settleOnSlot = useCallback(
    (targetSlot: number, forceCardRefresh = false) => {
      targetFloatRef.current = targetSlot;
      const nextLookIdx = wrapMod(targetSlot, looks.length);
      const changed = nextLookIdx !== activeIndexRef.current;

      if (changed || forceCardRefresh) {
        activeIndexRef.current = nextLookIdx;
        setActiveIndex(nextLookIdx);
        setHoveredPinId(null);
        setSizePickerPieceId(null);
        triggerCardCascadeTo(nextLookIdx);
      }

      remainingMsRef.current = AUTOPLAY_MS;
      playStartAtRef.current = Date.now();
      ensureAnimationLoop();
    },
    [looks.length, ensureAnimationLoop, triggerCardCascadeTo]
  );

  const stepOrbitBy = useCallback(
    (deltaSlots: number) => {
      const nextSlot = Math.round(targetFloatRef.current) + deltaSlots;
      settleOnSlot(nextSlot);
    },
    [settleOnSlot]
  );

  const jumpToLookIndex = useCallback(
    (targetIdx: number) => {
      const currentSlot = Math.round(targetFloatRef.current);
      const currentMod = wrapMod(currentSlot, looks.length);
      const shortestDelta = getCircularOffset(
        targetIdx,
        currentMod,
        looks.length
      );
      settleOnSlot(currentSlot + shortestDelta);
    },
    [looks.length, settleOnSlot]
  );

  const goNext = useCallback(() => stepOrbitBy(1), [stepOrbitBy]);
  const goPrev = useCallback(() => stepOrbitBy(-1), [stepOrbitBy]);

  // Pause-aware 5000ms auto-play synced onto the exact same 8-slot orbital ring
  useEffect(() => {
    if (looks.length <= 1) return;

    if (isEffectivelyPaused) {
      if (playStartAtRef.current !== null) {
        const elapsed = Date.now() - playStartAtRef.current;
        remainingMsRef.current = Math.max(200, remainingMsRef.current - elapsed);
        playStartAtRef.current = null;
      }
      return;
    }

    playStartAtRef.current = Date.now();
    const delay = Math.max(200, remainingMsRef.current);
    const timer = window.setTimeout(() => {
      remainingMsRef.current = AUTOPLAY_MS;
      playStartAtRef.current = Date.now();
      const nextSlot = Math.round(targetFloatRef.current) + 1;
      targetFloatRef.current = nextSlot;
      const nextLookIdx = wrapMod(nextSlot, looks.length);
      activeIndexRef.current = nextLookIdx;
      setActiveIndex(nextLookIdx);
      setHoveredPinId(null);
      setSizePickerPieceId(null);
      triggerCardCascadeTo(nextLookIdx);
      ensureAnimationLoop();
    }, delay);

    return () => window.clearTimeout(timer);
  }, [
    isEffectivelyPaused,
    safeIndex,
    looks.length,
    ensureAnimationLoop,
    triggerCardCascadeTo,
  ]);

  // Defensive cursor hide on scroll / blur (when not dragging)
  useEffect(() => {
    const hideOnWindowEvent = () => {
      if (isDraggingRef.current) return;
      cursorVisibleRef.current = false;
      setCursorVisible(false);
      setCursorMode("drag");
    };

    window.addEventListener("scroll", hideOnWindowEvent, { passive: true });
    window.addEventListener("blur", hideOnWindowEvent);
    return () => {
      window.removeEventListener("scroll", hideOnWindowEvent);
      window.removeEventListener("blur", hideOnWindowEvent);
    };
  }, []);

  // Window-level pointermove / pointerup while dragging so 1:1 rotation never drops even outside stage
  useEffect(() => {
    if (!isDragging) return;

    const onWindowPointerMove = (e: PointerEvent) => {
      if (!isDraggingRef.current) return;

      if (stageRef.current) {
        const rect = stageRef.current.getBoundingClientRect();
        pointerTargetRef.current = {
          x: Math.max(0, Math.min(rect.width, e.clientX - rect.left)),
          y: Math.max(0, Math.min(rect.height, e.clientY - rect.top)),
        };
      }

      const now = performance.now();
      const dt = Math.max(8, now - lastMoveTimeRef.current);
      const stepDx = e.clientX - lastMoveXRef.current;
      const instVel = (stepDx / DRAG_PIXELS_PER_SLOT / dt) * 1000;
      velocitySlotsPerSecRef.current =
        velocitySlotsPerSecRef.current * 0.55 + instVel * 0.45;
      lastMoveXRef.current = e.clientX;
      lastMoveTimeRef.current = now;

      const deltaX = e.clientX - dragStartXRef.current;
      totalDragPxRef.current = Math.max(
        totalDragPxRef.current,
        Math.abs(deltaX)
      );
      targetFloatRef.current =
        dragStartFloatRef.current - deltaX / DRAG_PIXELS_PER_SLOT;
      ensureAnimationLoop();
    };

    const finishDrag = (e: PointerEvent) => {
      if (!isDraggingRef.current) return;
      isDraggingRef.current = false;
      setIsDragging(false);

      let releasedInside = true;
      if (stageRef.current) {
        const rect = stageRef.current.getBoundingClientRect();
        releasedInside =
          e.clientX >= rect.left &&
          e.clientX <= rect.right &&
          e.clientY >= rect.top &&
          e.clientY <= rect.bottom;
      }

      const didDrag = totalDragPxRef.current >= CLICK_DRAG_LIMIT_PX;

      if (didDrag) {
        // Trigger smooth black-dot shrink (220ms shrink + 90ms hold) before returning to hover state
        if (cursorReleaseTimerRef.current !== null) {
          window.clearTimeout(cursorReleaseTimerRef.current);
        }
        cursorPhaseRef.current = "releasing";
        setCursorPhase("releasing");
        cursorReleaseTimerRef.current = window.setTimeout(() => {
          cursorReleaseTimerRef.current = null;
          cursorPhaseRef.current = "idle";
          setCursorPhase("idle");
          if (!releasedInside) {
            cursorVisibleRef.current = false;
            setCursorVisible(false);
            setCursorMode("drag");
          }
        }, CURSOR_RELEASE_DOT_MS);

        const inertia = Math.max(
          -1.2,
          Math.min(1.2, -velocitySlotsPerSecRef.current * 0.13)
        );
        const snappedSlot = Math.round(targetFloatRef.current + inertia);
        settleOnSlot(snappedSlot);
      } else {
        cursorPhaseRef.current = "idle";
        setCursorPhase("idle");
        if (!releasedInside) {
          cursorVisibleRef.current = false;
          setCursorVisible(false);
          setCursorMode("drag");
        }
        // Snap cleanly without firing a false look change
        targetFloatRef.current = Math.round(targetFloatRef.current);
        ensureAnimationLoop();
      }
    };

    window.addEventListener("pointermove", onWindowPointerMove);
    window.addEventListener("pointerup", finishDrag);
    window.addEventListener("pointercancel", finishDrag);

    return () => {
      window.removeEventListener("pointermove", onWindowPointerMove);
      window.removeEventListener("pointerup", finishDrag);
      window.removeEventListener("pointercancel", finishDrag);
    };
  }, [isDragging, ensureAnimationLoop, settleOnSlot]);

  // Escape key exits Pin Inspect Mode
  useEffect(() => {
    if (!inspectMode) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setInspectMode(false);
        setHoveredPinId(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [inspectMode]);

  const handleStagePointerEnter = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!stageRef.current || inspectMode || e.pointerType !== "mouse") return;
    const rect = stageRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    pointerTargetRef.current = { x, y };
    pointerCurrRef.current = { x, y };
    cursorVisibleRef.current = true;
    setCursorVisible(true);
    ensureAnimationLoop();
  };

  const handleStagePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!stageRef.current || inspectMode || e.pointerType !== "mouse") return;
    if (isDraggingRef.current) return;

    const rect = stageRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const isInside = x >= 0 && y >= 0 && x <= rect.width && y <= rect.height;

    if (!isInside) {
      cursorVisibleRef.current = false;
      setCursorVisible(false);
      setCursorMode("drag");
    } else {
      pointerTargetRef.current = { x, y };
      if (!cursorVisibleRef.current) {
        pointerCurrRef.current = { x, y };
        cursorVisibleRef.current = true;
        setCursorVisible(true);
      }
      ensureAnimationLoop();
    }
  };

  const handleStagePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (inspectMode || e.button !== 0) return;

    if (stageRef.current && e.pointerType === "mouse") {
      const rect = stageRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      pointerTargetRef.current = { x, y };
      if (!cursorVisibleRef.current) {
        pointerCurrRef.current = { x, y };
        cursorVisibleRef.current = true;
        setCursorVisible(true);
      }
    }

    if (cursorReleaseTimerRef.current !== null) {
      window.clearTimeout(cursorReleaseTimerRef.current);
      cursorReleaseTimerRef.current = null;
    }
    isDraggingRef.current = true;
    cursorPhaseRef.current = "dragging";
    dragStartXRef.current = e.clientX;
    dragStartFloatRef.current = currentFloatRef.current;
    targetFloatRef.current = currentFloatRef.current;
    totalDragPxRef.current = 0;
    lastMoveXRef.current = e.clientX;
    lastMoveTimeRef.current = performance.now();
    velocitySlotsPerSecRef.current = 0;

    setCursorPhase("dragging");
    setIsDragging(true);
    ensureAnimationLoop();
  };

  const handleStagePointerLeave = () => {
    if (isDraggingRef.current) return;
    cursorVisibleRef.current = false;
    setCursorVisible(false);
    setCursorMode("drag");
  };

  const handleSectionKeyDown = (e: ReactKeyboardEvent<HTMLElement>) => {
    if (inspectMode) return;
    if (e.key === "ArrowRight") goNext();
    else if (e.key === "ArrowLeft") goPrev();
  };

  const getSizeForPiece = (piece: LiveLookPiece): string =>
    selectedSizes[piece.hotspotId] ?? getDefaultSizeForPiece(piece);

  const addPieceWithSize = (piece: LiveLookPiece, chosenSize: string) => {
    if (!piece.inStock) return;
    addToCart({
      productId: piece.productId,
      name: piece.name,
      size: chosenSize,
      price: piece.price,
      colorName: piece.colorName,
      image: piece.image,
    });
    setSizePickerPieceId(null);
    setJustAddedId(piece.hotspotId);
    window.setTimeout(() => {
      setJustAddedId((curr) => (curr === piece.hotspotId ? null : curr));
    }, 1300);
  };

  const handleQuickAddClick = (piece: LiveLookPiece) => {
    if (!piece.inStock) return;
    const inStockSizes = piece.sizes.filter((s) => s.stock > 0);
    if (inStockSizes.length > 1 && sizePickerPieceId !== piece.hotspotId) {
      setSizePickerPieceId(piece.hotspotId);
      return;
    }
    addPieceWithSize(piece, getSizeForPiece(piece));
  };

  const handleChooseSizeAndAdd = (piece: LiveLookPiece, size: string) => {
    setSelectedSizes((prev) => ({ ...prev, [piece.hotspotId]: size }));
    addPieceWithSize(piece, size);
  };

  // Live bundle calculation (only in-stock pieces)
  const inStockPieces = activeLook.pieces.filter((p) => p.inStock);
  const bundleSubtotal = inStockPieces.reduce((sum, p) => sum + p.price, 0);
  const allPiecesInStock =
    activeLook.pieces.length > 0 &&
    inStockPieces.length === activeLook.pieces.length;
  const activeBundleDiscountPct =
    allPiecesInStock && activeLook.bundleDiscountPercent > 0
      ? activeLook.bundleDiscountPercent
      : 0;
  const bundleDiscountAmount = Math.round(
    (bundleSubtotal * activeBundleDiscountPct) / 100
  );
  const bundleFinalTotal = Math.max(0, bundleSubtotal - bundleDiscountAmount);

  const handleAddFullLook = () => {
    if (inStockPieces.length === 0) return;
    addBundleToCart({
      lookId: activeLook.id,
      lookTitle: activeLook.title,
      discountPercent: activeBundleDiscountPct,
      items: inStockPieces.map((p) => ({
        productId: p.productId,
        name: p.name,
        size: getSizeForPiece(p),
        price: p.price,
        colorName: p.colorName,
        image: p.image,
      })),
    });
  };

  // Mobile (< lg) 1:1 continuous touch/pointer drag with smart horizontal/vertical axis lock
  const handleMobilePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (inspectMode || e.button !== 0) return;
    mobilePointerIdRef.current = e.pointerId;
    mobileStartXRef.current = e.clientX;
    mobileStartYRef.current = e.clientY;
    mobileStartFloatRef.current = currentFloatRef.current;
    mobileLastXRef.current = e.clientX;
    mobileLastTimeRef.current = performance.now();
    mobileVelSlotsPerSecRef.current = 0;
    mobileTotalMoveRef.current = 0;
    mobileGestureLockRef.current = null;
  };

  const handleMobilePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (inspectMode || mobilePointerIdRef.current !== e.pointerId) return;

    const dx = e.clientX - mobileStartXRef.current;
    const dy = e.clientY - mobileStartYRef.current;
    mobileTotalMoveRef.current = Math.max(
      mobileTotalMoveRef.current,
      Math.hypot(dx, dy)
    );

    if (mobileGestureLockRef.current === null) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < MOBILE_AXIS_LOCK_PX) {
        return;
      }
      if (Math.abs(dy) >= Math.abs(dx)) {
        // Vertical scroll intent: never hijack page scrolling
        mobileGestureLockRef.current = "vertical";
        return;
      }
      // Horizontal carousel intent: lock 1:1 drag tracking
      mobileGestureLockRef.current = "horizontal";
      isMobileDraggingRef.current = true;
      setIsMobileDragging(true);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unavailable
      }
    }

    if (mobileGestureLockRef.current !== "horizontal") return;

    const now = performance.now();
    const dt = Math.max(8, now - mobileLastTimeRef.current);
    const stepDx = e.clientX - mobileLastXRef.current;
    const instVel = (stepDx / MOBILE_DRAG_PIXELS_PER_SLOT / dt) * 1000;
    mobileVelSlotsPerSecRef.current =
      mobileVelSlotsPerSecRef.current * 0.5 + instVel * 0.5;
    mobileLastXRef.current = e.clientX;
    mobileLastTimeRef.current = now;

    targetFloatRef.current =
      mobileStartFloatRef.current - dx / MOBILE_DRAG_PIXELS_PER_SLOT;
    ensureAnimationLoop();
  };

  const finishMobilePointer = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (mobilePointerIdRef.current !== e.pointerId) return;
    mobilePointerIdRef.current = null;

    const lock = mobileGestureLockRef.current;
    mobileGestureLockRef.current = null;

    if (lock === "horizontal") {
      isMobileDraggingRef.current = false;
      setIsMobileDragging(false);
      mobileSuppressClickUntilRef.current = performance.now() + 260;

      const dx = e.clientX - mobileStartXRef.current;
      const vel = mobileVelSlotsPerSecRef.current;
      const startSlot = Math.round(mobileStartFloatRef.current);
      const inertia = Math.max(-1.1, Math.min(1.1, -vel * 0.16));
      let snappedSlot = Math.round(targetFloatRef.current + inertia);

      // Confident flick or clear swipe (>= 45px or fast velocity) always advances/retreats cleanly
      if (snappedSlot === startSlot && (Math.abs(vel) > 0.55 || Math.abs(dx) >= 45)) {
        snappedSlot = dx < 0 ? startSlot + 1 : startSlot - 1;
      }

      settleOnSlot(snappedSlot);
    }
  };

  const pieceCount = displayedLook.pieces.length;

  // Virtual sliding window of 9 continuous orbital slots keyed by stable slotIndex
  const virtualSlots = useMemo(
    () => WINDOW_OFFSETS.map((k) => baseSlot + k),
    [baseSlot]
  );

  const mobileVirtualSlots = useMemo(
    () => MOBILE_WINDOW_OFFSETS.map((k) => baseSlot + k),
    [baseSlot]
  );

  return (
    <section
      id="try-the-look"
      aria-label="Try the Look."
      onKeyDown={handleSectionKeyDown}
      style={{ backgroundColor: activeAmbientBg }}
      className="relative isolate z-0 w-full max-w-none overflow-hidden font-sans text-[#111111] transition-[background-color] duration-[800ms] ease-in-out"
    >
      {/* Local animations + ultra-slim light-gray pill scrollbar inside clean white track */}
      <style>{`
        html {
          scrollbar-width: thin;
          scrollbar-color: #d4d4d8 #ffffff;
        }
        html::-webkit-scrollbar {
          width: 6px;
          height: 6px;
        }
        html::-webkit-scrollbar-track {
          background: #ffffff;
        }
        html::-webkit-scrollbar-thumb {
          background-color: #d4d4d8;
          border-radius: 9999px;
          border: 1px solid #ffffff;
        }
        html::-webkit-scrollbar-thumb:hover {
          background-color: #a1a1aa;
        }
        .dreevv-lookbook-scroll {
          scrollbar-width: thin;
          scrollbar-color: #d4d4d8 transparent;
        }
        .dreevv-lookbook-scroll::-webkit-scrollbar {
          width: 4px;
        }
        .dreevv-lookbook-scroll::-webkit-scrollbar-track {
          background: transparent;
        }
        .dreevv-lookbook-scroll::-webkit-scrollbar-thumb {
          background-color: #d4d4d8;
          border-radius: 9999px;
        }
        .dreevv-lookbook-scroll::-webkit-scrollbar-thumb:hover {
          background-color: #a1a1aa;
        }
        @keyframes dreevvCardCascadeIn {
          0% {
            opacity: 0;
            transform: translate3d(0, 10px, 0);
          }
          100% {
            opacity: 1;
            transform: translate3d(0, 0, 0);
          }
        }
        @keyframes dreevvCardLightSweep {
          0% { transform: translateX(-130%) skewX(-18deg); opacity: 0; }
          25% { opacity: 0.95; }
          100% { transform: translateX(250%) skewX(-18deg); opacity: 0; }
        }
        @keyframes dreevvProgressFill {
          from { transform: scaleX(0); }
          to { transform: scaleX(1); }
        }
        .dreevv-card-reveal {
          animation: dreevvCardCascadeIn 380ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .dreevv-card-shimmer {
          animation: dreevvCardLightSweep 460ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        @media (prefers-reduced-motion: reduce) {
          .dreevv-card-reveal,
          .dreevv-card-shimmer {
            animation: none !important;
            filter: none !important;
          }
        }
      `}</style>

      {/* ===================== DESKTOP 8-SLOT 360° ORBITAL RING + FLOATING WHITE CARDS (lg+) ===================== */}
      <div className="relative hidden lg:flex lg:min-h-[92vh] lg:w-full lg:items-stretch">
        {/* LEFT / CENTER STUDIO STAGE (~75% width, pure seamless #F4F4F5 — ZERO vertical divider) */}
        <div className="relative flex min-w-0 flex-1 flex-col justify-end">
          {/* Floating Top-Left Editorial Header */}
          <div className="pointer-events-none absolute top-5 right-8 left-8 z-30 flex items-start justify-between xl:top-6 xl:right-10 xl:left-10">
            <div>
              <h2 className="font-sans text-[38px] leading-none font-normal tracking-[-0.025em] text-[#111111] [text-wrap:balance] xl:text-[44px]">
                Try the Look.
              </h2>
              <p className="mt-2 font-sans text-[13px] font-normal text-[#737373]">
                Six looks, styled head to toe. Tap a pin to see the piece.
              </p>
            </div>

            <AnimatePresence>
              {inspectMode && (
                <motion.button
                  key="desktop-exit-inspect"
                  type="button"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.16 }}
                  onClick={() => {
                    setInspectMode(false);
                    setHoveredPinId(null);
                  }}
                  aria-label="Exit look inspect mode"
                  className="pointer-events-auto flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-black/10 bg-white/90 text-[#111111] shadow-sm backdrop-blur-sm transition-[border-color,transform] duration-150 hover:border-black/30 active:scale-95"
                >
                  <X className="h-4 w-4" strokeWidth={1.6} />
                </motion.button>
              )}
            </AnimatePresence>
          </div>

          {/* Interactive 8-Slot 360° Virtual Orbital Ring Stage */}
          <div
            ref={stageRef}
            onPointerEnter={handleStagePointerEnter}
            onPointerMove={handleStagePointerMove}
            onPointerDown={handleStagePointerDown}
            onPointerLeave={handleStagePointerLeave}
            style={{ touchAction: "pan-y" }}
            className={`relative isolate flex min-h-[82vh] flex-1 items-end justify-center overflow-hidden bg-transparent select-none ${
              !inspectMode ? "cursor-none" : "cursor-default"
            }`}
          >
            {/* Ambient-Matched Edge-Fade Gradients (Zero Mismatched Gray Seams) */}
            <div
              aria-hidden="true"
              style={{
                background: `linear-gradient(to right, ${activeAmbientBg} 0%, transparent 100%)`,
              }}
              className="pointer-events-none absolute inset-y-0 left-0 z-25 w-12 xl:w-16"
            />
            <div
              aria-hidden="true"
              style={{
                background: `linear-gradient(to left, ${activeAmbientBg} 0%, transparent 100%)`,
              }}
              className="pointer-events-none absolute inset-y-0 right-0 z-25 w-12 xl:w-16"
            />

            {/* Mouse-Following Circular Cursor (Frosted Hover -> Solid Black Drag -> Tiny 10px Black Dot on Release) */}
            {(cursorVisible || isDragging || cursorPhase === "releasing") &&
              !inspectMode && (
                <div
                  ref={cursorElRef}
                  data-drag-cursor="true"
                  data-dragging={isDragging ? "true" : "false"}
                  data-cursor-phase={cursorPhase}
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 left-0 z-40 will-change-transform"
                >
                  <div
                    className={`flex h-[68px] w-[68px] items-center justify-center rounded-full border font-sans text-[10.5px] font-medium tracking-[0.06em] transition-[background-color,color,border-color,transform,box-shadow] ${
                      cursorPhase === "releasing"
                        ? "scale-[0.15] border-transparent bg-[#111111] text-white shadow-none duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
                        : cursorPhase === "dragging"
                          ? "scale-95 border-transparent bg-[#111111] text-white shadow-[0_10px_28px_rgba(0,0,0,0.22)] duration-150 ease-out"
                          : cursorMode === "view"
                            ? "scale-105 border-black/10 bg-white/75 text-[#111111] shadow-[0_6px_24px_rgba(0,0,0,0.08)] backdrop-blur-md duration-200 ease-out"
                            : "scale-100 border-black/10 bg-white/75 text-[#111111] shadow-[0_6px_24px_rgba(0,0,0,0.08)] backdrop-blur-md duration-200 ease-out"
                    }`}
                  >
                    <span
                      className={`transition-opacity duration-75 ${
                        cursorPhase === "releasing"
                          ? "opacity-0"
                          : "opacity-100"
                      }`}
                    >
                      {cursorPhase === "dragging"
                        ? "‹ DRAG ›"
                        : cursorMode === "view"
                          ? "VIEW"
                          : "‹ DRAG ›"}
                    </span>
                  </div>
                </div>
              )}

            {/* 9-Slot Sliding Virtual Window Around Continuous 8-Slot 360° Ring */}
            {virtualSlots.map((slotIndex) => {
              const lookIdx = wrapMod(slotIndex, looks.length);
              const look = looks[lookIdx];
              const framing = getAvatarFraming(look.modelImage);
              const isFrontSlot = slotIndex === baseSlot;
              const initialOffset = slotIndex - baseSlot;
              const initialStyle = computeOrbitalSlotStyles(
                initialOffset,
                framing,
                inspectMode ? 1 : 0
              );

              const reflectionTopPct = +(100 - framing.bottomPadPct * 2).toFixed(
                2
              );
              const maskStartPct = framing.bottomPadPct;
              const maskMidPct = +(framing.bottomPadPct + 6.5).toFixed(2);
              const maskEndPct = +(framing.bottomPadPct + 19.5).toFixed(2);
              const reflectionMask = `linear-gradient(to bottom, rgba(0,0,0,0.84) ${maskStartPct}%, rgba(0,0,0,0.44) ${maskMidPct}%, rgba(0,0,0,0) ${maskEndPct}%)`;

              return (
                <div
                  key={slotIndex}
                  data-orbit-slot={slotIndex}
                  ref={(el) => {
                    if (el) {
                      slotOuterMapRef.current.set(slotIndex, el);
                      slotFramingMapRef.current.set(slotIndex, framing);
                    } else {
                      slotOuterMapRef.current.delete(slotIndex);
                      slotFramingMapRef.current.delete(slotIndex);
                    }
                  }}
                  style={{
                    zIndex: initialStyle.zIndex,
                    transform: `translate3d(${initialStyle.xPct.toFixed(3)}%, 0, 0)`,
                  }}
                  className="pointer-events-none absolute inset-x-0 bottom-[38px] flex justify-center will-change-transform xl:bottom-[44px]"
                >
                  <div
                    ref={(el) => {
                      if (el) {
                        slotInnerMapRef.current.set(slotIndex, el);
                      } else {
                        slotInnerMapRef.current.delete(slotIndex);
                      }
                    }}
                    onMouseEnter={() => {
                      if (inspectMode || isDraggingRef.current) return;
                      const liveDist = Math.abs(
                        slotIndex - currentFloatRef.current
                      );
                      setCursorMode(liveDist < 0.35 ? "view" : "drag");
                    }}
                    onMouseLeave={() => {
                      if (!inspectMode && !isDraggingRef.current) {
                        setCursorMode("drag");
                      }
                    }}
                    onClick={() => {
                      if (totalDragPxRef.current >= CLICK_DRAG_LIMIT_PX) return;
                      const liveDist = Math.abs(
                        slotIndex - currentFloatRef.current
                      );
                      if (liveDist < 0.35) {
                        if (!inspectMode) {
                          setInspectMode(true);
                          cursorVisibleRef.current = false;
                          setCursorVisible(false);
                        }
                      } else if (!inspectMode && liveDist <= 2.3) {
                        settleOnSlot(slotIndex);
                      }
                    }}
                    style={{
                      transform: `translate3d(0, ${initialStyle.yPct.toFixed(3)}%, 0) scale(${initialStyle.scale.toFixed(4)})`,
                      filter:
                        initialStyle.blurPx <= 0.05
                          ? "none"
                          : `blur(${initialStyle.blurPx.toFixed(2)}px)`,
                      opacity: initialStyle.opacity,
                      pointerEvents: initialStyle.interactive ? "auto" : "none",
                    }}
                    className="relative flex h-[78vh] max-h-[820px] min-h-[580px] w-[420px] origin-bottom items-end justify-center will-change-[transform,filter,opacity] xl:h-[82vh] xl:w-[470px]"
                  >
                    {/* Avatar Body Wrapper — Unified Shoe Baseline + Floor Mirror Reflection */}
                    <div
                      style={{
                        transform: `translate3d(0, ${framing.bottomPadPct}%, 0)`,
                      }}
                      className="relative h-full w-full"
                    >
                      {/* Floor Mirror Reflection (Inherits Slot Scale, Blur & Opacity Naturally) */}
                      <div
                        aria-hidden="true"
                        style={{
                          top: `${reflectionTopPct}%`,
                          height: "100%",
                          maskImage: reflectionMask,
                          WebkitMaskImage: reflectionMask,
                        }}
                        className="pointer-events-none absolute inset-x-0 z-0 overflow-hidden"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={look.modelImage}
                          alt=""
                          draggable={false}
                          style={{
                            transform: "scaleY(-1)",
                            filter: "blur(0.85px)",
                            opacity: 0.26,
                          }}
                          className="h-full w-full object-contain object-bottom"
                        />
                      </div>

                      {/* Subtle Studio Floor Contact Shadow Directly Under Shoes */}
                      <div
                        aria-hidden="true"
                        style={{
                          bottom: `${Math.max(0, framing.bottomPadPct - 0.8)}%`,
                          background:
                            "radial-gradient(ellipse at center, rgba(0,0,0,0.12) 0%, rgba(0,0,0,0.04) 48%, rgba(0,0,0,0) 76%)",
                        }}
                        className="pointer-events-none absolute left-1/2 z-10 h-4 w-[42%] -translate-x-1/2"
                      />

                      {/* Full-Body Avatar Image */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={look.modelImage}
                        alt={look.title}
                        draggable={false}
                        className="relative z-10 h-full w-full object-contain object-bottom"
                      />

                      {/* Numbered Circular Pins (1–5+) in Pin Inspect Mode on Front Active Slot */}
                      <AnimatePresence>
                        {isFrontSlot &&
                          inspectMode &&
                          look.pieces.map((piece, pIdx) => {
                            const isPinActive =
                              hoveredPinId === piece.hotspotId;

                            return (
                              <motion.div
                                key={piece.hotspotId}
                                initial={{ opacity: 0, scale: 0.45 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.45 }}
                                transition={{
                                  duration: 0.22,
                                  delay: pIdx * 0.04,
                                  ease: EASE_EDITORIAL,
                                }}
                                style={{
                                  left: `${piece.xPercent}%`,
                                  top: `${piece.yPercent}%`,
                                }}
                                className="absolute z-40 -translate-x-1/2 -translate-y-1/2"
                              >
                                <button
                                  type="button"
                                  onMouseEnter={() =>
                                    setHoveredPinId(piece.hotspotId)
                                  }
                                  onMouseLeave={() => setHoveredPinId(null)}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setHoveredPinId((curr) =>
                                      curr === piece.hotspotId
                                        ? null
                                        : piece.hotspotId
                                    );
                                  }}
                                  aria-label={`Inspect piece ${piece.pinNumber}: ${piece.name}`}
                                  className={`relative flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border font-sans text-[11px] font-medium shadow-sm tabular-nums transition-[transform,background-color,color,border-color] duration-150 ${
                                    isPinActive
                                      ? "scale-110 border-[#111111] bg-[#111111] text-white"
                                      : "border-[#111111]/80 bg-white/95 text-[#111111] hover:border-[#111111] hover:bg-[#111111] hover:text-white"
                                  }`}
                                >
                                  {isPinActive && (
                                    <span className="pointer-events-none absolute -inset-1.5 rounded-full border border-[#111111]/25" />
                                  )}
                                  <span>{piece.pinNumber}</span>
                                </button>

                                <AnimatePresence>
                                  {isPinActive && (
                                    <motion.div
                                      initial={{ opacity: 0, y: 5 }}
                                      animate={{ opacity: 1, y: 0 }}
                                      exit={{ opacity: 0, y: 3 }}
                                      transition={{ duration: 0.14 }}
                                      className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 w-44 -translate-x-1/2 rounded-[6px] border border-black/[0.08] bg-white/95 px-3 py-2 text-left shadow-lg backdrop-blur-md"
                                    >
                                      <p className="truncate font-sans text-[11px] font-medium text-[#111111]">
                                        {piece.name}
                                      </p>
                                      <p className="mt-0.5 font-sans text-[11px] text-[#525252] tabular-nums">
                                        {formatPrice(piece.price)}
                                      </p>
                                    </motion.div>
                                  )}
                                </AnimatePresence>
                              </motion.div>
                            );
                          })}
                      </AnimatePresence>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* BOTTOM NAVIGATION BAR: ← [01 02 03 Look Name 04 05 06] ... [▶/||] [→] */}
          <div className="relative z-30 flex items-center justify-between px-8 pt-1 pb-5 xl:px-10">
            <div className="flex items-end gap-5">
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous look"
                className="flex h-9 w-9 cursor-pointer items-center justify-center text-[#111111]/75 transition-[color,transform] duration-150 hover:text-[#111111] active:scale-95"
              >
                <ArrowLeft className="h-[17px] w-[17px]" strokeWidth={1.35} />
              </button>

              <div className="flex items-end gap-2">
                {looks.map((look, idx) => {
                  const isActive = idx === safeIndex;
                  const isPast = idx < safeIndex;
                  const num = String(idx + 1).padStart(2, "0");

                  return (
                    <button
                      key={look.id}
                      type="button"
                      onClick={() => {
                        jumpToLookIndex(idx);
                        setInspectMode(false);
                      }}
                      aria-label={`Look ${num}: ${look.title}`}
                      className="group flex cursor-pointer flex-col items-start gap-2 pb-1 text-left focus:outline-none"
                    >
                      <span
                        className={`relative block h-[1.5px] overflow-hidden bg-black/12 transition-[width] duration-300 ${
                          isActive ? "w-full min-w-[110px]" : "w-8"
                        }`}
                      >
                        {isPast && (
                          <span className="absolute inset-0 bg-[#111111]/35" />
                        )}
                        {isActive && (
                          <span
                            key={`fill-${safeIndex}-${sweepKey}`}
                            style={{
                              transformOrigin: "left",
                              animation: `dreevvProgressFill ${AUTOPLAY_MS}ms linear forwards`,
                              animationPlayState: isEffectivelyPaused
                                ? "paused"
                                : "running",
                            }}
                            className="absolute inset-0 bg-[#111111]"
                          />
                        )}
                      </span>

                      <span
                        className={`inline-flex items-center gap-2 font-sans text-[11px] leading-none tracking-[0.04em] tabular-nums transition-colors duration-150 ${
                          isActive
                            ? "font-medium text-[#111111]"
                            : "font-normal text-[#A3A3A3] group-hover:text-[#111111]"
                        }`}
                      >
                        <span>{num}</span>
                        <AnimatePresence initial={false}>
                          {isActive && (
                            <motion.span
                              key={`title-${look.id}`}
                              initial={{ opacity: 0, width: 0 }}
                              animate={{ opacity: 1, width: "auto" }}
                              exit={{ opacity: 0, width: 0 }}
                              transition={{
                                duration: 0.32,
                                ease: EASE_EDITORIAL,
                              }}
                              className="overflow-hidden pr-2 font-sans text-[12px] font-normal tracking-normal whitespace-nowrap text-[#111111]"
                            >
                              {look.title}
                            </motion.span>
                          )}
                        </AnimatePresence>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsUserPaused((p) => !p)}
                title={isUserPaused ? "Play auto-run" : "Pause auto-run"}
                aria-label={isUserPaused ? "Play auto-run" : "Pause auto-run"}
                className="flex h-9 w-9 cursor-pointer items-center justify-center text-[#111111]/80 transition-[color,transform] duration-150 hover:text-[#111111] active:scale-95"
              >
                {isUserPaused ? (
                  <Play
                    className="ml-0.5 h-3.5 w-3.5 fill-current"
                    strokeWidth={1.5}
                  />
                ) : (
                  <Pause className="h-3.5 w-3.5 fill-current" strokeWidth={1.5} />
                )}
              </button>

              <button
                type="button"
                onClick={goNext}
                aria-label="Next look"
                className="flex h-9 w-9 cursor-pointer items-center justify-center text-[#111111]/75 transition-[color,transform] duration-150 hover:text-[#111111] active:scale-95"
              >
                <ArrowRight className="h-[17px] w-[17px]" strokeWidth={1.35} />
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT PANEL (In this look — Uniform Tall Cards + Crisp Header Breathing Room + Near-Full-Height Box-Free Photos) */}
        <aside className="relative z-40 flex w-[348px] shrink-0 flex-col justify-between bg-transparent px-6 py-6 xl:w-[382px]">
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="mb-5 flex items-baseline justify-between border-b border-black/[0.06] pb-3">
              <h3 className="font-sans text-[15px] font-normal text-[#111111]">
                In this look
              </h3>
              <span className="font-sans text-[10.5px] font-normal tracking-[0.09em] text-[#8A8A8A] uppercase tabular-nums">
                {displayedLook.pieces.length}{" "}
                {displayedLook.pieces.length === 1 ? "PIECE" : "PIECES"}
              </span>
            </div>

            <div
              key={`cards-${displayedLook.id}-${sweepKey}`}
              data-card-phase={cardPhase}
              className={`dreevv-lookbook-scroll -mx-1 flex min-h-0 flex-1 flex-col gap-3.5 px-1 py-1 ${
                pieceCount >= 5 ? "overflow-y-auto pr-1.5" : "overflow-visible"
              }`}
            >
              {displayedLook.pieces.map((piece, idx) => {
                const isHighlighted = hoveredPinId === piece.hotspotId;
                const chosenSize = getSizeForPiece(piece);
                const isSizePickerOpen = sizePickerPieceId === piece.hotspotId;
                const wasAdded = justAddedId === piece.hotspotId;
                const shouldCascade =
                  sweepKey > 0 && cardPhase === "entering";

                return (
                  <div
                    key={piece.hotspotId}
                    style={
                      shouldCascade
                        ? { animationDelay: `${idx * 65}ms` }
                        : undefined
                    }
                    onMouseEnter={() => setHoveredPinId(piece.hotspotId)}
                    onMouseLeave={() => setHoveredPinId(null)}
                    className={`${
                      shouldCascade ? "dreevv-card-reveal" : ""
                    } group relative flex min-h-[116px] shrink-0 flex-col justify-center overflow-hidden rounded-[6px] border bg-[#FFFFFF] px-3 py-2.5 transition-[transform,box-shadow,border-color] duration-300 ease-out hover:-translate-y-[3px] hover:border-black/15 hover:shadow-[0_14px_30px_rgba(0,0,0,0.09)] xl:min-h-[124px] xl:px-3.5 xl:py-3 ${
                      isHighlighted
                        ? "border-black/15 shadow-[0_14px_30px_rgba(0,0,0,0.09)]"
                        : "border-transparent shadow-[0_1px_4px_rgba(0,0,0,0.04)]"
                    }`}
                  >
                    {/* Subtle Glossy Diagonal Sheen Paired With Sequential Cascade Entry */}
                    {shouldCascade && (
                      <span
                        aria-hidden="true"
                        style={{
                          animationDelay: `${idx * 65 + 50}ms`,
                          background:
                            "linear-gradient(115deg, transparent 20%, rgba(255,255,255,0.88) 50%, transparent 80%)",
                        }}
                        className="dreevv-card-shimmer pointer-events-none absolute inset-y-0 left-0 z-20 w-[62%]"
                      />
                    )}

                    <div
                      className={`relative z-10 flex items-center gap-3.5 transition-opacity duration-[110ms] ease-out ${
                        cardPhase === "exiting" ? "opacity-0" : "opacity-100"
                      }`}
                    >
                      <Link
                        href={`/product/${piece.slug}`}
                        className="relative h-[102px] w-[98px] shrink-0 overflow-hidden bg-transparent p-1 xl:h-[110px] xl:w-[106px]"
                      >
                        {piece.image ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={piece.image}
                            alt={piece.name}
                            loading="lazy"
                            className="h-full w-full scale-[1.06] object-contain object-center transition-transform duration-300 ease-out group-hover:scale-[1.13]"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[9px] text-[#A3A3A3]">
                            IMG
                          </div>
                        )}

                        {piece.isNew && (
                          <span className="absolute top-1 left-1 bg-[#111111] px-1.5 py-[2px] font-sans text-[9px] leading-none font-medium tracking-wider text-white uppercase transition-[transform,background-color] duration-200 group-hover:scale-[1.04] group-hover:bg-[#000000]">
                            NEW
                          </span>
                        )}

                        <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full border border-black/10 bg-white font-sans text-[9px] leading-none font-medium text-[#111111] shadow-sm tabular-nums transition-transform duration-200 group-hover:scale-105">
                          {piece.pinNumber}
                        </span>
                      </Link>

                      <div className="min-w-0 flex-1 py-0.5">
                        <p className="truncate font-sans text-[10px] font-normal tracking-[0.08em] text-[#8A8A8A] uppercase">
                          {piece.brand}
                        </p>
                        <Link
                          href={`/product/${piece.slug}`}
                          className="mt-0.5 block truncate font-sans text-[13.5px] font-normal text-[#111111] hover:underline"
                        >
                          {piece.name}
                        </Link>
                        <div className="mt-1 flex items-center gap-1.5 tabular-nums">
                          <span className="font-sans text-[13.5px] font-normal text-[#3F3F46]">
                            {formatPrice(piece.price)}
                          </span>
                          {piece.originalPrice &&
                            piece.originalPrice > piece.price && (
                              <span className="font-sans text-[11px] text-[#A3A3A3] line-through">
                                {formatPrice(piece.originalPrice)}
                              </span>
                            )}
                        </div>
                        {!piece.inStock && (
                          <p className="mt-0.5 font-sans text-[10px] text-[#A3A3A3]">
                            Out of stock
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={!piece.inStock}
                        onClick={() => handleQuickAddClick(piece)}
                        aria-label={`Add ${piece.name} to bag`}
                        className={`mt-auto flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full transition-[color,background-color,transform] duration-200 active:scale-90 disabled:cursor-not-allowed disabled:opacity-30 ${
                          wasAdded
                            ? "bg-emerald-50 text-emerald-700"
                            : "text-[#525252] group-hover:bg-black/[0.06] group-hover:text-[#111111] hover:bg-[#111111] hover:text-white"
                        }`}
                      >
                        {wasAdded ? (
                          <Check className="h-4 w-4" strokeWidth={1.8} />
                        ) : (
                          <Plus className="h-4 w-4" strokeWidth={1.55} />
                        )}
                      </button>
                    </div>

                    <AnimatePresence initial={false}>
                      {isSizePickerOpen && piece.inStock && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.16 }}
                          className="relative z-10 overflow-hidden"
                        >
                          <div className="mt-2.5 flex flex-wrap items-center gap-1 border-t border-black/[0.06] pt-2">
                            <span className="mr-1 font-sans text-[10px] text-[#8A8A8A]">
                              Size:
                            </span>
                            {piece.sizes.map((sz) => {
                              const soldOut = sz.stock <= 0;
                              const isSelected = chosenSize === sz.size;
                              return (
                                <button
                                  key={sz.size}
                                  type="button"
                                  disabled={soldOut}
                                  onClick={() =>
                                    handleChooseSizeAndAdd(piece, sz.size)
                                  }
                                  className={`cursor-pointer rounded-[3px] border px-2 py-0.5 font-sans text-[10px] uppercase transition-colors ${
                                    soldOut
                                      ? "cursor-not-allowed border-[#EFEFEF] text-[#CCCCCC] line-through"
                                      : isSelected
                                        ? "border-[#111111] bg-[#111111] text-white"
                                        : "border-black/10 bg-[#FAFAFA] text-[#3F3F46] hover:border-[#111111] hover:bg-[#111111] hover:text-white"
                                  }`}
                                >
                                  {sz.size}
                                </button>
                              );
                            })}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bottom Bundle Footer */}
          <div className="mt-3 pt-2">
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <p className="font-sans text-[13px] font-medium text-[#111111]">
                  Complete the look
                </p>
                {activeBundleDiscountPct > 0 ? (
                  <p className="mt-0.5 font-sans text-[11px] text-[#737373]">
                    Bundle all {activeLook.pieces.length} and save{" "}
                    {activeBundleDiscountPct}%
                  </p>
                ) : (
                  <p className="mt-0.5 font-sans text-[11px] text-[#737373]">
                    {inStockPieces.length} of {activeLook.pieces.length} pieces
                    available
                  </p>
                )}
              </div>

              <div className="text-right tabular-nums">
                {activeBundleDiscountPct > 0 && (
                  <span className="mr-1.5 font-sans text-[11px] text-[#9CA3AF] line-through">
                    {formatPrice(bundleSubtotal)}
                  </span>
                )}
                <span className="font-sans text-[15px] font-semibold text-[#111111]">
                  {formatPrice(bundleFinalTotal)}
                </span>
              </div>
            </div>

            <button
              type="button"
              disabled={inStockPieces.length === 0}
              onClick={handleAddFullLook}
              className="mt-3 flex h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-[4px] bg-[#0F0F0F] px-4 font-sans text-[13px] font-normal text-white transition-[background-color,transform] duration-150 hover:bg-[#222222] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span>Add full look to bag</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.6} />
            </button>
          </div>
        </aside>
      </div>

      {/* ===================== SEAMLESS MOBILE VIEW (< lg) ON AMBIENT STUDIO CANVAS ===================== */}
      <div className="block w-full bg-transparent px-4 pt-7 pb-9 sm:px-6 lg:hidden">
        <div className="relative z-10 flex items-start justify-between gap-3">
          <div>
            <h2 className="font-sans text-[30px] leading-[1.06] font-normal tracking-[-0.025em] text-[#111111]">
              Try the Look.
            </h2>
            <p className="mt-1.5 font-sans text-[12px] font-normal text-[#737373]">
              Six looks, styled head to toe. Tap a pin to see the piece.
            </p>
          </div>

          {inspectMode && (
            <button
              type="button"
              onClick={() => {
                setInspectMode(false);
                setHoveredPinId(null);
              }}
              aria-label="Exit look inspect mode"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-black/10 bg-white text-[#111111] shadow-sm"
            >
              <X className="h-4 w-4" strokeWidth={1.6} />
            </button>
          )}
        </div>

        {/* Mobile Tall Depth Avatar Stage With 1:1 Continuous Touch Tracking & Smart Vertical Scroll Lock */}
        <div
          onPointerDown={handleMobilePointerDown}
          onPointerMove={handleMobilePointerMove}
          onPointerUp={finishMobilePointer}
          onPointerCancel={finishMobilePointer}
          style={{ touchAction: "pan-y" }}
          className="relative mt-1 flex h-[450px] w-full items-end justify-center overflow-hidden bg-transparent select-none sm:h-[500px]"
        >
          {mobileVirtualSlots.map((slotIndex) => {
            const lookIdx = wrapMod(slotIndex, looks.length);
            const look = looks[lookIdx];
            const framing = getAvatarFraming(look.modelImage);
            const isCenter = slotIndex === Math.round(targetFloatRef.current);
            const initialStyles = computeMobileSlotStyles(
              slotIndex - currentFloatRef.current,
              framing,
              inspectMode ? 1 : 0
            );
            const reflectionTopPct = +(100 - framing.bottomPadPct * 2).toFixed(
              2
            );
            const mobMaskStart = framing.bottomPadPct;
            const mobMaskMid = +(framing.bottomPadPct + 6).toFixed(2);
            const mobMaskEnd = +(framing.bottomPadPct + 18).toFixed(2);
            const mobReflectionMask = `linear-gradient(to bottom, rgba(0,0,0,0.8) ${mobMaskStart}%, rgba(0,0,0,0.4) ${mobMaskMid}%, rgba(0,0,0,0) ${mobMaskEnd}%)`;

            return (
              <div
                key={`mob-slot-${slotIndex}`}
                ref={(el) => {
                  if (el) {
                    mobileSlotOuterMapRef.current.set(slotIndex, el);
                    mobileSlotFramingMapRef.current.set(slotIndex, framing);
                  } else {
                    mobileSlotOuterMapRef.current.delete(slotIndex);
                    mobileSlotFramingMapRef.current.delete(slotIndex);
                  }
                }}
                style={{
                  zIndex: initialStyles.zIndex,
                  transform: `translate3d(${initialStyles.xPct.toFixed(3)}%, 0, 0)`,
                }}
                className="pointer-events-none absolute inset-x-0 bottom-5 flex h-[86%] justify-center will-change-transform"
              >
                <div
                  ref={(el) => {
                    if (el) {
                      mobileSlotInnerMapRef.current.set(slotIndex, el);
                    } else {
                      mobileSlotInnerMapRef.current.delete(slotIndex);
                    }
                  }}
                  onClick={() => {
                    if (performance.now() < mobileSuppressClickUntilRef.current) {
                      return;
                    }
                    if (mobileTotalMoveRef.current >= MOBILE_AXIS_LOCK_PX) {
                      return;
                    }
                    if (isCenter) {
                      setInspectMode((prev) => !prev);
                      setHoveredPinId(null);
                    } else if (!inspectMode) {
                      settleOnSlot(slotIndex);
                    }
                  }}
                  style={{
                    transform: `translate3d(0, ${initialStyles.yPct.toFixed(3)}%, 0) scale(${initialStyles.scale.toFixed(4)})`,
                    filter:
                      initialStyles.blurPx <= 0.05
                        ? "none"
                        : `blur(${initialStyles.blurPx.toFixed(2)}px)`,
                    opacity: initialStyles.opacity,
                    pointerEvents: initialStyles.interactive ? "auto" : "none",
                  }}
                  className="relative flex h-full w-[285px] origin-bottom items-end justify-center will-change-transform sm:w-[325px]"
                >
                  <div
                    style={{
                      transform: `translate3d(0, ${framing.bottomPadPct}%, 0)`,
                    }}
                    className="relative h-full w-full"
                  >
                    <div
                      aria-hidden="true"
                      style={{
                        top: `${reflectionTopPct}%`,
                        height: "100%",
                        maskImage: mobReflectionMask,
                        WebkitMaskImage: mobReflectionMask,
                      }}
                      className="pointer-events-none absolute inset-x-0 z-0 overflow-hidden"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={look.modelImage}
                        alt=""
                        draggable={false}
                        style={{
                          transform: "scaleY(-1)",
                          filter: "blur(0.85px)",
                          opacity: isCenter ? 0.25 : 0.18,
                        }}
                        className="h-full w-full object-contain object-bottom"
                      />
                    </div>

                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={look.modelImage}
                      alt={look.title}
                      draggable={false}
                      className="relative z-10 h-full w-full object-contain object-bottom"
                    />

                    <AnimatePresence>
                      {isCenter &&
                        inspectMode &&
                        look.pieces.map((piece) => {
                          const isPinActive = hoveredPinId === piece.hotspotId;
                          return (
                            <motion.button
                              key={piece.hotspotId}
                              type="button"
                              initial={{ opacity: 0, scale: 0.5 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={{ opacity: 0, scale: 0.5 }}
                              style={{
                                left: `${piece.xPercent}%`,
                                top: `${piece.yPercent}%`,
                              }}
                              onClick={(e) => {
                                e.stopPropagation();
                                setHoveredPinId((curr) =>
                                  curr === piece.hotspotId
                                    ? null
                                    : piece.hotspotId
                                );
                              }}
                              className={`absolute z-40 flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border font-sans text-[11px] font-medium shadow-sm tabular-nums ${
                                isPinActive
                                  ? "border-[#111111] bg-[#111111] text-white"
                                  : "border-[#111111]/80 bg-white/95 text-[#111111]"
                              }`}
                            >
                              {piece.pinNumber}
                            </motion.button>
                          );
                        })}
                    </AnimatePresence>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Mobile Look Meta + Play/Pause & Arrows + Progress Track */}
        <div className="mt-2">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="font-sans text-[14px] font-medium text-[#111111]">
                {activeLook.title}
              </span>
              <span className="ml-2 font-sans text-[10.5px] tracking-[0.09em] text-[#8A8A8A] uppercase tabular-nums">
                {String(safeIndex + 1).padStart(2, "0")} /{" "}
                {String(looks.length).padStart(2, "0")}
              </span>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous look"
                className="flex h-9 w-9 items-center justify-center text-[#111111]/75"
              >
                <ArrowLeft className="h-4 w-4" strokeWidth={1.4} />
              </button>
              <button
                type="button"
                onClick={() => setIsUserPaused((p) => !p)}
                aria-label={isUserPaused ? "Play auto-run" : "Pause auto-run"}
                className="flex h-9 w-9 items-center justify-center text-[#111111]/80"
              >
                {isUserPaused ? (
                  <Play
                    className="ml-0.5 h-3 w-3 fill-current"
                    strokeWidth={1.5}
                  />
                ) : (
                  <Pause className="h-3 w-3 fill-current" strokeWidth={1.5} />
                )}
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Next look"
                className="flex h-9 w-9 items-center justify-center text-[#111111]/75"
              >
                <ArrowRight className="h-4 w-4" strokeWidth={1.4} />
              </button>
            </div>
          </div>

          <div className="mt-1.5 grid grid-cols-6 gap-1.5">
            {looks.map((look, idx) => (
              <button
                key={look.id}
                type="button"
                aria-label={`Go to look ${idx + 1}`}
                onClick={() => {
                  jumpToLookIndex(idx);
                  setInspectMode(false);
                }}
                className="py-1"
              >
                <span className="relative block h-[1.5px] w-full overflow-hidden bg-black/12">
                  {idx < safeIndex && (
                    <span className="absolute inset-0 bg-[#111111]/35" />
                  )}
                  {idx === safeIndex && (
                    <span
                      key={`mob-fill-${safeIndex}-${sweepKey}`}
                      style={{
                        transformOrigin: "left",
                        animation: `dreevvProgressFill ${AUTOPLAY_MS}ms linear forwards`,
                        animationPlayState: isEffectivelyPaused
                          ? "paused"
                          : "running",
                      }}
                      className="absolute inset-0 bg-[#111111]"
                    />
                  )}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Mobile Pure White Floating Horizontal Product Cards */}
        <div
          key={`mob-cards-${displayedLook.id}-${sweepKey}`}
          className="mt-3.5 flex snap-x snap-mandatory gap-2.5 overflow-x-auto pb-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {displayedLook.pieces.map((piece, idx) => {
            const wasAdded = justAddedId === piece.hotspotId;
            const isHighlighted = hoveredPinId === piece.hotspotId;
            const shouldCascade = sweepKey > 0 && cardPhase === "entering";

            return (
              <div
                key={piece.hotspotId}
                style={
                  shouldCascade
                    ? { animationDelay: `${idx * 65}ms` }
                    : undefined
                }
                className={`${
                  shouldCascade ? "dreevv-card-reveal" : ""
                } relative flex w-[240px] shrink-0 snap-start items-center gap-3 overflow-hidden rounded-[6px] bg-[#FFFFFF] p-2.5 shadow-[0_1px_4px_rgba(0,0,0,0.04)] ${
                  isHighlighted ? "ring-1 ring-black/20" : ""
                }`}
              >
                <div
                  className={`flex w-full items-center gap-3 transition-opacity duration-[110ms] ease-out ${
                    cardPhase === "exiting" ? "opacity-0" : "opacity-100"
                  }`}
                >
                  <Link
                    href={`/product/${piece.slug}`}
                    className="relative h-[70px] w-[68px] shrink-0 overflow-hidden bg-transparent"
                  >
                    {piece.image && (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={piece.image}
                        alt={piece.name}
                        loading="lazy"
                        className="h-full w-full object-contain"
                      />
                    )}
                    {piece.isNew && (
                      <span className="absolute top-0.5 left-0.5 bg-[#111111] px-1 py-[2px] font-sans text-[8px] leading-none font-medium tracking-wider text-white uppercase">
                        NEW
                      </span>
                    )}
                    <span className="absolute top-0.5 right-0.5 flex h-4 w-4 items-center justify-center rounded-full border border-black/10 bg-white font-sans text-[9px] leading-none font-medium text-[#111111] shadow-sm tabular-nums">
                      {piece.pinNumber}
                    </span>
                  </Link>

                  <div className="min-w-0 flex-1">
                    <p className="truncate font-sans text-[9.5px] tracking-[0.08em] text-[#8A8A8A] uppercase">
                      {piece.brand}
                    </p>
                    <Link
                      href={`/product/${piece.slug}`}
                      className="mt-0.5 block truncate font-sans text-[12.5px] font-normal text-[#111111]"
                    >
                      {piece.name}
                    </Link>
                    <span className="mt-0.5 block font-sans text-[12.5px] text-[#3F3F46] tabular-nums">
                      {formatPrice(piece.price)}
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={!piece.inStock}
                    onClick={() =>
                      addPieceWithSize(piece, getSizeForPiece(piece))
                    }
                    aria-label={`Add ${piece.name} to bag`}
                    className="mt-auto flex h-8 w-8 shrink-0 items-center justify-center text-[#525252] active:scale-90 disabled:opacity-30"
                  >
                    {wasAdded ? (
                      <Check
                        className="h-4 w-4 text-emerald-700"
                        strokeWidth={1.8}
                      />
                    ) : (
                      <Plus className="h-4 w-4" strokeWidth={1.5} />
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Mobile Full-Width Sharp Black CTA */}
        <div className="mt-4">
          {activeBundleDiscountPct > 0 && (
            <p className="mb-1.5 text-center font-sans text-[11px] text-[#737373]">
              Bundle all {activeLook.pieces.length} and save{" "}
              {activeBundleDiscountPct}%
            </p>
          )}
          <button
            type="button"
            disabled={inStockPieces.length === 0}
            onClick={handleAddFullLook}
            className="flex h-[46px] w-full items-center justify-center gap-2 rounded-[4px] bg-[#0F0F0F] font-sans text-[13px] font-normal text-white transition-[background-color,transform] duration-150 active:scale-[0.99] active:bg-[#222222] disabled:opacity-40"
          >
            <span>Add full look — {formatPrice(bundleFinalTotal)}</span>
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.6} />
          </button>
        </div>
      </div>
    </section>
  );
}
