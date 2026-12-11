"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type PanInfo,
} from "framer-motion";
import {
  Check,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import { formatPrice, STORE_CONFIG } from "@/src/config/store";

export interface CartItem {
  key: string;
  productId?: string;
  variantId?: string;
  name: string;
  size: string;
  price: number;
  colorName?: string;
  image?: string;
  quantity: number;
}

export interface CartLookBundle {
  lookId: string;
  lookTitle: string;
  discountPercent: number;
  requiredProductIds: string[];
}

export interface AppliedLookBundle {
  lookId: string;
  lookTitle: string;
  discountPercent: number;
  discountAmount: number;
}

interface ToastNotification {
  id: number;
  name: string;
  size: string;
  price: number;
  colorName?: string;
}

interface CartContextValue {
  items: CartItem[];
  cartCount: number;
  subtotal: number;
  bundleDiscountAmount: number;
  finalTotal: number;
  appliedBundles: AppliedLookBundle[];
  isCartOpen: boolean;
  wishlistIds: string[];
  openCart: () => void;
  closeCart: () => void;
  addToCart: (item: {
    productId?: string;
    variantId?: string;
    name: string;
    size: string;
    price: number;
    colorName?: string;
    image?: string;
  }) => void;
  addBundleToCart: (bundle: {
    lookId: string;
    lookTitle: string;
    discountPercent: number;
    items: {
      productId: string;
      name: string;
      size: string;
      price: number;
      colorName?: string;
      image?: string;
    }[];
  }) => void;
  updateQuantity: (key: string, delta: number) => void;
  removeItem: (key: string) => void;
  toggleWishlist: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;
}

const CartContext = createContext<CartContextValue | null>(null);

const INITIAL_CART_ITEMS: CartItem[] = [
  {
    key: "adidas-handball-spezial-suede::42::Core Black / Gum",
    name: "Adidas Handball Spezial Suede",
    size: "42",
    price: 4490,
    colorName: "Core Black / Gum",
    image:
      "https://images.unsplash.com/photo-1608231387042-66d1773070a5?auto=format&fit=crop&w=400&q=80",
    quantity: 1,
  },
  {
    key: "dreevv-480gsm-boxy-hoodie::L::Charcoal Gray",
    name: "Dreevv 480GSM Heavyweight Boxy Hoodie",
    size: "L",
    price: 2890,
    colorName: "Charcoal Gray",
    image:
      "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=400&q=80",
    quantity: 1,
  },
];

function CartDrawerSheet({
  items,
  subtotal,
  bundleDiscountAmount,
  finalTotal,
  appliedBundles,
  onClose,
  onUpdateQty,
  onRemove,
  onClearCart,
}: {
  items: CartItem[];
  subtotal: number;
  bundleDiscountAmount: number;
  finalTotal: number;
  appliedBundles: AppliedLookBundle[];
  onClose: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemove: (key: string) => void;
  onClearCart: () => void;
}) {
  const prefersReducedMotion = useReducedMotion();
  const [orderNumber, setOrderNumber] = useState<string | null>(null);
  const [deliveryZone, setDeliveryZone] = useState<"inside" | "outside">(
    "inside"
  );
  const deliveryFee =
    deliveryZone === "inside"
      ? STORE_CONFIG.delivery.insideKhulnaFee
      : STORE_CONFIG.delivery.outsideKhulnaFee;
  const totalWithDelivery = finalTotal + deliveryFee;

  const dragX = useMotionValue(0);
  const backdropOpacity = useTransform(dragX, [0, 360], [1, 0]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      window.removeEventListener("keydown", handleKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  const handleDragEnd = (
    _: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (info.offset.x > 100 || info.velocity.x > 450) {
      onClose();
    } else {
      animate(dragX, 0, {
        type: "spring",
        bounce: 0.15,
        duration: 0.35,
        velocity: info.velocity.x,
      });
    }
  };

  const [isPlacingOrder, setIsPlacingOrder] = useState(false);

  const handlePlaceOrder = () => {
    if (isPlacingOrder) return;
    setIsPlacingOrder(true);
    window.setTimeout(() => {
      const randomCode = Math.floor(1000 + Math.random() * 9000);
      setOrderNumber(`DV-${randomCode}`);
      setIsPlacingOrder(false);
      onClearCart();
    }, 320);
  };

  return (
    <>
      <motion.div
        key="cart-backdrop"
        style={{ opacity: backdropOpacity }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.22 }}
        onClick={onClose}
        aria-hidden="true"
        className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs"
      />

      <motion.aside
        key="cart-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Shopping bag"
        drag={prefersReducedMotion ? false : "x"}
        dragConstraints={{ left: 0 }}
        dragElastic={{ left: 0.05, right: 0.4 }}
        dragMomentum={false}
        onDragEnd={handleDragEnd}
        style={{ x: dragX, touchAction: "pan-y" }}
        initial={prefersReducedMotion ? { opacity: 0 } : { x: "100%" }}
        animate={prefersReducedMotion ? { opacity: 1 } : { x: 0 }}
        exit={prefersReducedMotion ? { opacity: 0 } : { x: "100%" }}
        transition={
          prefersReducedMotion
            ? { duration: 0.18 }
            : { type: "spring", bounce: 0, duration: 0.38 }
        }
        className="fixed inset-y-0 right-0 z-50 flex h-[100dvh] w-full max-w-md flex-col bg-[#FFFFFF] text-[#111111] shadow-[-16px_0_48px_rgba(0,0,0,0.22)]"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E5E5E5] px-5 pt-[calc(1rem+env(safe-area-inset-top,0px))] pb-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-4 w-4 text-[#111111]" strokeWidth={1.85} />
            <h2 className="font-display text-base font-black tracking-tight uppercase">
              Your Bag ({items.reduce((acc, i) => acc + i.quantity, 0)})
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close shopping bag"
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#111111] transition-transform duration-150 hover:bg-[#F4F4F4] active:scale-90"
          >
            <X className="h-5 w-5" strokeWidth={1.8} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-5">
          <AnimatePresence mode="wait">
            {orderNumber ? (
              <motion.div
                key="order-confirmed"
                initial={{ opacity: 0, scale: 0.95, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ type: "spring", bounce: 0, duration: 0.4 }}
                className="flex h-full flex-col items-center justify-center py-12 text-center"
              >
                <motion.div
                  initial={{ scale: 0.6 }}
                  animate={{ scale: 1 }}
                  transition={{
                    type: "spring",
                    stiffness: 420,
                    damping: 22,
                  }}
                  className="flex h-16 w-16 items-center justify-center rounded-full bg-[#111111] text-white"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-7 w-7"
                  >
                    <motion.path
                      d="M5 13l4 4L19 7"
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.42, delay: 0.12, ease: "easeOut" }}
                    />
                  </svg>
                </motion.div>

                <p className="mt-5 font-mono text-[11px] font-semibold tracking-[0.18em] text-[#666666] uppercase">
                  ORDER CONFIRMED · #{orderNumber}
                </p>
                <h3 className="mt-2 font-display text-2xl font-black tracking-tight text-[#111111] uppercase">
                  Thank You for Your Order
                </h3>
                <p className="mt-2 max-w-[30ch] font-sans text-sm leading-relaxed text-[#555555]">
                  Your DREEVV pieces are queued for 3-point QC inspection and
                  express dispatch.
                </p>

                <button
                  type="button"
                  onClick={() => {
                    setOrderNumber(null);
                    onClose();
                  }}
                  className="mt-7 inline-flex h-12 items-center justify-center rounded-md bg-[#111111] px-7 font-sans text-sm font-semibold text-white transition-transform duration-150 hover:bg-black/90 active:scale-[0.97]"
                >
                  Continue Shopping
                </button>
              </motion.div>
            ) : items.length === 0 ? (
              <motion.div
                key="empty-bag"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex h-full flex-col items-center justify-center py-16 text-center"
              >
                <ShoppingBag
                  className="h-10 w-10 text-[#CCCCCC]"
                  strokeWidth={1.4}
                />
                <p className="mt-4 font-sans text-base font-semibold text-[#111111]">
                  Your bag is empty
                </p>
                <p className="mt-1 font-sans text-sm text-[#666666]">
                  Explore sneakers, heavyweight garments, and club jerseys.
                </p>
              </motion.div>
            ) : (
              <motion.ul key="bag-items" className="divide-y divide-[#E5E5E5]">
                <AnimatePresence initial={false}>
                  {items.map((item) => (
                    <motion.li
                      key={item.key}
                      layout
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: 40, height: 0 }}
                      transition={{ type: "spring", bounce: 0, duration: 0.3 }}
                      className="flex gap-3.5 py-4 first:pt-0"
                    >
                      <div className="h-20 w-16 shrink-0 overflow-hidden rounded-md bg-[#F4F4F4]">
                        {item.image && (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={item.image}
                            alt={item.name}
                            className="h-full w-full object-cover object-center"
                          />
                        )}
                      </div>

                      <div className="flex min-w-0 flex-1 flex-col justify-between">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate font-sans text-sm font-semibold text-[#111111]">
                              {item.name}
                            </p>
                            <p className="mt-0.5 font-mono text-[11px] text-[#666666]">
                              Size {item.size}
                              {item.colorName ? ` · ${item.colorName}` : ""}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemove(item.key)}
                            aria-label={`Remove ${item.name}`}
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#777777] transition-colors hover:bg-[#F4F4F4] hover:text-[#111111] active:scale-90"
                          >
                            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} />
                          </button>
                        </div>

                        <div className="mt-2.5 flex items-center justify-between">
                          <div className="inline-flex items-center border border-[#E5E5E5]">
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.key, -1)}
                              aria-label="Decrease quantity"
                              className="flex h-7 w-7 items-center justify-center text-[#111111] transition-colors hover:bg-[#F4F4F4] active:scale-90"
                            >
                              <Minus className="h-3 w-3" strokeWidth={2} />
                            </button>
                            <span className="min-w-7 text-center font-mono text-xs font-semibold tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.key, 1)}
                              aria-label="Increase quantity"
                              className="flex h-7 w-7 items-center justify-center text-[#111111] transition-colors hover:bg-[#F4F4F4] active:scale-90"
                            >
                              <Plus className="h-3 w-3" strokeWidth={2} />
                            </button>
                          </div>

                          <span className="font-mono text-sm font-bold text-[#111111] tabular-nums">
                            {formatPrice(item.price * item.quantity)}
                          </span>
                        </div>
                      </div>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </motion.ul>
            )}
          </AnimatePresence>
        </div>

        {/* Footer Checkout Action */}
        {!orderNumber && items.length > 0 && (
          <div className="border-t border-[#E5E5E5] bg-[#FAFAFA] px-5 pt-4 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))]">
            {/* Delivery Zone Selector: Inside Khulna / Outside Khulna */}
            <div className="mb-3">
              <p className="mb-1.5 font-sans text-[11px] font-semibold tracking-[0.06em] text-[#555555] uppercase">
                Delivery from Khulna
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setDeliveryZone("inside")}
                  className={`flex items-center justify-between border px-3 py-2 font-sans text-xs font-medium transition-colors ${
                    deliveryZone === "inside"
                      ? "border-[#111111] bg-[#111111] text-white"
                      : "border-[#E5E5E5] bg-white text-[#111111] hover:border-[#111111]"
                  }`}
                >
                  <span>Inside Khulna</span>
                  <span className="font-mono text-[11px] tabular-nums">
                    {formatPrice(STORE_CONFIG.delivery.insideKhulnaFee)}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setDeliveryZone("outside")}
                  className={`flex items-center justify-between border px-3 py-2 font-sans text-xs font-medium transition-colors ${
                    deliveryZone === "outside"
                      ? "border-[#111111] bg-[#111111] text-white"
                      : "border-[#E5E5E5] bg-white text-[#111111] hover:border-[#111111]"
                  }`}
                >
                  <span>Outside Khulna</span>
                  <span className="font-mono text-[11px] tabular-nums">
                    {formatPrice(STORE_CONFIG.delivery.outsideKhulnaFee)}
                  </span>
                </button>
              </div>
            </div>

            <div className="mb-3 space-y-1.5">
              <div className="flex items-baseline justify-between">
                <span className="font-sans text-sm text-[#555555]">
                  Subtotal
                </span>
                <span className="font-mono text-sm font-semibold text-[#111111] tabular-nums">
                  {formatPrice(subtotal)}
                </span>
              </div>

              <div className="flex items-baseline justify-between">
                <span className="font-sans text-xs text-[#555555]">
                  Delivery (
                  {deliveryZone === "inside"
                    ? "Inside Khulna"
                    : "Outside Khulna"}
                  )
                </span>
                <span className="font-mono text-xs font-semibold text-[#111111] tabular-nums">
                  {formatPrice(deliveryFee)}
                </span>
              </div>

              {appliedBundles.map((b) => (
                <div
                  key={b.lookId}
                  className="flex items-baseline justify-between font-sans text-xs font-semibold text-[#E11D2E]"
                >
                  <span>
                    {b.lookTitle} Bundle (Save {b.discountPercent}%)
                  </span>
                  <span className="font-mono tabular-nums">
                    -{formatPrice(b.discountAmount)}
                  </span>
                </div>
              ))}

              <div className="flex items-baseline justify-between border-t border-[#E5E5E5] pt-2">
                <span className="font-sans text-sm font-bold text-[#111111]">
                  Total
                </span>
                <span className="font-mono text-lg font-bold text-[#111111] tabular-nums">
                  {formatPrice(totalWithDelivery)}
                </span>
              </div>
            </div>

            {bundleDiscountAmount > 0 && (
              <p className="mb-3 font-sans text-[11px] font-medium text-[#E11D2E]">
                You&apos;re saving {formatPrice(bundleDiscountAmount)} with your
                complete look bundle!
              </p>
            )}

            <motion.button
              type="button"
              disabled={isPlacingOrder}
              onClick={handlePlaceOrder}
              whileTap={prefersReducedMotion ? undefined : { scale: 0.965 }}
              transition={{ type: "spring", stiffness: 520, damping: 24 }}
              className="group relative flex w-full cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-md bg-[#111111] py-4 font-sans text-sm font-semibold text-white transition-colors duration-200 hover:bg-[#E11D2E] disabled:cursor-wait"
            >
              <motion.span
                aria-hidden="true"
                initial={false}
                animate={{
                  scaleX: isPlacingOrder ? 1 : 0,
                  opacity: isPlacingOrder ? 1 : 0,
                }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                style={{ originX: 0 }}
                className="pointer-events-none absolute inset-0 bg-[#15803D]"
              />
              <span className="relative z-10 inline-flex items-center gap-2">
                {isPlacingOrder ? (
                  <>
                    <Check className="h-4 w-4" strokeWidth={2.4} />
                    <span>Confirming Order...</span>
                  </>
                ) : (
                  <span>Place Order · {formatPrice(finalTotal)}</span>
                )}
              </span>
            </motion.button>
          </div>
        )}
      </motion.aside>
    </>
  );
}

