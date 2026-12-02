import type { ButtonHTMLAttributes } from 'react';

export type BadgeTone = 'green' | 'gray' | 'yellow' | 'blue' | 'red' | 'accent';

interface BadgeProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone: BadgeTone;
}

export const BADGE_TONE_CLASSES: Record<BadgeTone, string> = {
  green: 'bg-green-100 text-green-700 dark:bg-green-400/10 dark:text-green-300',
  gray: 'bg-gray-100 text-gray-700 dark:bg-white/10 dark:text-slate-300',
  yellow: 'bg-yellow-100 text-yellow-700 dark:bg-amber-400/10 dark:text-amber-300',
  blue: 'bg-blue-100 text-blue-700 dark:bg-blue-400/10 dark:text-blue-300',
  red: 'bg-red-100 text-red-700 dark:bg-red-400/10 dark:text-red-300',
  accent: 'bg-accent-100 text-accent-700 dark:bg-accent-400/10 dark:text-accent-300',
};

const BADGE_HOVER_CLASSES: Record<BadgeTone, string> = {
  green: 'hover:bg-green-200 dark:hover:bg-green-400/20',
  gray: 'hover:bg-gray-200 dark:hover:bg-white/15',
  yellow: 'hover:bg-yellow-200 dark:hover:bg-amber-400/20',
  blue: 'hover:bg-blue-200 dark:hover:bg-blue-400/20',
  red: 'hover:bg-red-200 dark:hover:bg-red-400/20',
  accent: 'hover:bg-accent-200 dark:hover:bg-accent-400/20',
};

export default function Badge({ tone, className = '', onClick, children, ...rest }: BadgeProps) {
  const classes = `text-xs font-medium px-3 py-1 rounded-full ${BADGE_TONE_CLASSES[tone]} ${className}`;

  if (onClick) {
    return (
      <button
        onClick={onClick}
        className={`${classes} transition-colors ${BADGE_HOVER_CLASSES[tone]}`}
        {...rest}
      >
        {children}
      </button>
    );
  }

  return <span className={classes}>{children}</span>;
}
