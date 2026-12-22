export type Role = 'CUSTOMER' | 'KITCHEN_ADMIN' | 'SUPER_ADMIN';

export type OrderStatus =
    | 'SCHEDULED'
    | 'QUEUED'
    | 'PREPARING'
    | 'READY'
    | 'COMPLETED'
    | 'CANCELLED'
    | 'NO_SHOW'
    | 'EXPIRED';

export type PaymentMethod =
    | 'CASH_ON_PICKUP'
    | 'ONLINE_UPI'
    | 'CAMPUS_CARD'
    | 'FREE_VOUCHER';

export interface StrikeIncident {
  orderId: string;
  tokenNumber: number;
  slotLabel: string;
  timestamp: number;
}

export interface UserStrikeRecord {
  userId: string;
  userName: string;
  rollNumber: string;
  userEmail: string;
  phone?: string;
  noShowCount: number;
  isBlocked: boolean;
  blockedReason?: string;
  blockedAt?: number;
  unblockedNote?: string;
  strikes: StrikeIncident[];
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  rollNumber: string;
  phone: string;
  dietaryPreference?: 'VEG' | 'NON_VEG' | 'ALL';
  role: Role;
  createdAt: number;
  noShowCount?: number;
  isBlocked?: boolean;
  blockedReason?: string;
  blockedAt?: number;
}

export interface MenuItem {
  id: string;
  name: string;
  category: 'Snacks' | 'Meals' | 'Beverages' | 'South Indian';
  price: number;
  stockCount?: number; // Numeric daily plate quantity; 0 automatically marks item Sold Out
  prepTimeMinutes: number;
  available: boolean;
  modifiers: string[];
  images: string[];
  description: string;
  ingredients: string[];
  calories: number;
  rating: number;
  reviewsCount: number;
  isVeg: boolean;
}

export interface TimeSlot {
  id: string;
  label: string;
  startTime: string;
  endTime: string;
  currentCapacity: number;
  maxLimit: number;
  isImmediate?: boolean;
}

export interface OrderItem {
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  customization?: string;
}

export interface Order {
  id: string;
  requestId?: string; // Idempotency key to prevent duplicate submissions
  tokenNumber: number;
  customerId?: string;
  customerName: string;
  rollNumber: string;
  slotId: string;
  slotLabel: string;
  items: OrderItem[];
  subtotal: number;
  bundleDiscount: number;
  voucherCode?: string;
  voucherDiscount: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentRef?: string;
  status: OrderStatus;
  statusReason?: string;
  createdAt: number;
  updatedAt: number;
  expiresAt?: number;
}

export interface FestivalVoucher {
  id: string;
  code: string;
  title: string;
  festivalName: string;
  amount: number;
  active: boolean;
}

export type WasteResolutionStatus =
    | 'AVAILABLE_RESCUE'
    | 'REASSIGNED_STUDENT'
    | 'STAFF_MEAL'
    | 'DISCARDED';

export interface WasteItem {
  id: string;
  sourceOrderId: string;
  tokenNumber: number;
  customerName: string;
  rollNumber: string;
  items: OrderItem[];
  totalValue: number;
  loggedAt: number;
  status: WasteResolutionStatus;
  note?: string;
  resolvedAt?: number;
}

export interface AdminNotification {
  id: string;
  type: 'USER_BLOCKED' | 'STRIKE_WARNING' | 'ORDER_EXPIRED';
  title: string;
  message: string;
  userId?: string;
  userName?: string;
  rollNumber?: string;
  userEmail?: string;
  createdAt: number;
  read: boolean;
}
