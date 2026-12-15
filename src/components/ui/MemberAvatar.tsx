import React from 'react';
import type { Member } from '../../types/skillswap';

interface MemberAvatarProps {
  member: Pick<Member, 'name' | 'initials' | 'avatarColor'>;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES: Record<NonNullable<MemberAvatarProps['size']>, string> = {
  xs: 'h-7 w-7 text-[11px]',
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-12 w-12 text-base',
};

export const MemberAvatar: React.FC<MemberAvatarProps> = ({ member, size = 'md' }) => {
  return (
    <div
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-[#141519] font-display font-semibold tracking-tight text-[#f6f5f2] ring-1 ring-black/10 dark:bg-zinc-800 dark:text-white dark:ring-white/10 ${SIZE_CLASSES[size]}`}
    >
      {member.initials}
    </div>
  );
};
