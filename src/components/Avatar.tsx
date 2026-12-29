import { useState } from 'react';
import { getInitials } from '../utils/formatting';

interface AvatarProps {
  name: string;
  src?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZES = {
  sm: 'h-7 w-7 text-[11px]',
  md: 'h-9 w-9 text-xs',
  lg: 'h-16 w-16 text-xl',
};

const BG_PALETTE = [
  'bg-[#FFE14D] text-[#111111]',
  'bg-[#93D5FF] text-[#111111]',
  'bg-[#B8F36A] text-[#111111]',
  'bg-[#FF9F7A] text-[#111111]',
];

function pickBg(name: string): string {
  let sum = 0;
  for (let i = 0; i < name.length; i += 1) sum += name.charCodeAt(i);
  return BG_PALETTE[sum % BG_PALETTE.length];
}

export function Avatar({ name, src, size = 'md', className = '' }: AvatarProps) {
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${SIZES[size]} rounded-[4px] border-2 border-[var(--td-border)] object-cover shrink-0 bg-[var(--td-surface-muted)] ${className}`}
      />
    );
  }

  return (
    <span
      aria-label={name}
      className={`${SIZES[size]} ${pickBg(name)} inline-flex items-center justify-center rounded-[4px] border-2 border-[var(--td-border)] font-display font-bold shrink-0 select-none ${className}`}
    >
      {getInitials(name)}
    </span>
  );
}
