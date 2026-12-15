import {
  FULL_REFUND_WINDOW_HOURS,
  MAX_ACTIVE_BOOKINGS,
  MAX_CREDIT_COST,
  MIN_CREDIT_COST,
} from '../config/appConfig';
import type {
  ActionResult,
  Booking,
  BookingValidationResult,
  CreditCost,
  LedgerTransaction,
  Member,
  NewOfferInput,
  SessionDuration,
  SessionRating,
  SkillCategory,
  SkillLevel,
  SkillOffer,
  SkillSwapState,
  TimeSlot,
  TransactionType,
  WalletSummary,
} from '../types/skillswap';

export const SKILL_CATEGORIES: readonly SkillCategory[] = [
  'Programming',
  'Design',
  'Languages',
  'Music',
  'Academics',
  'Productivity',
] as const;

export const SKILL_LEVELS: readonly SkillLevel[] = [
  'Beginner',
  'Intermediate',
  'Advanced',
] as const;

export const SESSION_DURATIONS: readonly SessionDuration[] = [30, 60] as const;

/**
 * Centralized wallet transaction recorder.
 * Never mutate member balances directly; balances always derive from initialCredits + sum(transactions).
 */
export function recordWalletTransaction(
  transactions: LedgerTransaction[],
  params: {
    memberId: string;
    type: TransactionType;
    amount: number;
    bookingId: string;
    sessionTitle: string;
    description: string;
    createdAt?: string;
  }
): LedgerTransaction[] {
  const tx: LedgerTransaction = {
    id: `TX-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
    memberId: params.memberId,
    type: params.type,
    amount: params.amount,
    bookingId: params.bookingId,
    sessionTitle: params.sessionTitle,
    description: params.description,
    createdAt: params.createdAt ?? new Date().toISOString(),
  };
  return [tx, ...transactions];
}

/**
 * Computes the current credit balance for a member strictly from initialCredits + sum(ledger).
 */
export function getMemberBalance(state: SkillSwapState, memberId: string): number {
  const member = state.members.find((m) => m.id === memberId);
  if (!member) return 0;
  const ledgerSum = state.transactions
    .filter((tx) => tx.memberId === memberId)
    .reduce((acc, tx) => acc + tx.amount, 0);
  return member.initialCredits + ledgerSum;
}

/**
 * Returns full wallet statistics and sorted transaction ledger for a member.
 */
export function getMemberWalletSummary(state: SkillSwapState, memberId: string): WalletSummary {
  const member = state.members.find((m) => m.id === memberId);
  const initialCredits = member?.initialCredits ?? 10;
  const memberTxs = state.transactions
    .filter((tx) => tx.memberId === memberId)
    .slice()
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  let totalEarned = 0;
  let totalSpent = 0;
  let totalRefunded = 0;
  let ledgerSum = 0;

  for (const tx of memberTxs) {
    ledgerSum += tx.amount;
    if (tx.type === 'Earning') totalEarned += tx.amount;
    if (tx.type === 'Booking') totalSpent += Math.abs(tx.amount);
    if (tx.type === 'Refund') totalRefunded += tx.amount;
  }

  const balance = initialCredits + ledgerSum;

  return {
    initialCredits,
    balance,
    totalEarned,
    totalSpent,
    totalRefunded,
    netSpent: Math.max(0, totalSpent - totalRefunded),
    transactions: memberTxs,
    reconciles: balance === initialCredits + ledgerSum,
  };
}

/**
 * Returns all active ('Booked') learner bookings for a member.
 */
export function getActiveLearnerBookings(state: SkillSwapState, memberId: string): Booking[] {
  return state.bookings.filter((b) => b.learnerId === memberId && b.status === 'Booked');
}

/**
 * Checks whether two half-open time intervals [startA, endA) and [startB, endB) overlap.
 */
export function timeIntervalsOverlap(
  startAIso: string,
  endAIso: string,
  startBIso: string,
  endBIso: string
): boolean {
  const startA = new Date(startAIso).getTime();
  const endA = new Date(endAIso).getTime();
  const startB = new Date(startBIso).getTime();
  const endB = new Date(endBIso).getTime();
  return startA < endB && startB < endA;
}

/**
 * Detects if a member has any active ('Booked') session overlapping the candidate window.
 */
export function findOverlappingBooking(
  state: SkillSwapState,
  memberId: string,
  startTimeIso: string,
  endTimeIso: string
): Booking | undefined {
  return state.bookings.find(
    (b) =>
      b.status === 'Booked' &&
      (b.learnerId === memberId || b.mentorId === memberId) &&
      timeIntervalsOverlap(b.startTime, b.endTime, startTimeIso, endTimeIso)
  );
}

/**
 * Counts currently open and future slots for an offer.
 */
export function getOpenSlotsCount(offer: SkillOffer, nowMs: number = Date.now()): number {
  return offer.slots.filter(
    (slot) => slot.bookedByBookingId === null && new Date(slot.startTime).getTime() > nowMs
  ).length;
}

/**
 * Validates every booking rule before allowing a learner to book a slot.
 */
export function validateBooking(
  state: SkillSwapState,
  learnerId: string,
  offerId: string,
  slotId: string,
  nowMs: number = Date.now()
): BookingValidationResult {
  const learner = state.members.find((m) => m.id === learnerId);
  const offer = state.offers.find((o) => o.id === offerId);
  const slot = offer?.slots.find((s) => s.id === slotId);

  if (!learner || !offer || !slot) {
    return {
      valid: false,
      code: 'NOT_FOUND',
      reason: 'The selected skill offer, member, or time slot could not be found.',
    };
  }

  // 1. Self-booking check
  if (offer.mentorId === learnerId) {
    return {
      valid: false,
      code: 'SELF_BOOKING',
      reason: 'You cannot book your own skill offer. Switch to another demo member to book this session.',
    };
  }

  // 2. Slot occupancy check
  if (slot.bookedByBookingId !== null) {
    return {
      valid: false,
      code: 'SLOT_OCCUPIED',
      reason: 'This time slot has already been booked by another learner.',
    };
  }

  // 3. Future slot check
  const slotStartMs = new Date(slot.startTime).getTime();
  if (Number.isNaN(slotStartMs) || slotStartMs <= nowMs) {
    return {
      valid: false,
      code: 'PAST_SLOT',
      reason: 'This time slot is in the past and is no longer available for booking.',
    };
  }

  // 4. Sufficient credits check
  const balance = getMemberBalance(state, learnerId);
  if (balance < offer.creditCost) {
    return {
      valid: false,
      code: 'INSUFFICIENT_CREDITS',
      reason: `Not enough credits. "${offer.title}" costs ${offer.creditCost} credit${offer.creditCost === 1 ? '' : 's'}, but your wallet balance is ${balance}.`,
    };
  }

  // 5. Active booking limit check (< 3)
  const activeBookings = getActiveLearnerBookings(state, learnerId);
  if (activeBookings.length >= MAX_ACTIVE_BOOKINGS) {
    return {
      valid: false,
      code: 'BOOKING_LIMIT_REACHED',
      reason: `Booking limit reached: you already have ${MAX_ACTIVE_BOOKINGS} active bookings. Complete or cancel an existing session first.`,
    };
  }

  // 6. Overlapping session check
  const overlapping = findOverlappingBooking(state, learnerId, slot.startTime, slot.endTime);
  if (overlapping) {
    return {
      valid: false,
      code: 'TIME_OVERLAP',
      reason: `Time conflict: this slot overlaps with your active session "${overlapping.skillTitle}" (${overlapping.id}).`,
    };
  }

  return { valid: true };
}

/**
 * Updates slot availability immutably across offers.
 */
export function updateSlotAvailability(
  offers: SkillOffer[],
  offerId: string,
  slotId: string,
  bookedByBookingId: string | null
): SkillOffer[] {
  return offers.map((offer) => {
    if (offer.id !== offerId) return offer;
    return {
      ...offer,
      slots: offer.slots.map((slot) =>
        slot.id === slotId ? { ...slot, bookedByBookingId } : slot
      ),
    };
  });
}

/**
 * Creates a booking if all validations pass, deducting credits and locking the slot atomically.
 */
export function createBooking(
  state: SkillSwapState,
  learnerId: string,
  offerId: string,
  slotId: string,
  nowMs: number = Date.now()
): ActionResult & { booking?: Booking } {
  const validation = validateBooking(state, learnerId, offerId, slotId, nowMs);
  if (!validation.valid) {
    return {
      ok: false,
      state,
      error: validation.reason,
      code: validation.code,
    };
  }

  const offer = state.offers.find((o) => o.id === offerId)!;
  const slot = offer.slots.find((s) => s.id === slotId)!;
  const mentor = state.members.find((m) => m.id === offer.mentorId);

  const bookingId = `BK-${state.nextBookingSeq}`;
  const createdAt = new Date(nowMs).toISOString();

  const newBooking: Booking = {
    id: bookingId,
    offerId: offer.id,
    slotId: slot.id,
    learnerId,
    mentorId: offer.mentorId,
    skillTitle: offer.title,
    category: offer.category,
    startTime: slot.startTime,
    endTime: slot.endTime,
    durationMinutes: offer.durationMinutes,
    credits: offer.creditCost,
    status: 'Booked',
    createdAt,
  };

  const nextOffers = updateSlotAvailability(state.offers, offer.id, slot.id, bookingId);
  const nextTransactions = recordWalletTransaction(state.transactions, {
    memberId: learnerId,
    type: 'Booking',
    amount: -offer.creditCost,
    bookingId,
    sessionTitle: offer.title,
    description: `Booked ${offer.durationMinutes}m session with ${mentor?.name ?? 'Mentor'}`,
    createdAt,
  });

  const nextState: SkillSwapState = {
    ...state,
    nextBookingSeq: state.nextBookingSeq + 1,
    offers: nextOffers,
    bookings: [newBooking, ...state.bookings],
    transactions: nextTransactions,
  };

  return {
    ok: true,
    state: nextState,
    booking: newBooking,
  };
}

/**
 * Calculates cancellation refund using the 2-hour rule:
 * - >= 2 hours before start: 100% refund
 * - < 2 hours before start: 50% refund rounded down to nearest integer
 */
export function calculateRefund(
  credits: number,
  startTimeIso: string,
  nowMs: number = Date.now()
): { refundAmount: number; isFullRefund: boolean; hoursUntilStart: number } {
  const startMs = new Date(startTimeIso).getTime();
  const msUntilStart = startMs - nowMs;
  const hoursUntilStart = msUntilStart / (1000 * 60 * 60);
  const isFullRefund = hoursUntilStart >= FULL_REFUND_WINDOW_HOURS;
  const refundAmount = isFullRefund ? credits : Math.floor(credits * 0.5);

  return { refundAmount, isFullRefund, hoursUntilStart };
}

/**
 * Cancels a Booked session, releases the slot, and records the refund in the ledger.
 */
export function cancelBooking(
  state: SkillSwapState,
  actorMemberId: string,
  bookingId: string,
  nowMs: number = Date.now()
): ActionResult & { refundAmount?: number; isFullRefund?: boolean } {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, state, error: 'Booking not found.' };
  }

  if (booking.learnerId !== actorMemberId) {
    return { ok: false, state, error: 'Only the learner who booked this session can cancel it.' };
  }

  if (booking.status === 'Completed') {
    return { ok: false, state, error: 'Completed sessions cannot be cancelled.' };
  }

  if (booking.status === 'Cancelled') {
    return { ok: false, state, error: 'This session has already been cancelled.' };
  }

  const { refundAmount, isFullRefund } = calculateRefund(booking.credits, booking.startTime, nowMs);
  const cancelledAt = new Date(nowMs).toISOString();

  const nextBookings = state.bookings.map((b) =>
    b.id === bookingId
      ? {
          ...b,
          status: 'Cancelled' as const,
          cancelledAt,
          refundAmount,
        }
      : b
  );

  const nextOffers = updateSlotAvailability(state.offers, booking.offerId, booking.slotId, null);

  const ruleLabel = isFullRefund
    ? '100% refund (cancelled >= 2h before start)'
    : '50% refund rounded down (cancelled < 2h before start)';

  const nextTransactions = recordWalletTransaction(state.transactions, {
    memberId: booking.learnerId,
    type: 'Refund',
    amount: refundAmount,
    bookingId: booking.id,
    sessionTitle: booking.skillTitle,
    description: `Cancellation refund: ${ruleLabel}`,
    createdAt: cancelledAt,
  });

  return {
    ok: true,
    state: {
      ...state,
      offers: nextOffers,
      bookings: nextBookings,
      transactions: nextTransactions,
    },
    refundAmount,
    isFullRefund,
  };
}

/**
 * Marks a Booked session as Completed by its mentor after its scheduled start time,
 * transferring earned credits to the mentor's wallet via ledger transaction.
 */
export function completeSession(
  state: SkillSwapState,
  mentorId: string,
  bookingId: string,
  nowMs: number = Date.now()
): ActionResult {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, state, error: 'Booking not found.' };
  }

  if (booking.mentorId !== mentorId) {
    return { ok: false, state, error: 'Only the assigned mentor can complete this session.' };
  }

  if (booking.status === 'Cancelled') {
    return { ok: false, state, error: 'Cancelled sessions cannot be marked Completed.' };
  }

  if (booking.status === 'Completed') {
    return {
      ok: false,
      state,
      error: 'This session has already been completed and credits were awarded.',
    };
  }

  const startMs = new Date(booking.startTime).getTime();
  if (nowMs < startMs) {
    return {
      ok: false,
      state,
      error: 'You can only mark a session Completed at or after its scheduled start time.',
    };
  }

  const completedAt = new Date(nowMs).toISOString();
  const learner = state.members.find((m) => m.id === booking.learnerId);

  const nextBookings = state.bookings.map((b) =>
    b.id === bookingId ? { ...b, status: 'Completed' as const, completedAt } : b
  );

  const nextTransactions = recordWalletTransaction(state.transactions, {
    memberId: mentorId,
    type: 'Earning',
    amount: booking.credits,
    bookingId: booking.id,
    sessionTitle: booking.skillTitle,
    description: `Completed ${booking.durationMinutes}m session with ${learner?.name ?? 'Learner'}`,
    createdAt: completedAt,
  });

  return {
    ok: true,
    state: {
      ...state,
      bookings: nextBookings,
      transactions: nextTransactions,
    },
  };
}

/**
 * Validates fields for creating a new mentor skill offer.
 */
export function validateNewOffer(
  input: NewOfferInput,
  nowMs: number = Date.now()
): { valid: boolean; errors: Record<string, string>; normalizedStartTimes: string[] } {
  const errors: Record<string, string> = {};
  const title = input.title.trim();
  const description = input.description.trim();

  if (!title) {
    errors.title = 'Skill title is required.';
  } else if (title.length < 3) {
    errors.title = 'Skill title must be at least 3 characters.';
  }

  if (!SKILL_CATEGORIES.includes(input.category as SkillCategory)) {
    errors.category = 'Please choose a valid category.';
  }

  if (!SKILL_LEVELS.includes(input.level as SkillLevel)) {
    errors.level = 'Please choose Beginner, Intermediate, or Advanced.';
  }

  if (!SESSION_DURATIONS.includes(input.durationMinutes as SessionDuration)) {
    errors.durationMinutes = 'Duration must be 30 or 60 minutes.';
  }

  if (
    !Number.isInteger(input.creditCost) ||
    input.creditCost < MIN_CREDIT_COST ||
    input.creditCost > MAX_CREDIT_COST
  ) {
    errors.creditCost = `Credit cost must be a whole number between ${MIN_CREDIT_COST} and ${MAX_CREDIT_COST}.`;
  }

  if (!description) {
    errors.description = 'Description is required.';
  } else if (description.length < 10) {
    errors.description = 'Description must be at least 10 characters.';
  }

  const cleanedTimes = input.slotStartTimes.map((s) => s.trim()).filter(Boolean);
  const normalizedStartTimes: string[] = [];

  if (cleanedTimes.length === 0) {
    errors.slots = 'Add at least one available future time slot.';
  } else {
    const seenStarts = new Set<number>();
    const parsedIntervals: Array<{ start: number; end: number }> = [];
    const durationMs =
      (SESSION_DURATIONS.includes(input.durationMinutes as SessionDuration)
        ? input.durationMinutes
        : 60) *
      60 *
      1000;

    for (let i = 0; i < cleanedTimes.length; i += 1) {
      const ts = new Date(cleanedTimes[i]).getTime();
      if (Number.isNaN(ts)) {
        errors.slots = `Time slot #${i + 1} is not a valid date/time.`;
        break;
      }
      if (ts <= nowMs) {
        errors.slots = `Time slot #${i + 1} must be in the future.`;
        break;
      }
      if (seenStarts.has(ts)) {
        errors.slots = 'Duplicate time slots are not allowed.';
        break;
      }
      const end = ts + durationMs;
      const overlapsWithinOffer = parsedIntervals.some(
        (existing) => ts < existing.end && existing.start < end
      );
      if (overlapsWithinOffer) {
        errors.slots = 'Time slots within the same offer cannot overlap each other.';
        break;
      }
      seenStarts.add(ts);
      parsedIntervals.push({ start: ts, end });
      normalizedStartTimes.push(new Date(ts).toISOString());
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    normalizedStartTimes,
  };
}

