'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  UtensilsCrossed,
  Clock,
  ChefHat,
  BarChart3,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  ShieldCheck,
  Volume2,
  Ticket,
  Play,
  RotateCcw,
  Smartphone,
  Layers,
} from 'lucide-react';
import Live2DStage from '@/components/Live2DStage';
import AnimeProjectSquad from '@/components/AnimeProjectSquad';
import { cn } from '@/lib/utils';

const MARQUEE_ITEMS = [
  '15-Minute Pickup Slot Throttling',
  'Collision-Free #T-XXXX Digital Tokens',
  'Smart Batch Cooking KDS',
  'Voice-Enabled Public TV Screen',
  'Carry-Forward Festival Vouchers',
  'Stage-Locked Order Cancellation',
  'Published on Microsoft Store',
];

export default function LandingPage() {
  const [simSlot, setSimSlot] = useState<'11:00 AM Break' | '01:15 PM Lunch'>('11:00 AM Break');
  const [simBooked, setSimBooked] = useState<number>(3);
  const [simToken, setSimToken] = useState<number>(4829);
  const [simStage, setSimStage] = useState<'QUEUED' | 'PREPARING' | 'READY'>('QUEUED');

  const [activePortalTab, setActivePortalTab] = useState<'CUSTOMER' | 'KITCHEN' | 'MANAGER'>(
    'CUSTOMER'
  );

  const handleSimulateBooking = () => {
    const nextToken = Math.floor(1000 + Math.random() * 9000);
    setSimToken(nextToken);
    setSimBooked((prev) => (prev < 8 ? prev + 1 : 4));
    setSimStage('QUEUED');
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 selection:bg-orange-500 selection:text-white overflow-x-hidden">
      {/* 1. CLEAN HERO SECTION ON MAIN PROJECT THEME */}
            {/* 1. CLEAN HERO SECTION ON MAIN PROJECT THEME */}
      <section className="mx-auto max-w-7xl px-4 pt-6 pb-10 sm:px-6 lg:px-8">
        <div className="rounded-[2rem] border border-orange-200/80 bg-gradient-to-br from-white via-orange-50/60 to-amber-50/80 p-6 shadow-xl sm:p-8 lg:p-10">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            {/* Left 7 Columns: Main Headline & Action Buttons */}
            <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex flex-wrap items-center gap-2.5 rounded-2xl sm:rounded-full border border-orange-200 bg-white p-1.5 pr-4 text-xs font-extrabold shadow-2xs">
  <span className="rounded-xl sm:rounded-full bg-orange-600 px-4 py-1.5 text-base sm:text-[22px] leading-none font-black tracking-wide text-white">
    PlatePeCharcha
  </span>
  <span className="text-orange-700">
    Smart College Canteen Pre-Ordering & Live KDS
  </span>
</div>


              

              <h1 className="text-4xl font-black tracking-tight text-slate-900 sm:text-5xl lg:text-[3.4rem] lg:leading-[1.08]">
                Skip the Canteen Rush.{' '}
                <span className="text-orange-600">Pre-Book Your Break.</span>
              </h1>

              <p className="max-w-xl text-base text-slate-600 leading-relaxed sm:text-lg">
                PlatePeCharcha replaces 20-minute counter queues with capacity-throttled{' '}
                <strong className="text-slate-900">15-minute pickup slots</strong>, instant{' '}
                <strong className="text-slate-900">#T-XXXX digital tokens</strong>, and a real-time{' '}
                <strong className="text-slate-900">Kitchen Display System (KDS)</strong> with voice-assisted TV alerts.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-0.5">
                <Link
                  href="/auth"
                  className="group inline-flex items-center gap-2.5 rounded-2xl bg-orange-600 px-6 py-3.5 text-sm font-black text-white shadow-lg shadow-orange-600/20 hover:bg-orange-700 transition-all"
                >
                  <span>Order Food / Login Now</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>

                <a
                  href="https://apps.microsoft.com/detail/9N1XF5SK31KR?hl=en-in&gl=IN&ocid=pdpshare"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-extrabold text-slate-800 shadow-xs hover:border-orange-500 hover:text-orange-600 transition-all"
                >
                  <Smartphone className="h-4 w-4 text-sky-600" />
                  <span>Microsoft Store App</span>
                </a>
              </div>

              {/* Key Metrics Strip */}
              <div className="pt-1 grid grid-cols-3 gap-3 max-w-lg">
                <div className="rounded-2xl border border-slate-200 bg-white p-3 text-center shadow-2xs">
                  <div className="text-xl font-black text-orange-600">0 Min</div>
                  <div className="text-xs font-semibold text-slate-500">Counter Wait</div>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-3 text-center shadow-2xs">
                  <div className="text-xl font-black text-emerald-600">15 Min</div>
                  <div className="text-xs font-semibold text-slate-500">Pickup Slots</div>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-3 text-center shadow-2xs">
                  <div className="text-xl font-black text-blue-600">Live KDS</div>
                  <div className="text-xs font-semibold text-slate-500">Voice TV Sync</div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-5 text-xs font-bold text-slate-500">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Zero Paper Chits
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Cloud Firestore Sync
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Role-Based Access
                </span>
              </div>
            </div>

            {/* Right 5 Columns: Borderless Interactive Anime Character (Ren ↔ Aoi) */}
            <div className="lg:col-span-5">
              <Live2DStage />
            </div>
          </div>
        </div>
      </section>

    

      {/* 2. SLEEK FEATURE MARQUEE STRIP */}
      <div className="border-y border-slate-200 bg-white py-3.5 overflow-hidden">
        <div className="animate-marquee flex items-center gap-8">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
            <div
              key={idx}
              className="flex items-center gap-2.5 text-xs font-extrabold uppercase tracking-wider text-slate-700"
            >
              <span className="h-2 w-2 rounded-full bg-orange-500" />
              <span>{item}</span>
            </div>
          ))}
        </div>
      </div>

      {/* 3. 3-CHARACTER ANIME CREW PERFORMING PROJECT ACTIVITIES */}
      <AnimeProjectSquad />

      {/* 4. INTERACTIVE LIVE TOKEN SIMULATOR & 3-PORTAL ARCHITECTURE */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left 5 Cols: Interactive Token Simulator */}
          <div className="lg:col-span-5 rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-orange-600">
                  Interactive Sandbox
                </div>
                <h2 className="text-lg font-black text-slate-900">
                  Live Slot & Token Simulator
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSimBooked(3);
                  setSimStage('QUEUED');
                }}
                title="Reset Simulator"
                className="rounded-xl border border-slate-200 bg-slate-50 p-2 text-slate-600 hover:border-orange-400 hover:text-orange-600"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-2">
              <div className="flex justify-between text-xs font-bold">
                <span className="text-slate-600">1. Choose 15-Min Break Slot:</span>
                <span className="text-emerald-700">{simBooked}/8 Orders Booked</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(['11:00 AM Break', '01:15 PM Lunch'] as const).map((slotName) => (
                  <button
                    key={slotName}
                    type="button"
                    onClick={() => setSimSlot(slotName)}
                    className={cn(
                      'rounded-xl border px-3 py-2 text-xs font-extrabold transition-all',
                      simSlot === slotName
                        ? 'border-orange-600 bg-orange-50 text-orange-700'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                    )}
                  >
                    {slotName}
                  </button>
                ))}
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-orange-500 transition-all duration-500"
                  style={{ width: `${(simBooked / 8) * 100}%` }}
                />
              </div>
            </div>

            <div className="mt-5 rounded-2xl border border-slate-200/80 bg-slate-50 p-4 text-center">
              <div className="text-[11px] font-bold uppercase tracking-widest text-slate-500">
                Generated Pickup Token ({simSlot})
              </div>
              <div
                className={cn(
                  'mt-1 text-5xl font-black tracking-tight transition-colors',
                  simStage === 'READY'
                    ? 'text-emerald-600'
                    : simStage === 'PREPARING'
                    ? 'text-amber-600'
                    : 'text-slate-900'
                )}
              >
                #T-{simToken}
              </div>

              <div className="mt-4 grid grid-cols-3 gap-1.5">
                {(['QUEUED', 'PREPARING', 'READY'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setSimStage(st)}
                    className={cn(
                      'rounded-lg py-1.5 text-[11px] font-extrabold transition-all',
                      simStage === st
                        ? st === 'READY'
                          ? 'bg-emerald-600 text-white'
                          : st === 'PREPARING'
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-slate-900 text-white'
                        : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                    )}
                  >
                    {st === 'READY' ? 'READY ON TV!' : st}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={handleSimulateBooking}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-3 text-xs font-black text-white hover:bg-orange-600 transition-colors"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>Simulate New Student Pre-Order</span>
            </button>
          </div>

          {/* Right 7 Cols: 3-Portal Switcher */}
          <div className="lg:col-span-7 rounded-3xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-sm flex flex-col justify-between">
            <div>
              <div className="text-xs font-extrabold uppercase tracking-widest text-orange-600">
                3 Synchronized Portals
              </div>
              <h2 className="mt-1 text-2xl font-black text-slate-900 sm:text-3xl">
                Built for Students, Chefs & Managers
              </h2>

              <div className="mt-5 flex flex-wrap gap-2">
                {[
                  { id: 'CUSTOMER', label: '1. Student App', icon: UtensilsCrossed },
                  { id: 'KITCHEN', label: '2. Kitchen KDS', icon: ChefHat },
                  { id: 'MANAGER', label: '3. Manager Analytics', icon: BarChart3 },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const active = activePortalTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActivePortalTab(tab.id as 'CUSTOMER' | 'KITCHEN' | 'MANAGER')}
                      className={cn(
                        'flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-extrabold transition-all',
                        active
                          ? 'border-orange-600 bg-orange-600 text-white shadow-xs'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      )}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-6">
                {activePortalTab === 'CUSTOMER' && (
                  <div className="space-y-4">
                    <h3 className="text-xl font-black text-slate-900">
                      McDonald's-Style Quick Ordering & Carry-Forward Wallet
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      Filter Pure Veg/Non-Veg dishes, add custom toppings with automatic surcharge calculation, apply carry-forward festival vouchers (like <strong>DIWALI55</strong>), and cancel orders anytime before cooking begins.
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                      <div className="rounded-2xl border border-slate-200/80 bg-slate-50 p-4">
                        <Clock className="h-5 w-5 text-orange-600 mb-1" />
                        <div className="text-sm font-extrabold text-slate-900">15-Min Slot Lock</div>
                        <p className="text-xs text-slate-600 mt-0.5">
                          ACID Firestore transactions prevent concurrent slot overbooking.
                        </p>
                      </div>
                      <div className="rounded-2xl border border-slate-200/80 bg-slate-50 p-4">
                        <Ticket className="h-5 w-5 text-emerald-600 mb-1" />
                        <div className="text-sm font-extrabold text-slate-900">Festival Vouchers</div>
                        <p className="text-xs text-slate-600 mt-0.5">
                          Unused rupee credit stays saved for your next break.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {activePortalTab === 'KITCHEN' && (
                  <div className="space-y-4">
                    <h3 className="text-xl font-black text-slate-900">
                      Batch Cooking KDS & Voice-Announced Public TV Screen
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      Chefs see identical items aggregated across tickets, clear Cash-to-Collect vs UPI UTR badges, a searchable handover recall log, and automatic voice announcements on the canteen TV.
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                      <div className="rounded-2xl border border-slate-200/80 bg-slate-50 p-4">
                        <Layers className="h-5 w-5 text-blue-600 mb-1" />
                        <div className="text-sm font-extrabold text-slate-900">Batch Aggregator</div>
                        <p className="text-xs text-slate-600 mt-0.5">
                          Groups identical dishes so chefs cook bulk orders faster.
                        </p>
                      </div>
                      <div className="rounded-2xl border border-slate-200/80 bg-slate-50 p-4">
                        <Volume2 className="h-5 w-5 text-orange-600 mb-1" />
                        <div className="text-sm font-extrabold text-slate-900">Voice TV Monitor</div>
                        <p className="text-xs text-slate-600 mt-0.5">
                          Announces ready token numbers out loud at the counter.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {activePortalTab === 'MANAGER' && (
                  <div className="space-y-4">
                    <h3 className="text-xl font-black text-slate-900">
                      Full Menu CRUD, Slot Thresholds & Live Revenue Graphs
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      Canteen Managers control dish availability, 3-photo galleries, 15-minute slot capacities, festival vouchers, and monitor category revenue bar charts and SKU velocity leaderboards.
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                      <div className="rounded-2xl border border-slate-200/80 bg-slate-50 p-4">
                        <BarChart3 className="h-5 w-5 text-purple-600 mb-1" />
                        <div className="text-sm font-extrabold text-slate-900">Live Seller Graphs</div>
                        <p className="text-xs text-slate-600 mt-0.5">
                          Tracks Net Revenue, AOV, and peak break slot saturation.
                        </p>
                      </div>
                      <div className="rounded-2xl border border-slate-200/80 bg-slate-50 p-4">
                        <ShieldCheck className="h-5 w-5 text-emerald-600 mb-1" />
                        <div className="text-sm font-extrabold text-slate-900">Anti-Tamper Rules</div>
                        <p className="text-xs text-slate-600 mt-0.5">
                          Firestore security rules block unauthorized role elevation.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                Available on Web & Windows 10/11
              </span>
              <Link
                href="/auth"
                className="inline-flex items-center gap-1.5 text-sm font-extrabold text-orange-600 hover:underline"
              >
                <span>Launch Portal</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 5. FINAL CTA BANNER */}
      <section className="mx-auto max-w-7xl px-4 pt-4 pb-20 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-gradient-to-r from-orange-600 via-amber-500 to-orange-600 p-8 sm:p-12 text-center shadow-xl">
          <h2 className="text-3xl font-black text-white sm:text-4xl">
            Ready to Skip Your Next Canteen Line?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm font-medium text-white/95 sm:text-base">
            Create your free student account in 10 seconds, pre-book your 15-minute break slot, and collect your order with zero waiting.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-4">
            <Link
              href="/auth"
              className="rounded-2xl bg-slate-950 px-8 py-4 text-sm font-black text-white shadow-lg hover:bg-slate-900 transition-all"
            >
              Create Account / Login →
            </Link>
            <Link
              href="/privacy"
              className="rounded-2xl border border-white/40 bg-white/15 px-6 py-4 text-sm font-extrabold text-white hover:bg-white/25 transition-all"
            >
              Privacy Policy & Terms
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}