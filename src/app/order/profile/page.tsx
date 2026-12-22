'use client';

import {useEffect, useState} from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  User,
  Ticket,
  ShoppingBag,
  Lock,
  Trash2,
  LogOut,
  CheckCircle2,
  AlertTriangle,
  ShieldBan,
  ShieldCheck,
  Calendar,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { useCanteenStore } from '@/lib/store';
import { formatINR, formatToken, formatDateTime, cn } from '@/lib/utils';

export default function CustomerProfilePage() {
  const router = useRouter();
  const {
    user,
    hydrated: authHydrated,
    updateProfile,
    changePassword,
    deleteAccount,
    logout,
  } = useAuth();

  const {
    orders,
    vouchers,
    getRemainingVoucherBalance,
    getUserStrikeRecord,
    hydrated: storeHydrated,
  } = useCanteenStore();

  const [activeTab, setActiveTab] = useState<
    'PROFILE' | 'VOUCHERS' | 'ORDERS' | 'SECURITY' | 'DELETE'
  >('PROFILE');



  // Profile Edit State
  const [name, setName] = useState<string>(user?.name || '');
  const [rollNumber, setRollNumber] = useState<string>(user?.rollNumber || '');
  const [phone, setPhone] = useState<string>(user?.phone || '');
  const [dietaryPreference, setDietaryPreference] = useState<'ALL' | 'VEG' | 'NON_VEG'>(
    user?.dietaryPreference || 'ALL'
  );
  const [profileSavedMsg, setProfileSavedMsg] = useState<string | null>(null);

  // Password Change State
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwdFeedback, setPwdFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  // Account Deletion State
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);

  if (!authHydrated || !storeHydrated) {
    return (
      <div className="p-12 text-center text-sm font-semibold text-slate-500">
        Loading student profile & digital token pass...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center space-y-4">
        <h1 className="text-xl font-black text-slate-900">Session Expired</h1>
        <Link
          href="/auth"
          className="inline-block rounded-xl bg-orange-600 px-5 py-2.5 text-xs font-black text-white"
        >
          Login Again
        </Link>
      </div>
    );
  }

  const strikeRecord = getUserStrikeRecord(user.id);
  const noShowCount = strikeRecord?.noShowCount || user.noShowCount || 0;
  const isBlocked = Boolean(strikeRecord?.isBlocked || user.isBlocked);

  const myOrders = orders
    .filter((o) => o.customerId === user.id)
    .sort((a, b) => b.createdAt - a.createdAt);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await updateProfile({
      name: name.trim() || user.name,
      rollNumber: rollNumber.trim().toUpperCase() || user.rollNumber,
      phone: phone.trim(),
      dietaryPreference,
    });
    if (ok) {
      setProfileSavedMsg('Profile changes saved successfully!');
      setTimeout(() => setProfileSavedMsg(null), 4000);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      setPwdFeedback({ type: 'err', text: 'Password must be at least 6 characters long.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdFeedback({ type: 'err', text: 'Passwords do not match.' });
      return;
    }
    const res = await changePassword(newPassword);
    if (res.success) {
      setNewPassword('');
      setConfirmPassword('');
      setPwdFeedback({ type: 'ok', text: 'Password updated successfully!' });
    } else {
      setPwdFeedback({ type: 'err', text: res.error || 'Could not update password.' });
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmText.trim().toUpperCase() !== 'DELETE') return;
    setDeleting(true);
    const ok = await deleteAccount();
    setDeleting(false);
    if (ok) {
      router.replace('/');
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 space-y-6">
      <Link
        href="/order"
        className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-600 hover:text-orange-600"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Canteen Menu & Checkout</span>
      </Link>

      {/* Top Student Identity Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-gradient-to-r from-slate-950 via-slate-900 to-orange-950 p-6 sm:p-8 text-white shadow-lg">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-orange-600 text-2xl font-black text-white shadow-md">
            {(user.name || 'S').charAt(0).toUpperCase()}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-black tracking-tight">{user.name}</h1>
              <span
                className={cn(
                  'rounded-full px-3 py-0.5 text-xs font-extrabold',
                  isBlocked
                    ? 'bg-red-600 text-white'
                    : noShowCount === 1
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-emerald-500/20 text-emerald-300'
                )}
              >
                {isBlocked
                  ? 'Account Blocked (2/2 Strikes)'
                  : noShowCount === 1
                  ? 'Warning: 1/2 No-Show Strike'
                  : 'Good Standing (0/2 Strikes)'}
              </span>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-4 text-xs text-slate-300">
              <span>#{user.rollNumber}</span>
              {user.phone && <span>{user.phone}</span>}
              <span>{user.email}</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={async () => {
            await logout();
            router.replace('/');
          }}
          className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-white/20 transition-colors"
        >
          <LogOut className="h-4 w-4" />
          <span>Log Out</span>
        </button>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Navigation Sidebar */}
        <div className="lg:col-span-3 rounded-3xl border border-slate-200 bg-white p-3 h-fit space-y-1">
          {[
            { id: 'PROFILE', label: 'Edit Profile Details', icon: User },
            { id: 'VOUCHERS', label: 'Festival Vouchers & Wallet', icon: Ticket },
            { id: 'ORDERS', label: `Past Orders (${myOrders.length})`, icon: ShoppingBag },
            { id: 'SECURITY', label: 'Password & Security', icon: Lock },
            { id: 'DELETE', label: 'Delete Account', icon: Trash2, danger: true },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={cn(
                  'flex w-full items-center gap-2.5 rounded-2xl px-4 py-3 text-left text-xs font-extrabold transition-all',
                  active
                    ? tab.danger
                      ? 'bg-red-600 text-white'
                      : 'bg-orange-600 text-white shadow-xs'
                    : tab.danger
                    ? 'text-red-600 hover:bg-red-50'
                    : 'text-slate-700 hover:bg-slate-50'
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Right Detail Panel */}
        <div className="lg:col-span-9 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs">
          {/* TAB 1: EDIT PROFILE & ACCOUNT STANDING */}
          {activeTab === 'PROFILE' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-black text-slate-900">
                  Personal Identity & Checkout Info
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  These details are automatically locked onto your digital canteen pickup tokens.
                </p>
              </div>

              {/* No-Show Policy & Account Standing Card */}
              <div
                className={cn(
                  'rounded-2xl border p-4 flex items-start gap-3',
                  isBlocked
                    ? 'border-red-300 bg-red-50 text-red-950'
                    : noShowCount === 1
                    ? 'border-amber-300 bg-amber-50 text-amber-950'
                    : 'border-emerald-200 bg-emerald-50/70 text-emerald-950'
                )}
              >
                {isBlocked ? (
                  <ShieldBan className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
                ) : noShowCount === 1 ? (
                  <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                ) : (
                  <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                )}
                <div className="text-xs leading-relaxed">
                  <div className="font-black">
                    {isBlocked
                      ? 'Account Blocked — 2 Uncollected Orders Recorded'
                      : noShowCount === 1
                      ? 'Strike 1 of 2 Warning — Collect All Future Orders on Time'
                      : 'Account Active — Zero Uncollected Order Strikes'}
                  </div>
                  <p className="mt-0.5 opacity-90">
                    {isBlocked
                      ? 'Please meet the Canteen Administrator offline to resolve your missed pickups and reactivate ordering.'
                      : 'Orders must be collected within your scheduled pickup window. 2 uncollected orders result in automatic account suspension.'}
                  </p>
                </div>
              </div>

              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 mb-1">
                      Customer Username / Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-orange-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 mb-1">
                      College Roll No. / Staff ID
                    </label>
                    <input
                      type="text"
                      required
                      value={rollNumber}
                      onChange={(e) => setRollNumber(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-orange-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 mb-1">
                      Mobile Number (For Token Alerts)
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98XXXXXXXX"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-orange-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 mb-1">
                      Dietary Preference
                    </label>
                    <select
                      value={dietaryPreference}
                      onChange={(e) => setDietaryPreference(e.target.value as any)}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-orange-500 focus:outline-none"
                    >
                      <option value="ALL">All Items (Veg & Non-Veg)</option>
                      <option value="VEG">Pure Vegetarian Only</option>
                      <option value="NON_VEG">Non-Vegetarian Preferred</option>
                    </select>
                  </div>
                </div>

                {profileSavedMsg && (
                  <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-xs font-bold text-emerald-800">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    <span>{profileSavedMsg}</span>
                  </div>
                )}

                <button
                  type="submit"
                  className="rounded-xl bg-orange-600 px-6 py-3 text-xs font-black text-white shadow-sm hover:bg-orange-700 transition-colors"
                >
                  Save Profile Changes
                </button>
              </form>
            </div>
          )}

          {/* TAB 2: FESTIVAL VOUCHERS & CARRY-FORWARD WALLET */}
          {activeTab === 'VOUCHERS' && (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl font-black text-slate-900">
                  Festival Vouchers & Carry-Forward Balances
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Unused rupee credit from any campus festival voucher stays saved automatically for your next order.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {vouchers.map((v) => {
                  const remaining = getRemainingVoucherBalance(user.id, v);
                  const used = Math.max(0, v.amount - remaining);
                  return (
                    <div
                      key={v.id}
                      className="rounded-2xl border border-orange-200 bg-orange-50/40 p-5 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="rounded-lg bg-orange-600 px-2.5 py-1 text-xs font-black text-white">
                          {v.code}
                        </span>
                        <span
                          className={cn(
                            'rounded-full px-2.5 py-0.5 text-[11px] font-bold',
                            v.active && remaining > 0
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-200 text-slate-600'
                          )}
                        >
                          {!v.active ? 'Inactive' : remaining > 0 ? 'Available' : 'Fully Used'}
                        </span>
                      </div>

                      <div>
                        <div className="text-sm font-extrabold text-slate-900">{v.title}</div>
                        <div className="text-xs text-slate-500">{v.festivalName}</div>
                      </div>

                      <div className="flex items-center justify-between border-t border-orange-200/70 pt-3 text-xs">
                        <span className="text-slate-600">
                          Total: <strong>{formatINR(v.amount)}</strong> • Used:{' '}
                          <strong>{formatINR(used)}</strong>
                        </span>
                        <span className="text-sm font-black text-emerald-700">
                          {formatINR(remaining)} Left
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: PAST & ACTIVE ORDERS */}
          {activeTab === 'ORDERS' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-xl font-black text-slate-900">
                  My Order History & Digital Tokens ({myOrders.length})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Click any order to view its live token pass, timestamp, or status details.
                </p>
              </div>

              {myOrders.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 py-12 text-center text-sm text-slate-400">
                  You haven't placed any canteen pre-orders yet.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {myOrders.map((ord) => (
                    <div
                      key={ord.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-base font-black text-slate-900">
                            {formatToken(ord.tokenNumber)}
                          </span>
                          <span
                              className={cn(
                                  'rounded-full px-2.5 py-0.5 text-[11px] font-extrabold',
                                  ord.status === 'COMPLETED' || ord.status === 'READY'
                                      ? 'bg-emerald-600 text-white'
                                      : ord.status === 'PREPARING'
                                          ? 'bg-orange-500 text-white'
                                          : ord.status === 'NO_SHOW' ||
                                          ord.status === 'EXPIRED' ||
                                          ord.status === 'CANCELLED'
                                              ? 'bg-red-100 text-red-700'
                                              : 'bg-slate-900 text-white'
                              )}

                          >
                            {ord.status.replace('_', ' ')}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-slate-500">
                          <Calendar className="h-3.5 w-3.5 text-orange-600" />
                          <span>{formatDateTime(ord.createdAt)}</span>
                          <span>•</span>
                          <span>{ord.slotLabel}</span>
                        </div>
                        <div className="text-xs font-semibold text-slate-700">
                          {ord.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="text-sm font-black text-slate-900">
                          {formatINR(ord.totalAmount)}
                        </span>
                        <Link
                          href={`/order/status/${ord.id}`}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:border-orange-500 hover:text-orange-600"
                        >
                          <span>Token Pass</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: PASSWORD & SECURITY */}
          {activeTab === 'SECURITY' && (
            <form onSubmit={handlePasswordSubmit} className="max-w-md space-y-4">
              <div>
                <h2 className="text-xl font-black text-slate-900">Change Account Password</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Update your Firebase Authentication login password.
                </p>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1">
                  New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                />
              </div>

              {pwdFeedback && (
                <div
                  className={cn(
                    'rounded-xl p-3 text-xs font-bold',
                    pwdFeedback.type === 'ok'
                      ? 'bg-emerald-50 text-emerald-800'
                      : 'bg-red-50 text-red-700'
                  )}
                >
                  {pwdFeedback.text}
                </div>
              )}

              <button
                type="submit"
                className="rounded-xl bg-slate-900 px-6 py-3 text-xs font-black text-white hover:bg-orange-600 transition-colors"
              >
                Update Password
              </button>
            </form>
          )}

          {/* TAB 5: DELETE ACCOUNT */}
          {activeTab === 'DELETE' && (
            <div className="max-w-lg space-y-4">
              <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-900 space-y-1">
                <div className="font-black uppercase">Permanent Account & Data Erasure</div>
                <p>
                  Deleting your account permanently removes your profile, order history, voucher usage records, and support tickets from PlatePeCharcha. This action cannot be undone.
                </p>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1">
                  Type <strong>DELETE</strong> below to confirm permanent account removal:
                </label>
                <input
                  type="text"
                  placeholder="Type DELETE"
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  className="w-full rounded-xl border border-red-300 px-3.5 py-2.5 text-sm font-bold text-red-700 focus:outline-none"
                />
              </div>

              <button
                type="button"
                disabled={deleteConfirmText.trim().toUpperCase() !== 'DELETE' || deleting}
                onClick={handleDeleteAccount}
                className="rounded-xl bg-red-600 px-6 py-3 text-xs font-black text-white hover:bg-red-700 disabled:opacity-40 transition-colors"
              >
                {deleting ? 'Deleting Account...' : 'Permanently Delete My Account'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
