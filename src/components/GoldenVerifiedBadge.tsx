interface GoldenVerifiedBadgeProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  label?: string;
  darkSurface?: boolean;
}

export function GoldenVerifiedBadge({
  size = 'sm',
  showLabel = false,
  label = 'Super Admin',
  darkSurface = false,
}: GoldenVerifiedBadgeProps) {
  const iconDims =
    size === 'xs'
      ? 'w-3.5 h-3.5'
      : size === 'sm'
      ? 'w-4 h-4'
      : size === 'md'
      ? 'w-5 h-5'
      : 'w-6 h-6';

  const gradId = `karvo-gold-seal-${size}-${darkSurface ? 'dark' : 'light'}`;

  const seal = (
    <svg
      viewBox="0 0 24 24"
      className={`${iconDims} shrink-0 drop-shadow-[0_1px_2px_rgba(180,83,9,0.35)]`}
      aria-label="Golden Verified Super Admin Badge"
      role="img"
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="45%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>
      {/* Scalloped Verified Seal */}
      <path
        fill={`url(#${gradId})`}
        stroke="#92400E"
        strokeWidth="0.6"
        d="M12 1.75l2.22 1.46 2.65-.2 1.07 2.43 2.38 1.18-.28 2.64 1.4 2.26-1.4 2.26.28 2.64-2.38 1.18-1.07 2.43-2.65-.2L12 22.25l-2.22-1.46-2.65.2-1.07-2.43-2.38-1.18.28-2.64-1.4-2.26 1.4-2.26-.28-2.64 2.38-1.18 1.07-2.43 2.65.2L12 1.75z"
      />
      {/* Crisp Checkmark */}
      <path
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M8.7 12.3l2.2 2.2 4.6-4.8"
      />
    </svg>
  );

  if (!showLabel) {
    return (
      <span
        title="Verified KARVO Super Admin"
        className="inline-flex items-center justify-center shrink-0"
      >
        {seal}
      </span>
    );
  }

  return (
    <span
      title="Verified KARVO Super Admin"
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold border shrink-0 ${
        darkSurface
          ? 'bg-amber-500/15 text-amber-300 border-amber-400/40'
          : 'bg-amber-50 text-amber-900 border-amber-300/80'
      }`}
    >
      {seal}
      <span>{label}</span>
    </span>
  );
}
