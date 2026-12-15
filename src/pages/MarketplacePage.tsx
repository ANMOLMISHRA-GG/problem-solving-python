import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowUpDown,
  Filter,
  RotateCcw,
  Search,
  Sparkles,
  Star,
  Trophy,
} from 'lucide-react';
import { BookingModal } from '../components/booking/BookingModal';
import { OfferCard } from '../components/marketplace/OfferCard';
import { AnimationCard } from '../components/ui/AnimationCard';
import { MemberAvatar } from '../components/ui/MemberAvatar';
import { useSkillSwap } from '../context/SkillSwapContext';
import {
  calculateOfferRating,
  getOpenSlotsCount,
  getRecommendedOffers,
  getTopMentorsLeaderboard,
  SKILL_CATEGORIES,
  SKILL_LEVELS,
} from '../services/skillSwapService';
import type { SkillCategory, SkillLevel, SkillOffer } from '../types/skillswap';

type SortOption = 'featured' | 'credits-asc' | 'credits-desc' | 'rating-desc';

export const MarketplacePage: React.FC = () => {
  const { state, currentMember, nowMs } = useSkillSwap();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialCat = searchParams.get('category');
  const initialQuery = searchParams.get('q') ?? '';
  const initialMaxCredits = Number(searchParams.get('maxCredits') ?? '5');

  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState<'All' | SkillCategory>(
    initialCat && SKILL_CATEGORIES.includes(initialCat as SkillCategory)
      ? (initialCat as SkillCategory)
      : 'All'
  );
  const [selectedLevel, setSelectedLevel] = useState<'All' | SkillLevel>('All');
  const [maxCredits, setMaxCredits] = useState<number>(
    Number.isFinite(initialMaxCredits) && initialMaxCredits >= 1 && initialMaxCredits <= 5
      ? initialMaxCredits
      : 5
  );
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [selectedOffer, setSelectedOffer] = useState<SkillOffer | null>(null);

  useEffect(() => {
    const paramCat = searchParams.get('category');
    if (paramCat && SKILL_CATEGORIES.includes(paramCat as SkillCategory)) {
      setSelectedCategory(paramCat as SkillCategory);
    }
    const paramQ = searchParams.get('q');
    if (paramQ !== null) {
      setSearchQuery(paramQ);
    }
    const paramMax = Number(searchParams.get('maxCredits'));
    if (Number.isFinite(paramMax) && paramMax >= 1 && paramMax <= 5) {
      setMaxCredits(paramMax);
    }
  }, [searchParams]);

  const recommendations = useMemo(
    () => getRecommendedOffers(state, currentMember.id, nowMs),
    [state, currentMember.id, nowMs]
  );

  const topMentors = useMemo(() => getTopMentorsLeaderboard(state).slice(0, 3), [state]);

  const filteredOffers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const matches = state.offers.filter((offer) => {
      if (selectedCategory !== 'All' && offer.category !== selectedCategory) return false;
      if (selectedLevel !== 'All' && offer.level !== selectedLevel) return false;
      if (offer.creditCost > maxCredits) return false;

      if (q) {
        const mentor = state.members.find((m) => m.id === offer.mentorId);
        const titleMatch = offer.title.toLowerCase().includes(q);
        const mentorMatch = mentor?.name.toLowerCase().includes(q) ?? false;
        const descMatch = offer.description.toLowerCase().includes(q);
        if (!titleMatch && !mentorMatch && !descMatch) return false;
      }

      return true;
    });

    return matches.slice().sort((a, b) => {
      if (sortBy === 'credits-asc') return a.creditCost - b.creditCost;
      if (sortBy === 'credits-desc') return b.creditCost - a.creditCost;
      if (sortBy === 'rating-desc') {
        const ratingA = calculateOfferRating(state, a.id).average ?? -1;
        const ratingB = calculateOfferRating(state, b.id).average ?? -1;
        if (ratingB !== ratingA) return ratingB - ratingA;
        return getOpenSlotsCount(b, nowMs) - getOpenSlotsCount(a, nowMs);
      }
      const openA = getOpenSlotsCount(a, nowMs) > 0 ? 1 : 0;
      const openB = getOpenSlotsCount(b, nowMs) > 0 ? 1 : 0;
      return openB - openA;
    });
  }, [state, searchQuery, selectedCategory, selectedLevel, maxCredits, sortBy, nowMs]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedCategory !== 'All' ||
    selectedLevel !== 'All' ||
    maxCredits < 5 ||
    sortBy !== 'featured';

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setSelectedLevel('All');
    setMaxCredits(5);
    setSortBy('featured');
    if (searchParams.has('category') || searchParams.has('q') || searchParams.has('maxCredits')) {
      searchParams.delete('category');
      searchParams.delete('q');
      searchParams.delete('maxCredits');
      setSearchParams(searchParams, { replace: true });
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#e6e3dc] pb-6 md:flex-row md:items-end dark:border-zinc-800">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#141519] dark:text-white">
            Skill Marketplace
          </h1>
          <p className="mt-1 text-sm text-[#575b66] dark:text-zinc-400">
            Search, filter, and book open 7-day peer sessions.
          </p>
        </div>

        <div className="flex items-center gap-2.5 rounded-full border border-[#e6e3dc] bg-white px-4 py-2 text-xs dark:border-zinc-800 dark:bg-[#141418]">
          <MemberAvatar member={currentMember} size="xs" />
          <span className="font-semibold text-[#141519] dark:text-white">
            {currentMember.name}
          </span>
        </div>
      </div>

      {/* Recommendations */}
      {recommendations.offers.length > 0 && (
        <section className="mt-6 rounded-2xl border border-[#e6e3dc] bg-white p-5 dark:border-zinc-800 dark:bg-[#141418]">
          <div className="flex flex-wrap items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#881337] dark:text-rose-400" />
            <h2 className="font-display text-sm font-bold text-[#141519] dark:text-white">
              Recommended for {currentMember.name.split(' ')[0]}
            </h2>
            <span className="text-xs text-[#575b66] dark:text-zinc-400">
              · {recommendations.basedOnCategories.join(', ')}
            </span>
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {recommendations.offers.map((offer, idx) => (
              <OfferCard
                key={`rec-${offer.id}`}
                offer={offer}
                index={idx}
                onSelect={(o) => setSelectedOffer(o)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Search, Filters & Sort Bar */}
      <div className="mt-6 rounded-2xl border border-[#e6e3dc] bg-white p-4 dark:border-zinc-800 dark:bg-[#141418]">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#575b66]" />
            <label htmlFor="marketplace-search" className="sr-only">
              Search by skill title or mentor name
            </label>
            <input
              id="marketplace-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search skill or mentor..."
              className="w-full rounded-xl border border-[#e6e3dc] bg-[#f6f5f2]/60 py-2.5 pl-10 pr-4 text-sm text-[#141519] placeholder:text-[#575b66]/70 focus:border-[#881337] focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
            />
          </div>

          <div className="relative md:col-span-3">
            <Filter className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#575b66]" />
            <label htmlFor="category-filter" className="sr-only">
              Filter by category
            </label>
            <select
              id="category-filter"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value as 'All' | SkillCategory)}
              className="w-full appearance-none rounded-xl border border-[#e6e3dc] bg-[#f6f5f2]/60 py-2.5 pl-10 pr-8 text-sm font-medium text-[#141519] focus:border-[#881337] focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            >
              <option value="All">All Categories</option>
              {SKILL_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="level-filter" className="sr-only">
              Filter by skill level
            </label>
            <select
              id="level-filter"
              value={selectedLevel}
              onChange={(e) => setSelectedLevel(e.target.value as 'All' | SkillLevel)}
              className="w-full rounded-xl border border-[#e6e3dc] bg-[#f6f5f2]/60 px-3.5 py-2.5 text-sm font-medium text-[#141519] focus:border-[#881337] focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            >
              <option value="All">All Levels</option>
              {SKILL_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </div>

          <div className="relative md:col-span-2">
            <ArrowUpDown className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#575b66]" />
            <label htmlFor="sort-offers" className="sr-only">
              Sort offers
            </label>
            <select
              id="sort-offers"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="w-full rounded-xl border border-[#e6e3dc] bg-[#f6f5f2]/60 py-2.5 pl-9 pr-3 text-sm font-medium text-[#141519] focus:border-[#881337] focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            >
              <option value="featured">Available</option>
              <option value="credits-asc">Credits: Low–High</option>
              <option value="credits-desc">Credits: High–Low</option>
              <option value="rating-desc">Top Rated</option>
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#575b66] dark:text-zinc-400">
          <span>
            Showing <strong className="text-[#141519] dark:text-white">{filteredOffers.length}</strong>{' '}
            of {state.offers.length} offers
            {maxCredits < 5 ? ` (up to ${maxCredits} cr)` : ''}
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 font-semibold text-[#881337] hover:underline dark:text-rose-400"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset filters
            </button>
          )}
        </div>
      </div>

      {/* Results Grid */}
      {filteredOffers.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-[#d6d1c7] bg-white p-12 text-center dark:border-zinc-700 dark:bg-[#141418]">
          <Search className="mx-auto h-8 w-8 text-[#575b66]" />
          <h2 className="mt-3 font-display text-lg font-bold text-[#141519] dark:text-white">
            No matching skill offers
          </h2>
          <p className="mt-1 text-xs text-[#575b66] dark:text-zinc-400">
            Clear your search or filters to browse all available sessions.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#141519] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#881337] dark:bg-white dark:text-[#141519]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Show All Offers
          </button>
        </div>
      ) : (
        <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredOffers.map((offer, idx) => (
            <OfferCard
              key={offer.id}
              offer={offer}
              index={idx}
              onSelect={(o) => setSelectedOffer(o)}
            />
          ))}
        </div>
      )}

      {/* Top Mentors */}
      <AnimationCard index={0} hoverable={false} className="mt-10 p-5">
        <div className="flex items-center gap-2">
          <Trophy className="h-4 w-4 text-[#881337] dark:text-rose-400" />
          <h2 className="font-display text-sm font-bold text-[#141519] dark:text-white">
            Top Mentors
          </h2>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {topMentors.map((entry, idx) => (
            <div
              key={entry.member.id}
              className="flex items-center justify-between rounded-xl border border-[#ece9e2] bg-[#f6f5f2]/75 p-3 dark:border-zinc-800 dark:bg-zinc-950"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="font-mono-code text-xs font-bold text-[#575b66]">#{idx + 1}</span>
                <MemberAvatar member={entry.member} size="sm" />
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-[#141519] dark:text-white">
                    {entry.member.name}
                  </p>
                  <p className="text-[11px] text-[#575b66] dark:text-zinc-400">
                    {entry.completedSessions} completed · {entry.creditsEarned} cr
                  </p>
                </div>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#881337] dark:text-rose-400">
                <Star className="h-3.5 w-3.5 fill-current" />
                {entry.averageRating ?? 'New'}
              </span>
            </div>
          ))}
        </div>
      </AnimationCard>

      <BookingModal offer={selectedOffer} onClose={() => setSelectedOffer(null)} />
    </div>
  );
};
