import React from 'react';
import { Link } from 'react-router-dom';
import { STUDENT_NAME, STUDENT_ROLL_NUMBER } from '../../config/appConfig';

export const Footer: React.FC = () => {
  return (
    <footer className="relative z-10 mt-auto border-t border-[#e6e3dc] bg-white/90 py-5 backdrop-blur-sm dark:border-zinc-800 dark:bg-[#0b0b0e]/90">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 sm:px-6 md:flex-row lg:px-8">
        <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-[#575b66] md:justify-start dark:text-zinc-400">
          <span className="font-display font-bold text-[#141519] dark:text-white">SkillSwap</span>
          <span>·</span>
          <span>{STUDENT_NAME}</span>
          <span>·</span>
          <span className="font-mono-code font-semibold text-[#881337] dark:text-rose-400">
            Roll No: {STUDENT_ROLL_NUMBER}
          </span>
        </div>

        <p className="text-xs text-[#575b66] dark:text-zinc-400">
          Teach one hour. Learn one hour. Keep every credit honest.
        </p>

        <div className="flex items-center gap-5 text-xs font-medium text-[#575b66] dark:text-zinc-400">
          <Link to="/marketplace" className="transition hover:text-[#881337] dark:hover:text-rose-400">
            Marketplace
          </Link>
          <Link to="/wallet" className="transition hover:text-[#881337] dark:hover:text-rose-400">
            Wallet
          </Link>
          <Link to="/sessions" className="transition hover:text-[#881337] dark:hover:text-rose-400">
            My Sessions
          </Link>
          <Link to="/mentor" className="transition hover:text-[#881337] dark:hover:text-rose-400">
            Mentor Desk
          </Link>
        </div>
      </div>
    </footer>
  );
};
