import React from 'react';
import { cn } from '../../utils/helpers';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({
    className,
    variant = 'primary',
    size = 'md',
    loading = false,
    icon,
    iconPosition = 'left',
    disabled,
    children,
    ...props
  }, ref) => {
    const baseStyles =
      'inline-flex items-center justify-center font-medium rounded-[2px] transition-colors duration-150 focus:outline-none focus:ring-1 focus:ring-[#55aef2] focus:ring-offset-1 focus:ring-offset-transparent disabled:opacity-45 disabled:cursor-not-allowed';

    const variants = {
      primary: 'system-button-primary',
      secondary:
        'bg-[#e6edf5] text-[#0f172a] border border-[#c3d0e0] hover:bg-[#d7e2ef] dark:bg-[#111d2f] dark:text-[#e6edf5] dark:border-[#243954] dark:hover:bg-[#182942]',
      outline:
        'border border-[#b9c8db] text-[#1e324a] hover:bg-[#eaf1f8] hover:border-[#1d6eb8] dark:border-[#223751] dark:text-[#b9cde3] dark:hover:bg-[#101c2e] dark:hover:border-[#55aef2] dark:hover:text-[#edf5fc]',
      ghost:
        'text-[#465b73] hover:bg-[#e8eff7] hover:text-[#0f172a] dark:text-[#8fa3bd] dark:hover:bg-[#101c2e] dark:hover:text-[#edf5fc]',
      danger:
        'bg-[#3b1218] text-[#ffd4d8] border border-[#c6363f] hover:bg-[#521720] hover:border-[#e0525c] tracking-wide uppercase font-semibold',
    };

    const sizes = {
      sm: 'px-3 py-1.5 text-xs gap-1.5',
      md: 'px-4 py-2 text-sm gap-2',
      lg: 'px-5 py-2.5 text-sm gap-2',
    };

    return (
      <button
        ref={ref}
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        disabled={disabled || loading}
        {...props}
      >
        {loading ? (
          <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
        ) : iconPosition === 'left' && icon ? (
          <span>{icon}</span>
        ) : null}
        {children}
        {iconPosition === 'right' && icon && !loading ? (
          <span>{icon}</span>
        ) : null}
      </button>
    );
  }
);

Button.displayName = 'Button';
