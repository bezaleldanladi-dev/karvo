import { useState } from 'react';
import type { BodyType, VehicleMediaSlide } from '../types/marketplace';
import { KarvoLogo } from './KarvoLogo';

interface VehicleVisualProps {
  slide?: VehicleMediaSlide;
  title: string;
  bodyType?: BodyType;
  colorHex?: string;
  className?: string;
}

function renderBodySilhouette(bodyStyle: BodyType = 'Sedan', fillHex = '#334155') {
  if (bodyStyle === 'SUV' || bodyStyle === 'Crossover') {
    return (
      <svg viewBox="0 0 320 140" className="w-4/5 max-w-[260px] drop-shadow-md" aria-hidden="true">
        <ellipse cx="160" cy="118" rx="118" ry="9" fill="#0F172A" opacity="0.14" />
        <path
          d="M36 96 L42 68 C46 60 56 54 72 52 L106 32 C118 26 136 24 168 24 L216 24 C236 24 252 34 264 52 L280 58 C288 62 292 70 292 84 L292 96 Z"
          fill={fillHex}
        />
        <path
          d="M112 36 L166 34 C194 34 218 36 236 52 L100 54 Z"
          fill="#E2E8F0"
          opacity="0.88"
        />
        <rect x="166" y="34" width="4" height="20" fill={fillHex} />
        <circle cx="84" cy="98" r="21" fill="#0F172A" />
        <circle cx="84" cy="98" r="12" fill="#CBD5E1" />
        <circle cx="84" cy="98" r="5" fill="#475569" />
        <circle cx="242" cy="98" r="21" fill="#0F172A" />
        <circle cx="242" cy="98" r="12" fill="#CBD5E1" />
        <circle cx="242" cy="98" r="5" fill="#475569" />
        <rect x="276" y="64" width="12" height="8" rx="2" fill="#FEF3C7" />
      </svg>
    );
  }

  if (bodyStyle === 'Pickup') {
    return (
      <svg viewBox="0 0 320 140" className="w-4/5 max-w-[260px] drop-shadow-md" aria-hidden="true">
        <ellipse cx="160" cy="118" rx="122" ry="9" fill="#0F172A" opacity="0.14" />
        <path
          d="M28 96 L28 64 L118 64 L132 32 C140 26 154 24 180 24 L212 24 C228 24 242 36 254 54 L284 60 C292 64 294 72 294 86 L294 96 Z"
          fill={fillHex}
        />
        <path d="M140 34 L208 34 C220 34 232 42 242 54 L134 54 Z" fill="#E2E8F0" opacity="0.88" />
        <circle cx="80" cy="98" r="22" fill="#0F172A" />
        <circle cx="80" cy="98" r="13" fill="#CBD5E1" />
        <circle cx="244" cy="98" r="22" fill="#0F172A" />
        <circle cx="244" cy="98" r="13" fill="#CBD5E1" />
        <rect x="278" y="66" width="12" height="8" rx="2" fill="#FEF3C7" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 320 140" className="w-4/5 max-w-[260px] drop-shadow-md" aria-hidden="true">
      <ellipse cx="160" cy="116" rx="118" ry="8" fill="#0F172A" opacity="0.14" />
      <path
        d="M34 94 L38 72 C42 62 56 58 78 54 L116 32 C134 25 162 24 192 26 C214 28 232 40 248 54 L282 60 C290 64 294 72 294 84 L294 94 Z"
        fill={fillHex}
      />
      <path
        d="M120 35 C144 31 174 30 198 33 C214 35 228 44 238 54 L96 54 Z"
        fill="#E2E8F0"
        opacity="0.88"
      />
      <rect x="164" y="32" width="4" height="22" fill={fillHex} />
      <circle cx="82" cy="96" r="19" fill="#0F172A" />
      <circle cx="82" cy="96" r="11" fill="#CBD5E1" />
      <circle cx="82" cy="96" r="4.5" fill="#475569" />
      <circle cx="240" cy="96" r="19" fill="#0F172A" />
      <circle cx="240" cy="96" r="11" fill="#CBD5E1" />
      <circle cx="240" cy="96" r="4.5" fill="#475569" />
      <rect x="276" y="66" width="13" height="7" rx="2" fill="#FEF3C7" />
    </svg>
  );
}

export function VehicleVisual({
  slide,
  title,
  bodyType = 'Sedan',
  colorHex = '#334155',
  className = '',
}: VehicleVisualProps) {
  const [failed, setFailed] = useState(false);

  if (slide?.type === 'photo' && slide.url && !failed) {
    return (
      <img
        src={slide.url}
        alt={`${title} — ${slide.label}`}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  const activeBody = slide?.bodyStyle || bodyType;
  const activeHex = slide?.colorHex || colorHex;

  return (
    <div
      className={`w-full h-full flex flex-col items-center justify-center relative overflow-hidden bg-gradient-to-br from-slate-100 via-slate-50 to-slate-200/80 px-4 py-3 ${className}`}
    >
      <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-slate-200/60 to-transparent pointer-events-none" />
      <div className="relative z-10 flex flex-col items-center justify-center w-full">
        {slide?.url && failed ? (
          <KarvoLogo size="sm" tone="muted" animated={false} className="mb-2" />
        ) : (
          renderBodySilhouette(activeBody, activeHex)
        )}
        <p className="mt-1 text-xs font-medium text-slate-600 text-center truncate max-w-full">
          {slide?.accentLabel || slide?.label || `${activeBody} Studio Profile`}
        </p>
      </div>
    </div>
  );
}
