import React from 'react';
import { ArrowUpRight, Clock, Coins, Lock, Star } from 'lucide-react';
import { useSkillSwap } from '../../context/SkillSwapContext';
import { calculateOfferRating, getOpenSlotsCount } from '../../services/skillSwapService';
import type { SkillOffer } from '../../types/skillswap';
import { CategoryBadge } from '../ui/CategoryBadge';
import { AnimationCard } from '../ui/AnimationCard';
import { MemberAvatar } from '../ui/MemberAvatar';

interface OfferCardProps {
  offer: SkillOffer;
  onSelect: (offer: SkillOffer) => void;
  index?: number;
  variant?: 'default' | 'featured';
}

export const OfferCard: React.FC<OfferCardProps> = ({
  offer,
  onSelect,
  index = 0,
  variant = 'default',
}) => {
  const { state, currentMember, nowMs } = useSkillSwap();
  const mentor = state.members.find((m) => m.id === offer.mentorId);
  const rating = calculateOfferRating(state, offer.id);
  const openSlots = getOpenSlotsCount(offer, nowMs);
  const isFullyBooked = openSlots === 0;
  const isSelfOffer = offer.mentorId === currentMember.id;
  const isFeatured = variant === 'featured';

  return (
    <AnimationCard
      index={index}
      hoverable={!isFullyBooked}
      tiltStrength={isFeatured ? 4 : 5}
      className={isFeatured ? 'min-h-[270px] p-7 sm:p-8' : 'p-5'}
    >
      <article className="flex h-full flex-col justify-between">
        <div>
          {/* Top Metadata Row */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <CategoryBadge category={offer.category} />
              <span className="rounded-full border border-[#e6e3dc] px-2.5 py-0.5 text-[11px] font-medium text-[#575b66] dark:border-zinc-700 dark:text-zinc-300">
                {offer.level}
              </span>
            </div>

            {isFullyBooked ? (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#881337] dark:bg-rose-950/60 dark:text-rose-300">
                <Lock className="h-3 w-3" />
                Fully Booked
              </span>
            ) : (
              <span className="shrink-0 rounded-full bg-[#edf2f7] px-2.5 py-0.5 font-mono-code text-[11px] font-semibold text-[#2b547e] dark:bg-slate-800/80 dark:text-sky-300">
                {openSlots} open
              </span>
            )}
          </div>

          {/* Title & Strict 1-Line Brief */}
          <h3
            className={`font-display font-bold leading-snug tracking-tight text-[#141519] transition-colors group-hover:text-[#881337] dark:text-white dark:group-hover:text-rose-300 ${
              isFeatured ? 'mt-5 text-xl sm:text-[1.35rem]' : 'mt-4 text-base'
            }`}
          >
            {offer.title}
          </h3>
          <p
            title={offer.description}
            className={`truncate text-[#575b66] dark:text-zinc-400 ${
              isFeatured ? 'mt-2 text-sm' : 'mt-1.5 text-xs'
            }`}
          >
            {offer.description}
          </p>
        </div>

        <div className={isFeatured ? 'mt-7 space-y-4' : 'mt-5 space-y-3.5'}>
          {/* Aligned Key Specs Strip */}
          <div
            className={`grid grid-cols-3 items-center rounded-xl border border-[#ece9e2] bg-[#f6f5f2]/85 dark:border-zinc-800 dark:bg-zinc-900/70 ${
              isFeatured ? 'px-4 py-3 text-xs sm:text-sm' : 'px-3 py-2 text-xs'
            }`}
          >
            <div className="flex items-center gap-1.5 font-medium text-[#2b547e] dark:text-sky-300">
              <Clock className="h-3.5 w-3.5 opacity-80" />
              {offer.durationMinutes} min
            </div>
            <div className="flex items-center justify-center gap-1 font-semibold text-[#141519] dark:text-zinc-200">
              <Star className="h-3.5 w-3.5 fill-[#881337] text-[#881337] dark:fill-rose-400 dark:text-rose-400" />
              {rating.average !== null ? (
                <span>
                  {rating.average}{' '}
                  <span className="font-normal text-[#575b66] dark:text-zinc-400">
                    ({rating.count})
                  </span>
                </span>
              ) : (
                <span className="font-normal text-[#575b66] dark:text-zinc-400">New</span>
              )}
            </div>
            <div className="flex items-center justify-end gap-1 font-mono-code font-bold text-[#881337] dark:text-rose-400">
              <Coins className="h-3.5 w-3.5" />
              {offer.creditCost} cr
            </div>
          </div>

          {/* Mentor & CTA */}
          <div className="flex items-center justify-between gap-3 pt-0.5">
            {mentor && (
              <div className="flex min-w-0 items-center gap-3">
                <MemberAvatar member={mentor} size={isFeatured ? 'md' : 'sm'} />
                <div className="min-w-0">
                  <p
                    className={`truncate font-semibold text-[#141519] dark:text-white ${
                      isFeatured ? 'text-sm' : 'text-xs'
                    }`}
                  >
                    {mentor.name}
                    {isSelfOffer && (
                      <span className="ml-1.5 font-normal text-[#881337] dark:text-rose-400">
                        (You)
                      </span>
                    )}
                  </p>
                  <p className="truncate text-[11px] text-[#575b66] dark:text-zinc-400">
                    {mentor.roleTitle}
                  </p>
                </div>
              </div>
            )}

            {isFullyBooked ? (
              <button
                type="button"
                disabled
                title="No open slots remaining for this skill offer"
                className={`inline-flex shrink-0 cursor-not-allowed items-center gap-1 rounded-full bg-[#e6e3dc] font-semibold text-[#575b66] dark:bg-zinc-800 dark:text-zinc-500 ${
                  isFeatured ? 'px-5 py-2.5 text-xs' : 'px-3.5 py-2 text-xs'
                }`}
              >
                <Lock className="h-3 w-3" />
                Fully Booked
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onSelect(offer)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full font-semibold transition-all duration-200 group-hover:translate-x-0.5 ${
                  isFeatured ? 'px-5 py-2.5 text-xs' : 'px-3.5 py-2 text-xs'
                } ${
                  isSelfOffer
                    ? 'border border-[#e6e3dc] bg-white text-[#141519] hover:bg-[#f6f5f2] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100'
                    : 'bg-[#141519] text-white hover:bg-[#881337] dark:bg-white dark:text-[#141519] dark:hover:bg-rose-100'
                }`}
              >
                <span>{isSelfOffer ? 'Your Offer' : 'Book Slot'}</span>
                <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </button>
            )}
          </div>
        </div>
      </article>
    </AnimationCard>
  );
};
