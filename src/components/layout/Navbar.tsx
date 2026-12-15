import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  ChevronDown,
  Coins,
  Menu,
  Moon,
  RotateCcw,
  Search,
  Sun,
  X,
} from 'lucide-react';
import { useSkillSwap } from '../../context/SkillSwapContext';
import { getMemberBalance } from '../../services/skillSwapService';
import { ConfirmModal } from '../ui/ConfirmModal';
import { MemberAvatar } from '../ui/MemberAvatar';

const NAV_ITEMS = [
  { to: '/', label: 'Home' },
  { to: '/marketplace', label: 'Marketplace' },
  { to: '/wallet', label: 'Wallet' },
  { to: '/sessions', label: 'My Sessions' },
  { to: '/mentor', label: 'Mentor Desk' },
];

export const Navbar: React.FC = () => {
  const { state, currentMember, currentBalance, theme, toggleTheme, switchMember, resetDemo } =
    useSkillSwap();
  const location = useLocation();
  const navigate = useNavigate();

  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);

  const switcherRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (switcherRef.current && !switcherRef.current.contains(e.target as Node)) {
        setSwitcherOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
    setSwitcherOpen(false);
    setSearchOpen(false);
  }, [location.pathname]);

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = quickQuery.trim();
    setSearchOpen(false);
    navigate(q ? `/marketplace?q=${encodeURIComponent(q)}` : '/marketplace');
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-black/5 bg-[#f6f5f2]/85 backdrop-blur-xl transition-colors dark:border-zinc-800/80 dark:bg-[#0b0b0e]/85">
        <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          {/* Left Brand */}
          <Link to="/" className="group flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-sm font-extrabold text-white shadow-xs transition-transform group-hover:scale-105 dark:bg-white dark:text-slate-900">
              S
            </div>
            <span className="font-display text-sm font-extrabold tracking-[0.14em] text-slate-900 uppercase dark:text-white">
              SkillSwap
            </span>
          </Link>

          {/* Center Floating Pill Nav */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-1 rounded-full border border-white bg-white/90 p-1.5 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.16)] lg:flex dark:border-zinc-800 dark:bg-zinc-900/95"
          >
            {NAV_ITEMS.map((item) => {
              const active =
                item.to === '/'
                  ? location.pathname === '/'
                  : location.pathname.startsWith(item.to);
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={`relative rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'text-rose-900 dark:text-white'
                      : 'text-slate-600 hover:text-slate-950 dark:text-zinc-400 dark:hover:text-zinc-100'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="floating-pill-nav"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-rose-50/90 ring-1 ring-rose-200/70 dark:bg-zinc-800 dark:ring-zinc-700"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            {/* Search Circle Button */}
            <div className="relative" ref={searchRef}>
              <button
                type="button"
                onClick={() => setSearchOpen((v) => !v)}
                aria-label="Quick search skills or mentors"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white bg-white/90 text-slate-700 shadow-xs transition hover:bg-white dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
              >
                <Search className="h-4 w-4" />
              </button>

              <AnimatePresence>
                {searchOpen && (
                  <motion.form
                    initial={{ opacity: 0, y: 6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.97 }}
                    transition={{ duration: 0.14 }}
                    onSubmit={handleQuickSearch}
                    className="absolute right-0 mt-2 flex w-72 items-center gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl dark:border-zinc-800 dark:bg-zinc-900"
                  >
                    <input
                      type="text"
                      autoFocus
                      value={quickQuery}
                      onChange={(e) => setQuickQuery(e.target.value)}
                      placeholder="Search skill or mentor..."
                      className="min-w-0 flex-1 bg-transparent px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-white"
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white dark:bg-white dark:text-slate-900"
                    >
                      Go
                    </button>
                  </motion.form>
                )}
              </AnimatePresence>
            </div>

            {/* Theme Toggle Circle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white bg-white/90 text-slate-700 shadow-xs transition hover:bg-white dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
            >
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>

            {/* Reset Demo Circle */}
            <button
              type="button"
              onClick={() => setResetModalOpen(true)}
              title="Reset Demo Data"
              aria-label="Reset Demo Data"
              className="hidden h-9 w-9 items-center justify-center rounded-full border border-white bg-white/90 text-slate-700 shadow-xs transition hover:text-rose-700 sm:inline-flex dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:text-rose-400"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>

            {/* Dark Pill Member Switcher */}
            <div className="relative" ref={switcherRef}>
              <button
                type="button"
                onClick={() => setSwitcherOpen((o) => !o)}
                aria-expanded={switcherOpen}
                aria-label="Switch demo member"
                className="flex items-center gap-2 rounded-full bg-slate-900 py-1 pl-1.5 pr-3 text-left text-white shadow-sm transition hover:bg-slate-800 dark:bg-zinc-100 dark:text-slate-900 dark:hover:bg-white"
              >
                <MemberAvatar member={currentMember} size="xs" />
                <div className="hidden min-w-0 sm:block">
                  <p className="max-w-[115px] truncate text-xs font-semibold">
                    {currentMember.name}
                  </p>
                </div>
                <span className="rounded-full bg-white/15 px-2 py-0.5 font-mono-code text-[11px] font-semibold dark:bg-slate-900/15">
                  {currentBalance} cr
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 opacity-70 transition-transform ${
                    switcherOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <AnimatePresence>
                {switcherOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.97 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 mt-2 w-80 origin-top-right rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl dark:border-zinc-800 dark:bg-zinc-900"
                  >
                    <div className="border-b border-slate-100 px-3 py-2 dark:border-zinc-800">
                      <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-zinc-400">
                        Switch Demo Member
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500 dark:text-zinc-400">
                        Test both learner and mentor perspectives without login.
                      </p>
                    </div>
                    <div className="mt-1.5 max-h-80 space-y-1 overflow-y-auto">
                      {state.members.map((member) => {
                        const bal = getMemberBalance(state, member.id);
                        const isSelected = member.id === currentMember.id;
                        return (
                          <button
                            key={member.id}
                            type="button"
                            onClick={() => {
                              switchMember(member.id);
                              setSwitcherOpen(false);
                            }}
                            className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition ${
                              isSelected
                                ? 'bg-rose-50/80 text-slate-950 dark:bg-zinc-800 dark:text-white'
                                : 'hover:bg-slate-50 dark:hover:bg-zinc-800/60'
                            }`}
                          >
                            <MemberAvatar member={member} size="sm" />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <span className="truncate text-sm font-medium text-slate-900 dark:text-white">
                                  {member.name}
                                </span>
                                {isSelected && (
                                  <Check className="h-3.5 w-3.5 shrink-0 text-rose-700 dark:text-rose-400" />
                                )}
                              </div>
                              <p className="truncate text-[11px] text-slate-500 dark:text-zinc-400">
                                {member.roleTitle}
                              </p>
                            </div>
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 font-mono-code text-xs font-semibold text-slate-700 dark:bg-zinc-800 dark:text-zinc-200">
                              <Coins className="h-3 w-3 opacity-60" />
                              {bal}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Mobile Hamburger */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white bg-white/90 text-slate-700 shadow-xs lg:hidden dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border-t border-slate-200/80 bg-white px-4 pb-4 pt-2 lg:hidden dark:border-zinc-800 dark:bg-zinc-950"
            >
              <div className="space-y-1">
                {NAV_ITEMS.map((item) => {
                  const active =
                    item.to === '/'
                      ? location.pathname === '/'
                      : location.pathname.startsWith(item.to);
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      className={`block rounded-xl px-3 py-2 text-sm font-medium ${
                        active
                          ? 'bg-rose-50 text-rose-900 dark:bg-zinc-800 dark:text-white'
                          : 'text-slate-700 hover:bg-slate-50 dark:text-zinc-300 dark:hover:bg-zinc-900'
                      }`}
                    >
                      {item.label}
                    </NavLink>
                  );
                })}
              </div>
              <div className="mt-3 border-t border-slate-100 pt-3 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setResetModalOpen(true);
                  }}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/70 px-3 py-2 text-xs font-semibold text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-300"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Demo Data
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <ConfirmModal
        open={resetModalOpen}
        title="Reset Demo Dataset?"
        description="This restores all 6 demo members (10 starting credits each), 14 seeded skill offers, bookings, ratings, and transaction ledgers."
        confirmLabel="Restore Demo Data"
        cancelLabel="Cancel"
        tone="danger"
        onConfirm={resetDemo}
        onClose={() => setResetModalOpen(false)}
      />
    </>
  );
};
