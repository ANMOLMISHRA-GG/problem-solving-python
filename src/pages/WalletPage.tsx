import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Coins,
  Download,
  RotateCcw,
  ShieldCheck,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { AnimationCard } from '../components/ui/AnimationCard';
import { MemberAvatar } from '../components/ui/MemberAvatar';
import { useSkillSwap } from '../context/SkillSwapContext';
import { exportLedgerToCsv } from '../services/skillSwapService';
import type { TransactionType } from '../types/skillswap';
import { formatSessionDateTime } from '../utils/formatters';

export const WalletPage: React.FC = () => {
  const { currentMember, currentWallet, pushToast } = useSkillSwap();
  const [typeFilter, setTypeFilter] = useState<'All' | TransactionType>('All');

  const filteredTransactions = useMemo(() => {
    if (typeFilter === 'All') return currentWallet.transactions;
    return currentWallet.transactions.filter((tx) => tx.type === typeFilter);
  }, [currentWallet.transactions, typeFilter]);

  const handleExportCsv = () => {
    const csv = exportLedgerToCsv(currentMember.name, currentWallet.transactions);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `skillswap-ledger-${currentMember.id}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({
      type: 'success',
      title: 'Ledger Exported',
      description: `Downloaded CSV for ${currentMember.name}.`,
    });
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#e6e3dc] pb-6 sm:flex-row sm:items-end dark:border-zinc-800">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#141519] dark:text-white">
            Credit Wallet
          </h1>
          <p className="mt-1 text-sm text-[#575b66] dark:text-zinc-400">
            Live balance and verified transaction ledger.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center justify-center gap-2 rounded-full border border-[#e6e3dc] bg-white px-4 py-2 text-xs font-semibold text-[#141519] transition hover:border-[#cfc9be] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
        >
          <Download className="h-3.5 w-3.5" />
          Export CSV
        </button>
      </div>

      {/* Summary Cards */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <AnimationCard index={0} className="!bg-[#141519] p-5 text-white dark:!bg-zinc-900">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold tracking-wider text-zinc-300 uppercase">
              Balance
            </span>
            <Wallet className="h-4 w-4 text-rose-300" />
          </div>
          <p className="mt-3 font-mono-code text-3xl font-extrabold">
            {currentWallet.balance} <span className="text-sm font-medium text-zinc-400">cr</span>
          </p>
          <p className="mt-2 text-xs text-zinc-400">
            {currentWallet.initialCredits} start{' '}
            {currentWallet.balance - currentWallet.initialCredits >= 0 ? '+' : ''}
            {currentWallet.balance - currentWallet.initialCredits} net
          </p>
        </AnimationCard>

        <AnimationCard index={1} className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold tracking-wider text-[#575b66] uppercase">
              Earned
            </span>
            <TrendingUp className="h-4 w-4 text-[#2b547e] dark:text-sky-400" />
          </div>
          <p className="mt-3 font-mono-code text-3xl font-extrabold text-[#2b547e] dark:text-sky-400">
            +{currentWallet.totalEarned}
          </p>
          <p className="mt-2 text-xs text-[#575b66] dark:text-zinc-400">From completed mentoring</p>
        </AnimationCard>

        <AnimationCard index={2} className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold tracking-wider text-[#575b66] uppercase">
              Spent
            </span>
            <ArrowUpRight className="h-4 w-4 text-[#881337] dark:text-rose-400" />
          </div>
          <p className="mt-3 font-mono-code text-3xl font-extrabold text-[#881337] dark:text-rose-400">
            -{currentWallet.totalSpent}
          </p>
          <p className="mt-2 text-xs text-[#575b66] dark:text-zinc-400">Across booked sessions</p>
        </AnimationCard>

        <AnimationCard index={3} className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold tracking-wider text-[#575b66] uppercase">
              Refunded
            </span>
            <RotateCcw className="h-4 w-4 text-[#575b66]" />
          </div>
          <p className="mt-3 font-mono-code text-3xl font-extrabold text-[#141519] dark:text-white">
            +{currentWallet.totalRefunded}
          </p>
          <p className="mt-2 text-xs text-[#575b66] dark:text-zinc-400">2-hour policy refunds</p>
        </AnimationCard>
      </div>

      {/* Member & Reconciliation */}
      <AnimationCard index={4} hoverable={false} className="mt-6 p-4 sm:p-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <MemberAvatar member={currentMember} size="md" />
            <div>
              <p className="font-display text-sm font-bold text-[#141519] dark:text-white">
                {currentMember.name}
              </p>
              <p className="text-xs text-[#575b66] dark:text-zinc-400">{currentMember.roleTitle}</p>
            </div>
          </div>
          <div className="inline-flex shrink-0 items-center gap-2 rounded-full border border-[#e6e3dc] bg-[#f6f5f2] px-3.5 py-1.5 text-xs font-semibold text-[#141519] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200">
            <ShieldCheck className="h-4 w-4 text-[#881337] dark:text-rose-400" />
            Ledger Reconciled: {currentWallet.initialCredits} + (
            {currentWallet.balance - currentWallet.initialCredits}) = {currentWallet.balance} cr
          </div>
        </div>
      </AnimationCard>

      {/* Transaction Ledger */}
      <AnimationCard index={5} hoverable={false} className="mt-6">
        <div className="flex flex-col justify-between gap-3 border-b border-[#ece9e2] p-5 sm:flex-row sm:items-center dark:border-zinc-800">
          <h2 className="font-display text-base font-bold text-[#141519] dark:text-white">
            Transaction Ledger ({filteredTransactions.length})
          </h2>

          <div className="flex flex-wrap gap-1.5">
            {(['All', 'Booking', 'Refund', 'Earning'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setTypeFilter(tab)}
                className={`rounded-full px-3.5 py-1 text-xs font-semibold transition ${
                  typeFilter === tab
                    ? 'bg-[#141519] text-white dark:bg-white dark:text-[#141519]'
                    : 'border border-[#e6e3dc] bg-[#f6f5f2] text-[#575b66] hover:text-[#141519] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {filteredTransactions.length === 0 ? (
          <div className="p-12 text-center">
            <Coins className="mx-auto h-8 w-8 text-[#575b66]" />
            <p className="mt-3 font-display text-sm font-bold text-[#141519] dark:text-white">
              No transactions yet
            </p>
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#ece9e2] text-[11px] font-semibold tracking-wider text-[#575b66] uppercase dark:border-zinc-800 dark:text-zinc-400">
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3">Type</th>
                    <th className="px-5 py-3">Session</th>
                    <th className="px-5 py-3">Booking ID</th>
                    <th className="px-5 py-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ece9e2] dark:divide-zinc-800">
                  {filteredTransactions.map((tx) => {
                    const isPositive = tx.amount > 0;
                    return (
                      <tr
                        key={tx.id}
                        className="transition hover:bg-[#f6f5f2]/60 dark:hover:bg-zinc-900/60"
                      >
                        <td className="whitespace-nowrap px-5 py-3.5 text-xs text-[#575b66] dark:text-zinc-400">
                          {formatSessionDateTime(tx.createdAt)}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              tx.type === 'Booking'
                                ? 'bg-rose-50 text-[#881337] dark:bg-rose-950/60 dark:text-rose-300'
                                : 'bg-[#f6f5f2] text-[#141519] dark:bg-zinc-800 dark:text-zinc-200'
                            }`}
                          >
                            {tx.type === 'Booking' ? (
                              <ArrowUpRight className="h-3 w-3" />
                            ) : (
                              <ArrowDownLeft className="h-3 w-3" />
                            )}
                            {tx.type}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          <p className="text-xs font-semibold text-[#141519] dark:text-white">
                            {tx.sessionTitle}
                          </p>
                          <p className="text-[11px] text-[#575b66] dark:text-zinc-400">
                            {tx.description}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5 font-mono-code text-xs font-semibold text-[#881337] dark:text-rose-400">
                          {tx.bookingId}
                        </td>
                        <td
                          className={`whitespace-nowrap px-5 py-3.5 text-right font-mono-code text-sm font-bold ${
                            isPositive
                              ? 'text-[#141519] dark:text-white'
                              : tx.amount === 0
                                ? 'text-[#575b66]'
                                : 'text-[#881337] dark:text-rose-400'
                          }`}
                        >
                          {isPositive ? `+${tx.amount}` : tx.amount} cr
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-[#ece9e2] md:hidden dark:divide-zinc-800">
              {filteredTransactions.map((tx) => {
                const isPositive = tx.amount > 0;
                return (
                  <div key={tx.id} className="space-y-1.5 p-4">
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-[#f6f5f2] px-2.5 py-0.5 text-[11px] font-semibold text-[#141519] dark:bg-zinc-800 dark:text-zinc-200">
                        {tx.type}
                      </span>
                      <span
                        className={`font-mono-code text-sm font-bold ${
                          isPositive
                            ? 'text-[#141519] dark:text-white'
                            : 'text-[#881337] dark:text-rose-400'
                        }`}
                      >
                        {isPositive ? `+${tx.amount}` : tx.amount} cr
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-[#141519] dark:text-white">
                      {tx.sessionTitle}
                    </p>
                    <div className="flex items-center justify-between text-[11px] text-[#575b66] dark:text-zinc-400">
                      <span>{formatSessionDateTime(tx.createdAt)}</span>
                      <span className="font-mono-code font-semibold text-[#881337] dark:text-rose-400">
                        {tx.bookingId}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </AnimationCard>
    </div>
  );
};
