import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CalendarClock,
  Coins,
  Compass,
  Layers,
  Search,
  ShieldCheck,
  Star,
  Wallet,
} from 'lucide-react';
import { BookingModal } from '../components/booking/BookingModal';
import { HeroCornerVideo } from '../components/hero/HeroCornerVideo';
import { OfferCard } from '../components/marketplace/OfferCard';
import { AnimationCard } from '../components/ui/AnimationCard';
import {
  AnimatedCounter,
  MagneticWrap,
  MarqueeAnimation,
  SplitTextAnimation,
} from '../components/ui/Animations';
import { MemberAvatar } from '../components/ui/MemberAvatar';
import { STUDENT_NAME, STUDENT_ROLL_NUMBER } from '../config/appConfig';
import { useSkillSwap } from '../context/SkillSwapContext';
import {
  getOpenSlotsCount,
  getTopMentorsLeaderboard,
  SKILL_CATEGORIES,
} from '../services/skillSwapService';
import type { SkillCategory, SkillOffer } from '../types/skillswap';

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Discover a skill',
    description: 'Filter peer offers by topic, level, and open 7-day slots.',
  },
  {
    step: '02',
    title: 'Exchange time credits',
    description: 'Start with 10 credits. Fair 2-hour cancellation refund policy.',
  },
  {
    step: '03',
    title: 'Learn and teach',
    description: 'Mentors earn on completion. Learners leave verified ratings.',
  },
];