/**
 * Creates a new skill offer for a mentor with validated slots.
 */
export function createOffer(
  state: SkillSwapState,
  mentorId: string,
  input: NewOfferInput,
  nowMs: number = Date.now()
): ActionResult & { errors?: Record<string, string>; offer?: SkillOffer } {
  const mentor = state.members.find((m) => m.id === mentorId);
  if (!mentor) {
    return { ok: false, state, error: 'Selected mentor could not be found.' };
  }

  const validation = validateNewOffer(input, nowMs);
  if (!validation.valid) {
    const firstError = Object.values(validation.errors)[0] ?? 'Invalid offer details.';
    return {
      ok: false,
      state,
      error: firstError,
      errors: validation.errors,
    };
  }

  const offerId = `OFF-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
  const durationMinutes = input.durationMinutes as SessionDuration;
  const durationMs = durationMinutes * 60 * 1000;

  const slots: TimeSlot[] = validation.normalizedStartTimes
    .slice()
    .sort((a, b) => new Date(a).getTime() - new Date(b).getTime())
    .map((startIso, idx) => ({
      id: `${offerId}-S${idx + 1}`,
      offerId,
      startTime: startIso,
      endTime: new Date(new Date(startIso).getTime() + durationMs).toISOString(),
      bookedByBookingId: null,
    }));

  const newOffer: SkillOffer = {
    id: offerId,
    mentorId,
    title: input.title.trim(),
    category: input.category as SkillCategory,
    level: input.level as SkillLevel,
    durationMinutes,
    creditCost: input.creditCost as CreditCost,
    description: input.description.trim(),
    slots,
    createdAt: new Date(nowMs).toISOString(),
  };

  return {
    ok: true,
    state: {
      ...state,
      offers: [newOffer, ...state.offers],
    },
    offer: newOffer,
  };
}

/**
 * Submits a 1-5 star rating for a completed session. Each completed session can be rated once.
 */
export function submitRating(
  state: SkillSwapState,
  learnerId: string,
  bookingId: string,
  stars: number,
  review: string = '',
  nowMs: number = Date.now()
): ActionResult & { rating?: SessionRating } {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, state, error: 'Booking not found.' };
  }

  if (booking.learnerId !== learnerId) {
    return { ok: false, state, error: 'Only the learner who attended can rate this session.' };
  }

  if (booking.status !== 'Completed') {
    return { ok: false, state, error: 'Only completed sessions can be rated.' };
  }

  const alreadyRated = state.ratings.some((r) => r.bookingId === bookingId);
  if (alreadyRated) {
    return { ok: false, state, error: 'You have already rated this completed session.' };
  }

  if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
    return { ok: false, state, error: 'Rating must be an integer between 1 and 5 stars.' };
  }

  const rating: SessionRating = {
    id: `RAT-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`,
    bookingId: booking.id,
    offerId: booking.offerId,
    learnerId,
    mentorId: booking.mentorId,
    stars: stars as 1 | 2 | 3 | 4 | 5,
    review: review.trim(),
    createdAt: new Date(nowMs).toISOString(),
  };

  return {
    ok: true,
    state: {
      ...state,
      ratings: [rating, ...state.ratings],
    },
    rating,
  };
}

/**
 * Calculates live average rating and review count for an offer from actual submitted ratings.
 */
export function calculateOfferRating(
  state: SkillSwapState,
  offerId: string
): { average: number | null; count: number } {
  const offerRatings = state.ratings.filter((r) => r.offerId === offerId);
  if (offerRatings.length === 0) {
    return { average: null, count: 0 };
  }
  const sum = offerRatings.reduce((acc, r) => acc + r.stars, 0);
  return {
    average: Number((sum / offerRatings.length).toFixed(1)),
    count: offerRatings.length,
  };
}

/**
 * Calculates live average rating received by a mentor across all their offers.
 */
export function calculateMentorRating(
  state: SkillSwapState,
  mentorId: string
): { average: number | null; count: number } {
  const mentorRatings = state.ratings.filter((r) => r.mentorId === mentorId);
  if (mentorRatings.length === 0) {
    return { average: null, count: 0 };
  }
  const sum = mentorRatings.reduce((acc, r) => acc + r.stars, 0);
  return {
    average: Number((sum / mentorRatings.length).toFixed(1)),
    count: mentorRatings.length,
  };
}

/**
 * Personalized recommendations based on categories a member previously booked.
 */
export function getRecommendedOffers(
  state: SkillSwapState,
  memberId: string,
  nowMs: number = Date.now()
): { offers: SkillOffer[]; basedOnCategories: SkillCategory[] } {
  const memberBookings = state.bookings.filter((b) => b.learnerId === memberId);
  const categoryCounts = new Map<SkillCategory, number>();
  for (const booking of memberBookings) {
    categoryCounts.set(booking.category, (categoryCounts.get(booking.category) ?? 0) + 1);
  }

  const basedOnCategories = Array.from(categoryCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([cat]) => cat);

  if (basedOnCategories.length === 0) {
    return { offers: [], basedOnCategories: [] };
  }

  const bookedOfferIds = new Set(
    memberBookings.filter((b) => b.status !== 'Cancelled').map((b) => b.offerId)
  );

  const recommended = state.offers
    .filter(
      (offer) =>
        offer.mentorId !== memberId &&
        !bookedOfferIds.has(offer.id) &&
        basedOnCategories.includes(offer.category) &&
        getOpenSlotsCount(offer, nowMs) > 0
    )
    .sort((a, b) => {
      const catRankA = basedOnCategories.indexOf(a.category);
      const catRankB = basedOnCategories.indexOf(b.category);
      if (catRankA !== catRankB) return catRankA - catRankB;
      const ratingA = calculateOfferRating(state, a.id).average ?? 0;
      const ratingB = calculateOfferRating(state, b.id).average ?? 0;
      return ratingB - ratingA;
    })
    .slice(0, 3);

  return { offers: recommended, basedOnCategories };
}

export interface MentorLeaderboardEntry {
  member: Member;
  completedSessions: number;
  creditsEarned: number;
  averageRating: number | null;
  ratingCount: number;
}

/**
 * Computes top mentors ranked by completed sessions count from actual bookings.
 */
export function getTopMentorsLeaderboard(state: SkillSwapState): MentorLeaderboardEntry[] {
  return state.members
    .map((member) => {
      const completed = state.bookings.filter(
        (b) => b.mentorId === member.id && b.status === 'Completed'
      );
      const creditsEarned = completed.reduce((acc, b) => acc + b.credits, 0);
      const ratingInfo = calculateMentorRating(state, member.id);
      return {
        member,
        completedSessions: completed.length,
        creditsEarned,
        averageRating: ratingInfo.average,
        ratingCount: ratingInfo.count,
      };
    })
    .sort((a, b) => {
      if (b.completedSessions !== a.completedSessions) {
        return b.completedSessions - a.completedSessions;
      }
      const rA = a.averageRating ?? 0;
      const rB = b.averageRating ?? 0;
      if (rB !== rA) return rB - rA;
      return b.creditsEarned - a.creditsEarned;
    });
}

/**
 * Generates an RFC-4180 compliant CSV string for a member's wallet ledger.
 */
export function exportLedgerToCsv(memberName: string, transactions: LedgerTransaction[]): string {
  const escape = (val: string | number) => {
    const str = String(val);
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const header = ['Transaction ID', 'Member', 'Date', 'Type', 'Amount (Credits)', 'Booking ID', 'Session', 'Description'];
  const rows = transactions.map((tx) => [
    tx.id,
    memberName,
    new Date(tx.createdAt).toISOString(),
    tx.type,
    tx.amount > 0 ? `+${tx.amount}` : String(tx.amount),
    tx.bookingId,
    tx.sessionTitle,
    tx.description,
  ]);

  return [header, ...rows].map((row) => row.map(escape).join(',')).join('\n');
}
