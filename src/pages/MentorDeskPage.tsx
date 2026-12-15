import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Coins,
  Plus,
  Star,
  Trash2,
  XCircle,
} from 'lucide-react';
import { CategoryBadge } from '../components/ui/CategoryBadge';
import { AnimationCard } from '../components/ui/AnimationCard';
import { MemberAvatar } from '../components/ui/MemberAvatar';
import { useSkillSwap } from '../context/SkillSwapContext';
import {
  calculateOfferRating,
  getOpenSlotsCount,
  SKILL_CATEGORIES,
  SKILL_LEVELS,
} from '../services/skillSwapService';
import type { SkillCategory, SkillLevel } from '../types/skillswap';
import {
  formatRelativeTimeDelta,
  formatSessionDate,
  formatSessionTime,
  toLocalDateTimeInputValue,
} from '../utils/formatters';

export const MentorDeskPage: React.FC = () => {
  const { state, currentMember, nowMs, createMentorOffer, completeMentorSession } =
    useSkillSwap();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<SkillCategory>('Programming');
  const [level, setLevel] = useState<SkillLevel>('Intermediate');
  const [durationMinutes, setDurationMinutes] = useState<30 | 60>(60);
  const [creditCost, setCreditCost] = useState<number>(3);
  const [description, setDescription] = useState('');
  const [slotInput, setSlotInput] = useState(() =>
    toLocalDateTimeInputValue(new Date(Date.now() + 24 * 60 * 60 * 1000))
  );
  const [slotStartTimes, setSlotStartTimes] = useState<string[]>([]);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [completionError, setCompletionError] = useState<{
    bookingId: string;
    message: string;
  } | null>(null);

  const myOffers = useMemo(
    () => state.offers.filter((o) => o.mentorId === currentMember.id),
    [state.offers, currentMember.id]
  );

  const mentorBookings = useMemo(() => {
    return state.bookings
      .filter((b) => b.mentorId === currentMember.id)
      .slice()
      .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
  }, [state.bookings, currentMember.id]);

  const handleAddSlot = () => {
    if (!slotInput.trim()) return;
    setSlotStartTimes((prev) => [...prev, slotInput]);
    setFieldErrors((prev) => {
      const copy = { ...prev };
      delete copy.slots;
      return copy;
    });
  };

  const handleAddQuickSlot = (hoursAhead: number) => {
    const dt = new Date(Date.now() + hoursAhead * 60 * 60 * 1000);
    dt.setMinutes(0, 0, 0);
    setSlotStartTimes((prev) => [...prev, toLocalDateTimeInputValue(dt)]);
    setFieldErrors((prev) => {
      const copy = { ...prev };
      delete copy.slots;
      return copy;
    });
  };

  const handleRemoveSlot = (idx: number) => {
    setSlotStartTimes((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleCreateOffer = (e: React.FormEvent) => {
    e.preventDefault();
    const res = createMentorOffer({
      title,
      category,
      level,
      durationMinutes,
      creditCost,
      description,
      slotStartTimes,
    });

    if (!res.ok) {
      setFieldErrors(res.errors ?? { form: res.error ?? 'Validation failed.' });
      return;
    }

    setTitle('');
    setDescription('');
    setSlotStartTimes([]);
    setFieldErrors({});
  };

  const handleCompleteBooking = (bookingId: string) => {
    const res = completeMentorSession(bookingId);
    if (!res.ok) {
      setCompletionError({
        bookingId,
        message: res.error ?? 'Cannot complete this session right now.',
      });
      return;
    }
    setCompletionError(null);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#e6e3dc] pb-6 md:flex-row md:items-end dark:border-zinc-800">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#141519] dark:text-white">
            Mentor Desk
          </h1>
          <p className="mt-1 text-sm text-[#575b66] dark:text-zinc-400">
            Create skill offers and complete sessions after their start time.
          </p>
        </div>

        <div className="flex items-center gap-2.5 rounded-full border border-[#e6e3dc] bg-white px-4 py-2 text-xs dark:border-zinc-800 dark:bg-[#141418]">
          <MemberAvatar member={currentMember} size="xs" />
          <span className="font-semibold text-[#141519] dark:text-white">
            {currentMember.name}
          </span>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* CREATE OFFER FORM */}
        <section className="lg:col-span-5">
          <AnimationCard index={0} hoverable={false} className="p-6">
            <form onSubmit={handleCreateOffer} noValidate>
              <h2 className="font-display text-lg font-bold text-[#141519] dark:text-white">
                Create Skill Offer
              </h2>

              <div className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="offer-title"
                    className="block text-xs font-semibold text-[#141519] dark:text-zinc-200"
                  >
                    Skill Title
                  </label>
                  <input
                    id="offer-title"
                    type="text"
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      setFieldErrors((p) => ({ ...p, title: '' }));
                    }}
                    placeholder="e.g. React State Architecture"
                    className={`mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#141519] focus:outline-none dark:bg-zinc-950 dark:text-white ${
                      fieldErrors.title
                        ? 'border-[#881337]'
                        : 'border-[#e6e3dc] focus:border-[#881337] dark:border-zinc-700'
                    }`}
                  />
                  {fieldErrors.title && (
                    <p className="mt-1 text-xs font-medium text-[#881337] dark:text-rose-400">
                      {fieldErrors.title}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="offer-category"
                      className="block text-xs font-semibold text-[#141519] dark:text-zinc-200"
                    >
                      Category
                    </label>
                    <select
                      id="offer-category"
                      value={category}
                      onChange={(e) => setCategory(e.target.value as SkillCategory)}
                      className="mt-1.5 w-full rounded-xl border border-[#e6e3dc] bg-white px-3 py-2.5 text-sm text-[#141519] focus:border-[#881337] focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                    >
                      {SKILL_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="offer-level"
                      className="block text-xs font-semibold text-[#141519] dark:text-zinc-200"
                    >
                      Level
                    </label>
                    <select
                      id="offer-level"
                      value={level}
                      onChange={(e) => setLevel(e.target.value as SkillLevel)}
                      className="mt-1.5 w-full rounded-xl border border-[#e6e3dc] bg-white px-3 py-2.5 text-sm text-[#141519] focus:border-[#881337] focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                    >
                      {SKILL_LEVELS.map((lvl) => (
                        <option key={lvl} value={lvl}>
                          {lvl}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="offer-duration"
                      className="block text-xs font-semibold text-[#141519] dark:text-zinc-200"
                    >
                      Duration
                    </label>
                    <select
                      id="offer-duration"
                      value={durationMinutes}
                      onChange={(e) => setDurationMinutes(Number(e.target.value) as 30 | 60)}
                      className="mt-1.5 w-full rounded-xl border border-[#e6e3dc] bg-white px-3 py-2.5 text-sm text-[#141519] focus:border-[#881337] focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                    >
                      <option value={30}>30 minutes</option>
                      <option value={60}>60 minutes</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="offer-credits"
                      className="block text-xs font-semibold text-[#141519] dark:text-zinc-200"
                    >
                      Credits (1–5)
                    </label>
                    <input
                      id="offer-credits"
                      type="number"
                      min={1}
                      max={5}
                      value={creditCost}
                      onChange={(e) => {
                        setCreditCost(Number(e.target.value));
                        setFieldErrors((p) => ({ ...p, creditCost: '' }));
                      }}
                      className={`mt-1.5 w-full rounded-xl border px-3 py-2.5 font-mono-code text-sm text-[#141519] focus:outline-none dark:bg-zinc-950 dark:text-white ${
                        fieldErrors.creditCost
                          ? 'border-[#881337]'
                          : 'border-[#e6e3dc] focus:border-[#881337] dark:border-zinc-700'
                      }`}
                    />
                    {fieldErrors.creditCost && (
                      <p className="mt-1 text-xs font-medium text-[#881337] dark:text-rose-400">
                        {fieldErrors.creditCost}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="offer-description"
                    className="block text-xs font-semibold text-[#141519] dark:text-zinc-200"
                  >
                    Short Description
                  </label>
                  <textarea
                    id="offer-description"
                    rows={2}
                    value={description}
                    onChange={(e) => {
                      setDescription(e.target.value);
                      setFieldErrors((p) => ({ ...p, description: '' }));
                    }}
                    placeholder="One crisp line on what learners gain..."
                    className={`mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#141519] focus:outline-none dark:bg-zinc-950 dark:text-white ${
                      fieldErrors.description
                        ? 'border-[#881337]'
                        : 'border-[#e6e3dc] focus:border-[#881337] dark:border-zinc-700'
                    }`}
                  />
                  {fieldErrors.description && (
                    <p className="mt-1 text-xs font-medium text-[#881337] dark:text-rose-400">
                      {fieldErrors.description}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="offer-slot-picker"
                    className="block text-xs font-semibold text-[#141519] dark:text-zinc-200"
                  >
                    Future Time Slots
                  </label>
                  <div className="mt-1.5 flex gap-2">
                    <input
                      id="offer-slot-picker"
                      type="datetime-local"
                      value={slotInput}
                      onChange={(e) => setSlotInput(e.target.value)}
                      className="min-w-0 flex-1 rounded-xl border border-[#e6e3dc] bg-white px-3 py-2 text-xs text-[#141519] focus:border-[#881337] focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={handleAddSlot}
                      className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[#e6e3dc] bg-[#f6f5f2] px-3 py-2 text-xs font-semibold text-[#141519] transition hover:border-[#cfc9be] dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add
                    </button>
                  </div>

                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleAddQuickSlot(4)}
                      className="rounded-full bg-[#f6f5f2] px-2.5 py-1 text-[11px] font-medium text-[#575b66] hover:text-[#141519] dark:bg-zinc-800 dark:text-zinc-300"
                    >
                      +4h
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddQuickSlot(26)}
                      className="rounded-full bg-[#f6f5f2] px-2.5 py-1 text-[11px] font-medium text-[#575b66] hover:text-[#141519] dark:bg-zinc-800 dark:text-zinc-300"
                    >
                      +Tomorrow
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddQuickSlot(52)}
                      className="rounded-full bg-[#f6f5f2] px-2.5 py-1 text-[11px] font-medium text-[#575b66] hover:text-[#141519] dark:bg-zinc-800 dark:text-zinc-300"
                    >
                      +2 Days
                    </button>
                  </div>

                  {slotStartTimes.length > 0 && (
                    <div className="mt-3 space-y-1.5">
                      {slotStartTimes.map((slotIso, idx) => (
                        <div
                          key={`${slotIso}-${idx}`}
                          className="flex items-center justify-between rounded-xl border border-[#ece9e2] bg-[#f6f5f2] px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-950"
                        >
                          <span className="font-medium text-[#141519] dark:text-zinc-200">
                            {formatSessionDate(slotIso)} · {formatSessionTime(slotIso)} (
                            {durationMinutes}m)
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveSlot(idx)}
                            aria-label="Remove time slot"
                            className="text-[#575b66] hover:text-[#881337]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {fieldErrors.slots && (
                    <p className="mt-1.5 text-xs font-medium text-[#881337] dark:text-rose-400">
                      {fieldErrors.slots}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  className="w-full rounded-full bg-[#141519] py-3 text-xs font-semibold text-white transition hover:bg-[#881337] dark:bg-white dark:text-[#141519]"
                >
                  Publish Skill Offer
                </button>
              </div>
            </form>
          </AnimationCard>
        </section>

        {/* MENTOR BOOKINGS & OFFERS */}
        <div className="space-y-6 lg:col-span-7">
          <AnimationCard index={1} hoverable={false} className="p-6">
            <h2 className="font-display text-lg font-bold text-[#141519] dark:text-white">
              Bookings Received ({mentorBookings.length})
            </h2>

            {completionError && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50/80 p-3.5 text-xs text-[#881337] dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-200"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="font-semibold">
                    Completion Blocked ({completionError.bookingId})
                  </p>
                  <p className="mt-0.5">{completionError.message}</p>
                </div>
              </div>
            )}

            {mentorBookings.length === 0 ? (
              <div className="mt-5 rounded-2xl border border-dashed border-[#e6e3dc] p-8 text-center dark:border-zinc-800">
                <Calendar className="mx-auto h-7 w-7 text-[#575b66]" />
                <p className="mt-2 text-xs font-semibold text-[#575b66] dark:text-zinc-400">
                  No bookings received yet
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {mentorBookings.map((booking) => {
                  const learner = state.members.find((m) => m.id === booking.learnerId);
                  const hasStarted = nowMs >= new Date(booking.startTime).getTime();

                  return (
                    <div
                      key={booking.id}
                      className="flex flex-col justify-between gap-4 rounded-2xl border border-[#ece9e2] bg-[#f6f5f2]/70 p-4 sm:flex-row sm:items-center dark:border-zinc-800 dark:bg-zinc-950"
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md bg-white px-2 py-0.5 font-mono-code text-[11px] font-bold text-[#881337] ring-1 ring-[#e6e3dc] dark:bg-zinc-900 dark:text-rose-400 dark:ring-zinc-700">
                            {booking.id}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              booking.status === 'Cancelled'
                                ? 'bg-rose-50 text-[#881337] dark:bg-rose-950/60 dark:text-rose-300'
                                : booking.status === 'Completed'
                                  ? 'bg-[#141519] text-white dark:bg-white dark:text-[#141519]'
                                  : 'bg-white text-[#141519] dark:bg-zinc-800 dark:text-zinc-200'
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

                        <p className="text-sm font-bold text-[#141519] dark:text-white">
                          {booking.skillTitle}
                        </p>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#575b66] dark:text-zinc-300">
                          {learner && (
                            <span className="inline-flex items-center gap-1.5">
                              <MemberAvatar member={learner} size="xs" />
                              <strong>{learner.name}</strong>
                            </span>
                          )}
                          <span>
                            {formatSessionDate(booking.startTime)} ·{' '}
                            {formatSessionTime(booking.startTime)}
                          </span>
                          <span className="font-mono-code font-bold text-[#881337] dark:text-rose-400">
                            +{booking.credits} cr
                          </span>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {booking.status === 'Booked' && (
                          <button
                            type="button"
                            onClick={() => handleCompleteBooking(booking.id)}
                            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
                              hasStarted
                                ? 'bg-[#141519] text-white hover:bg-[#881337] dark:bg-white dark:text-[#141519]'
                                : 'border border-[#e6e3dc] bg-white text-[#575b66] hover:text-[#141519] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300'
                            }`}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {hasStarted ? 'Mark Completed' : 'Complete (Early)'}
                          </button>
                        )}
                        {booking.status === 'Completed' && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 font-mono-code text-xs font-semibold text-[#141519] ring-1 ring-[#e6e3dc] dark:bg-zinc-900 dark:text-white dark:ring-zinc-700">
                            <Coins className="h-3.5 w-3.5 text-[#881337] dark:text-rose-400" />+
                            {booking.credits} cr earned
                          </span>
                        )}
                        {booking.status === 'Cancelled' && (
                          <span className="inline-flex items-center rounded-full bg-rose-50 px-3 py-1.5 text-xs font-semibold text-[#881337] dark:bg-rose-950/60 dark:text-rose-300">
                            Cancelled
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </AnimationCard>

          <AnimationCard index={2} hoverable={false} className="p-6">
            <h2 className="font-display text-lg font-bold text-[#141519] dark:text-white">
              Your Published Offers ({myOffers.length})
            </h2>
            {myOffers.length === 0 ? (
              <p className="mt-3 text-xs text-[#575b66]">No offers published yet.</p>
            ) : (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {myOffers.map((offer) => {
                  const openCount = getOpenSlotsCount(offer, nowMs);
                  const rating = calculateOfferRating(state, offer.id);
                  return (
                    <div
                      key={offer.id}
                      className="rounded-xl border border-[#ece9e2] bg-[#f6f5f2]/70 p-4 dark:border-zinc-800 dark:bg-zinc-950"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <CategoryBadge category={offer.category} />
                        <span className="font-mono-code text-xs font-bold text-[#881337] dark:text-rose-400">
                          {offer.creditCost} cr · {offer.durationMinutes}m
                        </span>
                      </div>
                      <h3 className="mt-2.5 font-display text-sm font-bold text-[#141519] dark:text-white">
                        {offer.title}
                      </h3>
                      <div className="mt-3 flex items-center justify-between text-xs text-[#575b66] dark:text-zinc-400">
                        <span>
                          {openCount} / {offer.slots.length} open
                        </span>
                        <span className="inline-flex items-center gap-1 font-semibold text-[#881337] dark:text-rose-400">
                          <Star className="h-3.5 w-3.5 fill-current" />
                          {rating.average !== null
                            ? `${rating.average} (${rating.count})`
                            : 'New'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </AnimationCard>
        </div>
      </div>
    </div>
  );
};
