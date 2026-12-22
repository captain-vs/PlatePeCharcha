'use client';

import { useState, useEffect, useCallback } from 'react';
import { nanoid } from 'nanoid';
import {
  doc,
  onSnapshot,
  setDoc,
  deleteDoc,
  runTransaction,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import {
  MenuItem,
  TimeSlot,
  Order,
  OrderItem,
  OrderStatus,
  FestivalVoucher,
  PaymentMethod,
  UserStrikeRecord,
  WasteItem,
  WasteResolutionStatus,
  AdminNotification,
} from '@/types';

const STORAGE_KEY = 'platepecharcha_live_v4';
const FIRESTORE_STATE_DOC = doc(db, 'canteen_state', 'live_operations');
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

function getTodayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getModifierExtraPrice(modifier?: string): number {
  if (!modifier || modifier === 'Standard') return 0;
  const match = modifier.match(/\+\s*(?:₹|rs\.?|inr)?\s*(\d+)/i);
  return match ? Number(match[1]) : 0;
}

// Backward-compatible stock resolver for older Firestore dishes without stockCount
export function getEffectiveStock(item: MenuItem): number {
  if (typeof item.stockCount === 'number' && Number.isFinite(item.stockCount)) {
    return Math.max(0, Math.floor(item.stockCount));
  }
  return item.available ? 50 : 0;
}

function cacheOrderLocally(order: Order) {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem(`ppc_order_${order.id}`, JSON.stringify(order));
  } catch {
    // ignore storage quota errors
  }
}

interface CanteenState {
  activeDate: string;
  menu: MenuItem[];
  slots: TimeSlot[];
  orders: Order[];
  vouchers: FestivalVoucher[];
  voucherUsedAmounts: Record<string, number>;
  lastTokenNumber: number;
  userStrikes: Record<string, UserStrikeRecord>;
  wasteItems: WasteItem[];
  adminNotifications: AdminNotification[];
}

const INITIAL_VOUCHERS: FestivalVoucher[] = [
  {
    id: 'vch-diwali-55',
    code: 'DIWALI55',
    title: 'Diwali Festival Special Voucher',
    festivalName: 'Diwali Dhamaka',
    amount: 55,
    active: true,
  },
  {
    id: 'vch-ganesh-30',
    code: 'UTSAV30',
    title: 'Campus Utsav Treat Voucher',
    festivalName: 'College Fest',
    amount: 30,
    active: true,
  },
];

const INITIAL_MENU: MenuItem[] = [
  {
    id: 'item-1',
    name: 'Mumbai Vada Pav',
    category: 'Snacks',
    price: 25,
    stockCount: 50,
    prepTimeMinutes: 3,
    available: true,
    modifiers: ['Extra Dry Garlic Chutney', 'Fried Green Chilli', 'No Onion'],
    images: [
      'https://images.unsplash.com/photo-1606491956689-2ea866880c84?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=800&q=80',
    ],
    description:
        'Authentic Mumbai street-style spiced potato fritter tucked inside a soft ladi pav, layered with fiery dry garlic chutney and sweet tamarind glaze.',
    ingredients: ['Soft Ladi Pav', 'Spiced Potato Mash', 'Besan Batter', 'Dry Garlic Chutney', 'Green Chilli'],
    calories: 290,
    rating: 4.8,
    reviewsCount: 342,
    isVeg: true,
  },
  {
    id: 'item-2',
    name: 'Schezwan Samosa Pav',
    category: 'Snacks',
    price: 30,
    stockCount: 40,
    prepTimeMinutes: 4,
    available: true,
    modifiers: ['Extra Schezwan', 'Cheese Slice (+₹15)', 'Less Spicy'],
    images: [
      'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1606491956689-2ea866880c84?auto=format&fit=crop&w=800&q=80',
    ],
    description:
        'Crispy golden punjabi samosa crushed inside a butter-toasted pav and generously topped with Indo-Chinese fiery Schezwan sauce.',
    ingredients: ['Crispy Samosa', 'Fresh Pav', 'Schezwan Pepper Sauce', 'Mint Coriander Chutney'],
    calories: 340,
    rating: 4.6,
    reviewsCount: 215,
    isVeg: true,
  },
  {
    id: 'item-3',
    name: 'Mysore Masala Dosa',
    category: 'South Indian',
    price: 70,
    stockCount: 30,
    prepTimeMinutes: 7,
    available: true,
    modifiers: ['Extra Crispy', 'Butter Topping (+₹10)', 'Extra Sambar'],
    images: [
      'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=800&q=80',
    ],
    description:
        'Crisp fermented rice and lentil crepe spread with spicy Mysore red garlic chutney, stuffed with tempered potato bhaji, served with hot sambar and coconut chutney.',
    ingredients: ['Fermented Rice-Urad Batter', 'Potato Masala', 'Mysore Red Chutney', 'Pure Butter', 'Coconut Chutney'],
    calories: 420,
    rating: 4.9,
    reviewsCount: 410,
    isVeg: true,
  },
  {
    id: 'item-4',
    name: 'Paneer Chilli Franky',
    category: 'Meals',
    price: 65,
    stockCount: 25,
    prepTimeMinutes: 6,
    available: true,
    modifiers: ['Extra Mayo', 'Double Paneer (+₹20)', 'No Capsicum'],
    images: [
      'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=800&q=80',
    ],
    description:
        'Warm flaky paratha wrap loaded with wok-tossed chilli paneer cubes, crunchy onions, bell peppers, and tangy franky masala.',
    ingredients: ['Whole Wheat Roti', 'Malai Paneer Cubes', 'Bell Peppers', 'Schezwan Mayo', 'Franky Spice Mix'],
    calories: 460,
    rating: 4.7,
    reviewsCount: 189,
    isVeg: true,
  },
  {
    id: 'item-5',
    name: 'Mini Rajma Chawal Bowl',
    category: 'Meals',
    price: 80,
    stockCount: 30,
    prepTimeMinutes: 5,
    available: true,
    modifiers: ['Extra Gravy', 'With Salad', 'Less Oil'],
    images: [
      'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=800&q=80',
    ],
    description:
        'Homestyle slow-simmered Jammu red kidney beans curry served over fragrant basmati jeera rice with pickled onions and papad.',
    ingredients: ['Red Kidney Beans', 'Basmati Jeera Rice', 'Tomato-Onion Masala', 'Roasted Papad'],
    calories: 510,
    rating: 4.8,
    reviewsCount: 276,
    isVeg: true,
  },
  {
    id: 'item-6',
    name: 'Cutting Masala Chai',
    category: 'Beverages',
    price: 15,
    stockCount: 60,
    prepTimeMinutes: 2,
    available: true,
    modifiers: ['Less Sugar', 'Strong Ginger', 'Without Sugar'],
    images: [
      'https://images.unsplash.com/photo-1561336313-0bd5e0b27ec8?auto=format&fit=crop&w=800&q=80',
    ],
    description:
        'Signature campus cutting chai brewed with crushed fresh ginger, green cardamom, and Assam tea leaves.',
    ingredients: ['Assam Tea Leaves', 'Fresh Ginger', 'Green Cardamom', 'Full Cream Milk'],
    calories: 95,
    rating: 4.9,
    reviewsCount: 620,
    isVeg: true,
  },
  {
    id: 'item-7',
    name: 'Thick Cold Coffee',
    category: 'Beverages',
    price: 50,
    stockCount: 35,
    prepTimeMinutes: 3,
    available: true,
    modifiers: ['Less Ice', 'Extra Chocolate Drizzle (+₹10)', 'Strong Coffee'],
    images: [],
    description:
        'Creamy cafe-style blended cold coffee topped with rich chocolate drizzle and frothy milk foam.',
    ingredients: ['Roasted Arabica Espresso', 'Chilled Milk', 'Dark Cocoa Drizzle', 'Vanilla Hint'],
    calories: 240,
    rating: 4.7,
    reviewsCount: 305,
    isVeg: true,
  },
];

