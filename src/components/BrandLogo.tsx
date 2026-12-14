import React from 'react';

interface BrandLogoProps {
  variant?: 'light' | 'dark';
  subtitle?: string;
  compact?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'dark',
  subtitle,
  compact = false,
}) => {
  const rectFill = variant === 'dark' ? '#19324B' : '#102A43';
  const titleColor = variant === 'dark' ? 'text-on-deep-navy' : 'text-deep-navy';

  return (
    <div className="inline-flex items-center gap-gutter-sm min-w-0">
      <svg
        width={compact ? 30 : 32}
        height={compact ? 30 : 32}
        viewBox="0 0 32 32"
        fill="none"
        className="shrink-0"
        aria-hidden="true"
      >
        <rect width="32" height="32" rx="8" fill={rectFill} />
        <path
          d="M9 16C9 12.134 12.134 9 16 9C19.866 9 23 12.134 23 16C23 19.866 19.866 23 16 23"
          stroke="#FFFFFF"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle cx="16" cy="16" r="3" fill="#06B6D4" />
      </svg>
      {!compact && (
        <div className="flex flex-col min-w-0">
          <span className={`font-headline text-title-md leading-tight tracking-tight ${titleColor}`}>
            OMRAYA
          </span>
          {subtitle && (
            <span className="font-mono text-label-sm text-cyan-glow truncate">{subtitle}</span>
          )}
        </div>
      )}
    </div>
  );
};
