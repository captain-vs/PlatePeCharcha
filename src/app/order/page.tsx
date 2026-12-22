'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { nanoid } from 'nanoid';
import {
  ShoppingBag,
  Clock,
  AlertCircle,
  AlertTriangle,
  ShieldBan,
  Plus,
  Minus,
  Ticket,
  CreditCard,
  Banknote,
  Wallet,
  Star,
  Tag,
  X,
  UtensilsCrossed,
  Ban,
  Search,
  ChevronDown,
  SlidersHorizontal,
  ArrowRight,
  Sparkles,
  Loader2,
} from 'lucide-react';
import {
  useCanteenStore,
  getModifierExtraPrice,
  getEffectiveStock,
} from '@/lib/store';
import { useAuth } from '@/lib/auth';
import { MenuItem, OrderItem, PaymentMethod } from '@/types';
import { formatINR, formatDateTime, cn } from '@/lib/utils';

const CATEGORY_RAIL = [
  {
    id: 'All',
    label: 'All Menu',
    image:
        'https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=300&q=80',
  },
  {
    id: 'Snacks',
    label: 'Mumbai Snacks',
    image:
        'https://images.unsplash.com/photo-1606491956689-2ea866880c84?auto=format&fit=crop&w=300&q=80',
  },
  {
    id: 'South Indian',
    label: 'South Indian',
    image:
        'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=300&q=80',
  },
  {
    id: 'Meals',
    label: 'Hearty Meals',
    image:
        'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=300&q=80',
  },
  {
    id: 'Beverages',
    label: 'Chai & Coffee',
    image:
        'https://images.unsplash.com/photo-1561336313-0bd5e0b27ec8?auto=format&fit=crop&w=300&q=80',
  },
] as const;

