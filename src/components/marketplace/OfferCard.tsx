import React from 'react';
import { ArrowUpRight, Clock, Coins, Lock, Star } from 'lucide-react';
import { useSkillSwap } from '../../context/SkillSwapContext';
import { calculateOfferRating, getOpenSlotsCount } from '../../services/skillSwapService';
import type { SkillOffer } from '../../types/skillswap';
import { CategoryBadge } from '../ui/CategoryBadge';
import { LusionCard } from '../ui/LusionCard';
import { MemberAvatar } from '../ui/MemberAvatar';

interface OfferCardProps {
  offer: SkillOffer;
  onSelect: (offer: SkillOffer) => void;
  index?: number;
}

export const OfferCard: React.FC<OfferCardProps> = ({ offer, onSelect, index = 0 }) => {
  const { state, currentMember, nowMs } = useSkillSwap();
  const mentor = state.members.find((m) => m.id === offer.mentorId);
  const rating = calculateOfferRating(state, offer.id);
  const openSlots = getOpenSlotsCount(offer, nowMs);
  const isFullyBooked = openSlots === 0;
  const isSelfOffer = offer.mentorId === currentMember.id;

  return (
    <LusionCard index={index} hoverable={!isFullyBooked} className="h-full p-5">
      <article className="flex h-full flex-col justify-between">
        <div>
          {/* Top Metadata Row */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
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
              <span className="shrink-0 font-mono-code text-[11px] font-semibold text-[#575b66] dark:text-zinc-400">
                {openSlots} open
              </span>
            )}
          </div>

          {/* Title & Concise 1-Line Summary */}
          <h3 className="mt-4 font-display text-base font-bold leading-snug tracking-tight text-[#141519] transition-colors group-hover:text-[#881337] dark:text-white dark:group-hover:text-rose-300">
            {offer.title}
          </h3>
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#575b66] dark:text-zinc-400">
            {offer.description}
          </p>
        </div>

        <div className="mt-5 space-y-3.5">
          {/* Aligned Key Specs Strip */}
          <div className="grid grid-cols-3 items-center rounded-xl border border-[#ece9e2] bg-[#f6f5f2]/80 px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-900/70">
            <div className="flex items-center gap-1.5 font-medium text-[#575b66] dark:text-zinc-300">
              <Clock className="h-3.5 w-3.5 opacity-70" />
              {offer.durationMinutes}m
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
              <div className="flex min-w-0 items-center gap-2.5">
                <MemberAvatar member={mentor} size="sm" />
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-[#141519] dark:text-white">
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
                className="inline-flex shrink-0 cursor-not-allowed items-center gap-1 rounded-full bg-[#e6e3dc] px-3.5 py-2 text-xs font-semibold text-[#575b66] dark:bg-zinc-800 dark:text-zinc-500"
              >
                <Lock className="h-3 w-3" />
                Full
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onSelect(offer)}
                className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3.5 py-2 text-xs font-semibold transition ${
                  isSelfOffer
                    ? 'border border-[#e6e3dc] bg-white text-[#141519] hover:bg-[#f6f5f2] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100'
                    : 'bg-[#141519] text-white hover:bg-[#881337] dark:bg-white dark:text-[#141519] dark:hover:bg-rose-100'
                }`}
              >
                <span>{isSelfOffer ? 'Your Offer' : 'Book'}</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </article>
    </LusionCard>
  );
};
