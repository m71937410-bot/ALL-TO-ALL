import { useState } from 'react';
import { getInitials, isValidSafeHttpUrl } from '../constants';

interface WebsiteLogoProps {
  logoUrl: string;
  websiteName: string;
  size?: 'sm' | 'md' | 'lg';
}

const ACCENT_PALETTES = [
  'from-blue-600 to-cyan-500',
  'from-indigo-600 to-blue-500',
  'from-sky-600 to-cyan-400',
  'from-slate-800 to-blue-700',
];

function pickGradient(seed: string): string {
  let sum = 0;
  for (let i = 0; i < seed.length; i += 1) {
    sum += seed.charCodeAt(i);
  }
  return ACCENT_PALETTES[sum % ACCENT_PALETTES.length];
}

export function WebsiteLogo({ logoUrl, websiteName, size = 'md' }: WebsiteLogoProps) {
  const [imgError, setImgError] = useState(false);

  const sizeClass =
    size === 'sm'
      ? 'w-10 h-10 text-xs rounded-lg'
      : size === 'lg'
        ? 'w-16 h-16 text-lg rounded-xl'
        : 'w-12 h-12 text-sm rounded-xl';

  const hasValidUrl = Boolean(logoUrl && isValidSafeHttpUrl(logoUrl) && !imgError);

  if (hasValidUrl) {
    return (
      <div
        className={`${sizeClass} shrink-0 overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center`}
      >
        <img
          src={logoUrl}
          alt={`${websiteName} logo`}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`${sizeClass} shrink-0 bg-gradient-to-br ${pickGradient(websiteName)} text-white font-display font-bold flex items-center justify-center tracking-tight select-none`}
      aria-label={`${websiteName} logo`}
    >
      {getInitials(websiteName)}
    </div>
  );
}
