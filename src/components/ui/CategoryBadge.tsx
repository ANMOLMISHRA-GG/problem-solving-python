import React from 'react';
import {
  BookOpen,
  Code2,
  Compass,
  Languages,
  Music,
  Palette,
} from 'lucide-react';
import type { SkillCategory } from '../../types/skillswap';

export const CATEGORY_META: Record<
  SkillCategory,
  { icon: React.FC<{ className?: string }> }
> = {
  Programming: { icon: Code2 },
  Design: { icon: Palette },
  Languages: { icon: Languages },
  Music: { icon: Music },
  Academics: { icon: BookOpen },
  Productivity: { icon: Compass },
};

export const CategoryBadge: React.FC<{ category: SkillCategory }> = ({ category }) => {
  const Icon = CATEGORY_META[category].icon;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d9e2ec] bg-[#edf2f7] px-2.5 py-0.5 text-[11px] font-medium text-[#2b547e] dark:border-slate-700 dark:bg-slate-800/80 dark:text-sky-300">
      <Icon className="h-3 w-3 text-[#2b547e] dark:text-sky-300" />
      {category}
    </span>
  );
};
