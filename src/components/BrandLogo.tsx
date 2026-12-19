import React from 'react';
import { AppLanguage } from '../types/plaid';
import { getBrandParts } from '../core/i18n';

interface BrandLogoProps {
  variant?: 'header' | 'compact' | 'lockup';
  lang?: AppLanguage;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'header',
  lang = 'ru',
  className = '',
}) => {
  const brand = getBrandParts(lang);

  if (variant === 'lockup') {
    return (
      <div className={`flex items-center gap-3 ${className}`}>
        <img
          src="./logo-icon.png"
          alt={brand.full}
          width={48}
          height={48}
          className="h-12 w-12 shrink-0 object-contain"
          style={{ imageRendering: 'pixelated' }}
        />
        <div className="flex flex-col leading-none">
          <div className="text-[20px] font-extrabold tracking-tight text-[#201a16]">
            {brand.primary}
            <span className="text-[#c8643c]">{brand.accent}</span>
          </div>
          <span className="mt-1 text-[10px] font-semibold tracking-[0.22em] text-[#5f574f]">
            {brand.subtitle}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`flex min-w-0 shrink-0 items-center gap-1 select-none sm:gap-1.5 ${className}`}
      aria-label={brand.full}
    >
      <img
        src="./logo-icon.png"
        alt=""
        width={28}
        height={28}
        className="h-6 w-6 shrink-0 object-contain sm:h-7 sm:w-7"
        style={{ imageRendering: 'pixelated' }}
      />
      <div
        className={`flex-col leading-none ${
          variant === 'compact' ? 'hidden sm:flex' : 'flex'
        }`}
      >
        <span className="whitespace-nowrap text-[12.5px] font-extrabold tracking-tight text-[#201a16] sm:text-[14.5px]">
          {brand.primary}
          <span className="text-[#c8643c]">{brand.accent}</span>
        </span>
        <span className="hidden text-[8.5px] font-semibold tracking-[0.2em] text-[#5f574f] md:block">
          {brand.subtitle}
        </span>
      </div>
    </div>
  );
};
