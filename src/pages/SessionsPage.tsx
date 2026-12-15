import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  CalendarDays,
  CheckCircle2,
  Clock,
  Coins,
  Compass,
  List,
  MessageSquareQuote,
  Star,
  XCircle,
} from 'lucide-react';
import { ConfirmModal } from '../components/ui/ConfirmModal';
import { AnimationCard } from '../components/ui/AnimationCard';
import { MemberAvatar } from '../components/ui/MemberAvatar';
import { useSkillSwap } from '../context/SkillSwapContext';
import { calculateRefund } from '../services/skillSwapService';
import type { Booking, BookingStatus } from '../types/skillswap';
import {
  formatRelativeTimeDelta,
  formatSessionDate,
  formatSessionTime,
} from '../utils/formatters';

export const SessionsPage: React.FC = () => {
  const { state, currentMember, nowMs, cancelSession, rateCompletedSession } = useSkillSwap();

  const [statusFilter, setStatusFilter] = useState<'All' | BookingStatus>('All');
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);

  const [ratingBookingId, setRatingBookingId] = useState<string | null>(null);
  const [draftStars, setDraftStars] = useState<number>(5);
  const [draftReview, setDraftReview] = useState<string>('');
  const [ratingError, setRatingError] = useState<string | null>(null);

  const myBookings = useMemo(() => {
    return state.bookings
      .filter((b) => b.learnerId === currentMember.id)
      .slice()
      .sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime());
  }, [state.bookings, currentMember.id]);

  const filteredBookings = useMemo(() => {
    if (statusFilter === 'All') return myBookings;
    return myBookings.filter((b) => b.status === statusFilter);
  }, [myBookings, statusFilter]);

  const upcomingBooked = useMemo(() => {
    return myBookings
      .filter((b) => b.status === 'Booked')
      .slice()
      .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
  }, [myBookings]);

  const calendarDays = useMemo(() => {
    const days: Array<{ key: string; label: string; bookings: Booking[] }> = [];
    const base = new Date(nowMs);
    base.setHours(0, 0, 0, 0);

    for (let i = 0; i < 7; i += 1) {
      const dayStart = new Date(base.getTime() + i * 24 * 3600_000);
      const dayEnd = new Date(dayStart.getTime() + 24 * 3600_000);
      const dayBookings = upcomingBooked.filter((b) => {
        const t = new Date(b.startTime).getTime();
        return t >= dayStart.getTime() && t < dayEnd.getTime();
      });
      days.push({
        key: dayStart.toISOString().slice(0, 10),
        label:
          i === 0
            ? 'Today'
            : i === 1
              ? 'Tomorrow'
              : new Intl.DateTimeFormat('en-US', {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric',
                }).format(dayStart),
        bookings: dayBookings,
      });
    }
    return days;
  }, [upcomingBooked, nowMs]);

  const cancelPreview = useMemo(() => {
    if (!cancelTarget) return null;
    return calculateRefund(cancelTarget.credits, cancelTarget.startTime, nowMs);
  }, [cancelTarget, nowMs]);

  const openRatingForm = (bookingId: string) => {
    setRatingBookingId(bookingId);
    setDraftStars(5);
    setDraftReview('');
    setRatingError(null);
  };

  const handleSubmitRating = (bookingId: string) => {
    const res = rateCompletedSession(bookingId, draftStars, draftReview);
    if (!res.ok) {
      setRatingError(res.error ?? 'Unable to submit rating.');
      return;
    }
    setRatingBookingId(null);
    setDraftReview('');
    setRatingError(null);
  };

  const activeCount = myBookings.filter((b) => b.status === 'Booked').length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#e6e3dc] pb-6 md:flex-row md:items-end dark:border-zinc-800">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#141519] dark:text-white">
            My Sessions
          </h1>
          <p className="mt-1 text-sm text-[#575b66] dark:text-zinc-400">
            Manage active bookings, 2-hour refunds, and session ratings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-full border border-[#e6e3dc] bg-white px-4 py-2 text-xs font-semibold text-[#141519] dark:border-zinc-800 dark:bg-[#141418] dark:text-zinc-200">
            Active:{' '}
            <span className="font-mono-code text-[#881337] dark:text-rose-400">
              {activeCount} / 3
            </span>
          </div>

          <div className="inline-flex rounded-full border border-[#e6e3dc] bg-white p-1 dark:border-zinc-800 dark:bg-[#141418]">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold transition ${
                viewMode === 'list'
                  ? 'bg-[#141519] text-white dark:bg-white dark:text-[#141519]'
                  : 'text-[#575b66] hover:text-[#141519] dark:text-zinc-300'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold transition ${
                viewMode === 'calendar'
                  ? 'bg-[#141519] text-white dark:bg-white dark:text-[#141519]'
                  : 'text-[#575b66] hover:text-[#141519] dark:text-zinc-300'
              }`}
            >
              <CalendarDays className="h-3.5 w-3.5" />
              Calendar
            </button>
          </div>
        </div>
      </div>

      {/* Policy Note */}
      <div className="mt-5 rounded-2xl border border-[#e6e3dc] bg-white px-4 py-3 text-xs text-[#575b66] dark:border-zinc-800 dark:bg-[#141418] dark:text-zinc-300">
        <strong className="text-[#141519] dark:text-white">Refund Rule:</strong> Cancel{' '}
        <strong>2h+ before start</strong> for 100% refund, or <strong>under 2h</strong> for 50%
        rounded down. Completed sessions can be rated once (1–5 stars).
      </div>

      {viewMode === 'calendar' ? (
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-7">
          {calendarDays.map((day, idx) => (
            <AnimationCard key={day.key} index={idx} hoverable={false} className="min-h-[180px] p-3.5">
              <div className="border-b border-[#ece9e2] pb-2 dark:border-zinc-800">
                <p className="font-display text-xs font-bold text-[#141519] dark:text-white">
                  {day.label}
                </p>
                <p className="font-mono-code text-[10px] text-[#575b66]">{day.key}</p>
              </div>
              <div className="mt-2.5 space-y-2">
                {day.bookings.length === 0 ? (
                  <p className="pt-4 text-center text-[11px] text-[#575b66]">No sessions</p>
                ) : (
                  day.bookings.map((b) => {
                    const mentor = state.members.find((m) => m.id === b.mentorId);
                    return (
                      <div
                        key={b.id}
                        className="rounded-xl border border-[#e6e3dc] bg-[#f6f5f2] p-2.5 dark:border-zinc-800 dark:bg-zinc-900"
                      >
                        <p className="font-mono-code text-[10px] font-bold text-[#881337] dark:text-rose-400">
                          {formatSessionTime(b.startTime)} · {b.id}
                        </p>
                        <p className="mt-0.5 line-clamp-2 text-xs font-semibold text-[#141519] dark:text-white">
                          {b.skillTitle}
                        </p>
                        <p className="mt-1 text-[10px] text-[#575b66] dark:text-zinc-400">
                          {mentor?.name}
                        </p>
                      </div>
                    );
                  })
                )}
              </div>
            </AnimationCard>
          ))}
        </div>
      ) : (
        <>
          <div className="mt-6 flex flex-wrap gap-2">
            {(['All', 'Booked', 'Completed', 'Cancelled'] as const).map((tab) => {
              const count =
                tab === 'All'
                  ? myBookings.length
                  : myBookings.filter((b) => b.status === tab).length;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                    statusFilter === tab
                      ? 'bg-[#141519] text-white dark:bg-white dark:text-[#141519]'
                      : 'border border-[#e6e3dc] bg-white text-[#575b66] hover:text-[#141519] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300'
                  }`}
                >
                  {tab} ({count})
                </button>
              );
            })}
          </div>

          {filteredBookings.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-dashed border-[#d6d1c7] bg-white p-12 text-center dark:border-zinc-700 dark:bg-[#141418]">
              <Compass className="mx-auto h-8 w-8 text-[#575b66]" />
              <h2 className="mt-3 font-display text-base font-bold text-[#141519] dark:text-white">
                No {statusFilter === 'All' ? '' : statusFilter.toLowerCase()} sessions
              </h2>
              <Link
                to="/marketplace"
                className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#141519] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#881337] dark:bg-white dark:text-[#141519]"
              >
                Browse Marketplace
              </Link>
            </div>
          ) : (
            <div className="mt-6 space-y-4">
              {filteredBookings.map((booking, idx) => {
                const mentor = state.members.find((m) => m.id === booking.mentorId);
                const existingRating = state.ratings.find((r) => r.bookingId === booking.id);
                const refundInfo =
                  booking.status === 'Booked'
                    ? calculateRefund(booking.credits, booking.startTime, nowMs)
                    : null;
                const isRatingOpen = ratingBookingId === booking.id;

                return (
                  <AnimationCard key={booking.id} index={idx} className="p-5">
                    <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-lg bg-[#f6f5f2] px-2.5 py-0.5 font-mono-code text-xs font-bold text-[#881337] dark:bg-zinc-800 dark:text-rose-400">
                            {booking.id}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              booking.status === 'Cancelled'
                                ? 'bg-rose-50 text-[#881337] dark:bg-rose-950/60 dark:text-rose-300'
                                : booking.status === 'Completed'
                                  ? 'bg-[#141519] text-white dark:bg-white dark:text-[#141519]'
                                  : 'bg-[#f6f5f2] text-[#141519] dark:bg-zinc-800 dark:text-zinc-200'
                            }`}
                          >
                            {booking.status === 'Completed' ? (
                              <CheckCircle2 className="h-3 w-3" />
                            ) : booking.status === 'Cancelled' ? (
                              <XCircle className="h-3 w-3" />
                            ) : (
                              <Clock className="h-3 w-3" />
                            )}
                            {booking.status}
                          </span>
                          <span className="text-[11px] text-[#575b66]">
                            {formatRelativeTimeDelta(booking.startTime, nowMs)}
                          </span>
                        </div>

                        <h3 className="font-display text-base font-bold text-[#141519] dark:text-white">
                          {booking.skillTitle}
                        </h3>

                        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#575b66] dark:text-zinc-300">
                          {mentor && (
                            <span className="inline-flex items-center gap-2 font-medium">
                              <MemberAvatar member={mentor} size="xs" />
                              <strong className="text-[#141519] dark:text-white">
                                {mentor.name}
                              </strong>
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5 opacity-70" />
                            {formatSessionDate(booking.startTime)} ·{' '}
                            {formatSessionTime(booking.startTime)}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5 opacity-70" />
                            {booking.durationMinutes}m
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono-code font-bold text-[#881337] dark:text-rose-400">
                            <Coins className="h-3.5 w-3.5" />
                            {booking.credits} cr
                          </span>
                        </div>

                        {booking.status === 'Cancelled' && booking.refundAmount !== undefined && (
                          <p className="text-xs font-medium text-[#881337] dark:text-rose-400">
                            Refunded {booking.refundAmount} credit
                            {booking.refundAmount === 1 ? '' : 's'} · Slot reopened
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 lg:justify-end">
                        {booking.status === 'Booked' && refundInfo && (
                          <div className="flex flex-col items-start gap-1.5 sm:flex-row sm:items-center">
                            <span className="text-[11px] text-[#575b66] dark:text-zinc-400">
                              Refund: <strong>{refundInfo.refundAmount} cr</strong> (
                              {refundInfo.isFullRefund ? '100%' : '50%'})
                            </span>
                            <button
                              type="button"
                              onClick={() => setCancelTarget(booking)}
                              className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-4 py-1.5 text-xs font-semibold text-[#881337] transition hover:bg-rose-100 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-300"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Cancel
                            </button>
                          </div>
                        )}

                        {booking.status === 'Completed' && !existingRating && (
                          <button
                            type="button"
                            onClick={() =>
                              isRatingOpen ? setRatingBookingId(null) : openRatingForm(booking.id)
                            }
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#141519] px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-[#881337] dark:bg-white dark:text-[#141519]"
                          >
                            <Star className="h-3.5 w-3.5 fill-current" />
                            {isRatingOpen ? 'Close' : 'Rate Session'}
                          </button>
                        )}

                        {booking.status === 'Completed' && existingRating && (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e6e3dc] bg-[#f6f5f2] px-3.5 py-1.5 text-xs font-semibold text-[#881337] dark:border-zinc-700 dark:bg-zinc-800 dark:text-rose-400">
                            <Star className="h-3.5 w-3.5 fill-current" />
                            {existingRating.stars}/5 Rated
                          </span>
                        )}
                      </div>
                    </div>

                    {existingRating && existingRating.review && (
                      <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#ece9e2] bg-[#f6f5f2]/75 p-3 text-xs text-[#575b66] dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300">
                        <MessageSquareQuote className="mt-0.5 h-4 w-4 shrink-0 opacity-70" />
                        <span>&ldquo;{existingRating.review}&rdquo;</span>
                      </div>
                    )}

                    {isRatingOpen && booking.status === 'Completed' && !existingRating && (
                      <div className="mt-4 rounded-2xl border border-[#e6e3dc] bg-[#f6f5f2]/80 p-4 dark:border-zinc-800 dark:bg-zinc-950">
                        <p className="text-xs font-bold text-[#141519] dark:text-white">
                          Rate this session (1–5 stars, once only)
                        </p>
                        <div className="mt-2.5 flex items-center gap-1.5">
                          {[1, 2, 3, 4, 5].map((starValue) => (
                            <button
                              key={starValue}
                              type="button"
                              onClick={() => setDraftStars(starValue)}
                              aria-label={`Rate ${starValue} star${starValue === 1 ? '' : 's'}`}
                              className="rounded-lg p-1 transition hover:scale-110"
                            >
                              <Star
                                className={`h-5 w-5 ${
                                  starValue <= draftStars
                                    ? 'fill-[#881337] text-[#881337] dark:fill-rose-400 dark:text-rose-400'
                                    : 'text-[#d6d1c7] dark:text-zinc-700'
                                }`}
                              />
                            </button>
                          ))}
                          <span className="ml-2 font-mono-code text-xs font-semibold text-[#141519] dark:text-zinc-200">
                            {draftStars} / 5
                          </span>
                        </div>

                        <label htmlFor={`review-${booking.id}`} className="sr-only">
                          Written review
                        </label>
                        <textarea
                          id={`review-${booking.id}`}
                          rows={2}
                          value={draftReview}
                          onChange={(e) => setDraftReview(e.target.value)}
                          placeholder="Optional review..."
                          className="mt-3 w-full rounded-xl border border-[#e6e3dc] bg-white px-3.5 py-2 text-xs text-[#141519] placeholder:text-[#575b66]/60 focus:border-[#881337] focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                        />

                        {ratingError && (
                          <p className="mt-2 text-xs font-semibold text-[#881337] dark:text-rose-400">
                            {ratingError}
                          </p>
                        )}

                        <div className="mt-3 flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setRatingBookingId(null)}
                            className="rounded-full border border-[#e6e3dc] bg-white px-3.5 py-1.5 text-xs font-medium text-[#575b66] dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSubmitRating(booking.id)}
                            className="rounded-full bg-[#141519] px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-[#881337] dark:bg-white dark:text-[#141519]"
                          >
                            Submit Rating
                          </button>
                        </div>
                      </div>
                    )}
                  </AnimationCard>
                );
              })}
            </div>
          )}
        </>
      )}

      <ConfirmModal
        open={cancelTarget !== null}
        title={`Cancel ${cancelTarget?.id ?? ''}?`}
        description={
          cancelTarget
            ? `Cancelling "${cancelTarget.skillTitle}" releases this slot immediately.`
            : ''
        }
        confirmLabel="Confirm Cancellation"
        cancelLabel="Keep Session"
        tone="danger"
        details={
          cancelTarget && cancelPreview ? (
            <div className="rounded-xl border border-[#e6e3dc] bg-[#f6f5f2] p-3.5 text-xs dark:border-zinc-700 dark:bg-zinc-900">
              <div className="flex justify-between">
                <span className="text-[#575b66]">Cost</span>
                <span className="font-mono-code font-semibold text-[#141519] dark:text-white">
                  {cancelTarget.credits} cr
                </span>
              </div>
              <div className="mt-1.5 flex justify-between">
                <span className="text-[#575b66]">2-Hour Rule</span>
                <span className="font-semibold text-[#141519] dark:text-zinc-200">
                  {cancelPreview.isFullRefund ? '100% (>= 2h)' : '50% rounded down (< 2h)'}
                </span>
              </div>
              <div className="mt-2 flex justify-between border-t border-[#e6e3dc] pt-2 dark:border-zinc-700">
                <span className="font-semibold text-[#141519] dark:text-white">Refund</span>
                <span className="font-mono-code font-bold text-[#881337] dark:text-rose-400">
                  +{cancelPreview.refundAmount} cr
                </span>
              </div>
            </div>
          ) : null
        }
        onConfirm={() => {
          if (cancelTarget) cancelSession(cancelTarget.id);
        }}
        onClose={() => setCancelTarget(null)}
      />
    </div>
  );
};
