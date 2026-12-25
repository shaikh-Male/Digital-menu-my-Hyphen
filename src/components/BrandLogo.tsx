import { useState } from 'react';
import { Crown, Utensils } from 'lucide-react';
import { LogoStyle } from '../data/store';

interface BrandLogoProps {
  logoStyle: LogoStyle;
  logoUrl?: string;
  brandName: string;
  className?: string;
  iconClassName?: string;
}

export function BrandLogo({
  logoStyle,
  logoUrl,
  brandName,
  className = 'w-10 h-10',
  iconClassName = 'w-5 h-5',
}: BrandLogoProps) {
  const [imgError, setImgError] = useState(false);

  if (logoStyle === 'image' && logoUrl && !imgError) {
    return (
      <div
        className={`${className} rounded-full bg-surface-container-lowest border border-outline-variant/80 overflow-hidden flex items-center justify-center shrink-0`}
      >
        <img
          src={logoUrl}
          alt={`${brandName} logo`}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`${className} rounded-full bg-surface-container-lowest border border-outline-variant/80 flex items-center justify-center text-primary shrink-0`}
    >
      {logoStyle === 'utensils' ? (
        <Utensils className={iconClassName} aria-hidden="true" />
      ) : logoStyle === 'crown' ? (
        <Crown className={iconClassName} aria-hidden="true" />
      ) : (
        <svg viewBox="0 0 24 24" className={`${iconClassName} fill-current`} aria-hidden="true">
          <path d="M12.5 2.2c.2 2.4-.9 4.2-2.2 5.7-1.1 1.2-2.1 2.3-2.1 4.1 0 .8.2 1.5.6 2.1-.6-.4-1.1-1.1-1.3-1.9-1 1.1-1.5 2.5-1.5 4C6 19.4 8.7 22 12 22s6-2.6 6-5.8c0-3.5-2.1-5.9-3.6-8.1-.9-1.4-1.7-3.1-1.9-5.9Z" />
        </svg>
      )}
    </div>
  );
}
