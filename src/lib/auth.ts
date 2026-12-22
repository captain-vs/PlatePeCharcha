'use client';

import { useState, useEffect, useRef } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  updatePassword,
  deleteUser as fbDeleteUser,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  where,
  getDocs,
  runTransaction,
} from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { Role, UserProfile } from '@/types';

const SESSION_CACHE_KEY = 'ppc_user_session_v3';

export function getHomeRouteForRole(role: Role): string {
  if (role === 'KITCHEN_ADMIN') return '/kitchen';
  if (role === 'SUPER_ADMIN') return '/admin/menu';
  return '/order';
}

function inferRoleFromEmail(email: string): Role {
  const clean = email.trim().toLowerCase();
  if (clean === 'kitchen@canteen.edu') return 'KITCHEN_ADMIN';
  if (clean === 'admin@canteen.edu') return 'SUPER_ADMIN';
  return 'CUSTOMER';
}

export interface RegisterParams {
  name: string;
  email: string;
  password: string;
  rollNumber?: string;
  phone?: string;
  dietaryPreference?: 'VEG' | 'NON_VEG' | 'ALL';
}

export function useAuth() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const logoutLockRef = useRef(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const cached = sessionStorage.getItem(SESSION_CACHE_KEY);
        if (cached) setUser(JSON.parse(cached));
      } catch {
        // ignore cache parse errors
      }
    }

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        if (typeof window !== 'undefined') {
          sessionStorage.removeItem(SESSION_CACHE_KEY);
        }
        setUser(null);
        setHydrated(true);
        return;
      }

      try {
        const userRef = doc(db, 'users', fbUser.uid);
        const snap = await getDoc(userRef);

        if (snap.exists()) {
          const profile = snap.data() as UserProfile;
          setUser(profile);
          if (typeof window !== 'undefined') {
            sessionStorage.setItem(SESSION_CACHE_KEY, JSON.stringify(profile));
          }
        } else {
          const fallbackProfile: UserProfile = {
            id: fbUser.uid,
            name: fbUser.displayName || fbUser.email?.split('@')[0] || 'Student',
            email: fbUser.email || '',
            rollNumber: 'MCA-06',
            phone: '',
            dietaryPreference: 'ALL',
            role: inferRoleFromEmail(fbUser.email || ''),
            createdAt: Date.now(),
            noShowCount: 0,
            isBlocked: false,
          };
          await setDoc(userRef, fallbackProfile);
          setUser(fallbackProfile);
          if (typeof window !== 'undefined') {
            sessionStorage.setItem(SESSION_CACHE_KEY, JSON.stringify(fallbackProfile));
          }
        }
      } catch (err) {
        console.warn('Auth profile sync warning:', err);
      } finally {
        setHydrated(true);
      }
    });

    return () => unsubscribe();
  }, []);

  const login = async (
      email: string,
      password: string
  ): Promise<{ success: boolean; error?: string; user?: UserProfile }> => {
    try {
      const cleanEmail = String(email ?? '').trim().toLowerCase();
      if (!cleanEmail || !password) {
        return { success: false, error: 'Please enter both email address and password.' };
      }

      const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
      const userRef = doc(db, 'users', cred.user.uid);
      const snap = await getDoc(userRef);

      let profile: UserProfile;
      if (snap.exists()) {
        profile = snap.data() as UserProfile;
      } else {
        profile = {
          id: cred.user.uid,
          name: cleanEmail.split('@')[0],
          email: cleanEmail,
          rollNumber: inferRoleFromEmail(cleanEmail) === 'CUSTOMER' ? 'MCA-06' : 'STAFF-01',
          phone: '',
          dietaryPreference: 'ALL',
          role: inferRoleFromEmail(cleanEmail),
          createdAt: Date.now(),
          noShowCount: 0,
          isBlocked: false,
        };
        await setDoc(userRef, profile);
      }

      setUser(profile);
      if (typeof window !== 'undefined') {
        sessionStorage.setItem(SESSION_CACHE_KEY, JSON.stringify(profile));
      }
      return { success: true, user: profile };
    } catch (err: any) {
      return {
        success: false,
        error:
            err?.code === 'auth/invalid-credential' || err?.code === 'auth/wrong-password'
                ? 'Invalid email or password. Please check your credentials or use Forgot Password.'
                : err?.message || 'Login failed.',
      };
    }
  };

  const register = async (
      paramsOrName: RegisterParams | string,
      emailArg?: string,
      passwordArg?: string,
      rollNumberArg?: string,
      phoneArg?: string,
      dietaryArg?: 'VEG' | 'NON_VEG' | 'ALL'
  ): Promise<{ success: boolean; error?: string; user?: UserProfile }> => {
    try {
      const normalized: RegisterParams =
          typeof paramsOrName === 'object' && paramsOrName !== null
              ? paramsOrName
              : {
                name: String(paramsOrName ?? ''),
                email: String(emailArg ?? ''),
                password: String(passwordArg ?? ''),
                rollNumber: String(rollNumberArg ?? ''),
                phone: String(phoneArg ?? ''),
                dietaryPreference: dietaryArg || 'ALL',
              };

      const cleanName = String(normalized.name ?? '').trim();
      const cleanEmail = String(normalized.email ?? '').trim().toLowerCase();
      const cleanPassword = String(normalized.password ?? '');
      const cleanRoll = String(normalized.rollNumber ?? '').trim().toUpperCase() || 'MCA-06';
      const cleanPhone = String(normalized.phone ?? '').trim();

      if (!cleanName) {
        return { success: false, error: 'Please enter your full name.' };
      }
      if (!cleanEmail) {
        return { success: false, error: 'Please enter a valid email address.' };
      }
      if (cleanPassword.length < 6) {
        return { success: false, error: 'Password must be at least 6 characters long.' };
      }

      const cred = await createUserWithEmailAndPassword(auth, cleanEmail, cleanPassword);

      const newProfile: UserProfile = {
        id: cred.user.uid,
        name: cleanName,
        email: cleanEmail,
        rollNumber: cleanRoll,
        phone: cleanPhone,
        dietaryPreference: normalized.dietaryPreference || 'ALL',
        role: inferRoleFromEmail(cleanEmail),
        createdAt: Date.now(),
        noShowCount: 0,
        isBlocked: false,
      };

      await setDoc(doc(db, 'users', cred.user.uid), newProfile);
      setUser(newProfile);
      if (typeof window !== 'undefined') {
        sessionStorage.setItem(SESSION_CACHE_KEY, JSON.stringify(newProfile));
      }
      return { success: true, user: newProfile };
    } catch (err: any) {
      return {
        success: false,
        error:
            err?.code === 'auth/email-already-in-use'
                ? 'An account with this email already exists. Please log in instead.'
                : err?.code === 'auth/weak-password'
                    ? 'Password should be at least 6 characters.'
                    : err?.message || 'Registration failed.',
      };
    }
  };

  const resetPassword = async (
      email: string
  ): Promise<{ success: boolean; error?: string }> => {
    const cleanEmail = String(email ?? '').trim().toLowerCase();
    if (!cleanEmail) {
      return { success: false, error: 'Please enter your registered email address first.' };
    }

    if (cleanEmail === 'kitchen@canteen.edu' || cleanEmail === 'admin@canteen.edu') {
      return {
        success: false,
        error:
            'Staff demo credentials are managed by Canteen Administration. Please use your student account email.',
      };
    }

    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      return { success: true };
    } catch (err: any) {
      return {
        success: false,
        error:
            err?.code === 'auth/user-not-found'
                ? 'No account found with this email address.'
                : err?.code === 'auth/invalid-email'
                    ? 'Please enter a valid email address.'
                    : err?.code === 'auth/too-many-requests'
                        ? 'Too many reset attempts. Please wait a few minutes and try again.'
                        : err?.message || 'Could not send password reset email.',
      };
    }
  };

  // Immediate lock + timeout-bounded signOut + hard redirect to tear down active Firestore listeners
  const logout = async (redirectTo: string = '/') => {
    if (logoutLockRef.current) return;
    logoutLockRef.current = true;
    setLoggingOut(true);

    try {
      await Promise.race([
        signOut(auth),
        new Promise((resolve) => setTimeout(resolve, 2000)),
      ]);
    } catch (err) {
      console.warn('Logout warning:', err);
    } finally {
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem(SESSION_CACHE_KEY);
        // Clear any temporary cached order pass on logout
        Object.keys(sessionStorage).forEach((key) => {
          if (key.startsWith('ppc_order_')) {
            sessionStorage.removeItem(key);
          }
        });
        setUser(null);
        window.location.replace(redirectTo);
      } else {
        setUser(null);
        setLoggingOut(false);
        logoutLockRef.current = false;
      }
    }
  };

  const updateProfile = async (updates: Partial<UserProfile>): Promise<boolean> => {
    if (!user) return false;
    try {
      const safeUpdates: Partial<UserProfile> = {
        name: updates.name ?? user.name,
        rollNumber: updates.rollNumber ?? user.rollNumber,
        phone: updates.phone ?? user.phone,
        dietaryPreference: updates.dietaryPreference ?? user.dietaryPreference,
      };
      await updateDoc(doc(db, 'users', user.id), safeUpdates);
      const nextUser = { ...user, ...safeUpdates };
      setUser(nextUser);
      if (typeof window !== 'undefined') {
        sessionStorage.setItem(SESSION_CACHE_KEY, JSON.stringify(nextUser));
      }
      return true;
    } catch {
      return false;
    }
  };

  const changePassword = async (
      newPassword: string
  ): Promise<{ success: boolean; error?: string }> => {
    const fbUser = auth.currentUser;
    if (!fbUser) return { success: false, error: 'Not authenticated.' };
    try {
      await updatePassword(fbUser, newPassword);
      return { success: true };
    } catch (err: any) {
      return {
        success: false,
        error:
            err?.code === 'auth/requires-recent-login'
                ? 'For security, please log out and log back in before changing your password.'
                : err?.message || 'Failed to update password.',
      };
    }
  };

  const deleteAccount = async (): Promise<boolean> => {
    const fbUser = auth.currentUser;
    if (!fbUser) return false;

    try {
      const uid = fbUser.uid;

      const ticketsSnap = await getDocs(
          query(collection(db, 'support_tickets'), where('userId', '==', uid))
      );
      for (const d of ticketsSnap.docs) {
        await deleteDoc(d.ref);
      }

      const ordersSnap = await getDocs(
          query(collection(db, 'orders'), where('customerId', '==', uid))
      );
      for (const d of ordersSnap.docs) {
        await deleteDoc(d.ref);
      }

      const stateRef = doc(db, 'canteen_state', 'live_operations');
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(stateRef);
        if (snap.exists()) {
          const data = snap.data();
          const filteredOrders = (data.orders || []).filter(
              (o: any) => o.customerId !== uid
          );
          tx.update(stateRef, { orders: filteredOrders });
        }
      });

      await deleteDoc(doc(db, 'users', uid));
      await fbDeleteUser(fbUser);

      if (typeof window !== 'undefined') {
        sessionStorage.removeItem(SESSION_CACHE_KEY);
      }
      setUser(null);
      return true;
    } catch {
      alert('For security, please log out and log back in right before deleting your account.');
      return false;
    }
  };

  return {
    user,
    hydrated,
    loggingOut,
    login,
    register,
    signup: register,
    resetPassword,
    logout,
    updateProfile,
    changePassword,
    updateUserPassword: changePassword,
    deleteAccount,
  };
}
