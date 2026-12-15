import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Coins,
  Lock,
  ShieldCheck,
  Star,
  UserCheck,
  X,
} from 'lucide-react';
import { useSkillSwap } from '../../context/SkillSwapContext';
import {
  calculateOfferRating,
  getActiveLearnerBookings,
  getOpenSlotsCount,
  validateBooking,
} from '../../services/skillSwapService';
import type { Booking, SkillOffer } from '../../types/skillswap';
import { formatRelativeTimeDelta, formatSessionDate, formatSessionTime } from '../../utils/formatters';
import { CategoryBadge } from '../ui/CategoryBadge';
import { MemberAvatar } from '../ui/MemberAvatar';

interface BookingModalProps {
  offer: SkillOffer | null;
  onClose: () => void;
}

export const BookingModal: React.FC<BookingModalProps> = ({ offer, onClose }) => {
  const { state, currentMember, currentBalance, nowMs, bookSession } = useSkillSwap();
  const navigate = useNavigate();

  const [selectedSlotId, setSelectedSlotId] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);

  const liveOffer = useMemo(() => {
    if (!offer) return null;
    return state.offers.find((o) => o.id === offer.id) ?? offer;
  }, [offer, state.offers]);

  useEffect(() => {
    if (!liveOffer) {
      setSelectedSlotId('');
      setErrorMessage(null);
      setConfirmedBooking(null);
      return;
    }
    const firstOpen = liveOffer.slots.find(
      (s) => s.bookedByBookingId === null && new Date(s.startTime).getTime() > nowMs
    );
    setSelectedSlotId(firstOpen?.id ?? liveOffer.slots[0]?.id ?? '');
    setErrorMessage(null);
    setConfirmedBooking(null);
  }, [liveOffer?.id]);

  useEffect(() => {
    setErrorMessage(null);
  }, [currentMember.id, selectedSlotId]);

  if (!liveOffer) return null;

  const mentor = state.members.find((m) => m.id === liveOffer.mentorId);
  const rating = calculateOfferRating(state, liveOffer.id);
  const offerReviews = state.ratings.filter((r) => r.offerId === liveOffer.id);
  const openCount = getOpenSlotsCount(liveOffer, nowMs);
  const activeLearnerCount = getActiveLearnerBookings(state, currentMember.id).length;
  const isSelfOffer = liveOffer.mentorId === currentMember.id;

  const liveValidation = selectedSlotId
    ? validateBooking(state, currentMember.id, liveOffer.id, selectedSlotId, nowMs)
    : { valid: false, reason: 'Please select a time slot.' };

  const handleConfirmBooking = () => {
    if (!selectedSlotId) {
      setErrorMessage('Please select a time slot first.');
      return;
    }
    const result = bookSession(liveOffer.id, selectedSlotId);
    if (!result.ok) {
      setErrorMessage(result.error ?? 'Unable to complete booking.');
      return;
    }
    if (result.booking) {
      setConfirmedBooking(result.booking);
      setErrorMessage(null);
    }
  };

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5"
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-modal-title"
      >
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/45 backdrop-blur-xs"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 14 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 14 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#e6e3dc] bg-white p-5 shadow-2xl sm:p-7 dark:border-zinc-800 dark:bg-[#141418]"
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <CategoryBadge category={liveOffer.category} />
                <span className="rounded-full border border-[#e6e3dc] bg-[#f6f5f2] px-2.5 py-0.5 text-xs font-medium text-[#575b66] dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                  {liveOffer.level}
                </span>
                {openCount === 0 && (
                  <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-[#881337] dark:bg-rose-950/60 dark:text-rose-300">
                    Fully Booked
                  </span>
                )}
              </div>
              <h2
                id="booking-modal-title"
                className="font-display text-xl font-bold tracking-tight text-[#141519] sm:text-2xl dark:text-white"
              >
                {liveOffer.title}
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close booking modal"
              className="rounded-xl p-2 text-[#575b66] transition hover:bg-[#f6f5f2] dark:hover:bg-zinc-800"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {confirmedBooking ? (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-6 rounded-2xl border border-[#e6e3dc] bg-[#f6f5f2] p-6 text-center dark:border-zinc-800 dark:bg-zinc-900"
            >
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#141519] text-white dark:bg-white dark:text-[#141519]">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <p className="mt-4 text-xs font-semibold tracking-wider text-[#881337] uppercase dark:text-rose-400">
                Session Confirmed
              </p>
              <h3 className="mt-1 font-display text-2xl font-extrabold text-[#141519] dark:text-white">
                Booking ID:{' '}
                <span className="font-mono-code text-[#881337] dark:text-rose-400">
                  {confirmedBooking.id}
                </span>
              </h3>
              <p className="mt-2 text-sm text-[#575b66] dark:text-zinc-300">
                {formatSessionDate(confirmedBooking.startTime)} at{' '}
                {formatSessionTime(confirmedBooking.startTime)} ({confirmedBooking.durationMinutes}m)
                with {mentor?.name}.
              </p>

              <div className="mt-5 grid grid-cols-2 gap-3 text-left sm:grid-cols-3">
                <div className="rounded-xl border border-[#e6e3dc] bg-white p-3 dark:border-zinc-800 dark:bg-zinc-950">
                  <p className="text-[11px] text-[#575b66]">Deducted</p>
                  <p className="mt-0.5 font-mono-code text-base font-bold text-[#141519] dark:text-white">
                    -{confirmedBooking.credits} cr
                  </p>
                </div>
                <div className="rounded-xl border border-[#e6e3dc] bg-white p-3 dark:border-zinc-800 dark:bg-zinc-950">
                  <p className="text-[11px] text-[#575b66]">New Balance</p>
                  <p className="mt-0.5 font-mono-code text-base font-bold text-[#881337] dark:text-rose-400">
                    {currentBalance} cr
                  </p>
                </div>
                <div className="col-span-2 rounded-xl border border-[#e6e3dc] bg-white p-3 sm:col-span-1 dark:border-zinc-800 dark:bg-zinc-950">
                  <p className="text-[11px] text-[#575b66]">Mentor Payout</p>
                  <p className="mt-0.5 text-xs font-semibold text-[#141519] dark:text-zinc-200">
                    On completion
                  </p>
                </div>
              </div>

              <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    navigate('/sessions');
                  }}
                  className="inline-flex items-center justify-center rounded-full bg-[#141519] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#881337] dark:bg-white dark:text-[#141519]"
                >
                  Open My Sessions
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex items-center justify-center rounded-full border border-[#e6e3dc] bg-white px-5 py-2.5 text-xs font-semibold text-[#141519] transition hover:bg-[#f6f5f2] dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                >
                  Done
                </button>
              </div>
            </motion.div>
          ) : (
            <div className="mt-4 space-y-5">
              <p className="text-sm text-[#575b66] dark:text-zinc-300">{liveOffer.description}</p>

              {/* Mentor Card */}
              {mentor && (
                <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#e6e3dc] bg-[#f6f5f2]/75 p-4 sm:flex-row sm:items-center dark:border-zinc-800 dark:bg-zinc-900">
                  <div className="flex items-center gap-3">
                    <MemberAvatar member={mentor} size="md" />
                    <div>
                      <p className="text-sm font-bold text-[#141519] dark:text-white">
                        {mentor.name}
                        {isSelfOffer && (
                          <span className="ml-2 text-xs font-semibold text-[#881337] dark:text-rose-400">
                            (Your Offer)
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-[#575b66] dark:text-zinc-400">{mentor.roleTitle}</p>
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {mentor.skillsToTeach.slice(0, 3).map((skill) => (
                          <span
                            key={skill}
                            className="rounded-full bg-white px-2 py-0.5 text-[10px] font-medium text-[#2b547e] ring-1 ring-[#d9e2ec] dark:bg-zinc-800 dark:text-sky-300 dark:ring-zinc-700"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-xs">
                    <div className="flex items-center gap-1 font-semibold text-[#141519] dark:text-zinc-200">
                      <Star className="h-4 w-4 fill-[#881337] text-[#881337] dark:fill-rose-400 dark:text-rose-400" />
                      {rating.average !== null ? `${rating.average} (${rating.count})` : 'New'}
                    </div>
                    <div className="flex items-center gap-1 font-medium text-[#575b66] dark:text-zinc-300">
                      <Clock className="h-4 w-4 opacity-70" />
                      {liveOffer.durationMinutes}m
                    </div>
                    <div className="flex items-center gap-1 font-mono-code font-bold text-[#881337] dark:text-rose-400">
                      <Coins className="h-4 w-4" />
                      {liveOffer.creditCost} cr
                    </div>
                  </div>
                </div>
              )}

              {/* Wallet & Rules Strip */}
              <div className="grid grid-cols-3 gap-3 rounded-2xl border border-[#e6e3dc] bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
                <div>
                  <p className="text-[11px] font-medium text-[#575b66] uppercase">Balance</p>
                  <p className="mt-0.5 font-mono-code text-base font-bold text-[#141519] dark:text-white">
                    {currentBalance} cr
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-[#575b66] uppercase">Cost</p>
                  <p className="mt-0.5 font-mono-code text-base font-bold text-[#881337] dark:text-rose-400">
                    {liveOffer.creditCost} cr
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-[#575b66] uppercase">Active</p>
                  <p className="mt-0.5 font-mono-code text-base font-bold text-[#141519] dark:text-white">
                    {activeLearnerCount} / 3
                  </p>
                </div>
              </div>

              {/* Slot Selection */}
              <div>
                <div className="mb-2.5 flex items-center justify-between">
                  <label className="text-xs font-semibold text-[#141519] dark:text-white">
                    Select Time Slot ({openCount} open)
                  </label>
                  <span className="text-[11px] text-[#575b66] dark:text-zinc-400">
                    1 learner per slot
                  </span>
                </div>

                {liveOffer.slots.length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-[#e6e3dc] p-4 text-center text-sm text-[#575b66] dark:border-zinc-700">
                    No time slots configured.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {liveOffer.slots.map((slot) => {
                      const isOccupied = slot.bookedByBookingId !== null;
                      const isPast = new Date(slot.startTime).getTime() <= nowMs;
                      const isSelected = selectedSlotId === slot.id;

                      return (
                        <button
                          key={slot.id}
                          type="button"
                          onClick={() => setSelectedSlotId(slot.id)}
                          className={`flex items-center justify-between rounded-2xl border p-3.5 text-left transition ${
                            isSelected
                              ? 'border-[#881337] bg-rose-50/60 ring-1 ring-[#881337]/30 dark:border-rose-400 dark:bg-rose-950/30'
                              : isOccupied || isPast
                                ? 'border-[#e6e3dc] bg-[#f6f5f2] opacity-70 dark:border-zinc-800 dark:bg-zinc-900/60'
                                : 'border-[#e6e3dc] bg-white hover:border-[#cfc9be] dark:border-zinc-800 dark:bg-zinc-900'
                          }`}
                        >
                          <div>
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#141519] dark:text-white">
                              <Calendar className="h-3.5 w-3.5 text-[#881337] dark:text-rose-400" />
                              {formatSessionDate(slot.startTime)}
                            </div>
                            <p className="mt-1 text-xs text-[#575b66] dark:text-zinc-300">
                              {formatSessionTime(slot.startTime)} – {formatSessionTime(slot.endTime)}
                            </p>
                            <p className="mt-0.5 text-[11px] text-[#575b66]/80 dark:text-zinc-500">
                              {formatRelativeTimeDelta(slot.startTime, nowMs)}
                            </p>
                          </div>

                          <div className="shrink-0">
                            {isOccupied ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-[#881337] dark:bg-rose-950/60 dark:text-rose-300">
                                <Lock className="h-3 w-3" />
                                Taken
                              </span>
                            ) : isPast ? (
                              <span className="inline-flex items-center rounded-full bg-[#e6e3dc] px-2.5 py-1 text-[11px] font-semibold text-[#575b66] dark:bg-zinc-800 dark:text-zinc-400">
                                Past
                              </span>
                            ) : (
                              <span
                                className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                                  isSelected
                                    ? 'bg-[#881337] text-white'
                                    : 'bg-[#f6f5f2] text-[#141519] dark:bg-zinc-800 dark:text-zinc-200'
                                }`}
                              >
                                {isSelected ? 'Selected' : 'Open'}
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {offerReviews.length > 0 && (
                <div className="rounded-2xl border border-[#e6e3dc] bg-[#f6f5f2]/60 p-4 dark:border-zinc-800 dark:bg-zinc-900/50">
                  <p className="text-[11px] font-semibold tracking-wide text-[#575b66] uppercase dark:text-zinc-400">
                    Recent Reviews ({offerReviews.length})
                  </p>
                  <div className="mt-2 space-y-2">
                    {offerReviews.slice(0, 2).map((rev) => {
                      const reviewer = state.members.find((m) => m.id === rev.learnerId);
                      return (
                        <div key={rev.id} className="text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-[#141519] dark:text-zinc-200">
                              {reviewer?.name ?? 'Peer Learner'}
                            </span>
                            <span className="inline-flex items-center gap-0.5 font-semibold text-[#881337] dark:text-rose-400">
                              <Star className="h-3 w-3 fill-current" />
                              {rev.stars}.0
                            </span>
                          </div>
                          {rev.review && (
                            <p className="mt-0.5 text-[#575b66] dark:text-zinc-400">
                              &ldquo;{rev.review}&rdquo;
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {(errorMessage || !liveValidation.valid) && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50/80 p-3.5 text-sm text-[#881337] dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-200"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <div>
                    <p className="text-xs font-bold">
                      {errorMessage ? 'Booking Blocked' : 'Rule Notice'}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed">
                      {errorMessage ?? liveValidation.reason}
                    </p>
                  </div>
                </div>
              )}

              <div className="flex flex-col-reverse items-stretch justify-between gap-3 border-t border-[#ece9e2] pt-4 sm:flex-row sm:items-center dark:border-zinc-800">
                <div className="flex items-center gap-1.5 text-xs text-[#575b66] dark:text-zinc-400">
                  <ShieldCheck className="h-4 w-4 text-[#881337] dark:text-rose-400" />
                  <span>100% refund 2h+ early</span>
                </div>

                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex-1 rounded-full border border-[#e6e3dc] px-4 py-2 text-xs font-semibold text-[#141519] transition hover:bg-[#f6f5f2] sm:flex-none dark:border-zinc-700 dark:text-zinc-200"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={openCount === 0}
                    onClick={handleConfirmBooking}
                    className={`inline-flex flex-1 items-center justify-center gap-2 rounded-full px-5 py-2 text-xs font-semibold text-white transition sm:flex-none ${
                      openCount === 0
                        ? 'cursor-not-allowed bg-[#e6e3dc] text-[#575b66] dark:bg-zinc-800 dark:text-zinc-500'
                        : !liveValidation.valid
                          ? 'bg-[#575b66] hover:bg-[#141519]'
                          : 'bg-[#141519] hover:bg-[#881337] dark:bg-white dark:text-[#141519] dark:hover:bg-rose-100'
                    }`}
                  >
                    <UserCheck className="h-4 w-4" />
                    {openCount === 0
                      ? 'Fully Booked'
                      : `Confirm (${liveOffer.creditCost} cr)`}
                  </button>
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
