'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Clock, ChefHat, BarChart3, ArrowRight, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function AnimeProjectSquad() {
  const [activeCard, setActiveCard] = useState<number | null>(null);

  return (
    <section className="mx-auto max-w-7xl px-4 pt-16 pb-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-orange-600">
            <Sparkles className="h-3.5 w-3.5" />
            <span>PlatePeCharcha in Action</span>
          </span>
          <h2 className="mt-1 text-3xl font-black text-slate-900">
            Meet the Smart Canteen Anime Crew
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            From 15-minute break slot reservation to batch KDS cooking and live seller analytics.
          </p>
        </div>

        <Link
          href="/auth"
          className="inline-flex items-center gap-1.5 text-sm font-extrabold text-orange-600 hover:underline"
        >
          <span>Try All 3 Workflows</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* CHARACTER 1: RINA — 15-MIN SLOT BOOKING & DIGITAL TOKEN */}
        <div
          onClick={() => setActiveCard(activeCard === 1 ? null : 1)}
          className={cn(
            'group cursor-pointer rounded-3xl border bg-white p-6 shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg',
            activeCard === 1 ? 'border-orange-500 ring-2 ring-orange-200' : 'border-slate-200/90'
          )}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-xs font-extrabold text-orange-700">
              <Clock className="h-3.5 w-3.5" />
              <span>01 • Slot & Token Booking</span>
            </span>
            <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
              #T-8462 Live
            </span>
          </div>

          {/* Anime Character 1 Illustration: Student Booking on Smartphone */}
          <div className="relative h-56 w-full overflow-hidden rounded-2xl bg-gradient-to-b from-orange-50/70 to-amber-50/90 flex items-center justify-center">
            <svg viewBox="0 0 280 220" className="h-full w-full">
              {/* Floating Hologram Slot Ticket */}
              <g className="holo-float">
                <rect
                  x="166"
                  y="24"
                  width="96"
                  height="54"
                  rx="12"
                  fill="#ffffff"
                  stroke="#ea580c"
                  strokeWidth="1.8"
                />
                <text x="176" y="42" fill="#ea580c" fontSize="9" fontWeight="800">
                  11:15 AM SLOT
                </text>
                <text x="176" y="61" fill="#0f172a" fontSize="15" fontWeight="900">
                  #T-8462
                </text>
                <circle cx="246" cy="38" r="4" fill="#10b981" />
              </g>

              {/* Character Body (Anime Student) */}
              <g className="anime-breathe">
                {/* Back Hair */}
                <path
                  d="M72,88 C62,135 66,178 80,205 L146,205 C160,178 164,135 154,88 Z"
                  fill="#1e293b"
                  stroke="#2d1b2e"
                  strokeWidth="1.8"
                />
                {/* Campus Jacket */}
                <path
                  d="M74,215 C76,166 90,150 113,150 C136,150 150,166 152,215 Z"
                  fill="#ffffff"
                  stroke="#2d1b2e"
                  strokeWidth="1.8"
                />
                <path
                  d="M96,152 L113,178 L130,152"
                  fill="none"
                  stroke="#ea580c"
                  strokeWidth="3"
                />
                {/* Head */}
                <ellipse
                  cx="113"
                  cy="96"
                  rx="32"
                  ry="30"
                  fill="#ffedd5"
                  stroke="#2d1b2e"
                  strokeWidth="1.8"
                />
                {/* Bangs */}
                <path
                  d="M80,92 C82,66 96,56 113,56 C130,56 144,66 146,92 L134,78 L124,94 L113,76 L102,94 L92,78 Z"
                  fill="#1e293b"
                  stroke="#2d1b2e"
                  strokeWidth="1.8"
                />
                {/* Glossy Eyes Looking at Smartphone */}
                <g className="anime-blink">
                  <ellipse cx="99" cy="100" rx="6.5" ry="7.5" fill="#ffffff" stroke="#2d1b2e" strokeWidth="1.5" />
                  <circle cx="101" cy="101" r="4.5" fill="#ea580c" />
                  <circle cx="99" cy="98" r="1.8" fill="#ffffff" />

                  <ellipse cx="127" cy="100" rx="6.5" ry="7.5" fill="#ffffff" stroke="#2d1b2e" strokeWidth="1.5" />
                  <circle cx="129" cy="101" r="4.5" fill="#ea580c" />
                  <circle cx="127" cy="98" r="1.8" fill="#ffffff" />
                </g>
                <path
                  d="M108,115 Q114,120 120,115"
                  fill="none"
                  stroke="#2d1b2e"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />

                {/* Smartphone Held in Hand */}
                <rect
                  x="136"
                  y="118"
                  width="30"
                  height="52"
                  rx="6"
                  transform="rotate(-12 136 118)"
                  fill="#0f172a"
                  stroke="#2d1b2e"
                  strokeWidth="1.8"
                />
                <rect
                  x="140"
                  y="123"
                  width="22"
                  height="40"
                  rx="3"
                  transform="rotate(-12 140 123)"
                  fill="#fbbf24"
                />
                <circle cx="144" cy="154" r="7" fill="#ffedd5" stroke="#2d1b2e" strokeWidth="1.6" />
              </g>
            </svg>
          </div>

          <h3 className="mt-4 text-lg font-black text-slate-900 group-hover:text-orange-600 transition-colors">
            Rina • Smart 15-Min Slot Reservation
          </h3>
          <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
            Selects her 15-minute break window, applies carry-forward festival vouchers (<strong>DIWALI55</strong>), and locks an ACID-verified 4-digit pickup token before leaving class.
          </p>
        </div>

        {/* CHARACTER 2: KENJI — BATCH KDS COOKING & VOICE TV */}
        <div
          onClick={() => setActiveCard(activeCard === 2 ? null : 2)}
          className={cn(
            'group cursor-pointer rounded-3xl border bg-white p-6 shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg',
            activeCard === 2 ? 'border-blue-500 ring-2 ring-blue-200' : 'border-slate-200/90'
          )}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-extrabold text-blue-700">
              <ChefHat className="h-3.5 w-3.5" />
              <span>02 • Batch KDS & TV Screen</span>
            </span>
            <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-800">
              6× Batch Ready
            </span>
          </div>

          {/* Anime Character 2 Illustration: Head Chef Cooking in Front of KDS */}
          <div className="relative h-56 w-full overflow-hidden rounded-2xl bg-gradient-to-b from-blue-50/70 to-slate-100/80 flex items-center justify-center">
            <svg viewBox="0 0 280 220" className="h-full w-full">
              {/* Floating KDS Kanban Screen */}
              <g className="holo-float">
                <rect
                  x="164"
                  y="20"
                  width="100"
                  height="62"
                  rx="10"
                  fill="#0f172a"
                  stroke="#3b82f6"
                  strokeWidth="1.8"
                />
                <text x="174" y="37" fill="#38bdf8" fontSize="8.5" fontWeight="800">
                  KDS BATCH QUEUE
                </text>
                <rect x="174" y="44" width="80" height="12" rx="3" fill="#1e293b" />
                <text x="179" y="53" fill="#fbbf24" fontSize="8" fontWeight="700">
                  Vada Pav × 6
                </text>
                <rect x="174" y="60" width="80" height="12" rx="3" fill="#065f46" />
                <text x="179" y="69" fill="#6ee7b7" fontSize="8" fontWeight="700">
                  #T-8462 READY!
                </text>
              </g>

              {/* Anime Chef Character */}
              <g className="anime-breathe">
                {/* Chef Coat */}
                <path
                  d="M72,215 C74,166 88,150 112,150 C136,150 150,166 152,215 Z"
                  fill="#ffffff"
                  stroke="#2d1b2e"
                  strokeWidth="1.8"
                />
                {/* Orange Chef Scarf */}
                <path
                  d="M94,152 L112,172 L130,152 Z"
                  fill="#ea580c"
                  stroke="#2d1b2e"
                  strokeWidth="1.6"
                />
                {/* Head */}
                <ellipse
                  cx="112"
                  cy="98"
                  rx="31"
                  ry="29"
                  fill="#ffedd5"
                  stroke="#2d1b2e"
                  strokeWidth="1.8"
                />
                {/* Spiky Anime Hair */}
                <path
                  d="M80,92 L92,76 L104,90 L114,74 L126,90 L138,76 L144,92 C142,68 128,58 112,58 C96,58 82,68 80,92 Z"
                  fill="#334155"
                  stroke="#2d1b2e"
                  strokeWidth="1.8"
                />
                {/* Tall Chef Toque Hat */}
                <path
                  d="M84,68 C78,46 92,34 112,34 C132,34 146,46 140,68 Z"
                  fill="#ffffff"
                  stroke="#2d1b2e"
                  strokeWidth="1.8"
                />
                <rect
                  x="86"
                  y="64"
                  width="52"
                  height="8"
                  rx="3"
                  fill="#ea580c"
                  stroke="#2d1b2e"
                  strokeWidth="1.5"
                />

                {/* Determined Anime Eyes */}
                <g className="anime-blink">
                  <ellipse cx="99" cy="102" rx="6" ry="7" fill="#ffffff" stroke="#2d1b2e" strokeWidth="1.5" />
                  <circle cx="100" cy="102" r="4" fill="#2563eb" />
                  <circle cx="98" cy="100" r="1.6" fill="#ffffff" />

                  <ellipse cx="125" cy="102" rx="6" ry="7" fill="#ffffff" stroke="#2d1b2e" strokeWidth="1.5" />
                  <circle cx="126" cy="102" r="4" fill="#2563eb" />
                  <circle cx="124" cy="100" r="1.6" fill="#ffffff" />
                </g>
                <path
                  d="M105,116 Q112,122 119,116"
                  fill="none"
                  stroke="#2d1b2e"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />

                {/* Sizzling Pan + Rising Steam */}
                <path
                  d="M148,144 Q144,134 150,126"
                  fill="none"
                  stroke="#94a3b8"
                  strokeWidth="2"
                  strokeLinecap="round"
                  className="steam-1"
                />
                <path
                  d="M162,144 Q166,134 160,126"
                  fill="none"
                  stroke="#94a3b8"
                  strokeWidth="2"
                  strokeLinecap="round"
                  className="steam-2"
                />
                <ellipse
                  cx="156"
                  cy="158"
                  rx="24"
                  ry="7"
                  fill="#1e293b"
                  stroke="#2d1b2e"
                  strokeWidth="1.8"
                />
                <line
                  x1="124"
                  y1="164"
                  x2="136"
                  y2="160"
                  stroke="#1e293b"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
              </g>
            </svg>
          </div>

          <h3 className="mt-4 text-lg font-black text-slate-900 group-hover:text-blue-600 transition-colors">
            Kenji • Batch KDS & Voice Pickup TV
          </h3>
          <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
            Groups identical items across active tickets into bulk cooking batches, verifies UPI/Cash badges, and triggers automated voice announcements on the Public TV Monitor.
          </p>
        </div>

        {/* CHARACTER 3: MEERA — SELLER ANALYTICS & MENU CRUD */}
        <div
          onClick={() => setActiveCard(activeCard === 3 ? null : 3)}
          className={cn(
            'group cursor-pointer rounded-3xl border bg-white p-6 shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg',
            activeCard === 3 ? 'border-purple-500 ring-2 ring-purple-200' : 'border-slate-200/90'
          )}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-50 px-3 py-1 text-xs font-extrabold text-purple-700">
              <BarChart3 className="h-3.5 w-3.5" />
              <span>03 • Seller Analytics & CRUD</span>
            </span>
            <span className="rounded-md bg-purple-50 px-2 py-0.5 text-[11px] font-bold text-purple-700">
              Live Graphs
            </span>
          </div>

          {/* Anime Character 3 Illustration: Manager Analyzing Revenue Bars */}
          <div className="relative h-56 w-full overflow-hidden rounded-2xl bg-gradient-to-b from-purple-50/70 to-pink-50/70 flex items-center justify-center">
            <svg viewBox="0 0 280 220" className="h-full w-full">
              {/* Floating Analytics Bar Chart Card */}
              <g className="holo-float">
                <rect
                  x="166"
                  y="22"
                  width="96"
                  height="60"
                  rx="12"
                  fill="#ffffff"
                  stroke="#7c3aed"
                  strokeWidth="1.8"
                />
                <text x="176" y="38" fill="#7c3aed" fontSize="8.5" fontWeight="800">
                  LIVE REVENUE
                </text>
                <rect x="178" y="58" width="12" height="16" rx="2" fill="#c084fc" />
                <rect x="196" y="48" width="12" height="26" rx="2" fill="#9333ea" />
                <rect x="214" y="42" width="12" height="32" rx="2" fill="#ea580c" />
                <rect x="232" y="50" width="12" height="24" rx="2" fill="#10b981" />
              </g>

              {/* Anime Manager Character with Smart Glasses */}
              <g className="anime-breathe">
                {/* Back Hair */}
                <path
                  d="M74,86 C68,125 74,165 86,195 L140,195 C152,165 158,125 152,86 Z"
                  fill="#4c1d95"
                  stroke="#2d1b2e"
                  strokeWidth="1.8"
                />
                {/* Smart Blazer */}
                <path
                  d="M74,215 C76,166 90,150 113,150 C136,150 150,166 152,215 Z"
                  fill="#1e293b"
                  stroke="#2d1b2e"
                  strokeWidth="1.8"
                />
                <path d="M100,150 L113,182 L126,150 Z" fill="#ffffff" />
                {/* Head */}
                <ellipse
                  cx="113"
                  cy="96"
                  rx="31"
                  ry="29"
                  fill="#ffedd5"
                  stroke="#2d1b2e"
                  strokeWidth="1.8"
                />
                {/* Sleek Bob Bangs */}
                <path
                  d="M81,92 C83,66 96,56 113,56 C130,56 143,66 145,92 L132,76 L118,92 L106,76 L92,92 Z"
                  fill="#4c1d95"
                  stroke="#2d1b2e"
                  strokeWidth="1.8"
                />
                {/* Glossy Eyes + Anime Glasses */}
                <g className="anime-blink">
                  <ellipse cx="99" cy="100" rx="6" ry="7" fill="#ffffff" stroke="#2d1b2e" strokeWidth="1.5" />
                  <circle cx="100" cy="100" r="4" fill="#7c3aed" />
                  <circle cx="98" cy="98" r="1.6" fill="#ffffff" />

                  <ellipse cx="127" cy="100" rx="6" ry="7" fill="#ffffff" stroke="#2d1b2e" strokeWidth="1.5" />
                  <circle cx="128" cy="100" r="4" fill="#7c3aed" />
                  <circle cx="126" cy="98" r="1.6" fill="#ffffff" />
                </g>
                {/* Stylish Glasses Frames */}
                <g stroke="#ea580c" strokeWidth="1.8" fill="none">
                  <rect x="89" y="92" width="20" height="15" rx="4" />
                  <rect x="117" y="92" width="20" height="15" rx="4" />
                  <line x1="109" y1="99" x2="117" y2="99" />
                </g>
                <path
                  d="M108,115 Q113,119 118,115"
                  fill="none"
                  stroke="#2d1b2e"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </g>
            </svg>
          </div>

          <h3 className="mt-4 text-lg font-black text-slate-900 group-hover:text-purple-600 transition-colors">
            Meera • Menu CRUD & Seller Analytics
          </h3>
          <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
            Manages dish prices, 3-photo galleries, 15-minute slot caps, and festival vouchers while tracking net revenue graphs and SKU velocity leaderboards in real time.
          </p>
        </div>
      </div>
    </section>
  );
}