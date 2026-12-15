import { beforeEach, describe, expect, it } from 'vitest';
import { STORAGE_KEY } from '../config/appConfig';
import {
  calculateOfferRating,
  cancelBooking,
  completeSession,
  createBooking,
  createOffer,
  getMemberBalance,
  getMemberWalletSummary,
  getOpenSlotsCount,
  submitRating,
  validateNewOffer,
} from './skillSwapService';
import {
  loadPersistedState,
  resetPersistedState,
  savePersistedState,
} from './storageService';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

describe('SkillSwap Persistence & End-to-End QA Scenarios', () => {
  beforeEach(() => {
    const storage = createMemoryStorage();
    (globalThis as unknown as { window: { localStorage: Storage } }).window = {
      localStorage: storage,
    };
  });

  it('initializes seed data on empty storage, persists mutations across reloads, and restores on reset', () => {
    const initial = loadPersistedState();
    expect(initial.members.length).toBe(6);
    expect(initial.offers.length).toBe(14);

    // Book a session as Aarav (10 -> 7)
    const openSlot = initial.offers[1].slots.find((s) => s.bookedByBookingId === null)!;
    const booked = createBooking(initial, 'mem-aarav', initial.offers[1].id, openSlot.id);
    expect(booked.ok).toBe(true);
    savePersistedState(booked.state);

    // Simulate page refresh by loading from localStorage again
    const reloaded = loadPersistedState();
    expect(getMemberBalance(reloaded, 'mem-aarav')).toBe(7);
    expect(reloaded.bookings.some((b) => b.id === booked.booking?.id)).toBe(true);

    // Reset Demo restores initial seed state
    const reset = resetPersistedState();
    expect(getMemberBalance(reset, 'mem-aarav')).toBe(10);
    expect(reset.bookings.some((b) => b.id === booked.booking?.id)).toBe(false);
  });

  it('recovers cleanly when localStorage contains malformed JSON or invalid schema', () => {
    window.localStorage.setItem(STORAGE_KEY, '{corrupt json');
    const recovered = loadPersistedState();
    expect(recovered.members.length).toBe(6);

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 999 }));
    const recoveredSchema = loadPersistedState();
    expect(recoveredSchema.offers.length).toBe(14);
  });

  it('validates all offer creation rejection cases (empty title, empty desc, bad cost, past/duplicate slots)', () => {
    const now = Date.now();
    const res = validateNewOffer(
      {
        title: '   ',
        category: 'InvalidCat',
        level: 'Expert',
        durationMinutes: 45,
        creditCost: 6,
        description: '',
        slotStartTimes: [new Date(now - 60_000).toISOString()],
      },
      now
    );

    expect(res.valid).toBe(false);
    expect(res.errors.title).toBeTruthy();
    expect(res.errors.category).toBeTruthy();
    expect(res.errors.level).toBeTruthy();
    expect(res.errors.durationMinutes).toBeTruthy();
    expect(res.errors.creditCost).toBeTruthy();
    expect(res.errors.description).toBeTruthy();
    expect(res.errors.slots).toBeTruthy();

    // Duplicate slots rejected
    const futureIso = new Date(now + 3 * 3600_000).toISOString();
    const dup = validateNewOffer(
      {
        title: 'Clean Code',
        category: 'Programming',
        level: 'Beginner',
        durationMinutes: 30,
        creditCost: 2,
        description: 'Writing maintainable functions and tests.',
        slotStartTimes: [futureIso, futureIso],
      },
      now
    );
    expect(dup.valid).toBe(false);
    expect(dup.errors.slots).toMatch(/duplicate/i);
  });

  it('keeps ledger 100% reconciled across full lifecycle: create offer -> book -> complete -> rate -> cancel', () => {
    const now = Date.now();
    let state = loadPersistedState();

    // 1. Maya creates a new 4-credit offer with 2 future slots
    const created = createOffer(
      state,
      'mem-maya',
      {
        title: 'Design Critiques Live',
        category: 'Design',
        level: 'Intermediate',
        durationMinutes: 30,
        creditCost: 4,
        description: 'Live portfolio and typography feedback session.',
        slotStartTimes: [
          new Date(now + 1000).toISOString(), // starts in 1s for completion test
          new Date(now + 5 * 3600_000).toISOString(),
        ],
      },
      now
    );
    expect(created.ok).toBe(true);
    state = created.state;
    const offerId = created.offer!.id;

    // 2. Noah books slot 1 (10 -> 6) and Priya books slot 2 (10 -> 6)
    const b1 = createBooking(state, 'mem-noah', offerId, created.offer!.slots[0].id, now);
    expect(b1.ok).toBe(true);
    state = b1.state;

    const b2 = createBooking(state, 'mem-priya', offerId, created.offer!.slots[1].id, now);
    expect(b2.ok).toBe(true);
    state = b2.state;

    // Offer is now Fully Booked (0 open slots)
    expect(getOpenSlotsCount(state.offers.find((o) => o.id === offerId)!, now)).toBe(0);

    // 3. Maya completes b1 after start time (+4 credits -> 14)
    const completed = completeSession(state, 'mem-maya', b1.booking!.id, now + 2000);
    expect(completed.ok).toBe(true);
    state = completed.state;
    expect(getMemberBalance(state, 'mem-maya')).toBe(14);

    // 4. Noah rates b1 (5 stars) -> average is 5.0
    const rated = submitRating(state, 'mem-noah', b1.booking!.id, 5, 'Super helpful!', now + 3000);
    expect(rated.ok).toBe(true);
    state = rated.state;
    expect(calculateOfferRating(state, offerId)).toEqual({ average: 5, count: 1 });

    // 5. Priya cancels b2 (> 2h before start) -> full 4-credit refund (6 -> 10) & slot reopens!
    const cancelled = cancelBooking(state, 'mem-priya', b2.booking!.id, now + 3000);
    expect(cancelled.ok).toBe(true);
    state = cancelled.state;
    expect(getMemberBalance(state, 'mem-priya')).toBe(10);
    expect(getOpenSlotsCount(state.offers.find((o) => o.id === offerId)!, now + 3000)).toBe(1);

    // Every single member's ledger reconciles
    for (const m of state.members) {
      expect(getMemberWalletSummary(state, m.id).reconciles).toBe(true);
    }
  });
});
