import { describe, expect, it } from 'vitest';
import { createSeedData } from '../data/seedData';
import {
  calculateOfferRating,
  calculateRefund,
  cancelBooking,
  completeSession,
  createBooking,
  createOffer,
  exportLedgerToCsv,
  getMemberBalance,
  getMemberWalletSummary,
  getOpenSlotsCount,
  getRecommendedOffers,
  getTopMentorsLeaderboard,
  submitRating,
} from './skillSwapService';

describe('SkillSwap Centralized Business Logic', () => {
  const fixedNow = new Date('2026-12-15T12:00:00.000Z').getTime();

  it('initializes at least 12 offers, 5+ members, 10 initial credits, and 100% reconciled ledgers', () => {
    const state = createSeedData(fixedNow);
    expect(state.members.length).toBeGreaterThanOrEqual(5);
    expect(state.offers.length).toBeGreaterThanOrEqual(12);

    for (const member of state.members) {
      expect(member.initialCredits).toBe(10);
      const summary = getMemberWalletSummary(state, member.id);
      expect(summary.reconciles).toBe(true);
    }

    // Default member Aarav has 10 credits ready
    expect(getMemberBalance(state, 'mem-aarav')).toBe(10);
  });

  it('books a 3-credit session with 10 credits -> balance becomes 7 and ledger records booking', () => {
    const state = createSeedData(fixedNow);
    // Aarav books Maya's OFF-02 (cost 3)
    const res = createBooking(state, 'mem-aarav', 'OFF-02', 'OFF-02-S1', fixedNow);
    expect(res.ok).toBe(true);
    expect(res.booking?.id).toMatch(/^BK-/);
    expect(getMemberBalance(res.state, 'mem-aarav')).toBe(7);

    // Mentor does NOT get paid at booking time
    expect(getMemberBalance(res.state, 'mem-maya')).toBe(10);

    const aaravWallet = getMemberWalletSummary(res.state, 'mem-aarav');
    expect(aaravWallet.transactions[0].type).toBe('Booking');
    expect(aaravWallet.transactions[0].amount).toBe(-3);
    expect(aaravWallet.reconciles).toBe(true);
  });

  it('blocks booking with insufficient credits (5-credit offer with 4 credits)', () => {
    const state = createSeedData(fixedNow);
    // Sofia has 4 credits in seed data
    expect(getMemberBalance(state, 'mem-sofia')).toBe(4);
    const res = createBooking(state, 'mem-sofia', 'OFF-03', 'OFF-03-S1', fixedNow);
    expect(res.ok).toBe(false);
    expect(res.code).toBe('INSUFFICIENT_CREDITS');
    expect(getMemberBalance(res.state, 'mem-sofia')).toBe(4);
  });

  it('blocks self-booking', () => {
    const state = createSeedData(fixedNow);
    const res = createBooking(state, 'mem-maya', 'OFF-02', 'OFF-02-S1', fixedNow);
    expect(res.ok).toBe(false);
    expect(res.code).toBe('SELF_BOOKING');
  });

  it('blocks booking an already occupied slot', () => {
    const state = createSeedData(fixedNow);
    const first = createBooking(state, 'mem-aarav', 'OFF-02', 'OFF-02-S1', fixedNow);
    expect(first.ok).toBe(true);

    const second = createBooking(first.state, 'mem-priya', 'OFF-02', 'OFF-02-S1', fixedNow);
    expect(second.ok).toBe(false);
    expect(second.code).toBe('SLOT_OCCUPIED');
  });

  it('blocks booking a past slot', () => {
    const state = createSeedData(fixedNow);
    // Move OFF-02-S1 into the past by advancing nowMs
    const futureNow = new Date(state.offers[1].slots[0].startTime).getTime() + 60_000;
    const res = createBooking(state, 'mem-aarav', 'OFF-02', 'OFF-02-S1', futureNow);
    expect(res.ok).toBe(false);
    expect(res.code).toBe('PAST_SLOT');
  });

  it('enforces maximum 3 active bookings per learner', () => {
    let state = createSeedData(fixedNow);
    // Aarav starts with 0 active bookings and 10 credits -> book 3 low-cost sessions (costs 2, 2, 1)
    const b1 = createBooking(state, 'mem-aarav', 'OFF-04', 'OFF-04-S1', fixedNow); // cost 2
    expect(b1.ok).toBe(true);
    state = b1.state;

    const b2 = createBooking(state, 'mem-aarav', 'OFF-07', 'OFF-07-S1', fixedNow); // cost 2
    expect(b2.ok).toBe(true);
    state = b2.state;

    const b3 = createBooking(state, 'mem-aarav', 'OFF-11', 'OFF-11-S1', fixedNow); // cost 1
    expect(b3.ok).toBe(true);
    state = b3.state;

    // 4th booking must be blocked even though Aarav still has 5 credits
    expect(getMemberBalance(state, 'mem-aarav')).toBe(5);
    const b4 = createBooking(state, 'mem-aarav', 'OFF-09', 'OFF-09-S1', fixedNow);
    expect(b4.ok).toBe(false);
    expect(b4.code).toBe('BOOKING_LIMIT_REACHED');
  });

  it('blocks overlapping sessions for the same learner', () => {
    let state = createSeedData(fixedNow);
    // Aarav books OFF-06-S1 (1d + 3h, same time as Aarav's own OFF-01-S2; let Maya book OFF-06-S1 and also create an overlapping offer)
    const b1 = createBooking(state, 'mem-maya', 'OFF-06', 'OFF-06-S1', fixedNow);
    expect(b1.ok).toBe(true);
    state = b1.state;

    // Priya creates an offer at the exact same time as OFF-06-S1
    const off06Slot = state.offers.find((o) => o.id === 'OFF-06')!.slots[0];
    const created = createOffer(
      state,
      'mem-priya',
      {
        title: 'Probability Workshop',
        category: 'Academics',
        level: 'Beginner',
        durationMinutes: 60,
        creditCost: 2,
        description: 'Quick probability fundamentals session with practice problems.',
        slotStartTimes: [off06Slot.startTime],
      },
      fixedNow
    );
    expect(created.ok).toBe(true);
    state = created.state;

    const b2 = createBooking(
      state,
      'mem-maya',
      created.offer!.id,
      created.offer!.slots[0].id,
      fixedNow
    );
    expect(b2.ok).toBe(false);
    expect(b2.code).toBe('TIME_OVERLAP');

    // Also verify seeded OFF-06-S1 and OFF-05-S2 overlap directly for default member Aarav
    const aaravFirst = createBooking(
      createSeedData(fixedNow),
      'mem-aarav',
      'OFF-06',
      'OFF-06-S1',
      fixedNow
    );
    expect(aaravFirst.ok).toBe(true);
    const aaravOverlap = createBooking(
      aaravFirst.state,
      'mem-aarav',
      'OFF-05',
      'OFF-05-S2',
      fixedNow
    );
    expect(aaravOverlap.ok).toBe(false);
    expect(aaravOverlap.code).toBe('TIME_OVERLAP');
  });

  it('applies 2-hour cancellation refund rule (100% >= 2h, 50% rounded down < 2h) and reopens slot', () => {
    const state = createSeedData(fixedNow);

    // 5 hours before start (cost 3) -> 3 credits
    const fiveHours = calculateRefund(3, new Date(fixedNow + 5 * 3600_000).toISOString(), fixedNow);
    expect(fiveHours.refundAmount).toBe(3);
    expect(fiveHours.isFullRefund).toBe(true);

    // 1 hour before start (cost 3) -> 1 credit (50% rounded down)
    const oneHour = calculateRefund(3, new Date(fixedNow + 1 * 3600_000).toISOString(), fixedNow);
    expect(oneHour.refundAmount).toBe(1);
    expect(oneHour.isFullRefund).toBe(false);

    // Sofia cancels BK-1008 (50 mins before start, cost 3 -> +1 credit, OFF-12 reopens)
    expect(getOpenSlotsCount(state.offers.find((o) => o.id === 'OFF-12')!, fixedNow)).toBe(0);
    const cancel1 = cancelBooking(state, 'mem-sofia', 'BK-1008', fixedNow);
    expect(cancel1.ok).toBe(true);
    expect(cancel1.refundAmount).toBe(1);
    expect(getMemberBalance(cancel1.state, 'mem-sofia')).toBe(5);
    expect(getOpenSlotsCount(cancel1.state.offers.find((o) => o.id === 'OFF-12')!, fixedNow)).toBe(1);

    // Duplicate cancellation blocked
    const dupCancel = cancelBooking(cancel1.state, 'mem-sofia', 'BK-1008', fixedNow);
    expect(dupCancel.ok).toBe(false);

    // Sofia cancels BK-1009 (6h before start, cost 3 -> +3 credits)
    const cancel2 = cancelBooking(cancel1.state, 'mem-sofia', 'BK-1009', fixedNow);
    expect(cancel2.ok).toBe(true);
    expect(cancel2.refundAmount).toBe(3);
    expect(getMemberBalance(cancel2.state, 'mem-sofia')).toBe(8);
  });

  it('prevents cancelling completed sessions and prevents completing before start or twice', () => {
    const state = createSeedData(fixedNow);

    // Cannot cancel already Completed session BK-1001
    const cancelCompleted = cancelBooking(state, 'mem-aarav', 'BK-1001', fixedNow);
    expect(cancelCompleted.ok).toBe(false);

    // Cannot complete future session BK-1008 before its start time
    const earlyComplete = completeSession(state, 'mem-priya', 'BK-1008', fixedNow);
    expect(earlyComplete.ok).toBe(false);

    // Can complete past-start-time session BK-1007 (mentor Aarav, +3 credits -> 10 to 13)
    const done = completeSession(state, 'mem-aarav', 'BK-1007', fixedNow);
    expect(done.ok).toBe(true);
    expect(getMemberBalance(done.state, 'mem-aarav')).toBe(13);

    // Duplicate completion blocked
    const dupDone = completeSession(done.state, 'mem-aarav', 'BK-1007', fixedNow);
    expect(dupDone.ok).toBe(false);
    expect(getMemberBalance(dupDone.state, 'mem-aarav')).toBe(13);

    // Cancelled session cannot be completed
    const cancelled = cancelBooking(state, 'mem-sofia', 'BK-1009', fixedNow);
    const completeCancelled = completeSession(cancelled.state, 'mem-noah', 'BK-1009', fixedNow + 7 * 3600_000);
    expect(completeCancelled.ok).toBe(false);
  });

  it('validates offer creation and rejects empty/invalid inputs', () => {
    const state = createSeedData(fixedNow);

    const noSlots = createOffer(
      state,
      'mem-aarav',
      {
        title: 'Rust Ownership Deep Dive',
        category: 'Programming',
        level: 'Intermediate',
        durationMinutes: 60,
        creditCost: 3,
        description: 'Understand lifetimes and borrowing clearly.',
        slotStartTimes: [],
      },
      fixedNow
    );
    expect(noSlots.ok).toBe(false);
    expect(noSlots.errors?.slots).toBeTruthy();

    const validOffer = createOffer(
      state,
      'mem-aarav',
      {
        title: 'Rust Ownership Deep Dive',
        category: 'Programming',
        level: 'Intermediate',
        durationMinutes: 60,
        creditCost: 3,
        description: 'Understand lifetimes and borrowing clearly.',
        slotStartTimes: [new Date(fixedNow + 3 * 3600_000).toISOString()],
      },
      fixedNow
    );
    expect(validOffer.ok).toBe(true);
    expect(validOffer.state.offers.length).toBe(state.offers.length + 1);
  });

  it('allows rating a completed session once and updates offer average rating', () => {
    const state = createSeedData(fixedNow);

    // Incomplete session cannot be rated
    const rateIncomplete = submitRating(state, 'mem-sofia', 'BK-1008', 5, 'Too early', fixedNow);
    expect(rateIncomplete.ok).toBe(false);

    // Out-of-range stars rejected
    const badStars = submitRating(state, 'mem-sofia', 'BK-1006', 6, 'Invalid', fixedNow);
    expect(badStars.ok).toBe(false);

    // Sofia rates BK-1006 (OFF-10, currently unrated)
    expect(calculateOfferRating(state, 'OFF-10')).toEqual({ average: null, count: 0 });
    const rated = submitRating(state, 'mem-sofia', 'BK-1006', 4, 'Awesome DuckDB examples!', fixedNow);
    expect(rated.ok).toBe(true);
    expect(calculateOfferRating(rated.state, 'OFF-10')).toEqual({ average: 4, count: 1 });

    // Second rating on same session blocked
    const dupRate = submitRating(rated.state, 'mem-sofia', 'BK-1006', 5, 'Again', fixedNow);
    expect(dupRate.ok).toBe(false);
  });

  it('computes recommendations, leaderboard, and CSV ledger export accurately', () => {
    const state = createSeedData(fixedNow);
    const recs = getRecommendedOffers(state, 'mem-aarav', fixedNow);
    expect(recs.basedOnCategories).toContain('Design');
    expect(recs.offers.length).toBeGreaterThan(0);

    const leaderboard = getTopMentorsLeaderboard(state);
    expect(leaderboard.length).toBe(6);
    expect(leaderboard[0].completedSessions).toBeGreaterThanOrEqual(1);

    const csv = exportLedgerToCsv('Aarav Kulkarni', getMemberWalletSummary(state, 'mem-aarav').transactions);
    expect(csv).toContain('Transaction ID,Member,Date,Type,Amount (Credits)');
    expect(csv).toContain('BK-1001');
  });
});