export default function CustomerOrderPage() {
  const router = useRouter();
  const {
    menu,
    slots,
    vouchers,
    getRemainingVoucherBalance,
    getUserStrikeRecord,
    placeOrder,
    hydrated,
  } = useCanteenStore();
  const { user, hydrated: authHydrated } = useAuth();

  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [dietFilter, setDietFilter] = useState<'ALL' | 'VEG' | 'NON_VEG'>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedSlotId, setSelectedSlotId] = useState<string>('slot-now');
  const [slotDrawerOpen, setSlotDrawerOpen] = useState<boolean>(false);

  const [cart, setCart] = useState<OrderItem[]>([]);
  const [selectedModifiers, setSelectedModifiers] = useState<Record<string, string>>({});
  const [selectedVoucherId, setSelectedVoucherId] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CASH_ON_PICKUP');
  const [paymentRef, setPaymentRef] = useState<string>('');
  const [acknowledgedDisclaimer, setAcknowledgedDisclaimer] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Synchronous double-click lock + visual checkout phase
  const submitLockRef = useRef<boolean>(false);
  const pendingRequestIdRef = useRef<string | null>(null);
  const [submitPhase, setSubmitPhase] = useState<'IDLE' | 'PLACING' | 'REDIRECTING'>('IDLE');
  const isBusy = submitPhase !== 'IDLE';

  const [activeProduct, setActiveProduct] = useState<MenuItem | null>(null);
  const [activeImageIdx, setActiveImageIdx] = useState<number>(0);

  // Reset idempotency key whenever order parameters change
  useEffect(() => {
    if (submitPhase === 'IDLE') {
      pendingRequestIdRef.current = null;
    }
  }, [cart, selectedSlotId, selectedVoucherId, paymentMethod, submitPhase]);

  useEffect(() => {
    if (!hydrated || slots.length === 0) return;
    const found = slots.find((s) => s.id === selectedSlotId);
    if (!found || found.currentCapacity >= found.maxLimit) {
      const firstOpen = slots.find((s) => s.currentCapacity < s.maxLimit);
      if (firstOpen) {
        setSelectedSlotId(firstOpen.id);
      }
    }
  }, [hydrated, slots, selectedSlotId]);

  if (!hydrated || !authHydrated) {
    return (
        <div className="p-12 text-center text-sm font-semibold text-slate-500">
          Loading canteen menu & live 15-minute slot capacities...
        </div>
    );
  }

  const customerId = user?.id || '';
  const customerName = user?.name || 'Student';
  const rollNumber = user?.rollNumber || 'MCA-06';

  const strikeRecord = customerId ? getUserStrikeRecord(customerId) : null;
  const noShowCount = strikeRecord?.noShowCount || user?.noShowCount || 0;
  const isBlocked = Boolean(strikeRecord?.isBlocked || user?.isBlocked);

  const currentSlot = slots.find((s) => s.id === selectedSlotId) || slots[0];

  const filteredMenu = menu.filter((item) => {
    const matchesCat = selectedCategory === 'All' || item.category === selectedCategory;
    const matchesDiet =
        dietFilter === 'ALL' ||
        (dietFilter === 'VEG' && item.isVeg) ||
        (dietFilter === 'NON_VEG' && !item.isVeg);
    const matchesSearch =
        !searchQuery.trim() ||
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesDiet && matchesSearch;
  });

  const getItemCartCount = (menuItemId: string) =>
      cart
          .filter((c) => c.menuItemId === menuItemId)
          .reduce((sum, c) => sum + c.quantity, 0);

  const addToCart = (item: MenuItem, customMod?: string) => {
    if (isBusy) return;
    if (isBlocked) {
      setErrorMsg('Your ordering privileges are currently suspended due to 2 uncollected orders.');
      return;
    }
    const stockLeft = getEffectiveStock(item);
    if (!item.available || stockLeft <= 0) {
      setErrorMsg(`${item.name} is currently sold out.`);
      return;
    }
    if (getItemCartCount(item.id) >= stockLeft) {
      setErrorMsg(`Only ${stockLeft} plate${stockLeft === 1 ? '' : 's'} of ${item.name} left in stock.`);
      return;
    }

    const chosenMod = customMod || selectedModifiers[item.id] || 'Standard';
    const extraCharge = getModifierExtraPrice(chosenMod);
    const finalUnitPrice = item.price + extraCharge;

    setCart((prev) => {
      const existingIndex = prev.findIndex(
          (c) => c.menuItemId === item.id && c.customization === chosenMod
      );
      if (existingIndex > -1) {
        return prev.map((cartItem, idx) =>
            idx === existingIndex
                ? { ...cartItem, quantity: cartItem.quantity + 1 }
                : cartItem
        );
      }
      return [
        ...prev,
        {
          menuItemId: item.id,
          name: item.name,
          price: finalUnitPrice,
          quantity: 1,
          customization: chosenMod,
        },
      ];
    });
    setErrorMsg(null);
  };

  const adjustMenuItemDirect = (item: MenuItem, delta: number) => {
    if (isBusy) return;
    const stockLeft = getEffectiveStock(item);
    if (delta > 0 && getItemCartCount(item.id) >= stockLeft) {
      setErrorMsg(`Only ${stockLeft} plate${stockLeft === 1 ? '' : 's'} of ${item.name} left.`);
      return;
    }

    const chosenMod = selectedModifiers[item.id] || 'Standard';
    const finalUnitPrice = item.price + getModifierExtraPrice(chosenMod);

    setCart((prev) => {
      const targetIdx = prev.findIndex((c) => c.menuItemId === item.id);
      if (targetIdx === -1) {
        if (delta > 0 && item.available && stockLeft > 0) {
          return [
            ...prev,
            {
              menuItemId: item.id,
              name: item.name,
              price: finalUnitPrice,
              quantity: 1,
              customization: chosenMod,
            },
          ];
        }
        return prev;
      }
      return prev
          .map((c, idx) =>
              idx === targetIdx ? { ...c, quantity: c.quantity + delta } : c
          )
          .filter((c) => c.quantity > 0);
    });
    setErrorMsg(null);
  };

  const updateCartQty = (index: number, delta: number) => {
    if (isBusy) return;
    const line = cart[index];
    if (!line) return;
    if (delta > 0) {
      const menuObj = menu.find((m) => m.id === line.menuItemId);
      const stockLeft = menuObj ? getEffectiveStock(menuObj) : 0;
      if (getItemCartCount(line.menuItemId) >= stockLeft) {
        setErrorMsg(`Only ${stockLeft} plate${stockLeft === 1 ? '' : 's'} of ${line.name} left.`);
        return;
      }
    }

    setCart((prev) =>
        prev
            .map((cartItem, idx) =>
                idx === index
                    ? { ...cartItem, quantity: cartItem.quantity + delta }
                    : cartItem
            )
            .filter((cartItem) => cartItem.quantity > 0)
    );
    setErrorMsg(null);
  };

  const totalQuantity = cart.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = cart.reduce((sum, i) => sum + i.price * i.quantity, 0);

  let bundleDiscountPercent = 0;
  let bundleLabel = 'Add 2+ units for Combo Saver';
  if (totalQuantity === 2) {
    bundleDiscountPercent = 5;
    bundleLabel = '2-Unit Combo Saver (5% OFF)';
  } else if (totalQuantity >= 3 && totalQuantity <= 4) {
    bundleDiscountPercent = 10;
    bundleLabel = '3+ Units Super Saver (10% OFF)';
  } else if (totalQuantity >= 5) {
    bundleDiscountPercent = 15;
    bundleLabel = '5+ Units Mega Feast (15% OFF)';
  }

  const bundleDiscount = Math.round((subtotal * bundleDiscountPercent) / 100);
  const priceAfterBundle = Math.max(0, subtotal - bundleDiscount);

  const activeVouchers = vouchers.filter((v) => v.active);
  const selectedVoucher = activeVouchers.find((v) => v.id === selectedVoucherId) || null;
  const voucherAvailableBalance =
      selectedVoucher && customerId
          ? getRemainingVoucherBalance(customerId, selectedVoucher)
          : 0;

  const voucherDiscount = selectedVoucher
      ? Math.min(priceAfterBundle, voucherAvailableBalance)
      : 0;
  const leftoverVoucherAfterOrder = Math.max(0, voucherAvailableBalance - voucherDiscount);
  const finalPayable = Math.max(0, priceAfterBundle - voucherDiscount);

  const handleCheckout = async () => {
    // Synchronous guard prevents rapid double-tap duplicate orders before React re-renders
    if (submitLockRef.current) return;

    if (!user || !customerId) {
      setErrorMsg('Please sign in again before placing your order.');
      return;
    }
    if (isBlocked) {
      setErrorMsg(
          'Account Blocked: Please visit the Canteen Administration desk offline to resolve your 2 uncollected orders.'
      );
      return;
    }
    if (cart.length === 0) {
      setErrorMsg('Your cart is empty. Add at least one dish to pre-order.');
      return;
    }
    if (!acknowledgedDisclaimer) {
      setErrorMsg('Please accept the timely pickup commitment disclaimer before ordering.');
      return;
    }
    if (
        finalPayable > 0 &&
        (paymentMethod === 'ONLINE_UPI' || paymentMethod === 'CAMPUS_CARD') &&
        paymentRef.trim().length < 4
    ) {
      setErrorMsg(
          'Please enter the last 4 digits of your UPI UTR / Campus Card reference ID.'
      );
      return;
    }

    submitLockRef.current = true;
    setSubmitPhase('PLACING');
    setErrorMsg(null);

    if (!pendingRequestIdRef.current) {
      pendingRequestIdRef.current = `req-${nanoid(12)}`;
    }

    try {
      const res = await placeOrder({
        requestId: pendingRequestIdRef.current,
        customerId,
        customerName,
        customerEmail: user.email,
        rollNumber,
        slotId: currentSlot?.id || selectedSlotId,
        items: cart,
        subtotal,
        bundleDiscount,
        appliedVoucher: selectedVoucher,
        voucherDiscount,
        totalAmount: finalPayable,
        paymentMethod: finalPayable === 0 ? 'FREE_VOUCHER' : paymentMethod,
        paymentRef: finalPayable === 0 ? 'VOUCHER-COVERED' : paymentRef.trim(),
      });

      if (!res.success || !res.order) {
        submitLockRef.current = false;
        pendingRequestIdRef.current = null;
        setSubmitPhase('IDLE');
        setErrorMsg(res.error || 'Could not confirm order.');
        return;
      }

      // Keep button locked while redirecting so rapid taps cannot trigger another order
      setSubmitPhase('REDIRECTING');
      router.replace(`/order/status/${res.order.id}`);
    } catch (err: any) {
      submitLockRef.current = false;
      setSubmitPhase('IDLE');
      setErrorMsg(err?.message || 'Network error while placing order. Please retry.');
    }
  };

  const activeModalStock = activeProduct ? getEffectiveStock(activeProduct) : 0;
  const activeModalModifier = activeProduct
      ? selectedModifiers[activeProduct.id] || 'Standard'
      : 'Standard';
  const activeModalExtra = getModifierExtraPrice(activeModalModifier);
  const activeModalTotalPrice = activeProduct
      ? activeProduct.price + activeModalExtra
      : 0;

  return (
      <div className="min-h-screen bg-[#FAF9F6] text-slate-900">
        {/* ACCOUNT BLOCKED ALERT */}
        {isBlocked && (
            <div className="border-b border-red-300 bg-red-600 px-4 py-4 text-white">
              <div className="mx-auto flex max-w-[1440px] flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <ShieldBan className="h-6 w-6 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-sm font-black uppercase tracking-wide">
                      Ordering Suspended — Account Blocked (2/2 Uncollected Orders)
                    </div>
                    <p className="text-xs text-red-100 mt-0.5">
                      You failed to collect 2 scheduled canteen orders. Please meet the{' '}
                      <strong>Canteen Manager offline</strong> to explain and reactivate your account.
                    </p>
                  </div>
                </div>
                <Link
                    href="/help"
                    className="shrink-0 rounded-xl bg-white px-4 py-2 text-xs font-black text-red-700 hover:bg-red-50"
                >
                  Contact Canteen Desk
                </Link>
              </div>
            </div>
        )}

        {/* STRIKE 1 WARNING DISCLAIMER */}
        {!isBlocked && noShowCount === 1 && (
            <div className="border-b border-amber-300 bg-amber-100 px-4 py-3.5 text-amber-950">
              <div className="mx-auto flex max-w-[1440px] items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
                <div className="text-xs leading-relaxed">
              <span className="font-black uppercase text-amber-900">
                Final Warning Disclaimer (Strike 1 of 2):{' '}
              </span>
                  You previously placed an order (
                  {strikeRecord?.strikes?.[0]
                      ? `Token #T-${strikeRecord.strikes[0].tokenNumber} on ${formatDateTime(
                          strikeRecord.strikes[0].timestamp
                      )}`
                      : 'Uncollected Order'}
                  ) and did not collect it within your pickup window.{' '}
                  <strong>
                    One more uncollected order will automatically block your account.
                  </strong>
                </div>
              </div>
            </div>
        )}

        {/* Top Utility Bar */}
        <div className="border-b border-slate-200/90 bg-white shadow-xs">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-2 rounded-xl bg-orange-600 px-3.5 py-2 text-xs font-black uppercase tracking-wide text-white shadow-xs">
                <UtensilsCrossed className="h-4 w-4" />
                <span>Counter Pickup</span>
              </div>

              <div className="relative">
                <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => setSlotDrawerOpen((prev) => !prev)}
                    className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-left hover:border-orange-500 disabled:opacity-60 transition-colors"
                >
                  <Clock className="h-4 w-4 text-orange-600 shrink-0" />
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
                      <span>{currentSlot?.label || 'Select 15-Min Pickup Slot'}</span>
                      <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
                    </div>
                    <div className="text-[11px] font-medium text-slate-500">
                      Capacity: {currentSlot?.currentCapacity}/{currentSlot?.maxLimit} booked •{' '}
                      <span className="font-bold text-emerald-700">
                      {Math.max(
                          0,
                          (currentSlot?.maxLimit || 0) - (currentSlot?.currentCapacity || 0)
                      )}{' '}
                        spots open
                    </span>
                    </div>
                  </div>
                </button>

                {slotDrawerOpen && (
                    <div className="absolute left-0 mt-2 w-80 sm:w-96 rounded-2xl border border-slate-200 bg-white p-3 shadow-2xl z-40 space-y-2">
                      <div className="flex items-center justify-between px-1 pb-1 border-b border-slate-100">
                    <span className="text-xs font-extrabold text-slate-800">
                      Choose 15-Minute Pickup Window
                    </span>
                        <button
                            type="button"
                            onClick={() => setSlotDrawerOpen(false)}
                            className="text-xs font-bold text-slate-400 hover:text-slate-700"
                        >
                          Close
                        </button>
                      </div>
                      {slots.map((slot) => {
                        const isFull = slot.currentCapacity >= slot.maxLimit;
                        const isSelected = slot.id === selectedSlotId;
                        return (
                            <button
                                key={slot.id}
                                type="button"
                                disabled={isFull}
                                onClick={() => {
                                  setSelectedSlotId(slot.id);
                                  setSlotDrawerOpen(false);
                                  setErrorMsg(null);
                                }}
                                className={cn(
                                    'flex w-full items-center justify-between rounded-xl border p-2.5 text-left transition-all',
                                    isFull
                                        ? 'cursor-not-allowed border-red-100 bg-red-50/50 opacity-60'
                                        : isSelected
                                            ? 'border-orange-600 bg-orange-50/70'
                                            : 'border-slate-100 hover:border-slate-300'
                                )}
                            >
                              <div>
                                <div className="text-xs font-bold text-slate-900">{slot.label}</div>
                                <div className="text-[11px] text-slate-500">
                                  {slot.currentCapacity}/{slot.maxLimit} orders booked
                                </div>
                              </div>
                              {isFull ? (
                                  <span className="rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-black text-white">
                            FULL
                          </span>
                              ) : (
                                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                            {slot.maxLimit - slot.currentCapacity} left
                          </span>
                              )}
                            </button>
                        );
                      })}
                    </div>
                )}
              </div>
            </div>

            <div className="flex flex-1 sm:flex-initial items-center gap-3">
              <div className="relative flex-1 sm:w-64">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                    type="text"
                    placeholder="Search Vada Pav, Dosa, Chai..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-xs font-semibold text-slate-800 focus:border-orange-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="hidden md:flex items-center gap-1.5 rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs font-extrabold text-amber-900">
                <Tag className="h-3.5 w-3.5 text-amber-600" />
                <span>{activeVouchers.length} Festival Offers</span>
              </div>
            </div>
          </div>
        </div>

        {/* Main 3-Column Layout */}
        <div className="mx-auto max-w-[1440px] flex flex-col lg:flex-row">
          {/* Column 1: Category Rail */}
          <aside className="lg:w-44 xl:w-48 shrink-0 border-b lg:border-b-0 lg:border-r border-slate-200/80 bg-white">
            <div className="sticky top-16 flex lg:flex-col overflow-x-auto no-scrollbar py-2 lg:py-4">
              {CATEGORY_RAIL.map((cat) => {
                const active = selectedCategory === cat.id;
                return (
                    <button
                        key={cat.id}
                        type="button"
                        onClick={() => setSelectedCategory(cat.id)}
                        className={cn(
                            'relative flex flex-col items-center justify-center gap-2 px-4 py-3.5 min-w-[105px] lg:min-w-0 lg:w-full text-center transition-all',
                            active
                                ? 'bg-amber-50/70 text-slate-950'
                                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                        )}
                    >
                      {active && (
                          <span className="hidden lg:block absolute left-0 top-2 bottom-2 w-1.5 rounded-r-full bg-orange-600" />
                      )}
                      <div
                          className={cn(
                              'h-14 w-14 overflow-hidden rounded-full border-2 p-0.5 transition-transform',
                              active
                                  ? 'border-orange-600 scale-105 shadow-sm'
                                  : 'border-slate-200 bg-slate-50'
                          )}
                      >
                        <img
                            src={cat.image}
                            alt={cat.label}
                            className="h-full w-full rounded-full object-cover"
                        />
                      </div>
                      <span
                          className={cn(
                              'text-xs leading-tight',
                              active ? 'font-black text-slate-900' : 'font-semibold'
                          )}
                      >
                    {cat.label}
                  </span>
                    </button>
                );
              })}
            </div>
          </aside>

          {/* Column 2: Menu Grid */}
          <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-5">
              <div>
                <h1 className="text-2xl font-black tracking-tight text-slate-900">
                  {CATEGORY_RAIL.find((c) => c.id === selectedCategory)?.label || 'Canteen Menu'}
                </h1>
                <div className="mt-2.5 flex items-center gap-2">
                  {[
                    { id: 'ALL', label: 'All Items' },
                    { id: 'VEG', label: '● Pure Veg' },
                    { id: 'NON_VEG', label: '▲ Non-Veg' },
                  ].map((pill) => (
                      <button
                          key={pill.id}
                          type="button"
                          onClick={() => setDietFilter(pill.id as 'ALL' | 'VEG' | 'NON_VEG')}
                          className={cn(
                              'rounded-full border px-3.5 py-1 text-xs font-bold transition-all',
                              dietFilter === pill.id
                                  ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                          )}
                      >
                        {pill.label}
                      </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl bg-amber-100/80 px-3.5 py-2 text-xs font-extrabold text-amber-950">
                Combo Saver: 2+ units = 5% OFF • 3+ units = 10% OFF
              </div>
            </div>

            {filteredMenu.length === 0 ? (
                <div className="rounded-3xl border border-slate-200 bg-white py-16 text-center text-sm text-slate-500">
                  No dishes match your current filter. Try switching back to <strong>All Menu</strong>.
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {filteredMenu.map((item) => {
                    const stockLeft = getEffectiveStock(item);
                    const isOrderable = item.available && stockLeft > 0;
                    const qtyInCart = getItemCartCount(item.id);
                    const atStockLimit = qtyInCart >= stockLeft;
                    const coverImage =
                        item.images && item.images.length > 0 ? item.images[0] : null;
                    const currentMod = selectedModifiers[item.id] || 'Standard';
                    const currentExtra = getModifierExtraPrice(currentMod);

                    return (
                        <div
                            key={item.id}
                            className={cn(
                                'group relative flex flex-col justify-between overflow-hidden rounded-3xl border bg-white p-4 transition-all',
                                isOrderable
                                    ? 'border-slate-200/90 hover:border-orange-300 hover:shadow-lg'
                                    : 'border-slate-200 opacity-65'
                            )}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-1 mb-2">
                              <div className="flex items-center gap-1.5">
                          <span
                              className={cn(
                                  'rounded-md px-2.5 py-0.5 text-[11px] font-extrabold text-white',
                                  !isOrderable
                                      ? 'bg-slate-600'
                                      : stockLeft <= 5
                                          ? 'bg-red-600'
                                          : 'bg-orange-600'
                              )}
                          >
                            {!isOrderable
                                ? 'SOLD OUT'
                                : stockLeft <= 5
                                    ? `Only ${stockLeft} left!`
                                    : `~${item.prepTimeMinutes}m • ${stockLeft} left`}
                          </span>
                              </div>

                              <span
                                  title={item.isVeg ? 'Pure Vegetarian' : 'Non-Vegetarian'}
                                  className={cn(
                                      'flex h-4 w-4 items-center justify-center rounded-xs border-2',
                                      item.isVeg ? 'border-emerald-600' : 'border-red-600'
                                  )}
                              >
                          <span
                              className={cn(
                                  'h-2 w-2 rounded-full',
                                  item.isVeg ? 'bg-emerald-600' : 'bg-red-600'
                              )}
                          />
                        </span>
                            </div>

                            <div
                                onClick={() => {
                                  setActiveProduct(item);
                                  setActiveImageIdx(0);
                                }}
                                className="relative mx-auto my-2 h-40 w-full cursor-pointer overflow-hidden rounded-2xl bg-slate-50"
                            >
                              {coverImage ? (
                                  <img
                                      src={coverImage}
                                      alt={item.name}
                                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                  />
                              ) : (
                                  <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-800 to-orange-950 text-white">
                                    <UtensilsCrossed className="h-8 w-8 text-orange-400 mb-1" />
                                    <span className="text-xs font-bold">{item.category}</span>
                                  </div>
                              )}
                            </div>

                            <button
                                type="button"
                                onClick={() => {
                                  setActiveProduct(item);
                                  setActiveImageIdx(0);
                                }}
                                className="mt-2 block text-left"
                            >
                              <h2 className="text-base font-extrabold text-slate-900 group-hover:text-orange-600 transition-colors">
                                {item.name}
                              </h2>
                            </button>
                            <p className="mt-1 line-clamp-2 text-xs text-slate-500 leading-relaxed">
                              {item.description}
                            </p>

                            {isOrderable && item.modifiers.length > 0 && (
                                <div className="mt-2.5">
                                  <select
                                      disabled={isBusy}
                                      value={currentMod}
                                      onChange={(e) =>
                                          setSelectedModifiers((prev) => ({
                                            ...prev,
                                            [item.id]: e.target.value,
                                          }))
                                      }
                                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 focus:border-orange-500 focus:bg-white focus:outline-none"
                                  >
                                    <option value="Standard">Standard Preparation (+₹0)</option>
                                    {item.modifiers.map((mod) => (
                                        <option key={mod} value={mod}>
                                          {mod}
                                        </option>
                                    ))}
                                  </select>
                                </div>
                            )}
                          </div>

                          <div className="mt-4 pt-3 border-t border-slate-100">
                            <div className="flex items-center justify-between gap-2">
                              <div>
                          <span className="text-xs text-slate-400 line-through mr-1.5">
                            {formatINR(Math.round((item.price + currentExtra) * 1.25))}
                          </span>
                                <span className="text-lg font-black text-slate-900">
                            {formatINR(item.price + currentExtra)}
                          </span>
                              </div>

                              {!isOrderable ? (
                                  <span className="rounded-xl bg-slate-200 px-3 py-1.5 text-xs font-bold text-slate-500">
                            Sold Out
                          </span>
                              ) : qtyInCart === 0 ? (
                                  <button
                                      type="button"
                                      disabled={isBlocked || isBusy}
                                      onClick={() => addToCart(item)}
                                      className="flex items-center gap-1 rounded-xl bg-amber-400 px-4 py-2 text-xs font-black text-slate-950 shadow-xs hover:bg-amber-500 disabled:opacity-40 active:scale-95 transition-all"
                                  >
                                    <Plus className="h-3.5 w-3.5 stroke-[3]" />
                                    <span>Add</span>
                                  </button>
                              ) : (
                                  <div className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-2 py-1">
                                    <button
                                        type="button"
                                        disabled={isBusy}
                                        onClick={() => adjustMenuItemDirect(item, -1)}
                                        className="flex h-6 w-6 items-center justify-center rounded-lg bg-white text-slate-800 shadow-xs hover:bg-slate-100 disabled:opacity-40"
                                    >
                                      <Minus className="h-3 w-3 stroke-[3]" />
                                    </button>
                                    <span className="min-w-[20px] text-center text-xs font-black text-slate-900">
                              {String(qtyInCart).padStart(2, '0')}
                            </span>
                                    <button
                                        type="button"
                                        disabled={isBlocked || isBusy || atStockLimit}
                                        onClick={() => addToCart(item)}
                                        className="flex h-6 w-6 items-center justify-center rounded-lg bg-amber-400 text-slate-950 shadow-xs hover:bg-amber-500 disabled:opacity-40"
                                    >
                                      <Plus className="h-3 w-3 stroke-[3]" />
                                    </button>
                                  </div>
                              )}
                            </div>

                            <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-400">
                              <button
                                  type="button"
                                  onClick={() => {
                                    setActiveProduct(item);
                                    setActiveImageIdx(0);
                                  }}
                                  className="font-bold text-slate-500 underline decoration-dotted hover:text-orange-600"
                              >
                                Details & Nutrition
                              </button>
                              <span className="flex items-center gap-1.5 font-semibold text-slate-500">
                          <span>{item.calories} kcal</span>
                          <span>•</span>
                          <span className="inline-flex items-center gap-0.5 text-emerald-700 font-bold">
                            {item.rating}{' '}
                            <Star className="h-3 w-3 fill-emerald-600 text-emerald-600" />
                          </span>
                        </span>
                            </div>
                          </div>
                        </div>
                    );
                  })}
                </div>
            )}
          </main>

          {/* Column 3: Sticky Cart Sidebar */}
          <aside className="lg:w-96 xl:w-[410px] shrink-0 border-t lg:border-t-0 lg:border-l border-slate-200/80 bg-white">
            <div className="sticky top-16 flex flex-col justify-between p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-lg font-black text-slate-900">Your Cart</h2>
                  <p className="text-[11px] font-medium text-slate-500">
                    {customerName} ({rollNumber}) •{' '}
                    <Link href="/order/profile" className="text-orange-600 font-bold hover:underline">
                      Profile
                    </Link>
                  </p>
                </div>
                {cart.length > 0 && (
                    <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setCart([])}
                        className="text-xs font-extrabold text-red-600 hover:underline disabled:opacity-40"
                    >
                      Clear All
                    </button>
                )}
              </div>

              <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 pr-1">
                {cart.length === 0 ? (
                    <div className="py-10 text-center space-y-2">
                      <ShoppingBag className="mx-auto h-10 w-10 text-slate-200" />
                      <p className="text-xs font-semibold text-slate-400">
                        Your cart is empty. Tap <strong>+ Add</strong> on any dish to begin.
                      </p>
                    </div>
                ) : (
                    cart.map((item, idx) => {
                      const fullMenuObj = menu.find((m) => m.id === item.menuItemId);
                      const thumb = fullMenuObj?.images?.[0];
                      const stockLeft = fullMenuObj ? getEffectiveStock(fullMenuObj) : 0;
                      const atMax = getItemCartCount(item.menuItemId) >= stockLeft;

                      return (
                          <div
                              key={`${item.menuItemId}-${item.customization}`}
                              className="flex items-center justify-between gap-3 py-3"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              {thumb ? (
                                  <img
                                      src={thumb}
                                      alt={item.name}
                                      className="h-12 w-12 rounded-xl object-cover border border-slate-100 shrink-0"
                                  />
                              ) : (
                                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-50 text-orange-600 shrink-0">
                                    <UtensilsCrossed className="h-5 w-5" />
                                  </div>
                              )}
                              <div className="min-w-0">
                                <div className="truncate text-xs font-extrabold text-slate-900">
                                  {item.name}
                                </div>
                                <div className="text-[11px] font-bold text-slate-700">
                                  {formatINR(item.price)} × {item.quantity} ={' '}
                                  <span className="text-orange-600">
                              {formatINR(item.price * item.quantity)}
                            </span>
                                </div>
                                <div className="text-[10px] font-semibold text-slate-500 truncate">
                                  {item.customization}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-2 py-1 shrink-0">
                              <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => updateCartQty(idx, -1)}
                                  className="flex h-6 w-6 items-center justify-center rounded-lg bg-white text-slate-800 shadow-xs disabled:opacity-40"
                              >
                                <Minus className="h-3 w-3 stroke-[3]" />
                              </button>
                              <span className="min-w-[18px] text-center text-xs font-black text-slate-900">
                          {String(item.quantity).padStart(2, '0')}
                        </span>
                              <button
                                  type="button"
                                  disabled={isBusy || atMax}
                                  onClick={() => updateCartQty(idx, 1)}
                                  className="flex h-6 w-6 items-center justify-center rounded-lg bg-amber-400 text-slate-950 shadow-xs disabled:opacity-40"
                              >
                                <Plus className="h-3 w-3 stroke-[3]" />
                              </button>
                            </div>
                          </div>
                      );
                    })
                )}
              </div>

              {cart.length > 0 && (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-3">
                    <label className="flex items-center gap-1.5 text-xs font-extrabold text-amber-950 mb-1.5">
                      <Ticket className="h-4 w-4 text-orange-600" />
                      <span>Apply Campus Festival Voucher</span>
                    </label>
                    <select
                        disabled={isBusy}
                        value={selectedVoucherId}
                        onChange={(e) => setSelectedVoucherId(e.target.value)}
                        className="w-full rounded-xl border border-amber-200 bg-white px-2.5 py-2 text-xs font-bold text-slate-800 focus:border-orange-500 focus:outline-none disabled:opacity-60"
                    >
                      <option value="">-- Select Available Voucher --</option>
                      {activeVouchers.map((v) => {
                        const rem = customerId ? getRemainingVoucherBalance(customerId, v) : 0;
                        return (
                            <option key={v.id} value={v.id} disabled={rem <= 0}>
                              {v.code} ({v.festivalName}) — {rem > 0 ? `₹${rem} Left` : 'Redeemed'}
                            </option>
                        );
                      })}
                    </select>
                    {selectedVoucher && voucherDiscount > 0 && (
                        <div className="mt-1.5 text-[11px] font-bold text-emerald-800">
                          Saved {formatINR(voucherDiscount)}! Remaining balance:{' '}
                          {formatINR(leftoverVoucherAfterOrder)}
                        </div>
                    )}
                  </div>
              )}

              {cart.length > 0 && (
                  <div className="rounded-2xl bg-slate-50 p-3.5 space-y-1.5 text-xs border border-slate-100">
                    <div className="flex justify-between text-slate-500">
                      <span>Item Total ({totalQuantity} units)</span>
                      <span className="font-bold text-slate-800">{formatINR(subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-emerald-700 font-semibold">
                      <span>{bundleLabel}</span>
                      <span>-{formatINR(bundleDiscount)}</span>
                    </div>
                    {voucherDiscount > 0 && (
                        <div className="flex justify-between text-orange-600 font-semibold">
                          <span>Voucher ({selectedVoucher?.code})</span>
                          <span>-{formatINR(voucherDiscount)}</span>
                        </div>
                    )}
                    <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-black text-slate-900">
                      <span>To Pay</span>
                      <span>{formatINR(finalPayable)}</span>
                    </div>
                  </div>
              )}

              {cart.length > 0 && finalPayable > 0 && (
                  <div className="space-y-2">
                    <label className="block text-xs font-extrabold text-slate-700">
                      Payment Method (Verified at Counter)
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        { id: 'CASH_ON_PICKUP', label: 'Cash Pickup', icon: Banknote },
                        { id: 'ONLINE_UPI', label: 'UPI Transfer', icon: CreditCard },
                        { id: 'CAMPUS_CARD', label: 'Campus Card', icon: Wallet },
                      ].map((pm) => {
                        const Icon = pm.icon;
                        const active = paymentMethod === pm.id;
                        return (
                            <button
                                key={pm.id}
                                type="button"
                                disabled={isBusy}
                                onClick={() => setPaymentMethod(pm.id as PaymentMethod)}
                                className={cn(
                                    'flex flex-col items-center justify-center rounded-xl border p-2 text-[11px] font-bold transition-all disabled:opacity-50',
                                    active
                                        ? 'border-orange-600 bg-orange-50 text-orange-800 ring-1 ring-orange-600'
                                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                                )}
                            >
                              <Icon className="h-4 w-4 mb-1" />
                              <span>{pm.label}</span>
                            </button>
                        );
                      })}
                    </div>

                    {(paymentMethod === 'ONLINE_UPI' || paymentMethod === 'CAMPUS_CARD') && (
                        <input
                            type="text"
                            disabled={isBusy}
                            maxLength={12}
                            placeholder="Enter last 4 digits of UPI UTR / Card Ref..."
                            value={paymentRef}
                            onChange={(e) => setPaymentRef(e.target.value)}
                            className="w-full rounded-xl border border-blue-200 bg-blue-50/50 px-3 py-2 text-xs font-bold text-slate-900 focus:border-orange-500 focus:bg-white focus:outline-none disabled:opacity-60"
                        />
                    )}
                  </div>
              )}

              {cart.length > 0 && (
                  <label className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-[11px] text-slate-600 cursor-pointer">
                    <input
                        type="checkbox"
                        disabled={isBusy}
                        checked={acknowledgedDisclaimer}
                        onChange={(e) => setAcknowledgedDisclaimer(e.target.checked)}
                        className="mt-0.5 rounded border-slate-300 text-orange-600 focus:ring-orange-500"
                    />
                    <span>
                  I agree to collect my meal during the selected pickup window (valid up to 24 hrs).{' '}
                      <strong className="text-slate-800">
                    2 uncollected orders result in automatic account block.
                  </strong>
                </span>
                  </label>
              )}

              {errorMsg && (
                  <div className="flex items-center gap-2 rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-700">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
              )}

              <div className="overflow-hidden rounded-2xl shadow-md">
                <div className="bg-slate-900 px-4 py-2 text-center text-[11px] font-bold text-amber-300">
                  Prepared fresh for {currentSlot?.label.split('(')[0] || 'your slot'}
                </div>
                <button
                    type="button"
                    disabled={isBusy || isBlocked}
                    aria-busy={isBusy}
                    onClick={handleCheckout}
                    className={cn(
                        'flex w-full items-center justify-between px-5 py-3.5 text-sm font-black transition-colors',
                        isBusy
                            ? 'bg-amber-300 text-slate-800 cursor-not-allowed pointer-events-none'
                            : 'bg-amber-400 text-slate-950 hover:bg-amber-500 disabled:opacity-50'
                    )}
                >
                <span>
                  {totalQuantity} {totalQuantity === 1 ? 'Item' : 'Items'} |{' '}
                  {formatINR(finalPayable)}
                </span>
                  <span className="flex items-center gap-1.5">
                  {isBusy && <Loader2 className="h-4 w-4 animate-spin" />}
                    <span>
                    {isBlocked
                        ? 'Account Blocked'
                        : submitPhase === 'PLACING'
                            ? 'Placing Order...'
                            : submitPhase === 'REDIRECTING'
                                ? 'Opening Token...'
                                : 'Place Order'}
                  </span>
                    {!isBusy && <ArrowRight className="h-4 w-4 stroke-[2.5]" />}
                </span>
                </button>
              </div>
            </div>
          </aside>
        </div>

        {/* Product Details & Customisation Modal */}
        {activeProduct && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs">
              <div className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl md:p-8">
                <button
                    onClick={() => setActiveProduct(null)}
                    className="absolute top-4 right-4 flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-700 hover:bg-red-100 hover:text-red-600"
                >
                  <X className="h-5 w-5" />
                </button>

                <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
                  <div className="md:col-span-5 space-y-3">
                    <div className="relative h-60 w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
                      {activeProduct.images && activeProduct.images.length > 0 ? (
                          <img
                              src={activeProduct.images[activeImageIdx] || activeProduct.images[0]}
                              alt={activeProduct.name}
                              className="h-full w-full object-cover"
                          />
                      ) : (
                          <div className="flex h-full w-full flex-col items-center justify-center bg-slate-900 text-white">
                            <UtensilsCrossed className="h-10 w-10 text-orange-400" />
                          </div>
                      )}
                    </div>

                    {activeProduct.images && activeProduct.images.length > 1 && (
                        <div className="flex gap-2">
                          {activeProduct.images.slice(0, 3).map((imgUrl, idx) => (
                              <button
                                  key={idx}
                                  type="button"
                                  onClick={() => setActiveImageIdx(idx)}
                                  className={cn(
                                      'h-14 w-14 overflow-hidden rounded-xl border-2',
                                      activeImageIdx === idx
                                          ? 'border-orange-600'
                                          : 'border-slate-200 opacity-70'
                                  )}
                              >
                                <img src={imgUrl} alt="thumb" className="h-full w-full object-cover" />
                              </button>
                          ))}
                        </div>
                    )}
                  </div>

                  <div className="md:col-span-7 space-y-4">
                    <div>
                  <span className="text-xs font-extrabold uppercase text-orange-600">
                    {activeProduct.category} • {activeProduct.isVeg ? 'Pure Veg' : 'Non-Veg'} •{' '}
                    {activeModalStock} left
                  </span>
                      <h2 className="mt-1 text-2xl font-black text-slate-900">
                        {activeProduct.name}
                      </h2>
                      <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                        {activeProduct.description}
                      </p>
                    </div>

                    {activeProduct.available &&
                        activeModalStock > 0 &&
                        activeProduct.modifiers.length > 0 && (
                            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                              <label className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800 mb-2">
                                <SlidersHorizontal className="h-3.5 w-3.5 text-orange-600" />
                                <span>Choose Preparation Customisation</span>
                              </label>
                              <div className="flex flex-wrap gap-2">
                                {['Standard', ...activeProduct.modifiers].map((mod) => {
                                  const isPicked = activeModalModifier === mod;
                                  return (
                                      <button
                                          key={mod}
                                          type="button"
                                          onClick={() =>
                                              setSelectedModifiers((prev) => ({
                                                ...prev,
                                                [activeProduct.id]: mod,
                                              }))
                                          }
                                          className={cn(
                                              'rounded-xl border px-3 py-1.5 text-xs font-bold transition-all',
                                              isPicked
                                                  ? 'border-orange-600 bg-orange-600 text-white'
                                                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                                          )}
                                      >
                                        {mod}
                                      </button>
                                  );
                                })}
                              </div>
                            </div>
                        )}

                    <div className="flex flex-wrap gap-1.5">
                      {activeProduct.ingredients.map((ing) => (
                          <span
                              key={ing}
                              className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700"
                          >
                      {ing}
                    </span>
                      ))}
                    </div>

                    <div className="pt-2">
                      {activeProduct.available && activeModalStock > 0 ? (
                          <button
                              type="button"
                              disabled={isBlocked || isBusy}
                              onClick={() => {
                                addToCart(activeProduct, activeModalModifier);
                                setActiveProduct(null);
                              }}
                              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-400 py-3.5 text-sm font-black text-slate-950 shadow-md hover:bg-amber-500 disabled:opacity-50"
                          >
                            <Sparkles className="h-4 w-4" />
                            <span>
                        Add to Cart — {formatINR(activeModalTotalPrice)}
                              {activeModalExtra > 0
                                  ? ` (${formatINR(activeProduct.price)} + ${formatINR(activeModalExtra)})`
                                  : ''}
                      </span>
                          </button>
                      ) : (
                          <div className="flex w-full items-center justify-center gap-2 rounded-2xl bg-red-50 py-3 text-xs font-extrabold text-red-700">
                            <Ban className="h-4 w-4" />
                            <span>Temporarily Sold Out</span>
                          </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
        )}
      </div>
  );
}