const INITIAL_SLOTS: TimeSlot[] = [
  {
    id: 'slot-now',
    label: 'Immediate Pickup (Now)',
    startTime: 'Now',
    endTime: '+10m',
    isImmediate: true,
    currentCapacity: 0,
    maxLimit: 10,
  },
  {
    id: 'slot-1',
    label: '11:00 AM – 11:15 AM (Short Break)',
    startTime: '11:00',
    endTime: '11:15',
    currentCapacity: 0,
    maxLimit: 8,
  },
  {
    id: 'slot-2',
    label: '11:15 AM – 11:30 AM (Short Break)',
    startTime: '11:15',
    endTime: '11:30',
    currentCapacity: 0,
    maxLimit: 8,
  },
  {
    id: 'slot-3',
    label: '01:15 PM – 01:30 PM (Lunch Break)',
    startTime: '13:15',
    endTime: '13:30',
    currentCapacity: 0,
    maxLimit: 12,
  },
  {
    id: 'slot-4',
    label: '01:30 PM – 01:45 PM (Lunch Break)',
    startTime: '13:30',
    endTime: '13:45',
    currentCapacity: 0,
    maxLimit: 12,
  },
];

const DEFAULT_STATE: CanteenState = {
  activeDate: getTodayDateString(),
  menu: INITIAL_MENU,
  slots: INITIAL_SLOTS,
  orders: [],
  vouchers: INITIAL_VOUCHERS,
  voucherUsedAmounts: {},
  lastTokenNumber: 1000,
  userStrikes: {},
  wasteItems: [],
  adminNotifications: [],
};

function restoreMenuStock(menu: MenuItem[], qtyByMenuId: Record<string, number>): MenuItem[] {
  return menu.map((item) => {
    const restoreQty = qtyByMenuId[item.id] || 0;
    if (restoreQty <= 0) return item;
    const nextStock = getEffectiveStock(item) + restoreQty;
    return {
      ...item,
      stockCount: nextStock,
      available: nextStock > 0,
    };
  });
}

