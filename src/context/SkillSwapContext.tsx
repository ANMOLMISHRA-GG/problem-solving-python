import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  cancelBooking as cancelBookingService,
  completeSession as completeSessionService,
  createBooking as createBookingService,
  createOffer as createOfferService,
  getMemberBalance,
  getMemberWalletSummary,
  submitRating as submitRatingService,
} from '../services/skillSwapService';
import {
  loadPersistedState,
  loadThemePreference,
  resetPersistedState,
  savePersistedState,
  saveThemePreference,
} from '../services/storageService';
import type {
  Booking,
  Member,
  NewOfferInput,
  SkillOffer,
  SkillSwapState,
  WalletSummary,
} from '../types/skillswap';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}

interface SkillSwapContextValue {
  state: SkillSwapState;
  currentMember: Member;
  currentBalance: number;
  currentWallet: WalletSummary;
  theme: 'light' | 'dark';
  toasts: ToastMessage[];
  nowMs: number;
  toggleTheme: () => void;
  switchMember: (memberId: string) => void;
  bookSession: (
    offerId: string,
    slotId: string
  ) => { ok: boolean; booking?: Booking; error?: string };
  cancelSession: (
    bookingId: string
  ) => { ok: boolean; refundAmount?: number; isFullRefund?: boolean; error?: string };
  completeMentorSession: (bookingId: string) => { ok: boolean; error?: string };
  createMentorOffer: (
    input: NewOfferInput
  ) => { ok: boolean; offer?: SkillOffer; error?: string; errors?: Record<string, string> };
  rateCompletedSession: (
    bookingId: string,
    stars: number,
    review: string
  ) => { ok: boolean; error?: string };
  resetDemo: () => void;
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const SkillSwapContext = createContext<SkillSwapContextValue | null>(null);

export const SkillSwapProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<SkillSwapState>(() => loadPersistedState());
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadThemePreference());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // Sync theme class on document root
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveThemePreference(theme);
  }, [theme]);

  // Persist every state change to LocalStorage
  useEffect(() => {
    savePersistedState(state);
  }, [state]);

  // Refresh live clock every 15 seconds so time-sensitive gates stay accurate
  useEffect(() => {
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 15000);
    return () => window.clearInterval(interval);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 4500);
    },
    [dismissToast]
  );

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const currentMember = useMemo(() => {
    return state.members.find((m) => m.id === state.currentMemberId) ?? state.members[0];
  }, [state.members, state.currentMemberId]);

  const currentBalance = useMemo(() => {
    return getMemberBalance(state, currentMember.id);
  }, [state, currentMember.id]);

  const currentWallet = useMemo(() => {
    return getMemberWalletSummary(state, currentMember.id);
  }, [state, currentMember.id]);

  const switchMember = useCallback(
    (memberId: string) => {
      const target = state.members.find((m) => m.id === memberId);
      if (!target || target.id === state.currentMemberId) return;
      setState((prev) => ({ ...prev, currentMemberId: memberId }));
      const nextBal = getMemberBalance(state, memberId);
      pushToast({
        type: 'info',
        title: `Switched to ${target.name}`,
        description: `Active wallet: ${nextBal} credit${nextBal === 1 ? '' : 's'}. All views updated.`,
      });
    },
    [state, pushToast]
  );

  const bookSession = useCallback(
    (offerId: string, slotId: string) => {
      const now = Date.now();
      setNowMs(now);
      const res = createBookingService(state, currentMember.id, offerId, slotId, now);
      if (!res.ok) {
        pushToast({
          type: 'error',
          title: 'Booking Blocked',
          description: res.error,
        });
        return { ok: false, error: res.error };
      }
      setState(res.state);
      pushToast({
        type: 'success',
        title: `Booked ${res.booking?.id}`,
        description: `${res.booking?.skillTitle} confirmed. ${res.booking?.credits} credit${res.booking?.credits === 1 ? '' : 's'} deducted.`,
      });
      return { ok: true, booking: res.booking };
    },
    [state, currentMember.id, pushToast]
  );

  const cancelSession = useCallback(
    (bookingId: string) => {
      const now = Date.now();
      setNowMs(now);
      const res = cancelBookingService(state, currentMember.id, bookingId, now);
      if (!res.ok) {
        pushToast({
          type: 'error',
          title: 'Cancellation Failed',
          description: res.error,
        });
        return { ok: false, error: res.error };
      }
      setState(res.state);
      const refundText = res.isFullRefund
        ? `100% refund (+${res.refundAmount} credits) applied.`
        : `50% refund rounded down (+${res.refundAmount} credit${res.refundAmount === 1 ? '' : 's'}) applied.`;
      pushToast({
        type: 'success',
        title: `Cancelled ${bookingId}`,
        description: `${refundText} Time slot reopened.`,
      });
      return {
        ok: true,
        refundAmount: res.refundAmount,
        isFullRefund: res.isFullRefund,
      };
    },
    [state, currentMember.id, pushToast]
  );

  const completeMentorSession = useCallback(
    (bookingId: string) => {
      const now = Date.now();
      setNowMs(now);
      const res = completeSessionService(state, currentMember.id, bookingId, now);
      if (!res.ok) {
        pushToast({
          type: 'error',
          title: 'Cannot Complete Session',
          description: res.error,
        });
        return { ok: false, error: res.error };
      }
      setState(res.state);
      const completed = res.state.bookings.find((b) => b.id === bookingId);
      pushToast({
        type: 'success',
        title: `Session ${bookingId} Completed`,
        description: `+${completed?.credits ?? 0} credits earned and recorded in your wallet.`,
      });
      return { ok: true };
    },
    [state, currentMember.id, pushToast]
  );

  const createMentorOffer = useCallback(
    (input: NewOfferInput) => {
      const now = Date.now();
      setNowMs(now);
      const res = createOfferService(state, currentMember.id, input, now);
      if (!res.ok) {
        pushToast({
          type: 'error',
          title: 'Could Not Publish Offer',
          description: res.error,
        });
        return { ok: false, error: res.error, errors: res.errors };
      }
      setState(res.state);
      pushToast({
        type: 'success',
        title: 'Skill Offer Published',
        description: `"${res.offer?.title}" is now live in the Marketplace.`,
      });
      return { ok: true, offer: res.offer };
    },
    [state, currentMember.id, pushToast]
  );

  const rateCompletedSession = useCallback(
    (bookingId: string, stars: number, review: string) => {
      const now = Date.now();
      setNowMs(now);
      const res = submitRatingService(state, currentMember.id, bookingId, stars, review, now);
      if (!res.ok) {
        pushToast({
          type: 'error',
          title: 'Rating Rejected',
          description: res.error,
        });
        return { ok: false, error: res.error };
      }
      setState(res.state);
      pushToast({
        type: 'success',
        title: `Rated ${stars} / 5 Stars`,
        description: "Thank you! The offer's average rating has been updated.",
      });
      return { ok: true };
    },
    [state, currentMember.id, pushToast]
  );

  const resetDemo = useCallback(() => {
    const fresh = resetPersistedState();
    setState(fresh);
    setNowMs(Date.now());
    pushToast({
      type: 'info',
      title: 'Demo Data Reset',
      description: 'Restored all 6 fictional members, 14 offers, bookings, and reconciled ledgers.',
    });
  }, [pushToast]);

  const value: SkillSwapContextValue = {
    state,
    currentMember,
    currentBalance,
    currentWallet,
    theme,
    toasts,
    nowMs,
    toggleTheme,
    switchMember,
    bookSession,
    cancelSession,
    completeMentorSession,
    createMentorOffer,
    rateCompletedSession,
    resetDemo,
    pushToast,
    dismissToast,
  };

  return <SkillSwapContext.Provider value={value}>{children}</SkillSwapContext.Provider>;
};

export function useSkillSwap(): SkillSwapContextValue {
  const ctx = useContext(SkillSwapContext);
  if (!ctx) {
    throw new Error('useSkillSwap must be used within a SkillSwapProvider');
  }
  return ctx;
}