export function CartProvider({ children }: { children: ReactNode }) {
  const prefersReducedMotion = useReducedMotion();
  const [items, setItems] = useState<CartItem[]>(INITIAL_CART_ITEMS);
  const [bundles, setBundles] = useState<CartLookBundle[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [toast, setToast] = useState<ToastNotification | null>(null);
  const timerRef = useRef<number | null>(null);

  const cartCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  // Compute real active look bundle discounts (only applies when ALL required pieces remain in cart)
  const appliedBundles: AppliedLookBundle[] = [];
  for (const b of bundles) {
    if (b.discountPercent <= 0 || b.requiredProductIds.length === 0) continue;
    let allPresent = true;
    let matchedBase = 0;
    for (const reqPid of b.requiredProductIds) {
      const match = items.find(
        (it) => it.productId === reqPid && it.quantity >= 1
      );
      if (!match) {
        allPresent = false;
        break;
      }
      matchedBase += match.price;
    }
    if (allPresent && matchedBase > 0) {
      const discountAmount = Math.round(
        (matchedBase * b.discountPercent) / 100
      );
      if (discountAmount > 0) {
        appliedBundles.push({
          lookId: b.lookId,
          lookTitle: b.lookTitle,
          discountPercent: b.discountPercent,
          discountAmount,
        });
      }
    }
  }

  const bundleDiscountAmount = Math.min(
    subtotal,
    appliedBundles.reduce((sum, b) => sum + b.discountAmount, 0)
  );
  const finalTotal = Math.max(0, subtotal - bundleDiscountAmount);

  const openCart = useCallback(() => {
    setToast(null);
    setIsCartOpen(true);
  }, []);

  const closeCart = useCallback(() => {
    setIsCartOpen(false);
  }, []);

  const addToCart = useCallback(
    (item: {
      productId?: string;
      variantId?: string;
      name: string;
      size: string;
      price: number;
      colorName?: string;
      image?: string;
    }) => {
      const key = `${item.name}::${item.size}::${item.colorName ?? ""}`;
      setItems((prev) => {
        const existing = prev.find((entry) => entry.key === key);
        if (existing) {
          return prev.map((entry) =>
            entry.key === key
              ? {
                  ...entry,
                  productId: entry.productId ?? item.productId,
                  variantId: entry.variantId ?? item.variantId,
                  quantity: entry.quantity + 1,
                }
              : entry
          );
        }
        return [...prev, { ...item, key, quantity: 1 }];
      });

      setToast({
        id: Date.now(),
        name: item.name,
        size: item.size,
        price: item.price,
        colorName: item.colorName,
      });

      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 3200);
    },
    []
  );

  const addBundleToCart = useCallback(
    (bundle: {
      lookId: string;
      lookTitle: string;
      discountPercent: number;
      items: {
        productId: string;
        name: string;
        size: string;
        price: number;
        colorName?: string;
        image?: string;
      }[];
    }) => {
      if (bundle.items.length === 0) return;

      setItems((prev) => {
        const next = [...prev];
        for (const item of bundle.items) {
          const key = `${item.name}::${item.size}::${item.colorName ?? ""}`;
          const existingIdx = next.findIndex((e) => e.key === key);
          if (existingIdx >= 0) {
            next[existingIdx] = {
              ...next[existingIdx],
              productId: next[existingIdx].productId ?? item.productId,
              quantity: next[existingIdx].quantity + 1,
            };
          } else {
            next.push({ ...item, key, quantity: 1 });
          }
        }
        return next;
      });

      if (bundle.discountPercent > 0) {
        const requiredProductIds = Array.from(
          new Set(bundle.items.map((i) => i.productId))
        );
        setBundles((prev) => {
          const without = prev.filter((b) => b.lookId !== bundle.lookId);
          return [
            ...without,
            {
              lookId: bundle.lookId,
              lookTitle: bundle.lookTitle,
              discountPercent: bundle.discountPercent,
              requiredProductIds,
            },
          ];
        });
      }

      setToast(null);
      setIsCartOpen(true);
    },
    []
  );

  const updateQuantity = useCallback((key: string, delta: number) => {
    setItems((prev) =>
      prev
        .map((item) =>
          item.key === key
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const removeItem = useCallback((key: string) => {
    setItems((prev) => prev.filter((item) => item.key !== key));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setBundles([]);
  }, []);

  const toggleWishlist = useCallback((productId: string) => {
    setWishlistIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  }, []);

  const isWishlisted = useCallback(
    (productId: string) => wishlistIds.includes(productId),
    [wishlistIds]
  );

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  return (
    <CartContext.Provider
      value={{
        items,
        cartCount,
        subtotal,
        bundleDiscountAmount,
        finalTotal,
        appliedBundles,
        isCartOpen,
        wishlistIds,
        openCart,
        closeCart,
        addToCart,
        addBundleToCart,
        updateQuantity,
        removeItem,
        toggleWishlist,
        isWishlisted,
      }}
    >
      {children}

      {/* Swipe-Right-to-Dismiss Slide-In Cart Drawer */}
      <AnimatePresence>
        {isCartOpen && (
          <CartDrawerSheet
            items={items}
            subtotal={subtotal}
            bundleDiscountAmount={bundleDiscountAmount}
            finalTotal={finalTotal}
            appliedBundles={appliedBundles}
            onClose={closeCart}
            onUpdateQty={updateQuantity}
            onRemove={removeItem}
            onClearCart={clearCart}
          />
        )}
      </AnimatePresence>

      {/* Swipe-Down-to-Dismiss Floating Bag Confirmation Toast */}
      <AnimatePresence>
        {toast && !isCartOpen && (
          <motion.div
            key={toast.id}
            role="status"
            aria-live="polite"
            drag={prefersReducedMotion ? false : "y"}
            dragConstraints={{ top: 0 }}
            dragElastic={{ top: 0.08, bottom: 0.45 }}
            dragMomentum={false}
            onDragEnd={(_, info) => {
              if (info.offset.y > 45 || info.velocity.y > 300) {
                setToast(null);
              }
            }}
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            transition={{ type: "spring", bounce: 0, duration: 0.32 }}
            className="fixed right-4 bottom-[calc(1rem+env(safe-area-inset-bottom,0px))] left-4 z-50 flex items-center gap-3 rounded-lg border border-white/15 bg-[#111111]/95 px-4 py-3 text-white shadow-[0_20px_48px_rgba(0,0,0,0.3)] backdrop-blur-xl sm:right-5 sm:left-auto sm:max-w-sm sm:gap-3.5"
          >
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-[#111111]">
              <Check className="h-4 w-4" strokeWidth={2.4} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-mono text-[10px] font-semibold tracking-[0.12em] text-white/70 uppercase">
                Added · Size {toast.size} · {formatPrice(toast.price)}
              </p>
              <p className="truncate font-sans text-sm font-semibold text-white">
                {toast.name}
              </p>
            </div>
            <button
              type="button"
              onClick={openCart}
              className="shrink-0 rounded-xs bg-white px-3 py-1.5 font-sans text-xs font-bold text-[#111111] transition-transform duration-150 hover:bg-white/90 active:scale-95"
            >
              View Bag
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    return {
      items: [] as CartItem[],
      cartCount: 2,
      subtotal: 0,
      bundleDiscountAmount: 0,
      finalTotal: 0,
      appliedBundles: [] as AppliedLookBundle[],
      isCartOpen: false,
      wishlistIds: [] as string[],
      openCart: () => {},
      closeCart: () => {},
      addToCart: () => {},
      addBundleToCart: () => {},
      updateQuantity: () => {},
      removeItem: () => {},
      toggleWishlist: () => {},
      isWishlisted: () => false,
    };
  }
  return ctx;
}