// 1. Daily Slot + Token Counter Reset  2. Automatic 24-Hour Order Expiry with Stock Restoration
function normalizeState(raw: CanteenState): { state: CanteenState; didMutate: boolean } {
  const now = Date.now();
  const today = getTodayDateString();
  let didMutate = false;

  let nextSlots = [...(raw.slots || INITIAL_SLOTS)];
  let nextMenu = [...(raw.menu || INITIAL_MENU)];
  let activeDate = raw.activeDate || today;
  let lastTokenNumber =
      typeof raw.lastTokenNumber === 'number' && raw.lastTokenNumber >= 1000
          ? raw.lastTokenNumber
          : 1000;

  if (activeDate !== today) {
    activeDate = today;
    lastTokenNumber = 1000; // Daily sequential counter resets cleanly to start at #T-1001
    nextSlots = nextSlots.map((s) => ({ ...s, currentCapacity: 0 }));
    didMutate = true;
  }

  const expiredSlotCounts: Record<string, number> = {};
  const expiredStockRestores: Record<string, number> = {};
  const nextOrders = (raw.orders || []).map((ord) => {
    const isStaleActive =
        (ord.status === 'SCHEDULED' || ord.status === 'QUEUED' || ord.status === 'PREPARING') &&
        now - ord.createdAt > ONE_DAY_MS;

    if (isStaleActive) {
      didMutate = true;
      expiredSlotCounts[ord.slotId] = (expiredSlotCounts[ord.slotId] || 0) + 1;
      (ord.items || []).forEach((it) => {
        expiredStockRestores[it.menuItemId] =
            (expiredStockRestores[it.menuItemId] || 0) + Math.max(0, it.quantity);
      });
      return {
        ...ord,
        status: 'EXPIRED' as OrderStatus,
        statusReason:
            'Auto-cancelled: 24-hour preparation & pickup timeline expired.',
        updatedAt: now,
      };
    }
    return ord;
  });

  if (Object.keys(expiredSlotCounts).length > 0) {
    nextSlots = nextSlots.map((s) =>
        expiredSlotCounts[s.id]
            ? { ...s, currentCapacity: Math.max(0, s.currentCapacity - expiredSlotCounts[s.id]) }
            : s
    );
  }
  if (Object.keys(expiredStockRestores).length > 0) {
    nextMenu = restoreMenuStock(nextMenu, expiredStockRestores);
  }

  return {
    state: {
      ...raw,
      activeDate,
      lastTokenNumber,
      menu: nextMenu,
      slots: nextSlots,
      orders: nextOrders,
      userStrikes: raw.userStrikes || {},
      wasteItems: raw.wasteItems || [],
      adminNotifications: raw.adminNotifications || [],
    },
    didMutate,
  };
}

function getLocalCache(): CanteenState {
  if (typeof window === 'undefined') return DEFAULT_STATE;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw);
    return normalizeState({ ...DEFAULT_STATE, ...parsed }).state;
  } catch {
    return DEFAULT_STATE;
  }
}

