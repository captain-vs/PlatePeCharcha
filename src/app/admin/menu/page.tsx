'use client';

import { useState, useRef } from 'react';
import Link from 'next/link';
import {
  UtensilsCrossed,
  Clock,
  Ticket,
  ShieldAlert,
  Plus,
  Trash2,
  CheckCircle2,
  Unlock,
  Bell,
  BarChart3,
  Edit3,
  Upload,
  X,
  ImageIcon,
  Save,
} from 'lucide-react';
import { useCanteenStore, getEffectiveStock } from '@/lib/store';
import { MenuItem, TimeSlot } from '@/types';
import { formatINR, formatDateTime, cn } from '@/lib/utils';

// Tighter compression keeps base64 thumbnails lighter inside Firestore's 1 MiB document limit
function compressImageFile(file: File, maxWidth = 560, quality = 0.72): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => resolve(reader.result as string);
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

export default function AdminPortalPage() {
  const {
    menu,
    slots,
    vouchers,
    userStrikes,
    adminNotifications,
    toggleMenuAvailability,
    updateMenuStock,
    addMenuItem,
    updateMenuItem,
    deleteMenuItem,
    addSlot,
    updateSlot,
    updateSlotLimit,
    deleteSlot,
    addFestivalVoucher,
    toggleVoucherStatus,
    deleteVoucher,
    unblockUserAndResetStrikes,
    markAdminNotificationRead,
    markAllAdminNotificationsRead,
    hydrated,
  } = useCanteenStore();

  const [activeTab, setActiveTab] = useState<'MENU' | 'SLOTS' | 'VOUCHERS' | 'BLOCKED_USERS'>(
      'MENU'
  );

  // Dish Form State
  const dishFormRef = useRef<HTMLFormElement>(null);
  const [editingDishId, setEditingDishId] = useState<string | null>(null);
  const [dishName, setDishName] = useState('');
  const [dishCat, setDishCat] = useState<MenuItem['category']>('Snacks');
  const [dishPrice, setDishPrice] = useState('35');
  const [dishStock, setDishStock] = useState('30');
  const [dishPrep, setDishPrep] = useState('5');
  const [dishIsVeg, setDishIsVeg] = useState(true);
  const [dishModifiers, setDishModifiers] = useState('Extra Spicy, Cheese Slice (+₹15)');
  const [dishImages, setDishImages] = useState<string[]>(['', '', '']);
  const [dishDesc, setDishDesc] = useState('');

  // Slot Form State
  const slotFormRef = useRef<HTMLFormElement>(null);
  const [editingSlotId, setEditingSlotId] = useState<string | null>(null);
  const [slotLabel, setSlotLabel] = useState('');
  const [slotStart, setSlotStart] = useState('15:00');
  const [slotEnd, setSlotEnd] = useState('15:15');
  const [slotMax, setSlotMax] = useState('10');

  // Voucher Form State
  const [vchCode, setVchCode] = useState('');
  const [vchTitle, setVchTitle] = useState('');
  const [vchFest, setVchFest] = useState('Campus Special');
  const [vchAmount, setVchAmount] = useState('40');

  // Offline Unblock Notes
  const [unblockNotes, setUnblockNotes] = useState<Record<string, string>>({});

  if (!hydrated) {
    return (
        <div className="p-12 text-center text-sm font-semibold text-slate-500">
          Loading Canteen Administration Portal...
        </div>
    );
  }

  const strikeList = Object.values(userStrikes || {}).sort(
      (a, b) => Number(b.isBlocked) - Number(a.isBlocked) || b.noShowCount - a.noShowCount
  );
  const blockedCount = strikeList.filter((s) => s.isBlocked).length;
  const unreadNotifCount = (adminNotifications || []).filter((n) => !n.read).length;

  const handleImageFileChange = async (
      e: React.ChangeEvent<HTMLInputElement>,
      slotIdx: number
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressedDataUrl = await compressImageFile(file);
      setDishImages((prev) => {
        const next = [...prev];
        next[slotIdx] = compressedDataUrl;
        return next;
      });
    } catch {
      alert('Could not read the selected image file. Please try another photo.');
    }
    e.target.value = '';
  };

  const handleStartEditDish = (item: MenuItem) => {
    setEditingDishId(item.id);
    setDishName(item.name);
    setDishCat(item.category);
    setDishPrice(String(item.price));
    setDishStock(String(getEffectiveStock(item)));
    setDishPrep(String(item.prepTimeMinutes));
    setDishIsVeg(item.isVeg);
    setDishModifiers(item.modifiers.join(', '));
    setDishDesc(item.description);
    setDishImages([
      item.images?.[0] || '',
      item.images?.[1] || '',
      item.images?.[2] || '',
    ]);
    dishFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const resetDishForm = () => {
    setEditingDishId(null);
    setDishName('');
    setDishCat('Snacks');
    setDishPrice('35');
    setDishStock('30');
    setDishPrep('5');
    setDishIsVeg(true);
    setDishModifiers('Extra Spicy, Cheese Slice (+₹15)');
    setDishImages(['', '', '']);
    setDishDesc('');
  };

  const handleDishSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dishName.trim()) return;

    const cleanedModifiers = dishModifiers
        .split(',')
        .map((m) => m.trim())
        .filter(Boolean);
    const cleanedImages = dishImages.map((img) => img.trim()).filter(Boolean).slice(0, 3);
    const safeStock = Math.max(0, Math.floor(Number(dishStock) || 0));

    if (editingDishId) {
      updateMenuItem(editingDishId, {
        name: dishName.trim(),
        category: dishCat,
        price: Math.max(1, Number(dishPrice) || 25),
        stockCount: safeStock,
        available: safeStock > 0,
        prepTimeMinutes: Math.max(1, Number(dishPrep) || 5),
        isVeg: dishIsVeg,
        modifiers: cleanedModifiers,
        images: cleanedImages,
        description:
            dishDesc.trim() ||
            `Freshly prepared ${dishName.trim()} served hot at the campus canteen.`,
      });
      resetDishForm();
    } else {
      addMenuItem({
        name: dishName.trim(),
        category: dishCat,
        price: Math.max(1, Number(dishPrice) || 25),
        stockCount: safeStock,
        prepTimeMinutes: Math.max(1, Number(dishPrep) || 5),
        available: safeStock > 0,
        modifiers: cleanedModifiers,
        images: cleanedImages,
        description:
            dishDesc.trim() ||
            `Freshly prepared ${dishName.trim()} served hot at the campus canteen.`,
        ingredients: ['Fresh Ingredients', 'House Spices'],
        calories: 320,
        rating: 4.8,
        reviewsCount: 1,
        isVeg: dishIsVeg,
      });
      resetDishForm();
    }
  };

  const handleStartEditSlot = (slot: TimeSlot) => {
    setEditingSlotId(slot.id);
    setSlotLabel(slot.label);
    setSlotStart(slot.startTime);
    setSlotEnd(slot.endTime);
    setSlotMax(String(slot.maxLimit));
    slotFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const resetSlotForm = () => {
    setEditingSlotId(null);
    setSlotLabel('');
    setSlotStart('15:00');
    setSlotEnd('15:15');
    setSlotMax('10');
  };

  const handleSlotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!slotLabel.trim()) return;

    if (editingSlotId) {
      updateSlot(editingSlotId, {
        label: slotLabel.trim(),
        startTime: slotStart.trim(),
        endTime: slotEnd.trim(),
        maxLimit: Math.max(1, Number(slotMax) || 10),
      });
      resetSlotForm();
    } else {
      addSlot({
        label: slotLabel.trim(),
        startTime: slotStart.trim(),
        endTime: slotEnd.trim(),
        maxLimit: Math.max(1, Number(slotMax) || 10),
      });
      resetSlotForm();
    }
  };

  const handleCreateVoucher = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vchCode.trim() || !vchTitle.trim()) return;
    addFestivalVoucher({
      code: vchCode.trim().toUpperCase(),
      title: vchTitle.trim(),
      festivalName: vchFest.trim() || 'Campus Fest',
      amount: Math.max(5, Number(vchAmount) || 25),
      active: true,
    });
    setVchCode('');
    setVchTitle('');
  };

  return (
      <div className="mx-auto max-w-7xl px-4 py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
          <div>
            <h1 className="text-2xl font-black text-slate-900">
              Canteen Manager & Security Control
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Manage menu items, live plate stock counts, 15-minute slot caps, festival vouchers, and blocked accounts.
            </p>
          </div>

          <Link
              href="/admin/analytics"
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-black text-white hover:bg-orange-600 transition-colors"
          >
            <BarChart3 className="h-4 w-4" />
            <span>Seller Analytics Dashboard</span>
          </Link>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'MENU', label: `Menu Items (${menu.length})`, icon: UtensilsCrossed },
            { id: 'SLOTS', label: `15-Min Slots (${slots.length})`, icon: Clock },
            { id: 'VOUCHERS', label: `Festival Vouchers (${vouchers.length})`, icon: Ticket },
            {
              id: 'BLOCKED_USERS',
              label: `Blocked Users & Alerts (${blockedCount} Blocked)`,
              icon: ShieldAlert,
              badge: unreadNotifCount,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
                <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id as any)}
                    className={cn(
                        'flex items-center gap-2 rounded-2xl border px-4 py-2.5 text-xs font-extrabold transition-all',
                        active
                            ? 'border-orange-600 bg-orange-600 text-white shadow-xs'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    )}
                >
                  <Icon className="h-4 w-4" />
                  <span>{tab.label}</span>
                  {tab.badge ? (
                      <span className="rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-black text-white">
                  {tab.badge} New
                </span>
                  ) : null}
                </button>
            );
          })}
        </div>

        {/* TAB 1: MENU CRUD */}
        {activeTab === 'MENU' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <form
                  ref={dishFormRef}
                  onSubmit={handleDishSubmit}
                  className={cn(
                      'lg:col-span-5 rounded-3xl border p-6 space-y-4 h-fit transition-all',
                      editingDishId
                          ? 'border-orange-500 bg-orange-50/30 shadow-md ring-2 ring-orange-200'
                          : 'border-slate-200 bg-white'
                  )}
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                <span
                    className={cn(
                        'inline-block rounded-md px-2 py-0.5 text-[10px] font-black uppercase tracking-wider mb-1',
                        editingDishId
                            ? 'bg-orange-600 text-white'
                            : 'bg-slate-100 text-slate-600'
                    )}
                >
                  {editingDishId ? 'Editing Existing Item' : 'New Catalogue Entry'}
                </span>
                    <h2 className="text-base font-black text-slate-900">
                      {editingDishId ? `Edit Dish: ${dishName}` : 'Add New Canteen Dish'}
                    </h2>
                  </div>

                  {editingDishId && (
                      <button
                          type="button"
                          onClick={resetDishForm}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                      >
                        <X className="h-3.5 w-3.5" />
                        <span>Cancel Edit</span>
                      </button>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                    Dish Name
                  </label>
                  <input
                      type="text"
                      required
                      placeholder="e.g., Cheese Grilled Sandwich"
                      value={dishName}
                      onChange={(e) => setDishName(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                      Category
                    </label>
                    <select
                        value={dishCat}
                        onChange={(e) => setDishCat(e.target.value as MenuItem['category'])}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold"
                    >
                      <option value="Snacks">Snacks</option>
                      <option value="South Indian">South Indian</option>
                      <option value="Meals">Meals</option>
                      <option value="Beverages">Beverages</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                      Dietary Type
                    </label>
                    <select
                        value={dishIsVeg ? 'VEG' : 'NON_VEG'}
                        onChange={(e) => setDishIsVeg(e.target.value === 'VEG')}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold"
                    >
                      <option value="VEG">Pure Veg</option>
                      <option value="NON_VEG">Non-Veg</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                      Price (₹)
                    </label>
                    <input
                        type="number"
                        required
                        min={1}
                        value={dishPrice}
                        onChange={(e) => setDishPrice(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                      Stock Qty
                    </label>
                    <input
                        type="number"
                        required
                        min={0}
                        value={dishStock}
                        onChange={(e) => setDishStock(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                      Prep (Min)
                    </label>
                    <input
                        type="number"
                        required
                        min={1}
                        value={dishPrep}
                        onChange={(e) => setDishPrep(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                    Customizations / Add-Ons (Comma Separated)
                  </label>
                  <input
                      type="text"
                      placeholder="e.g., Extra Spicy, Cheese Slice (+₹15)"
                      value={dishModifiers}
                      onChange={(e) => setDishModifiers(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                    Description
                  </label>
                  <textarea
                      rows={2}
                      placeholder="Short description of ingredients and preparation..."
                      value={dishDesc}
                      onChange={(e) => setDishDesc(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                  />
                </div>

                <div className="space-y-2.5 pt-1">
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800">
                      <ImageIcon className="h-3.5 w-3.5 text-orange-600" />
                      <span>Dish Photos (Max 3 • Prefer URLs for speed)</span>
                    </label>
                    {dishImages.some(Boolean) && (
                        <button
                            type="button"
                            onClick={() => setDishImages(['', '', ''])}
                            className="text-[11px] font-bold text-red-600 hover:underline"
                        >
                          Clear All
                        </button>
                    )}
                  </div>

                  <div className="space-y-2.5">
                    {[0, 1, 2].map((slotIdx) => {
                      const currentImg = dishImages[slotIdx];
                      const isDataUrl = currentImg.startsWith('data:image/');
                      return (
                          <div
                              key={slotIdx}
                              className="rounded-2xl border border-slate-200 bg-white p-3 space-y-2"
                          >
                            <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
                        <span>
                          {slotIdx === 0
                              ? '★ Image 1 (Cover Photo)'
                              : `Image ${slotIdx + 1} (Gallery)`}
                        </span>
                              <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-orange-50 border border-orange-200 px-2.5 py-1 text-[11px] font-extrabold text-orange-700 hover:bg-orange-100 transition-colors">
                                <Upload className="h-3 w-3" />
                                <span>Upload Photo</span>
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => handleImageFileChange(e, slotIdx)}
                                    className="hidden"
                                />
                              </label>
                            </div>

                            {currentImg ? (
                                <div className="relative h-28 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                                  <img
                                      src={currentImg}
                                      alt={`Preview ${slotIdx + 1}`}
                                      className="h-full w-full object-cover"
                                  />
                                  <button
                                      type="button"
                                      onClick={() =>
                                          setDishImages((prev) => {
                                            const next = [...prev];
                                            next[slotIdx] = '';
                                            return next;
                                          })
                                      }
                                      title="Remove this image"
                                      className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-red-600 text-white shadow-md hover:bg-red-700"
                                  >
                                    <X className="h-4 w-4" />
                                  </button>
                                  <span className="absolute bottom-2 left-2 rounded-md bg-slate-900/80 px-2 py-0.5 text-[10px] font-bold text-white">
                            {isDataUrl ? 'Compressed Upload Ready' : 'Image URL Loaded'}
                          </span>
                                </div>
                            ) : (
                                <div className="flex h-14 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-[11px] text-slate-400">
                                  No image selected for Slot {slotIdx + 1}
                                </div>
                            )}

                            <input
                                type="text"
                                placeholder="Or paste direct image URL (https://...)..."
                                value={isDataUrl ? '' : currentImg}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setDishImages((prev) => {
                                    const next = [...prev];
                                    next[slotIdx] = val;
                                    return next;
                                  });
                                }}
                                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs focus:border-orange-500 focus:bg-white focus:outline-none"
                            />
                          </div>
                      );
                    })}
                  </div>
                  <p className="text-[10px] text-slate-400">
                    Tip: External HTTPS image URLs keep checkout fast; many large file uploads share Firestore's 1 MiB document limit.
                  </p>
                </div>

                <button
                    type="submit"
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-orange-600 py-3 text-xs font-black text-white shadow-sm hover:bg-orange-700 transition-colors"
                >
                  {editingDishId ? (
                      <>
                        <Save className="h-4 w-4" />
                        <span>Save Dish Changes</span>
                      </>
                  ) : (
                      <>
                        <Plus className="h-4 w-4" />
                        <span>Publish Dish to Menu</span>
                      </>
                  )}
                </button>
              </form>

              {/* Right Column: Active Menu Catalogue */}
              <div className="lg:col-span-7 rounded-3xl border border-slate-200 bg-white p-6 space-y-3 h-fit">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-black text-slate-900">
                    Active Menu Catalogue ({menu.length} Dishes)
                  </h2>
                  <span className="text-xs text-slate-400">
                Transactional stock updates
              </span>
                </div>

                <div className="divide-y divide-slate-100">
                  {menu.map((item) => {
                    const isCurrentlyEditing = editingDishId === item.id;
                    const photoCount = (item.images || []).filter(Boolean).length;
                    const stockLeft = getEffectiveStock(item);

                    return (
                        <div
                            key={item.id}
                            className={cn(
                                'flex flex-wrap items-center justify-between gap-3 py-3.5 px-2 rounded-2xl transition-colors',
                                isCurrentlyEditing ? 'bg-orange-50/80' : 'hover:bg-slate-50/80'
                            )}
                        >
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <div className="relative h-14 w-16 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                              {photoCount > 0 ? (
                                  <img
                                      src={item.images[0]}
                                      alt={item.name}
                                      className="h-full w-full object-cover"
                                  />
                              ) : (
                                  <div className="flex h-full w-full items-center justify-center bg-slate-800 text-[9px] font-bold text-orange-300 text-center px-1">
                                    Default
                                  </div>
                              )}
                              {photoCount > 1 && (
                                  <span className="absolute bottom-0.5 right-0.5 rounded bg-slate-900/85 px-1.5 text-[9px] font-black text-white">
                            +{photoCount - 1}
                          </span>
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-extrabold text-slate-900">
                            {item.name}
                          </span>
                                <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                            {item.category}
                          </span>
                                <span
                                    className={cn(
                                        'rounded px-1.5 py-0.5 text-[10px] font-bold',
                                        stockLeft === 0
                                            ? 'bg-red-100 text-red-700'
                                            : stockLeft <= 5
                                                ? 'bg-amber-100 text-amber-800'
                                                : 'bg-emerald-50 text-emerald-700'
                                    )}
                                >
                            {stockLeft} plates left
                          </span>
                              </div>
                              <div className="text-xs text-slate-500 mt-0.5">
                                <strong className="text-orange-600">{formatINR(item.price)}</strong> •{' '}
                                {item.prepTimeMinutes}m prep • {photoCount}/3 photos
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                                type="button"
                                onClick={() => updateMenuStock(item.id, Math.max(0, stockLeft - 1))}
                                className="rounded-lg bg-slate-100 px-2 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-200"
                                title="Decrease stock by 1"
                            >
                              -1
                            </button>
                            <button
                                type="button"
                                onClick={() => updateMenuStock(item.id, stockLeft + 5)}
                                className="rounded-lg bg-emerald-50 border border-emerald-200 px-2 py-1.5 text-[11px] font-extrabold text-emerald-800 hover:bg-emerald-100"
                                title="Restock +5 plates"
                            >
                              +5 Stock
                            </button>

                            <button
                                type="button"
                                onClick={() => handleStartEditDish(item)}
                                className={cn(
                                    'inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-extrabold transition-colors',
                                    isCurrentlyEditing
                                        ? 'border-orange-600 bg-orange-600 text-white'
                                        : 'border-slate-200 bg-white text-slate-700 hover:border-orange-400 hover:text-orange-600'
                                )}
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              <span>{isCurrentlyEditing ? 'Editing' : 'Edit'}</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => toggleMenuAvailability(item.id)}
                                className={cn(
                                    'rounded-xl px-3 py-1.5 text-xs font-extrabold',
                                    item.available && stockLeft > 0
                                        ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                        : 'bg-red-100 text-red-700 hover:bg-red-200'
                                )}
                            >
                              {item.available && stockLeft > 0 ? 'In Stock' : 'Sold Out'}
                            </button>

                            <button
                                type="button"
                                onClick={() => {
                                  if (editingDishId === item.id) resetDishForm();
                                  deleteMenuItem(item.id);
                                }}
                                className="rounded-xl bg-red-50 p-2 text-red-600 hover:bg-red-100"
                                title="Delete Dish"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                    );
                  })}
                </div>
              </div>
            </div>
        )}

        {/* TAB 2: 15-MINUTE SLOTS */}
        {activeTab === 'SLOTS' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <form
                  ref={slotFormRef}
                  onSubmit={handleSlotSubmit}
                  className={cn(
                      'lg:col-span-4 rounded-3xl border p-6 space-y-4 h-fit transition-all',
                      editingSlotId
                          ? 'border-orange-500 bg-orange-50/30 shadow-md ring-2 ring-orange-200'
                          : 'border-slate-200 bg-white'
                  )}
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                <span
                    className={cn(
                        'inline-block rounded-md px-2 py-0.5 text-[10px] font-black uppercase tracking-wider mb-1',
                        editingSlotId
                            ? 'bg-orange-600 text-white'
                            : 'bg-slate-100 text-slate-600'
                    )}
                >
                  {editingSlotId ? 'Editing Existing Slot' : 'New Break Window'}
                </span>
                    <h2 className="text-base font-black text-slate-900">
                      {editingSlotId ? 'Edit Pickup Time Window' : 'Add Pickup Time Window'}
                    </h2>
                  </div>

                  {editingSlotId && (
                      <button
                          type="button"
                          onClick={resetSlotForm}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100"
                      >
                        <X className="h-3.5 w-3.5" />
                        <span>Cancel</span>
                      </button>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                    Slot Display Label
                  </label>
                  <input
                      type="text"
                      required
                      placeholder="e.g., 03:00 PM – 03:15 PM (Evening Break)"
                      value={slotLabel}
                      onChange={(e) => setSlotLabel(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                      Start Time
                    </label>
                    <input
                        type="text"
                        required
                        value={slotStart}
                        onChange={(e) => setSlotStart(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                      End Time
                    </label>
                    <input
                        type="text"
                        required
                        value={slotEnd}
                        onChange={(e) => setSlotEnd(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                    Max Orders Limit
                  </label>
                  <input
                      type="number"
                      required
                      min={1}
                      value={slotMax}
                      onChange={(e) => setSlotMax(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold"
                  />
                </div>

                <button
                    type="submit"
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-orange-600 py-3 text-xs font-black text-white hover:bg-orange-700 transition-colors"
                >
                  {editingSlotId ? (
                      <>
                        <Save className="h-4 w-4" />
                        <span>Save Slot Changes</span>
                      </>
                  ) : (
                      <>
                        <Plus className="h-4 w-4" />
                        <span>Create Slot</span>
                      </>
                  )}
                </button>
              </form>

              <div className="lg:col-span-8 rounded-3xl border border-slate-200 bg-white p-6 space-y-3 h-fit">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-black text-slate-900">
                    Configured 15-Minute Slots (Auto-Resets Daily)
                  </h2>
                  <span className="text-xs text-slate-400">
                Click Edit to modify label, timings, or max capacity
              </span>
                </div>

                <div className="space-y-3">
                  {slots.map((slot) => {
                    const isFull = slot.currentCapacity >= slot.maxLimit;
                    const isEditingThis = editingSlotId === slot.id;
                    return (
                        <div
                            key={slot.id}
                            className={cn(
                                'flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 transition-all',
                                isEditingThis
                                    ? 'border-orange-500 bg-orange-50/60'
                                    : isFull
                                        ? 'border-red-200 bg-red-50/30'
                                        : 'border-slate-200 bg-white'
                            )}
                        >
                          <div>
                            <div className="flex items-center gap-2">
                        <span className="text-sm font-extrabold text-slate-900">
                          {slot.label}
                        </span>
                              {isFull && (
                                  <span className="rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-black text-white">
                            FULL
                          </span>
                              )}
                            </div>
                            <div className="text-xs text-slate-500 mt-0.5">
                              Window: <strong>{slot.startTime}</strong> to{' '}
                              <strong>{slot.endTime}</strong> • Booked Today:{' '}
                              <strong>{slot.currentCapacity}</strong> / {slot.maxLimit}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                onClick={() => handleStartEditSlot(slot)}
                                className={cn(
                                    'inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-extrabold transition-colors',
                                    isEditingThis
                                        ? 'border-orange-600 bg-orange-600 text-white'
                                        : 'border-slate-200 bg-white text-slate-700 hover:border-orange-400 hover:text-orange-600'
                                )}
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              <span>{isEditingThis ? 'Editing' : 'Edit Slot'}</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => updateSlotLimit(slot.id, Math.max(1, slot.maxLimit - 1))}
                                className="rounded-xl bg-slate-100 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-200"
                            >
                              -1 Cap
                            </button>

                            <button
                                type="button"
                                onClick={() => updateSlotLimit(slot.id, slot.maxLimit + 2)}
                                className="rounded-xl bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 text-xs font-extrabold text-emerald-800 hover:bg-emerald-100"
                            >
                              +2 Cap
                            </button>

                            <button
                                type="button"
                                onClick={() => {
                                  if (editingSlotId === slot.id) resetSlotForm();
                                  deleteSlot(slot.id);
                                }}
                                className="rounded-xl bg-red-50 p-2 text-red-600 hover:bg-red-100"
                                title="Delete Slot"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                    );
                  })}
                </div>
              </div>
            </div>
        )}

        {/* TAB 3: FESTIVAL VOUCHERS */}
        {activeTab === 'VOUCHERS' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <form
                  onSubmit={handleCreateVoucher}
                  className="lg:col-span-4 rounded-3xl border border-slate-200 bg-white p-6 space-y-4 h-fit"
              >
                <h2 className="text-base font-black text-slate-900">Issue Festival Voucher</h2>
                <input
                    type="text"
                    required
                    placeholder="Code (e.g., HOLI50)"
                    value={vchCode}
                    onChange={(e) => setVchCode(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold uppercase"
                />
                <input
                    type="text"
                    required
                    placeholder="Voucher Title"
                    value={vchTitle}
                    onChange={(e) => setVchTitle(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
                />
                <input
                    type="text"
                    required
                    placeholder="Festival Name (e.g., Holi Special)"
                    value={vchFest}
                    onChange={(e) => setVchFest(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
                />
                <input
                    type="number"
                    min={5}
                    placeholder="Rupee Credit (₹)"
                    value={vchAmount}
                    onChange={(e) => setVchAmount(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
                />
                <button
                    type="submit"
                    className="w-full rounded-xl bg-orange-600 py-2.5 text-xs font-black text-white hover:bg-orange-700"
                >
                  Publish Voucher
                </button>
              </form>

              <div className="lg:col-span-8 rounded-3xl border border-slate-200 bg-white p-6 space-y-3 h-fit">
                <h2 className="text-base font-black text-slate-900">Active Campus Vouchers</h2>
                {vouchers.map((v) => (
                    <div
                        key={v.id}
                        className="flex items-center justify-between rounded-2xl border border-slate-200 p-4"
                    >
                      <div>
                  <span className="rounded bg-orange-600 px-2 py-0.5 text-xs font-black text-white">
                    {v.code}
                  </span>
                        <span className="ml-2 text-sm font-bold text-slate-900">{v.title}</span>
                        <div className="text-xs text-slate-500 mt-1">
                          Credit Value: <strong>{formatINR(v.amount)}</strong> (Carry-forward enabled)
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => toggleVoucherStatus(v.id)}
                            className={cn(
                                'rounded-lg px-3 py-1 text-xs font-bold',
                                v.active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                            )}
                        >
                          {v.active ? 'Active' : 'Paused'}
                        </button>
                        <button
                            type="button"
                            onClick={() => deleteVoucher(v.id)}
                            className="rounded-lg bg-red-50 p-1.5 text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                ))}
              </div>
            </div>
        )}

        {/* TAB 4: BLOCKED USERS & ALERTS */}
        {activeTab === 'BLOCKED_USERS' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-5 rounded-3xl border border-slate-200 bg-white p-6 space-y-4 h-fit">
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-base font-black text-slate-900">
                    <Bell className="h-4 w-4 text-red-600" />
                    <span>Admin Security Alerts ({unreadNotifCount} Unread)</span>
                  </h2>
                  {unreadNotifCount > 0 && (
                      <button
                          type="button"
                          onClick={markAllAdminNotificationsRead}
                          className="text-xs font-bold text-orange-600 hover:underline"
                      >
                        Mark All Read
                      </button>
                  )}
                </div>

                {!adminNotifications || adminNotifications.length === 0 ? (
                    <p className="py-8 text-center text-xs text-slate-400">
                      No auto-block or no-show alerts recorded yet.
                    </p>
                ) : (
                    <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
                      {adminNotifications.map((ntf) => (
                          <div
                              key={ntf.id}
                              onClick={() => markAdminNotificationRead(ntf.id)}
                              className={cn(
                                  'cursor-pointer rounded-2xl border p-3.5 text-xs transition-all',
                                  ntf.type === 'USER_BLOCKED'
                                      ? 'border-red-300 bg-red-50/70'
                                      : 'border-amber-200 bg-amber-50/50',
                                  ntf.read && 'opacity-65'
                              )}
                          >
                            <div className="flex items-center justify-between font-black">
                      <span
                          className={
                            ntf.type === 'USER_BLOCKED' ? 'text-red-800' : 'text-amber-900'
                          }
                      >
                        {ntf.title}
                      </span>
                              {!ntf.read && <span className="h-2 w-2 rounded-full bg-red-600" />}
                            </div>
                            <p className="mt-1 text-slate-700 leading-relaxed">{ntf.message}</p>
                            <div className="mt-1.5 text-[10px] font-semibold text-slate-500">
                              {formatDateTime(ntf.createdAt)}
                            </div>
                          </div>
                      ))}
                    </div>
                )}
              </div>

              <div className="lg:col-span-7 rounded-3xl border border-slate-200 bg-white p-6 space-y-4 h-fit">
                <div>
                  <h2 className="text-base font-black text-slate-900">
                    No-Show Strike Registry & Account Unblock Control
                  </h2>
                  <p className="text-xs text-slate-500">
                    Students with 2 uncollected orders are automatically blocked. Once resolved offline at the canteen desk, enter a note and click <strong>Unblock & Reset Strikes</strong>.
                  </p>
                </div>

                {strikeList.length === 0 ? (
                    <div className="py-12 text-center text-sm text-slate-400">
                      Zero student strikes recorded. All accounts are in good standing.
                    </div>
                ) : (
                    <div className="space-y-3">
                      {strikeList.map((rec) => (
                          <div
                              key={rec.userId}
                              className={cn(
                                  'rounded-2xl border p-4 space-y-3',
                                  rec.isBlocked
                                      ? 'border-red-300 bg-red-50/40'
                                      : 'border-slate-200 bg-slate-50/50'
                              )}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <div className="flex items-center gap-2">
                          <span className="text-sm font-black text-slate-900">
                            {rec.userName} ({rec.rollNumber})
                          </span>
                                  <span
                                      className={cn(
                                          'rounded-full px-2.5 py-0.5 text-[10px] font-black',
                                          rec.isBlocked
                                              ? 'bg-red-600 text-white'
                                              : rec.noShowCount === 1
                                                  ? 'bg-amber-400 text-slate-950'
                                                  : 'bg-emerald-100 text-emerald-800'
                                      )}
                                  >
                            {rec.isBlocked
                                ? 'BLOCKED (2/2 Strikes)'
                                : `Strike ${rec.noShowCount}/2`}
                          </span>
                                </div>
                                <div className="text-xs text-slate-500 mt-0.5">{rec.userEmail}</div>
                              </div>
                            </div>

                            {rec.strikes.length > 0 && (
                                <div className="rounded-xl bg-white border border-slate-200 p-2.5 text-xs space-y-1">
                                  <div className="font-bold text-slate-700">Uncollected Order Log:</div>
                                  {rec.strikes.map((st, i) => (
                                      <div key={i} className="text-slate-600">
                                        • Token <strong>#T-{st.tokenNumber}</strong> ({st.slotLabel}) —{' '}
                                        {formatDateTime(st.timestamp)}
                                      </div>
                                  ))}
                                </div>
                            )}

                            {rec.isBlocked ? (
                                <div className="flex flex-col sm:flex-row gap-2 pt-1">
                                  <input
                                      type="text"
                                      placeholder="Offline resolution note..."
                                      value={unblockNotes[rec.userId] || ''}
                                      onChange={(e) =>
                                          setUnblockNotes((prev) => ({
                                            ...prev,
                                            [rec.userId]: e.target.value,
                                          }))
                                      }
                                      className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
                                  />
                                  <button
                                      type="button"
                                      onClick={() =>
                                          unblockUserAndResetStrikes(rec.userId, unblockNotes[rec.userId])
                                      }
                                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-black text-white hover:bg-emerald-700 shrink-0"
                                  >
                                    <Unlock className="h-3.5 w-3.5" />
                                    <span>Unblock & Reset Strikes</span>
                                  </button>
                                </div>
                            ) : (
                                <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                                  <CheckCircle2 className="h-4 w-4" />
                                  <span>
                          Account Active {rec.unblockedNote ? `(${rec.unblockedNote})` : ''}
                        </span>
                                </div>
                            )}
                          </div>
                      ))}
                    </div>
                )}
              </div>
            </div>
        )}
      </div>
  );
}
