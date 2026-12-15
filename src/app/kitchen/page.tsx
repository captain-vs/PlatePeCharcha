'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ChefHat,
  Tv,
  Clock,
  CheckCircle2,
  Play,
  Layers,
  Banknote,
  CreditCard,
  ShieldCheck,
  Search,
  LayoutGrid,
  List,
  Recycle,
  UserX,
  AlertTriangle,
  History,
  RotateCcw,
} from 'lucide-react';
import { useCanteenStore } from '@/lib/store';
import { Order, WasteResolutionStatus } from '@/types';
import { formatINR, formatDateTime, formatTimeOnly, cn } from '@/lib/utils';

const INITIAL_VISIBLE_PER_COL = 8;

export default function KitchenKDSPage() {
  const {
    orders,
    slots,
    wasteItems,
    updateOrderStatus,
    markOrderNoShow,
    resolveWasteItem,
    hydrated,
  } = useCanteenStore();

  const [activeTab, setActiveTab] = useState<'LIVE_KDS' | 'WASTE_RESCUE' | 'HANDOVER_LOG'>(
    'LIVE_KDS'
  );
  const [compactMode, setCompactMode] = useState<boolean>(true);
  const [slotFilter, setSlotFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [expandedCols, setExpandedCols] = useState<Record<string, boolean>>({});
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  if (!hydrated) {
    return (
      <div className="p-12 text-center text-sm font-semibold text-slate-500">
        Loading Kitchen Display System (KDS)...
      </div>
    );
  }

  // Filter live orders by Slot + Token/Name Search
  const matchesFilter = (ord: Order) => {
    const slotOk = slotFilter === 'ALL' || ord.slotId === slotFilter;
    const q = searchTerm.trim().toLowerCase();
    const searchOk =
      !q ||
      String(ord.tokenNumber).includes(q) ||
      ord.customerName.toLowerCase().includes(q) ||
      ord.rollNumber.toLowerCase().includes(q);
    return slotOk && searchOk;
  };

  const queuedOrders = orders
    .filter((o) => (o.status === 'SCHEDULED' || o.status === 'QUEUED') && matchesFilter(o))
    .sort((a, b) => a.createdAt - b.createdAt);

  const preparingOrders = orders
    .filter((o) => o.status === 'PREPARING' && matchesFilter(o))
    .sort((a, b) => a.createdAt - b.createdAt);

  const readyOrders = orders
    .filter((o) => o.status === 'READY' && matchesFilter(o))
    .sort((a, b) => b.updatedAt - a.updatedAt);

  const completedHistory = orders
    .filter((o) => ['COMPLETED', 'NO_SHOW', 'EXPIRED'].includes(o.status) && matchesFilter(o))
    .sort((a, b) => b.updatedAt - a.updatedAt);

  // Batch Cooking Aggregator across Queued + Preparing orders
  const batchCounts: Record<string, number> = {};
  [...queuedOrders, ...preparingOrders].forEach((ord) => {
    ord.items.forEach((it) => {
      batchCounts[it.name] = (batchCounts[it.name] || 0) + it.quantity;
    });
  });

  const activeWasteCount = (wasteItems || []).filter(
    (w) => w.status === 'AVAILABLE_RESCUE'
  ).length;

  const handleNoShow = async (order: Order) => {
    const res = await markOrderNoShow(order.id);
    setToastMsg(res.message);
    setTimeout(() => setToastMsg(null), 6000);
  };

  const renderPaymentBadge = (order: Order) => {
    if (order.totalAmount === 0 || order.paymentMethod === 'FREE_VOUCHER') {
      return (
        <div className="mt-2 flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-900">
          <span className="flex items-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            <span>VOUCHER COVERED</span>
          </span>
          <span>₹0</span>
        </div>
      );
    }

    if (order.paymentMethod === 'CASH_ON_PICKUP') {
      return (
        <div className="mt-2 flex items-center justify-between rounded-lg border border-red-300 bg-red-50 px-2.5 py-1 text-[11px] font-extrabold text-red-800">
          <span className="flex items-center gap-1">
            <Banknote className="h-3.5 w-3.5 text-red-600" />
            <span>COLLECT CASH</span>
          </span>
          <span className="rounded bg-red-600 px-1.5 py-0.5 text-white">
            {formatINR(order.totalAmount)}
          </span>
        </div>
      );
    }

    return (
      <div className="mt-2 flex items-center justify-between rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-900">
        <span className="flex items-center gap-1">
          <CreditCard className="h-3.5 w-3.5 text-blue-600" />
          <span>
            {order.paymentMethod === 'ONLINE_UPI' ? 'UPI' : 'CARD'}{' '}
            {order.paymentRef ? `(Ref: ${order.paymentRef})` : ''}
          </span>
        </span>
        <span>{formatINR(order.totalAmount)}</span>
      </div>
    );
  };

  const renderOrderCard = (order: Order, columnType: 'QUEUED' | 'PREPARING' | 'READY') => {
    return (
      <div
        key={order.id}
        className={cn(
          'rounded-2xl border bg-white shadow-2xs transition-all',
          columnType === 'READY'
            ? 'border-emerald-300 bg-emerald-50/20'
            : columnType === 'PREPARING'
            ? 'border-amber-300'
            : 'border-slate-200',
          compactMode ? 'p-3' : 'p-4'
        )}
      >
        {/* Top Row: Token + Customer + Timestamp */}
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-black text-slate-900">
                #T-{order.tokenNumber}
              </span>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-extrabold text-slate-700">
                {order.slotLabel.split('(')[0].trim()}
              </span>
            </div>
            <div className="text-[11px] font-semibold text-slate-500">
              {order.customerName} ({order.rollNumber}) • {formatTimeOnly(order.createdAt)}
            </div>
          </div>

          <span className="text-[10px] font-bold text-slate-400">
            {new Date(order.createdAt).toLocaleDateString('en-IN', {
              day: '2-digit',
              month: 'short',
            })}
          </span>
        </div>

        {/* Items List (Compact inline vs Detailed) */}
        {compactMode ? (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {order.items.map((it, idx) => (
              <span
                key={idx}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-extrabold text-slate-800"
              >
                {it.quantity}× {it.name}
                {it.customization && it.customization !== 'Standard'
                  ? ` (${it.customization})`
                  : ''}
              </span>
            ))}
          </div>
        ) : (
          <div className="mt-2.5 divide-y divide-slate-100 border-y border-slate-100 py-1.5">
            {order.items.map((it, idx) => (
              <div key={idx} className="py-1 text-xs">
                <div className="flex justify-between font-extrabold text-slate-900">
                  <span>
                    {it.quantity}× {it.name}
                  </span>
                  <span>{formatINR(it.price * it.quantity)}</span>
                </div>
                {it.customization && it.customization !== 'Standard' && (
                  <div className="text-[11px] font-semibold text-orange-600">
                    Note: {it.customization}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {renderPaymentBadge(order)}

        {/* Action Buttons */}
        <div className="mt-3 flex flex-col gap-1.5">
          {columnType === 'QUEUED' && (
            <button
              type="button"
              onClick={() => updateOrderStatus(order.id, 'PREPARING')}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2 text-xs font-black text-white hover:bg-orange-600 transition-colors"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>Start Preparing</span>
            </button>
          )}

          {columnType === 'PREPARING' && (
            <button
              type="button"
              onClick={() => updateOrderStatus(order.id, 'READY')}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-400 py-2 text-xs font-black text-slate-950 hover:bg-amber-500 transition-colors"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Mark Ready & Call TV</span>
            </button>
          )}

          {columnType === 'READY' && (
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => updateOrderStatus(order.id, 'COMPLETED')}
                className="flex items-center justify-center gap-1 rounded-xl bg-emerald-600 py-2 text-xs font-black text-white hover:bg-emerald-700"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Handed Over</span>
              </button>

              <button
                type="button"
                onClick={() => handleNoShow(order)}
                title="Customer did not collect order: issue Strike & move food to Waste Rescue"
                className="flex items-center justify-center gap-1 rounded-xl border border-red-300 bg-red-50 py-2 text-xs font-extrabold text-red-700 hover:bg-red-100"
              >
                <UserX className="h-3.5 w-3.5" />
                <span>No-Show / Waste</span>
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 space-y-5">
      {/* Top KDS Header & Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-600 text-white">
            <ChefHat className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-black text-slate-900">
              Kitchen Display System (KDS)
            </h1>
            <p className="text-xs text-slate-500">
              Auto-expires orders older than 24 hrs • Uncollected orders route to Waste Rescue
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('LIVE_KDS')}
            className={cn(
              'rounded-xl px-4 py-2 text-xs font-extrabold transition-all',
              activeTab === 'LIVE_KDS'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            )}
          >
            Live Kanban ({queuedOrders.length + preparingOrders.length + readyOrders.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('WASTE_RESCUE')}
            className={cn(
              'flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold transition-all',
              activeTab === 'WASTE_RESCUE'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100'
            )}
          >
            <Recycle className="h-3.5 w-3.5" />
            <span>Waste Management ({activeWasteCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('HANDOVER_LOG')}
            className={cn(
              'flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold transition-all',
              activeTab === 'HANDOVER_LOG'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            )}
          >
            <History className="h-3.5 w-3.5" />
            <span>History ({completedHistory.length})</span>
          </button>

          <Link
            href="/display"
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-black text-white hover:bg-emerald-700"
          >
            <Tv className="h-3.5 w-3.5" />
            <span>Public TV Screen</span>
          </Link>
        </div>
      </div>

      {toastMsg && (
        <div className="flex items-center gap-2 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs font-extrabold text-amber-950">
          <AlertTriangle className="h-4 w-4 text-orange-600 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* HIGH-VOLUME FILTER & DENSITY BAR */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5">
        {/* 15-Minute Slot Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSlotFilter('ALL')}
            className={cn(
              'rounded-lg px-3 py-1.5 text-xs font-extrabold',
              slotFilter === 'ALL'
                ? 'bg-orange-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            )}
          >
            All Slots
          </button>
          {slots.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSlotFilter(s.id)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-bold',
                slotFilter === s.id
                  ? 'bg-orange-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              )}
            >
              {s.startTime === 'Now' ? 'Immediate' : `${s.startTime}–${s.endTime}`}
            </button>
          ))}
        </div>

        {/* Search + Compact/Detailed Toggle */}
        <div className="flex items-center gap-2">
          <div className="relative w-48 sm:w-56">
            <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Token # or Roll No..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-2.5 py-1.5 text-xs font-semibold focus:border-orange-500 focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => setCompactMode((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-extrabold text-slate-700 hover:bg-slate-100"
          >
            {compactMode ? (
              <>
                <List className="h-3.5 w-3.5 text-orange-600" />
                <span>Compact View</span>
              </>
            ) : (
              <>
                <LayoutGrid className="h-3.5 w-3.5 text-orange-600" />
                <span>Detailed View</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* TAB 1: LIVE 3-COLUMN KANBAN KDS */}
      {activeTab === 'LIVE_KDS' && (
        <>
          {/* Batch Cooking Aggregator Strip */}
          {Object.keys(batchCounts).length > 0 && (
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 text-white">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-400 mb-2">
                <Layers className="h-4 w-4" />
                <span>Batch Cooking Summary (Active Queue)</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {Object.entries(batchCounts).map(([dishName, count]) => (
                  <span
                    key={dishName}
                    className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-extrabold"
                  >
                    {dishName} <span className="text-amber-400">× {count}</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            {[
              {
                id: 'QUEUED' as const,
                title: '1. Queued / Scheduled',
                badgeBg: 'bg-blue-100 text-blue-800',
                list: queuedOrders,
              },
              {
                id: 'PREPARING' as const,
                title: '2. Currently Preparing',
                badgeBg: 'bg-amber-100 text-amber-900',
                list: preparingOrders,
              },
              {
                id: 'READY' as const,
                title: '3. Ready for Counter Pickup',
                badgeBg: 'bg-emerald-100 text-emerald-800',
                list: readyOrders,
              },
            ].map((col) => {
              const isExpanded = Boolean(expandedCols[col.id]);
              const visibleItems = isExpanded
                ? col.list
                : col.list.slice(0, INITIAL_VISIBLE_PER_COL);
              const hiddenCount = col.list.length - visibleItems.length;

              return (
                <div
                  key={col.id}
                  className="flex flex-col rounded-3xl border border-slate-200 bg-slate-100/70 p-4"
                >
                  <div className="flex items-center justify-between pb-3">
                    <h2 className="text-sm font-black text-slate-900">{col.title}</h2>
                    <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-black', col.badgeBg)}>
                      {col.list.length}
                    </span>
                  </div>

                  {/* Bounded Scrollable List so 50+ orders never overflow the viewport */}
                  <div className="max-h-[68vh] overflow-y-auto space-y-3 pr-1">
                    {visibleItems.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-slate-300 py-12 text-center text-xs font-semibold text-slate-400">
                        No orders in this stage
                      </div>
                    ) : (
                      visibleItems.map((ord) => renderOrderCard(ord, col.id))
                    )}
                  </div>

                  {col.list.length > INITIAL_VISIBLE_PER_COL && (
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedCols((prev) => ({ ...prev, [col.id]: !isExpanded }))
                      }
                      className="mt-3 w-full rounded-xl border border-slate-300 bg-white py-2 text-xs font-extrabold text-slate-700 hover:bg-slate-50"
                    >
                      {isExpanded
                        ? 'Collapse List'
                        : `Show All ${col.list.length} Orders (+${hiddenCount} more)`}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* TAB 2: WASTE MANAGEMENT & FOOD REDISTRIBUTION */}
      {activeTab === 'WASTE_RESCUE' && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-black text-slate-900">
                Uncollected Food Rescue & Waste Management
              </h2>
              <p className="text-xs text-slate-500">
                Repurpose uncollected no-show meals so freshly cooked food is reassigned to other students or campus staff instead of going to waste.
              </p>
            </div>
          </div>

          {(!wasteItems || wasteItems.length === 0) ? (
            <div className="py-12 text-center text-sm text-slate-400">
              No uncollected meals in the Waste Rescue log right now.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {wasteItems.map((w) => (
                <div
                  key={w.id}
                  className={cn(
                    'rounded-2xl border p-4 space-y-3',
                    w.status === 'AVAILABLE_RESCUE'
                      ? 'border-amber-300 bg-amber-50/40'
                      : 'border-slate-200 bg-slate-50'
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-black text-slate-900">
                      From Token #T-{w.tokenNumber}
                    </span>
                    <span
                      className={cn(
                        'rounded-full px-2.5 py-0.5 text-[10px] font-black',
                        w.status === 'AVAILABLE_RESCUE'
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-emerald-100 text-emerald-800'
                      )}
                    >
                      {w.status.replace(/_/g, ' ')}
                    </span>
                  </div>

                  <div className="text-xs text-slate-500">
                    No-Show Customer: <strong>{w.customerName}</strong> ({w.rollNumber}) •{' '}
                    {formatDateTime(w.loggedAt)}
                  </div>

                  <div className="rounded-xl bg-white p-2.5 border border-slate-200 text-xs font-bold text-slate-800 space-y-1">
                    {w.items.map((it, i) => (
                      <div key={i}>
                        {it.quantity}× {it.name}
                      </div>
                    ))}
                    <div className="pt-1 border-t border-slate-100 text-orange-600">
                      Food Value: {formatINR(w.totalValue)}
                    </div>
                  </div>

                  {w.status === 'AVAILABLE_RESCUE' ? (
                    <div className="grid grid-cols-1 gap-1.5">
                      {(
                        [
                          {
                            st: 'REASSIGNED_STUDENT',
                            label: 'Re-Sell / Give to Walk-In Student',
                            cls: 'bg-emerald-600 text-white hover:bg-emerald-700',
                          },
                          {
                            st: 'STAFF_MEAL',
                            label: 'Allocate to Canteen / Campus Staff',
                            cls: 'bg-blue-600 text-white hover:bg-blue-700',
                          },
                          {
                            st: 'DISCARDED',
                            label: 'Log Spoiled / Compost Disposal',
                            cls: 'bg-slate-200 text-slate-800 hover:bg-slate-300',
                          },
                        ] as { st: WasteResolutionStatus; label: string; cls: string }[]
                      ).map((opt) => (
                        <button
                          key={opt.st}
                          type="button"
                          onClick={() => resolveWasteItem(w.id, opt.st)}
                          className={cn(
                            'w-full rounded-xl py-2 text-xs font-extrabold transition-colors',
                            opt.cls
                          )}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="text-[11px] font-semibold text-emerald-700">
                      ✓ Resolved at {formatDateTime(w.resolvedAt)}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: HANDOVER & EXPIRY LOG */}
      {activeTab === 'HANDOVER_LOG' && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="text-lg font-black text-slate-900">
            Completed, No-Show & 24-Hr Expired Orders ({completedHistory.length})
          </h2>
          <div className="divide-y divide-slate-100">
            {completedHistory.map((ord) => (
              <div
                key={ord.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
              >
                <div>
                  <span className="font-black text-slate-900 mr-2">#T-{ord.tokenNumber}</span>
                  <span className="font-bold text-slate-700">
                    {ord.customerName} ({ord.rollNumber})
                  </span>
                  <div className="text-slate-500 mt-0.5">
                    Ordered: {formatDateTime(ord.createdAt)} • Updated:{' '}
                    {formatDateTime(ord.updatedAt)}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      'rounded-full px-2.5 py-1 font-extrabold',
                      ord.status === 'COMPLETED'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-red-100 text-red-700'
                    )}
                  >
                    {ord.status}
                  </span>
                  {ord.status === 'COMPLETED' && (
                    <button
                      type="button"
                      onClick={() => updateOrderStatus(ord.id, 'READY')}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 font-bold text-slate-600 hover:bg-slate-50"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>Recall</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