export const LandingPage: React.FC = () => {
  const { state, currentBalance, nowMs } = useSkillSwap();
  const navigate = useNavigate();

  const [finderQuery, setFinderQuery] = useState('');
  const [finderCategory, setFinderCategory] = useState<'All' | SkillCategory>('All');
  const [finderMaxCredits, setFinderMaxCredits] = useState<string>('5');
  const [previewCategory, setPreviewCategory] = useState<'All' | SkillCategory>('All');
  const [selectedOffer, setSelectedOffer] = useState<SkillOffer | null>(null);

  const liveStats = useMemo(() => {
    const totalOffers = state.offers.length;
    const totalOpenSlots = state.offers.reduce(
      (sum, o) => sum + getOpenSlotsCount(o, nowMs),
      0
    );
    const completedSessions = state.bookings.filter((b) => b.status === 'Completed').length;
    const totalMembers = state.members.length;
    return { totalOffers, totalOpenSlots, completedSessions, totalMembers };
  }, [state, nowMs]);

  const featuredOffers = useMemo(() => {
    const filtered =
      previewCategory === 'All'
        ? state.offers
        : state.offers.filter((o) => o.category === previewCategory);
    return filtered.slice(0, 4);
  }, [state.offers, previewCategory]);

  const topMentors = useMemo(() => getTopMentorsLeaderboard(state).slice(0, 3), [state]);

  const handleFinderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (finderQuery.trim()) params.set('q', finderQuery.trim());
    if (finderCategory !== 'All') params.set('category', finderCategory);
    if (finderMaxCredits !== '5') params.set('maxCredits', finderMaxCredits);
    const qs = params.toString();
    navigate(qs ? `/marketplace?${qs}` : '/marketplace');
  };

  return (
    <div>
      {/* EDITORIAL HERO */}
      <section className="bg-editorial-wash relative overflow-hidden pb-14 pt-4 sm:pb-16 sm:pt-6">
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-4 lg:grid-cols-12 lg:gap-0">
            <div className="relative z-10 lg:col-span-5 lg:py-8">
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="inline-flex items-center gap-2.5 rounded-full border border-[#e6e3dc] bg-white px-4 py-1.5 text-[11px] font-semibold tracking-[0.12em] text-[#881337] uppercase shadow-xs dark:border-zinc-800 dark:bg-zinc-900 dark:text-rose-400"
              >
                <span>Peer Time-Credit Exchange</span>
                <span className="h-px w-4 bg-[#881337]/40 dark:bg-rose-400/40" />
                <span className="font-mono-code">
                  {STUDENT_NAME} · {STUDENT_ROLL_NUMBER}
                </span>
              </motion.div>

              <h1 className="mt-6 font-display text-4xl font-extrabold leading-[1.06] tracking-tight text-[#141519] sm:text-5xl lg:text-[3.35rem] dark:text-white">
                <SplitTextAnimation text="Your Skills Are Someone Else's" delay={0.05} />{' '}
                <span className="inline-block overflow-hidden align-bottom">
                  <motion.span
                    initial={{ y: '110%', opacity: 0 }}
                    animate={{ y: '0%', opacity: 1 }}
                    transition={{ duration: 0.7, delay: 0.32, ease: [0.16, 1, 0.3, 1] }}
                    className="font-editorial inline-block font-semibold italic text-[#881337] dark:text-rose-400"
                  >
                    Superpower.
                  </motion.span>
                </span>
              </h1>

              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.38, ease: [0.16, 1, 0.3, 1] }}
                className="mt-5 text-sm font-medium text-[#575b66] sm:text-base dark:text-zinc-300"
              >
                <AnimatedCounter value={liveStats.totalOffers} /> Skill Offers &nbsp;·&nbsp;{' '}
                <AnimatedCounter value={liveStats.totalOpenSlots} /> Open Slots &nbsp;·&nbsp;{' '}
                <AnimatedCounter value={liveStats.totalMembers} /> Demo Members &nbsp;·&nbsp;{' '}
                <AnimatedCounter value={liveStats.completedSessions} /> Completed Swaps
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.44, ease: [0.16, 1, 0.3, 1] }}
                className="mt-7 flex flex-wrap items-center gap-3.5"
              >
                <MagneticWrap>
                  <Link
                    to="/marketplace"
                    className="inline-flex items-center gap-2 rounded-full bg-[#141519] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#881337] dark:bg-white dark:text-[#141519] dark:hover:bg-rose-100"
                  >
                    Explore Skills
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </MagneticWrap>
                <MagneticWrap>
                  <Link
                    to="/sessions"
                    className="inline-flex items-center gap-2 rounded-full border border-[#e6e3dc] bg-white px-6 py-3 text-sm font-semibold text-[#141519] transition hover:border-[#cfc9be] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
                  >
                    Start Learning
                  </Link>
                </MagneticWrap>
              </motion.div>
            </div>

            <div className="lg:col-span-7">
              <HeroCornerVideo />
            </div>
          </div>

          {/* FLOATING 3-SEGMENT FINDER BAR (Sits cleanly below the full-view hero figure) */}
          <motion.form
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.48, ease: [0.16, 1, 0.3, 1] }}
            onSubmit={handleFinderSubmit}
            className="relative z-20 mt-4 rounded-3xl border border-[#e6e3dc] bg-white p-2 shadow-[0_18px_45px_-20px_rgba(20,21,25,0.14)] md:rounded-full lg:-mt-2 dark:border-zinc-800 dark:bg-[#141418]"
          >
            <div className="grid items-center gap-2 md:grid-cols-12">
              <div className="flex items-center gap-3 px-4 py-2.5 md:col-span-5 md:border-r md:border-[#ece9e2] dark:md:border-zinc-800">
                <Search className="h-4 w-4 shrink-0 text-[#2b547e] dark:text-sky-400" />
                <div className="min-w-0 flex-1">
                  <label
                    htmlFor="hero-finder-query"
                    className="block text-[11px] font-semibold text-[#141519] dark:text-zinc-200"
                  >
                    What do you want to learn?
                  </label>
                  <input
                    id="hero-finder-query"
                    type="text"
                    value={finderQuery}
                    onChange={(e) => setFinderQuery(e.target.value)}
                    placeholder="TypeScript, Figma, Guitar..."
                    className="mt-0.5 w-full bg-transparent text-xs text-[#141519] placeholder:text-[#575b66]/70 focus:outline-none dark:text-zinc-100"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3 px-4 py-2.5 md:col-span-3 md:border-r md:border-[#ece9e2] dark:md:border-zinc-800">
                <Compass className="h-4 w-4 shrink-0 text-[#2b547e] dark:text-sky-400" />
                <div className="min-w-0 flex-1">
                  <label
                    htmlFor="hero-finder-category"
                    className="block text-[11px] font-semibold text-[#141519] dark:text-zinc-200"
                  >
                    Category
                  </label>
                  <select
                    id="hero-finder-category"
                    value={finderCategory}
                    onChange={(e) => setFinderCategory(e.target.value as 'All' | SkillCategory)}
                    className="mt-0.5 w-full bg-transparent text-xs font-medium text-[#141519] focus:outline-none dark:text-zinc-100"
                  >
                    <option value="All">All Categories</option>
                    {SKILL_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-3 px-4 py-2.5 md:col-span-2">
                <Coins className="h-4 w-4 shrink-0 text-[#2b547e] dark:text-sky-400" />
                <div className="min-w-0 flex-1">
                  <label
                    htmlFor="hero-finder-credits"
                    className="block text-[11px] font-semibold text-[#141519] dark:text-zinc-200"
                  >
                    Budget
                  </label>
                  <select
                    id="hero-finder-credits"
                    value={finderMaxCredits}
                    onChange={(e) => setFinderMaxCredits(e.target.value)}
                    className="mt-0.5 w-full bg-transparent text-xs font-medium text-[#141519] focus:outline-none dark:text-zinc-100"
                  >
                    <option value="5">Up to 5 cr</option>
                    <option value="3">Up to 3 cr</option>
                    <option value="2">Up to 2 cr</option>
                    <option value="1">1 cr only</option>
                  </select>
                </div>
              </div>

              <div className="md:col-span-2">
                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#141519] px-5 py-3.5 text-xs font-semibold text-white transition hover:bg-[#881337] dark:bg-white dark:text-[#141519] dark:hover:bg-rose-100"
                >
                  Find Offers
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </motion.form>

          {/* 5-COLUMN CORE MODULES STRIP */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.54, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-20 mt-5 grid divide-y divide-[#ece9e2] rounded-3xl border border-[#e6e3dc] bg-white sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-5 lg:divide-x dark:divide-zinc-800 dark:border-zinc-800 dark:bg-[#141418]"
          >
            <Link
              to="/marketplace"
              className="flex items-center gap-3 px-5 py-4 transition hover:bg-[#f6f5f2]/60 lg:rounded-l-3xl dark:hover:bg-zinc-800/50"
            >
              <Compass className="h-4 w-4 shrink-0 text-[#2b547e] dark:text-sky-400" />
              <div>
                <p className="text-xs font-semibold text-[#141519] dark:text-white">
                  Marketplace
                </p>
                <p className="text-[11px] text-[#575b66] dark:text-zinc-400">
                  {liveStats.totalOffers} Offers
                </p>
              </div>
            </Link>

            <Link
              to="/wallet"
              className="flex items-center gap-3 px-5 py-4 transition hover:bg-[#f6f5f2]/60 dark:hover:bg-zinc-800/50"
            >
              <Wallet className="h-4 w-4 shrink-0 text-[#881337] dark:text-rose-400" />
              <div>
                <p className="text-xs font-semibold text-[#141519] dark:text-white">
                  Credit Wallet
                </p>
                <p className="text-[11px] text-[#575b66] dark:text-zinc-400">
                  {currentBalance} cr Balance
                </p>
              </div>
            </Link>

            <Link
              to="/sessions"
              className="flex items-center gap-3 px-5 py-4 transition hover:bg-[#f6f5f2]/60 dark:hover:bg-zinc-800/50"
            >
              <CalendarClock className="h-4 w-4 shrink-0 text-[#2b547e] dark:text-sky-400" />
              <div>
                <p className="text-xs font-semibold text-[#141519] dark:text-white">
                  Smart Booking
                </p>
                <p className="text-[11px] text-[#575b66] dark:text-zinc-400">
                  Max 3 · No Clash
                </p>
              </div>
            </Link>

            <Link
              to="/sessions"
              className="flex items-center gap-3 px-5 py-4 transition hover:bg-[#f6f5f2]/60 dark:hover:bg-zinc-800/50"
            >
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#881337] dark:text-rose-400" />
              <div>
                <p className="text-xs font-semibold text-[#141519] dark:text-white">
                  2-Hour Refund
                </p>
                <p className="text-[11px] text-[#575b66] dark:text-zinc-400">
                  100% Early · 50% Late
                </p>
              </div>
            </Link>

            <Link
              to="/mentor"
              className="flex items-center gap-3 px-5 py-4 transition hover:bg-[#f6f5f2]/60 lg:rounded-r-3xl dark:hover:bg-zinc-800/50"
            >
              <Layers className="h-4 w-4 shrink-0 text-[#2b547e] dark:text-sky-400" />
              <div>
                <p className="text-xs font-semibold text-[#141519] dark:text-white">
                  Mentor Desk
                </p>
                <p className="text-[11px] text-[#575b66] dark:text-zinc-400">
                  Paid on Completion
                </p>
              </div>
            </Link>
          </motion.div>
        </div>
      </section>

      {/* KINETIC MARQUEE */}
      <MarqueeAnimation
        items={[
          'Teach One Hour · Learn One Hour',
          'Keep Every Credit Honest',
          '10 Starting Credits',
          '2-Hour Refund Guarantee',
          'Max 3 Active Bookings',
          'Verified Peer Ratings',
        ]}
      />

      {/* FEATURED SKILL OFFERS (LARGE 2-COL ARCHITECTURAL CARDS + 1-LINE BRIEF) */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold tracking-wider text-[#2b547e] uppercase dark:text-sky-400">
              Live Exchange
            </p>
            <h2 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-[#141519] sm:text-3xl dark:text-white">
              Featured Skill Offers
            </h2>
          </div>
          <Link
            to="/marketplace"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#141519] transition hover:text-[#881337] dark:text-zinc-200 dark:hover:text-rose-400"
          >
            View all {liveStats.totalOffers} offers <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {(['All', ...SKILL_CATEGORIES] as const).map((category) => {
            const active = previewCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setPreviewCategory(category)}
                className={`relative rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'text-white dark:text-[#141519]'
                    : 'border border-[#e6e3dc] bg-white text-[#575b66] hover:text-[#141519] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="landing-category-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-[#141519] dark:bg-white"
                  />
                )}
                <span className="relative z-10">{category}</span>
              </button>
            );
          })}
        </div>

        <motion.div
          key={previewCategory}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="mt-7 grid gap-6 md:grid-cols-2"
        >
          {featuredOffers.map((offer, idx) => (
            <OfferCard
              key={offer.id}
              offer={offer}
              index={idx}
              variant="featured"
              onSelect={(o) => setSelectedOffer(o)}
            />
          ))}
        </motion.div>
      </section>

      {/* HOW IT WORKS & TOP MENTORS */}
      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-12">
          <AnimationCard index={0} hoverable={false} className="p-6 sm:p-7 lg:col-span-7">
            <h2 className="font-display text-lg font-bold text-[#141519] dark:text-white">
              How SkillSwap Works
            </h2>
            <p className="mt-1 text-xs text-[#575b66] dark:text-zinc-400">
              Teach one hour. Learn one hour. Keep every credit honest.
            </p>
            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              {HOW_IT_WORKS.map((item) => (
                <div
                  key={item.step}
                  className="rounded-xl border border-[#ece9e2] bg-[#f6f5f2]/75 p-4 dark:border-zinc-800 dark:bg-zinc-950"
                >
                  <span className="font-mono-code text-xs font-bold text-[#881337] dark:text-rose-400">
                    {item.step}
                  </span>
                  <h3 className="mt-2 font-display text-sm font-bold text-[#141519] dark:text-white">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#575b66] dark:text-zinc-400">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </AnimationCard>

          <AnimationCard index={1} hoverable={false} className="p-6 sm:p-7 lg:col-span-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#141519] dark:text-white">
                Top Mentors
              </h2>
              <Link
                to="/marketplace"
                className="text-xs font-semibold text-[#881337] hover:underline dark:text-rose-400"
              >
                Explore
              </Link>
            </div>
            <div className="mt-4 space-y-2.5">
              {topMentors.map((entry, idx) => (
                <div
                  key={entry.member.id}
                  className="flex items-center justify-between rounded-xl border border-[#ece9e2] bg-[#f6f5f2]/75 px-3.5 py-2.5 dark:border-zinc-800 dark:bg-zinc-950"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="font-mono-code text-xs font-semibold text-[#575b66]">
                      #{idx + 1}
                    </span>
                    <MemberAvatar member={entry.member} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#141519] dark:text-white">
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
        </div>
      </section>

      <BookingModal offer={selectedOffer} onClose={() => setSelectedOffer(null)} />
    </div>
  );
};
