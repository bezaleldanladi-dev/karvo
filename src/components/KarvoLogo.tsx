interface KarvoLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'watermark';
  tone?: 'dark' | 'light' | 'muted';
  animated?: boolean;
  className?: string;
  imgClassName?: string;
}

const SIZE_CLASSES: Record<NonNullable<KarvoLogoProps['size']>, string> = {
  sm: 'h-5 sm:h-7',
  md: 'h-7 sm:h-9',
  lg: 'h-9 sm:h-11',
  watermark: 'h-16 sm:h-24 lg:h-32',
};

export function KarvoLogo({
  size = 'md',
  tone = 'dark',
  animated = true,
  className = '',
  imgClassName = '',
}: KarvoLogoProps) {
  const heightClass = SIZE_CLASSES[size];
  const imgFilter =
    tone === 'light'
      ? 'brightness-0 invert'
      : tone === 'muted'
      ? 'opacity-15'
      : '';

  return (
    <span
      className={`group relative inline-flex items-center select-none shrink-0 ${
        animated ? 'karvo-logo-glide' : ''
      } ${className}`}
    >
      <img
        src="/assets/karvo-logo.png"
        alt={tone === 'muted' ? '' : 'Karvo Automobile'}
        className={`${heightClass} w-auto object-contain block ${imgFilter} ${imgClassName}`}
      />
      {animated && tone !== 'muted' && (
        <span
          aria-hidden="true"
          className="karvo-logo-sheen pointer-events-none absolute inset-0"
        />
      )}
    </span>
  );
}
