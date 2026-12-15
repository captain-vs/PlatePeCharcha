'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Clock,
  CheckCircle2,
  ChefHat,
  BellRing,
  XCircle,
  AlertTriangle,
  Calendar,
  Hourglass,
  Lock,
} from 'lucide-react';
import { useCanteenStore } from '@/lib/store';
import { formatINR, formatDateTime, cn } from '@/lib/utils';

export default function OrderStatusPage() {
  const params = useParams();
  const router = useRouter();
  const orderId = params?.orderId as string;

  const { orders, cancelOrder, hydrated } = useCanteenStore();
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  if (!hydrated) {
    return (
      <div className="p-12 text-center text-sm text-slate-500">
        Loading live order tracker...
      </div>
    );
  }

  const order = orders.find((o) => o.id === orderId);

  if (!order) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-black text-slate-900">Order Not Found</h1>
        <p className="text-sm text-slate-500">
          This order may have been deleted or does not exist.
        </p>
        <Link
          href="/order"
          className="inline-block rounded-xl bg-orange-600 px-5 py-2.5 text-xs font-black text-white"
        >
          Back to Menu
        </Link>
      </div>
    );
  }

  const canCancel = order.status === 'SCHEDULED' || order.status === 'QUEUED';
  const isTerminalNegative =
    order.status === 'CANCELLED' ||
    order.status === 'NO_SHOW' ||
    order.status === 'EXPIRED';

  const handleConfirmCancel = async () => {
    const res = await cancelOrder(order.id);
    setConfirmingCancel(false);
    setFeedback({
      type: res.success ? 'ok' : 'err',
      text: res.message,
    });
  };

  const steps = [
    { key: 'QUEUED', label: 'Slot Queued', icon: Clock },
    { key: 'PREPARING', label: 'Chef Preparing', icon: ChefHat },
    { key: 'READY', label: 'Ready at Counter', icon: BellRing },
    { key: 'COMPLETED', label: 'Collected', icon: CheckCircle2 },
  ];

  const activeStepIdx =
    order.status === 'SCHEDULED' || order.status === 'QUEUED'
      ? 0
      : order.status === 'PREPARING'
      ? 1
      : order.status === 'READY'
      ? 2
      : order.status === 'COMPLETED'
      ? 3
      : -1;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <Link
          href="/order"
          className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-600 hover:text-orange-600"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Canteen Menu</span>
        </Link>

        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
          <Calendar className="h-3.5 w-3.5 text-orange-600" />
          <span>Ordered: {formatDateTime(order.createdAt)}</span>
        </span>
      </div>

      {/* Main Digital Token Card */}
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div
          className={cn(
            'p-6 sm:p-8 text-center text-white',
            order.status === 'READY'
              ? 'bg-emerald-600'
              : order.status === 'NO_SHOW' || order.status === 'EXPIRED'
              ? 'bg-red-700'
              : order.status === 'CANCELLED'
              ? 'bg-slate-700'
              : 'bg-slate-900'
          )}
        >
          <div className="text-xs font-extrabold uppercase tracking-widest opacity-80">
            Digital Canteen Pickup Token • {order.slotLabel}
          </div>
          <div className="mt-2 text-6xl font-black tracking-tight">
            #T-{order.tokenNumber}
          </div>
          <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1 text-xs font-bold">
            <span>Status: {order.status.replace('_', ' ')}</span>
          </div>

          {order.expiresAt && !isTerminalNegative && order.status !== 'COMPLETED' && (
            <div className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-amber-200">
              <Hourglass className="h-3.5 w-3.5" />
              <span>24-Hr Validity Deadline: {formatDateTime(order.expiresAt)}</span>
            </div>
          )}
        </div>

        {/* Warning Banner for NO_SHOW / EXPIRED / CANCELLED */}
        {isTerminalNegative && (
          <div className="border-b border-red-200 bg-red-50 p-4 text-xs text-red-900 flex items-start gap-2.5">
            <AlertTriangle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
            <div>
              <div className="font-black uppercase">
                Order {order.status.replace('_', ' ')}
              </div>
              <p className="mt-0.5">
                {order.statusReason ||
                  'This order is no longer active. Please collect future orders within your scheduled pickup window to avoid account suspension.'}
              </p>
            </div>
          </div>
        )}

        {/* 4-Stage Progress Tracker */}
        {!isTerminalNegative && (
          <div className="border-b border-slate-100 p-6">
            <div className="grid grid-cols-4 gap-2">
              {steps.map((st, idx) => {
                const Icon = st.icon;
                const done = idx <= activeStepIdx;
                return (
                  <div key={st.key} className="flex flex-col items-center text-center">
                    <div
                      className={cn(
                        'flex h-10 w-10 items-center justify-center rounded-full border-2 transition-all',
                        done
                          ? 'border-orange-600 bg-orange-600 text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-400'
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <span
                      className={cn(
                        'mt-2 text-[11px] font-extrabold',
                        done ? 'text-slate-900' : 'text-slate-400'
                      )}
                    >
                      {st.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Itemized Receipt & Timestamps */}
        <div className="p-6 space-y-4">
          <div className="flex flex-wrap justify-between gap-2 text-xs text-slate-500 border-b border-slate-100 pb-3">
            <div>
              Customer: <strong className="text-slate-900">{order.customerName}</strong> (
              {order.rollNumber})
            </div>
            <div>
              Last Updated: <strong className="text-slate-900">{formatDateTime(order.updatedAt)}</strong>
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {order.items.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between py-2.5 text-sm">
                <div>
                  <span className="font-extrabold text-slate-900">
                    {item.quantity}× {item.name}
                  </span>
                  {item.customization && item.customization !== 'Standard' && (
                    <span className="ml-2 rounded bg-orange-50 px-2 py-0.5 text-[11px] font-bold text-orange-700">
                      {item.customization}
                    </span>
                  )}
                </div>
                <span className="font-bold text-slate-800">
                  {formatINR(item.price * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="rounded-2xl bg-slate-50 p-4 space-y-1.5 text-xs">
            <div className="flex justify-between text-slate-500">
              <span>Subtotal</span>
              <span>{formatINR(order.subtotal)}</span>
            </div>
            {order.bundleDiscount > 0 && (
              <div className="flex justify-between text-emerald-700 font-semibold">
                <span>Combo Discount</span>
                <span>-{formatINR(order.bundleDiscount)}</span>
              </div>
            )}
            {order.voucherDiscount > 0 && (
              <div className="flex justify-between text-orange-600 font-semibold">
                <span>Voucher ({order.voucherCode})</span>
                <span>-{formatINR(order.voucherDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-black text-slate-900">
              <span>Total Payable ({order.paymentMethod.replace(/_/g, ' ')})</span>
              <span>{formatINR(order.totalAmount)}</span>
            </div>
          </div>

          {feedback && (
            <div
              className={cn(
                'rounded-xl p-3 text-xs font-bold',
                feedback.type === 'ok'
                  ? 'bg-emerald-50 text-emerald-800'
                  : 'bg-red-50 text-red-700'
              )}
            >
              {feedback.text}
            </div>
          )}

          {/* Stage-Locked Cancellation Control */}
          {!isTerminalNegative && order.status !== 'COMPLETED' && (
            <div className="pt-2">
              {canCancel ? (
                !confirmingCancel ? (
                  <button
                    type="button"
                    onClick={() => setConfirmingCancel(true)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 py-3 text-xs font-extrabold text-red-700 hover:bg-red-100"
                  >
                    <XCircle className="h-4 w-4" />
                    <span>Cancel Order & Release Slot</span>
                  </button>
                ) : (
                  <div className="rounded-2xl border border-red-200 bg-red-50 p-4 space-y-3">
                    <p className="text-xs font-bold text-red-900">
                      Are you sure you want to cancel Token #T-{order.tokenNumber}? Your slot and voucher credit will be restored immediately.
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={handleConfirmCancel}
                        className="flex-1 rounded-xl bg-red-600 py-2 text-xs font-black text-white hover:bg-red-700"
                      >
                        Yes, Cancel Order
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmingCancel(false)}
                        className="flex-1 rounded-xl bg-white py-2 text-xs font-bold text-slate-700 border border-slate-200"
                      >
                        Keep Order
                      </button>
                    </div>
                  </div>
                )
              ) : (
                <div className="flex items-center justify-center gap-2 rounded-xl bg-slate-100 py-3 text-xs font-bold text-slate-500">
                  <Lock className="h-4 w-4" />
                  <span>
                    Cancellation Locked — Kitchen is preparing or holding your meal for pickup
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
