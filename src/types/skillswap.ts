export type SkillCategory =
  | 'Programming'
  | 'Design'
  | 'Languages'
  | 'Music'
  | 'Academics'
  | 'Productivity';

export type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type SessionDuration = 30 | 60;

export type CreditCost = 1 | 2 | 3 | 4 | 5;

export type BookingStatus = 'Booked' | 'Completed' | 'Cancelled';

export type TransactionType = 'Booking' | 'Refund' | 'Earning';

export interface Member {
  id: string;
  name: string;
  initials: string;
  avatarColor: string;
  roleTitle: string;
  bio: string;
  skillsToTeach: string[];
  skillsToLearn: string[];
  initialCredits: number;
}

export interface TimeSlot {
  id: string;
  offerId: string;
  startTime: string; // ISO 8601 string
  endTime: string; // ISO 8601 string
  bookedByBookingId: string | null;
}

export interface SkillOffer {
  id: string;
  mentorId: string;
  title: string;
  category: SkillCategory;
  level: SkillLevel;
  durationMinutes: SessionDuration;
  creditCost: CreditCost;
  description: string;
  slots: TimeSlot[];
  createdAt: string;
}

export interface Booking {
  id: string;
  offerId: string;
  slotId: string;
  learnerId: string;
  mentorId: string;
  skillTitle: string;
  category: SkillCategory;
  startTime: string;
  endTime: string;
  durationMinutes: SessionDuration;
  credits: number;
  status: BookingStatus;
  createdAt: string;
  completedAt?: string;
  cancelledAt?: string;
  refundAmount?: number;
}

export interface LedgerTransaction {
  id: string;
  memberId: string;
  type: TransactionType;
  amount: number; // Negative for Booking, non-negative for Refund/Earning
  bookingId: string;
  sessionTitle: string;
  description: string;
  createdAt: string;
}

export interface SessionRating {
  id: string;
  bookingId: string;
  offerId: string;
  learnerId: string;
  mentorId: string;
  stars: 1 | 2 | 3 | 4 | 5;
  review: string;
  createdAt: string;
}

export interface SkillSwapState {
  version: number;
  currentMemberId: string;
  nextBookingSeq: number;
  members: Member[];
  offers: SkillOffer[];
  bookings: Booking[];
  transactions: LedgerTransaction[];
  ratings: SessionRating[];
}

export type BookingBlockCode =
  | 'NOT_FOUND'
  | 'SELF_BOOKING'
  | 'SLOT_OCCUPIED'
  | 'PAST_SLOT'
  | 'INSUFFICIENT_CREDITS'
  | 'BOOKING_LIMIT_REACHED'
  | 'TIME_OVERLAP';

export interface BookingValidationResult {
  valid: boolean;
  code?: BookingBlockCode;
  reason?: string;
}

export interface ActionResult<T = SkillSwapState> {
  ok: boolean;
  state: T;
  error?: string;
  code?: string;
}

export interface NewOfferInput {
  title: string;
  category: string;
  level: string;
  durationMinutes: number;
  creditCost: number;
  description: string;
  slotStartTimes: string[]; // ISO or datetime-local strings
}

export interface WalletSummary {
  initialCredits: number;
  balance: number;
  totalEarned: number;
  totalSpent: number;
  totalRefunded: number;
  netSpent: number;
  transactions: LedgerTransaction[];
  reconciles: boolean;
}