export function useCanteenStore() {
  const [state, setState] = useState<CanteenState>(DEFAULT_STATE);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setState(getLocalCache());
    setHydrated(true);

    const unsubscribe = onSnapshot(
        FIRESTORE_STATE_DOC,
        (snapshot) => {
          if (snapshot.exists()) {
            const cloudData = snapshot.data() as CanteenState;
            const mergedRaw: CanteenState = {
              ...DEFAULT_STATE,
              ...cloudData,
              orders: cloudData.orders || [],
              vouchers: cloudData.vouchers || INITIAL_VOUCHERS,
              voucherUsedAmounts: cloudData.voucherUsedAmounts || {},
              userStrikes: cloudData.userStrikes || {},
              wasteItems: cloudData.wasteItems || [],
              adminNotifications: cloudData.adminNotifications || [],
            };
            const { state: normalized, didMutate } = normalizeState(mergedRaw);
            setState(normalized);
            if (typeof window !== 'undefined') {
              localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
            }
            if (didMutate) {
              setDoc(FIRESTORE_STATE_DOC, normalized).catch(() => {});
            }
          } else {
            setDoc(FIRESTORE_STATE_DOC, DEFAULT_STATE).catch(() => {});
          }
        },
        () => {
          setState(getLocalCache());
        }
    );

    const handleLocal = () => setState(getLocalCache());
    window.addEventListener('local-canteen-update', handleLocal);

    return () => {
      unsubscribe();
      window.removeEventListener('local-canteen-update', handleLocal);
    };
  }, []);

  // Shared atomic transaction helper so admin/kitchen edits never clobber concurrent student orders
  const mutateStateTx = useCallback(
      async (
          updater: (current: CanteenState) => CanteenState
      ): Promise<CanteenState | null> => {
        try {
          const nextState = await runTransaction(db, async (tx) => {
            const snap = await tx.get(FIRESTORE_STATE_DOC);
            const raw = snap.exists() ? (snap.data() as CanteenState) : DEFAULT_STATE;
            const current = normalizeState({ ...DEFAULT_STATE, ...raw }).state;
            const updated = updater(current);
            tx.set(FIRESTORE_STATE_DOC, updated);
            return updated;
          });
          setState(nextState);
          if (typeof window !== 'undefined') {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
            window.dispatchEvent(new Event('local-canteen-update'));
          }
          return nextState;
        } catch (err) {
          console.warn('Firestore transaction warning:', err);
          return null;
        }
      },
      []
  );

  const getRemainingVoucherBalance = useCallback(
      (userId: string, voucher: FestivalVoucher): number => {
        const key = `${userId}_${voucher.id}`;
        const used = state.voucherUsedAmounts[key] || 0;
        return Math.max(0, voucher.amount - used);
      },
      [state.voucherUsedAmounts]
  );

  const getUserStrikeRecord = useCallback(
      (userId: string): UserStrikeRecord | null => {
        return state.userStrikes?.[userId] || null;
      },
      [state.userStrikes]
  );

  // Atomic Transactional Order Placement:
  // 1. Auth & Block Check   2. Idempotency Deduplication (requestId)
  // 3. Active Order Cap     4. Slot Capacity Lock
  // 5. Numeric stockCount Verification & Decrement (aggregated across modifiers)
  // 6. Authoritative Price Calculation   7. Sequential Atomic Token Counter
  const placeOrder = async (params: {
    requestId?: string;
    customerId: string;
    customerName: string;
    customerEmail?: string;
    rollNumber: string;
    slotId: string;
    items: OrderItem[];
    subtotal: number;
    bundleDiscount: number;
    appliedVoucher?: FestivalVoucher | null;
    voucherDiscount: number;
    totalAmount: number;
    paymentMethod: PaymentMethod;
    paymentRef?: string;
  }): Promise<{ success: boolean; error?: string; order?: Order; deduplicated?: boolean }> => {
    try {
      if (!params.customerId) {
        throw new Error('Please log in with a valid student account before placing an order.');
      }
      if (!params.items || params.items.length === 0) {
        throw new Error('Your cart is empty. Add at least one dish to pre-order.');
      }

      const validMethods: PaymentMethod[] = [
        'CASH_ON_PICKUP',
        'ONLINE_UPI',
        'CAMPUS_CARD',
        'FREE_VOUCHER',
      ];
      if (!validMethods.includes(params.paymentMethod)) {
        throw new Error('Invalid payment method selected.');
      }

      const requestId = params.requestId?.trim() || `req-${nanoid(12)}`;

      const created = await runTransaction(db, async (transaction) => {
        const snap = await transaction.get(FIRESTORE_STATE_DOC);
        const currentRaw = snap.exists() ? (snap.data() as CanteenState) : DEFAULT_STATE;
        const current = normalizeState({ ...DEFAULT_STATE, ...currentRaw }).state;

        // Idempotency Check: if same requestId already committed, return existing order
        const existingOrder = (current.orders || []).find(
            (o) => o.requestId && o.requestId === requestId
        );
        if (existingOrder) {
          return { newOrder: existingOrder, nextState: current, deduplicated: true };
        }

        // Security Check: 2-strike blocked account
        const strikeRec = current.userStrikes?.[params.customerId];
        if (strikeRec?.isBlocked) {
          throw new Error(
              'Account Blocked: You have 2 uncollected canteen orders. Please meet the Canteen Administrator offline to resolve this and unblock your account.'
          );
        }

        // Anti-Misuse Limit: Max 2 active orders per student
        const activeUserOrders = (current.orders || []).filter(
            (o) =>
                o.customerId === params.customerId &&
                ['SCHEDULED', 'QUEUED', 'PREPARING', 'READY'].includes(o.status)
        );
        if (activeUserOrders.length >= 2) {
          throw new Error(
              'Active Order Limit Reached: You already have 2 active orders in progress. Please collect them before placing another.'
          );
        }

        // Slot Capacity Lock (if 2-3 students race for the last slot, only the first commit succeeds)
        const slotIndex = current.slots.findIndex((s) => s.id === params.slotId);
        if (slotIndex === -1) {
          throw new Error('Selected pickup time slot was not found.');
        }
        const slot = current.slots[slotIndex];
        if (slot.currentCapacity >= slot.maxLimit) {
          throw new Error(
              'Slot Full! Another student just took the last spot in this 15-minute window.'
          );
        }

        // Aggregate requested quantities per menuItemId to prevent modifier split overselling
        const requestedByMenuId: Record<string, number> = {};
        const verifiedItems: OrderItem[] = params.items.map((cartItem) => {
          const qty = Math.floor(Number(cartItem.quantity));
          if (!Number.isFinite(qty) || qty < 1 || qty > 20) {
            throw new Error(`Invalid quantity for ${cartItem.name}.`);
          }
          const menuEntry = current.menu.find((m) => m.id === cartItem.menuItemId);
          if (!menuEntry || !menuEntry.available) {
            throw new Error(`${cartItem.name} is currently sold out.`);
          }
          requestedByMenuId[menuEntry.id] = (requestedByMenuId[menuEntry.id] || 0) + qty;
          const verifiedUnitPrice =
              menuEntry.price + getModifierExtraPrice(cartItem.customization);
          return {
            ...cartItem,
            name: menuEntry.name,
            price: verifiedUnitPrice,
            quantity: qty,
          };
        });

        // Verify numeric stockCount for every item before committing
        const updatedMenu = current.menu.map((menuEntry) => {
          const reqQty = requestedByMenuId[menuEntry.id] || 0;
          if (reqQty <= 0) return menuEntry;
          const availStock = getEffectiveStock(menuEntry);
          if (availStock < reqQty) {
            throw new Error(
                availStock === 0
                    ? `${menuEntry.name} just sold out!`
                    : `Only ${availStock} plate${availStock === 1 ? '' : 's'} of ${menuEntry.name} left in stock.`
            );
          }
          const nextStock = availStock - reqQty;
          return {
            ...menuEntry,
            stockCount: nextStock,
            available: nextStock > 0,
          };
        });

        // Authoritative Totals
        const verifiedSubtotal = verifiedItems.reduce(
            (sum, i) => sum + i.price * i.quantity,
            0
        );
        const totalUnits = verifiedItems.reduce((sum, i) => sum + i.quantity, 0);
        const discountPct =
            totalUnits >= 5 ? 15 : totalUnits >= 3 ? 10 : totalUnits === 2 ? 5 : 0;
        const verifiedBundleDiscount = Math.round((verifiedSubtotal * discountPct) / 100);
        const afterBundle = Math.max(0, verifiedSubtotal - verifiedBundleDiscount);

        let verifiedVoucherDiscount = 0;
        if (params.appliedVoucher) {
          const vch = current.vouchers.find(
              (v) => v.id === params.appliedVoucher?.id && v.active
          );
          if (vch) {
            const key = `${params.customerId}_${vch.id}`;
            const alreadyUsed = current.voucherUsedAmounts[key] || 0;
            const rem = Math.max(0, vch.amount - alreadyUsed);
            verifiedVoucherDiscount = Math.min(afterBundle, rem);
          }
        }

        const verifiedFinalPayable = Math.max(0, afterBundle - verifiedVoucherDiscount);

        if (verifiedFinalPayable > 0 && params.paymentMethod === 'FREE_VOUCHER') {
          throw new Error('Voucher credit does not cover the full order amount.');
        }
        if (
            verifiedFinalPayable > 0 &&
            (params.paymentMethod === 'ONLINE_UPI' || params.paymentMethod === 'CAMPUS_CARD') &&
            (!params.paymentRef || params.paymentRef.trim().length < 4)
        ) {
          throw new Error(
              'Please enter the last 4 digits of your UPI UTR / Campus Card reference ID.'
          );
        }

        // Sequential Atomic Token Counter (resets daily to 1000 -> starts at #T-1001)
        const activeTokenSet = new Set(
            (current.orders || [])
                .filter((o) =>
                    ['SCHEDULED', 'QUEUED', 'PREPARING', 'READY'].includes(o.status)
                )
                .map((o) => o.tokenNumber)
        );
        let uniqueToken =
            typeof current.lastTokenNumber === 'number' &&
            current.lastTokenNumber >= 1000 &&
            current.lastTokenNumber < 9999
                ? current.lastTokenNumber + 1
                : 1001;
        let safety = 0;
        while (activeTokenSet.has(uniqueToken) && safety < 9000) {
          uniqueToken = uniqueToken >= 9999 ? 1001 : uniqueToken + 1;
          safety += 1;
        }

        const now = Date.now();
        const initialStatus: OrderStatus = slot.isImmediate ? 'QUEUED' : 'SCHEDULED';

        const newOrder: Order = {
          id: `ord-${nanoid(8)}`,
          requestId,
          tokenNumber: uniqueToken,
          customerId: params.customerId,
          customerName: params.customerName.trim() || 'Student',
          rollNumber: params.rollNumber.trim() || 'MCA-06',
          slotId: slot.id,
          slotLabel: slot.label,
          items: verifiedItems,
          subtotal: verifiedSubtotal,
          bundleDiscount: verifiedBundleDiscount,
          voucherCode: params.appliedVoucher?.code || '',
          voucherDiscount: verifiedVoucherDiscount,
          totalAmount: verifiedFinalPayable,
          paymentMethod: verifiedFinalPayable === 0 ? 'FREE_VOUCHER' : params.paymentMethod,
          paymentRef: params.paymentRef?.trim() || '',
          status: initialStatus,
          createdAt: now,
          updatedAt: now,
          expiresAt: now + ONE_DAY_MS,
        };

        const updatedSlots = [...current.slots];
        updatedSlots[slotIndex] = {
          ...slot,
          currentCapacity: slot.currentCapacity + 1,
        };

        const updatedVoucherUsage = { ...current.voucherUsedAmounts };
        if (params.appliedVoucher && verifiedVoucherDiscount > 0) {
          const key = `${params.customerId}_${params.appliedVoucher.id}`;
          updatedVoucherUsage[key] =
              (updatedVoucherUsage[key] || 0) + verifiedVoucherDiscount;
        }

        const nextState: CanteenState = {
          ...current,
          menu: updatedMenu,
          slots: updatedSlots,
          orders: [newOrder, ...(current.orders || [])],
          voucherUsedAmounts: updatedVoucherUsage,
          lastTokenNumber: uniqueToken,
        };

        transaction.set(FIRESTORE_STATE_DOC, nextState);
        transaction.set(doc(db, 'orders', newOrder.id), newOrder);
        return { newOrder, nextState, deduplicated: false };
      });

      cacheOrderLocally(created.newOrder);
      setState(created.nextState);
      if (typeof window !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(created.nextState));
      }
      return {
        success: true,
        order: created.newOrder,
        deduplicated: created.deduplicated,
      };
    } catch (err: any) {
      return {
        success: false,
        error: err?.message || 'Could not confirm order. Please try again.',
      };
    }
  };

  // Stage-Locked Customer Cancellation (Restores Slot Capacity + Numeric Stock + Voucher)
  const cancelOrder = async (orderId: string): Promise<{ success: boolean; message: string }> => {
    try {
      let updatedOrderOut: Order | null = null;
      await runTransaction(db, async (transaction) => {
        const snap = await transaction.get(FIRESTORE_STATE_DOC);
        if (!snap.exists()) throw new Error('Canteen state not found.');
        const current = snap.data() as CanteenState;

        const targetOrder = (current.orders || []).find((o) => o.id === orderId);
        if (!targetOrder) throw new Error('Order not found.');

        if (targetOrder.status !== 'SCHEDULED' && targetOrder.status !== 'QUEUED') {
          throw new Error(
              'Cancellation Locked: Kitchen staff have already started preparing this order!'
          );
        }

        const updatedOrder: Order = {
          ...targetOrder,
          status: 'CANCELLED',
          statusReason: 'Cancelled by customer prior to kitchen preparation.',
          updatedAt: Date.now(),
        };
        updatedOrderOut = updatedOrder;

        const updatedOrders = current.orders.map((o) =>
            o.id === orderId ? updatedOrder : o
        );

        const updatedSlots = current.slots.map((s) =>
            s.id === targetOrder.slotId
                ? { ...s, currentCapacity: Math.max(0, s.currentCapacity - 1) }
                : s
        );

        const restoreMap: Record<string, number> = {};
        (targetOrder.items || []).forEach((it) => {
          restoreMap[it.menuItemId] = (restoreMap[it.menuItemId] || 0) + it.quantity;
        });
        const updatedMenu = restoreMenuStock(current.menu, restoreMap);

        const updatedVoucherUsage = { ...current.voucherUsedAmounts };
        if (
            targetOrder.voucherCode &&
            targetOrder.voucherDiscount > 0 &&
            targetOrder.customerId
        ) {
          const matchedVoucher = current.vouchers.find(
              (v) => v.code === targetOrder.voucherCode
          );
          if (matchedVoucher) {
            const key = `${targetOrder.customerId}_${matchedVoucher.id}`;
            updatedVoucherUsage[key] = Math.max(
                0,
                (updatedVoucherUsage[key] || 0) - targetOrder.voucherDiscount
            );
          }
        }

        const nextState: CanteenState = {
          ...current,
          menu: updatedMenu,
          orders: updatedOrders,
          slots: updatedSlots,
          voucherUsedAmounts: updatedVoucherUsage,
        };

        transaction.set(FIRESTORE_STATE_DOC, nextState);
        transaction.set(doc(db, 'orders', orderId), updatedOrder);
      });

      if (updatedOrderOut) cacheOrderLocally(updatedOrderOut);

      return {
        success: true,
        message:
            'Order cancelled! Your 15-minute slot capacity, item stock, and any used voucher balance have been restored.',
      };
    } catch (err: any) {
      return {
        success: false,
        message: err?.message || 'Failed to cancel order.',
      };
    }
  };

  // Kitchen Action: Mark Uncollected Order as No-Show -> Issue Strike -> Log into Waste Rescue
  const markOrderNoShow = async (
      orderId: string
  ): Promise<{ success: boolean; message: string; blockedUser?: boolean }> => {
    try {
      const outcome = await runTransaction(db, async (transaction) => {
        const snap = await transaction.get(FIRESTORE_STATE_DOC);
        if (!snap.exists()) throw new Error('Canteen state not found.');
        const current = snap.data() as CanteenState;

        const targetOrder = (current.orders || []).find((o) => o.id === orderId);
        if (!targetOrder) throw new Error('Order not found.');
        if (targetOrder.status === 'NO_SHOW') {
          throw new Error('This order is already marked as No-Show.');
        }

        const now = Date.now();
        const updatedOrder: Order = {
          ...targetOrder,
          status: 'NO_SHOW',
          statusReason:
              'Uncollected at pickup window — logged to Waste Rescue & No-Show Strike issued.',
          updatedAt: now,
        };

        const updatedOrders = current.orders.map((o) =>
            o.id === orderId ? updatedOrder : o
        );

        const wasteEntry: WasteItem = {
          id: `wst-${nanoid(6)}`,
          sourceOrderId: targetOrder.id,
          tokenNumber: targetOrder.tokenNumber,
          customerName: targetOrder.customerName,
          rollNumber: targetOrder.rollNumber,
          items: targetOrder.items,
          totalValue: targetOrder.subtotal,
          loggedAt: now,
          status: 'AVAILABLE_RESCUE',
        };

        const uid = targetOrder.customerId || `anon_${targetOrder.rollNumber}`;
        const prevStrike = current.userStrikes?.[uid];
        const newCount = (prevStrike?.noShowCount || 0) + 1;
        const shouldBlock = newCount >= 2;

        const updatedStrikeRecord: UserStrikeRecord = {
          userId: uid,
          userName: targetOrder.customerName,
          rollNumber: targetOrder.rollNumber,
          userEmail: prevStrike?.userEmail || `${targetOrder.rollNumber.toLowerCase()}@canteen.edu`,
          noShowCount: newCount,
          isBlocked: shouldBlock,
          blockedReason: shouldBlock
              ? `Auto-blocked after ${newCount} uncollected orders (Latest: #T-${targetOrder.tokenNumber}).`
              : undefined,
          blockedAt: shouldBlock ? now : prevStrike?.blockedAt,
          strikes: [
            {
              orderId: targetOrder.id,
              tokenNumber: targetOrder.tokenNumber,
              slotLabel: targetOrder.slotLabel,
              timestamp: now,
            },
            ...(prevStrike?.strikes || []),
          ],
        };

        const nextNotifications = [...(current.adminNotifications || [])];
        nextNotifications.unshift({
          id: `ntf-${nanoid(6)}`,
          type: shouldBlock ? 'USER_BLOCKED' : 'STRIKE_WARNING',
          title: shouldBlock
              ? `Student Blocked: ${targetOrder.customerName} (${targetOrder.rollNumber})`
              : `Strike 1/2 Warning: ${targetOrder.customerName} (${targetOrder.rollNumber})`,
          message: shouldBlock
              ? `Reached 2 uncollected orders (Token #T-${targetOrder.tokenNumber}). Account is locked until resolved offline and unblocked by Admin.`
              : `Failed to collect Token #T-${targetOrder.tokenNumber}. Warning disclaimer issued; next uncollected order will auto-block.`,
          userId: uid,
          userName: targetOrder.customerName,
          rollNumber: targetOrder.rollNumber,
          createdAt: now,
          read: false,
        });

        const nextState: CanteenState = {
          ...current,
          orders: updatedOrders,
          wasteItems: [wasteEntry, ...(current.wasteItems || [])],
          userStrikes: {
            ...(current.userStrikes || {}),
            [uid]: updatedStrikeRecord,
          },
          adminNotifications: nextNotifications,
        };

        transaction.set(FIRESTORE_STATE_DOC, nextState);
        transaction.set(doc(db, 'orders', orderId), updatedOrder);

        return {
          shouldBlock,
          newCount,
          customerName: targetOrder.customerName,
          customerId: targetOrder.customerId,
          updatedOrder,
        };
      });

      cacheOrderLocally(outcome.updatedOrder);

      if (outcome.customerId) {
        setDoc(
            doc(db, 'users', outcome.customerId),
            {
              noShowCount: outcome.newCount,
              isBlocked: outcome.shouldBlock,
              blockedReason: outcome.shouldBlock
                  ? 'Blocked due to 2 uncollected orders.'
                  : '',
            },
            { merge: true }
        ).catch(() => {});
      }

      return {
        success: true,
        blockedUser: outcome.shouldBlock,
        message: outcome.shouldBlock
            ? `Order moved to Waste Rescue. ${outcome.customerName} hit Strike 2/2 and is now BLOCKED (Admin notified).`
            : `Order moved to Waste Rescue. Strike 1/2 Warning Disclaimer sent to ${outcome.customerName}.`,
      };
    } catch (err: any) {
      return {
        success: false,
        message: err?.message || 'Failed to mark order as uncollected.',
      };
    }
  };

  // Transactional Kitchen Status Update (prevents overwriting concurrent student cancellations/orders)
  const updateOrderStatus = async (orderId: string, status: OrderStatus) => {
    try {
      let updatedOrderOut: Order | null = null;
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(FIRESTORE_STATE_DOC);
        if (!snap.exists()) return;
        const current = normalizeState({
          ...DEFAULT_STATE,
          ...(snap.data() as CanteenState),
        }).state;

        const target = (current.orders || []).find((o) => o.id === orderId);
        if (!target) return;

        // Guard against resurrecting cancelled/expired/no-show orders
        if (['CANCELLED', 'EXPIRED', 'NO_SHOW'].includes(target.status)) {
          return;
        }

        const updatedOrder: Order = {
          ...target,
          status,
          updatedAt: Date.now(),
        };
        updatedOrderOut = updatedOrder;

        const updatedOrders = current.orders.map((ord) =>
            ord.id === orderId ? updatedOrder : ord
        );
        const nextState = { ...current, orders: updatedOrders };
        tx.set(FIRESTORE_STATE_DOC, nextState);
        tx.set(doc(db, 'orders', orderId), updatedOrder);
      });

      if (updatedOrderOut) {
        cacheOrderLocally(updatedOrderOut);
      }
    } catch (err) {
      console.warn('Order status transaction warning:', err);
    }
  };

  const resolveWasteItem = (
      wasteId: string,
      resolution: WasteResolutionStatus,
      note?: string
  ) => {
    mutateStateTx((current) => ({
      ...current,
      wasteItems: (current.wasteItems || []).map((w) =>
          w.id === wasteId
              ? {
                ...w,
                status: resolution,
                note: note?.trim() || w.note || '',
                resolvedAt: Date.now(),
              }
              : w
      ),
    }));
  };

  const unblockUserAndResetStrikes = async (
      userId: string,
      adminNote?: string
  ): Promise<boolean> => {
    const res = await mutateStateTx((current) => {
      const existing = current.userStrikes?.[userId];
      if (!existing) return current;
      const updatedRecord: UserStrikeRecord = {
        ...existing,
        noShowCount: 0,
        isBlocked: false,
        blockedReason: '',
        unblockedNote:
            adminNote?.trim() || 'Resolved offline with Canteen Administration.',
      };
      return {
        ...current,
        userStrikes: {
          ...(current.userStrikes || {}),
          [userId]: updatedRecord,
        },
      };
    });

    if (res) {
      setDoc(
          doc(db, 'users', userId),
          {
            noShowCount: 0,
            isBlocked: false,
            blockedReason: '',
          },
          { merge: true }
      ).catch(() => {});
      return true;
    }
    return false;
  };

  const markAdminNotificationRead = (notifId: string) => {
    mutateStateTx((current) => ({
      ...current,
      adminNotifications: (current.adminNotifications || []).map((n) =>
          n.id === notifId ? { ...n, read: true } : n
      ),
    }));
  };

  const markAllAdminNotificationsRead = () => {
    mutateStateTx((current) => ({
      ...current,
      adminNotifications: (current.adminNotifications || []).map((n) => ({
        ...n,
        read: true,
      })),
    }));
  };

  const toggleMenuAvailability = (itemId: string) => {
    mutateStateTx((current) => ({
      ...current,
      menu: current.menu.map((item) => {
        if (item.id !== itemId) return item;
        const nextAvailable = !item.available;
        const currentStock = getEffectiveStock(item);
        const nextStock = nextAvailable && currentStock === 0 ? 10 : currentStock;
        return { ...item, available: nextAvailable, stockCount: nextStock };
      }),
    }));
  };

  const updateMenuStock = (itemId: string, nextStock: number) => {
    const safeStock = Math.max(0, Math.floor(Number(nextStock) || 0));
    mutateStateTx((current) => ({
      ...current,
      menu: current.menu.map((item) =>
          item.id === itemId
              ? { ...item, stockCount: safeStock, available: safeStock > 0 }
              : item
      ),
    }));
  };

  const updateMenuPrice = (itemId: string, newPrice: number) => {
    if (newPrice <= 0) return;
    mutateStateTx((current) => ({
      ...current,
      menu: current.menu.map((item) =>
          item.id === itemId ? { ...item, price: newPrice } : item
      ),
    }));
  };

  const updateMenuImages = (itemId: string, images: string[]) => {
    const cleaned = images.map((img) => img.trim()).filter(Boolean).slice(0, 3);
    mutateStateTx((current) => ({
      ...current,
      menu: current.menu.map((item) =>
          item.id === itemId ? { ...item, images: cleaned } : item
      ),
    }));
  };

  const addMenuItem = (newItem: Omit<MenuItem, 'id'>) => {
    const safeStock =
        typeof newItem.stockCount === 'number'
            ? Math.max(0, Math.floor(newItem.stockCount))
            : 30;
    const item: MenuItem = {
      ...newItem,
      id: `item-${nanoid(6)}`,
      stockCount: safeStock,
      available: safeStock > 0 && newItem.available,
      images: (newItem.images || []).filter(Boolean).slice(0, 3),
    };
    mutateStateTx((current) => ({
      ...current,
      menu: [...current.menu, item],
    }));
    setDoc(doc(db, 'menu', item.id), item).catch(() => {});
  };

  const updateMenuItem = (itemId: string, updates: Partial<Omit<MenuItem, 'id'>>) => {
    mutateStateTx((current) => {
      const updatedMenu = current.menu.map((item) => {
        if (item.id !== itemId) return item;
        const nextStock =
            typeof updates.stockCount === 'number'
                ? Math.max(0, Math.floor(updates.stockCount))
                : getEffectiveStock(item);
        return {
          ...item,
          ...updates,
          stockCount: nextStock,
          available:
              updates.available !== undefined ? updates.available : nextStock > 0,
          images: updates.images
              ? updates.images.map((i) => i.trim()).filter(Boolean).slice(0, 3)
              : item.images,
        };
      });
      const updatedObj = updatedMenu.find((m) => m.id === itemId);
      if (updatedObj) setDoc(doc(db, 'menu', itemId), updatedObj).catch(() => {});
      return { ...current, menu: updatedMenu };
    });
  };

  const deleteMenuItem = (itemId: string) => {
    mutateStateTx((current) => ({
      ...current,
      menu: current.menu.filter((item) => item.id !== itemId),
    }));
    deleteDoc(doc(db, 'menu', itemId)).catch(() => {});
  };

  const updateSlotLimit = (slotId: string, maxLimit: number) => {
    if (maxLimit < 1) return;
    mutateStateTx((current) => ({
      ...current,
      slots: current.slots.map((s) =>
          s.id === slotId ? { ...s, maxLimit } : s
      ),
    }));
  };

  const addSlot = (newSlot: {
    label: string;
    startTime: string;
    endTime: string;
    maxLimit: number;
    isImmediate?: boolean;
  }) => {
    const slot: TimeSlot = {
      id: `slot-${nanoid(5)}`,
      label: newSlot.label.trim(),
      startTime: newSlot.startTime.trim(),
      endTime: newSlot.endTime.trim(),
      maxLimit: Math.max(1, Number(newSlot.maxLimit) || 10),
      currentCapacity: 0,
      isImmediate: Boolean(newSlot.isImmediate),
    };
    mutateStateTx((current) => ({
      ...current,
      slots: [...current.slots, slot],
    }));
    setDoc(doc(db, 'slots', slot.id), slot).catch(() => {});
  };

  const updateSlot = (
      slotId: string,
      updates: Partial<
          Pick<TimeSlot, 'label' | 'startTime' | 'endTime' | 'maxLimit' | 'isImmediate'>
      >
  ) => {
    mutateStateTx((current) => ({
      ...current,
      slots: current.slots.map((s) =>
          s.id === slotId
              ? {
                ...s,
                ...updates,
                maxLimit:
                    updates.maxLimit !== undefined
                        ? Math.max(1, Number(updates.maxLimit))
                        : s.maxLimit,
              }
              : s
      ),
    }));
  };

  const deleteSlot = (slotId: string) => {
    mutateStateTx((current) => ({
      ...current,
      slots: current.slots.filter((s) => s.id !== slotId),
    }));
    deleteDoc(doc(db, 'slots', slotId)).catch(() => {});
  };

  const addFestivalVoucher = (voucher: Omit<FestivalVoucher, 'id'>) => {
    const newVoucher: FestivalVoucher = {
      ...voucher,
      id: `vch-${nanoid(6)}`,
      code: voucher.code.trim().toUpperCase(),
    };
    mutateStateTx((current) => ({
      ...current,
      vouchers: [newVoucher, ...current.vouchers],
    }));
    setDoc(doc(db, 'vouchers', newVoucher.id), newVoucher).catch(() => {});
  };

  const toggleVoucherStatus = (voucherId: string) => {
    mutateStateTx((current) => ({
      ...current,
      vouchers: current.vouchers.map((v) =>
          v.id === voucherId ? { ...v, active: !v.active } : v
      ),
    }));
  };

  const deleteVoucher = (voucherId: string) => {
    mutateStateTx((current) => ({
      ...current,
      vouchers: current.vouchers.filter((v) => v.id !== voucherId),
    }));
    deleteDoc(doc(db, 'vouchers', voucherId)).catch(() => {});
  };

  return {
    ...state,
    hydrated,
    getRemainingVoucherBalance,
    getUserStrikeRecord,
    placeOrder,
    cancelOrder,
    markOrderNoShow,
    resolveWasteItem,
    unblockUserAndResetStrikes,
    markAdminNotificationRead,
    markAllAdminNotificationsRead,
    updateOrderStatus,
    toggleMenuAvailability,
    updateMenuStock,
    updateMenuPrice,
    updateMenuImages,
    addMenuItem,
    updateMenuItem,
    deleteMenuItem,
    updateSlotLimit,
    addSlot,
    updateSlot,
    deleteSlot,
    addFestivalVoucher,
    toggleVoucherStatus,
    deleteVoucher,
  };
}
