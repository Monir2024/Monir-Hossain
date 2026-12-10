import React from 'react';

interface LogoProps {
  className?: string;
  showTagline?: boolean;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'header';
  variant?: 'light' | 'dark' | 'image';
  useImage?: boolean;
}

export const Logo: React.FC<LogoProps> = ({
  className = '',
  showTagline = true,
  size = 'md',
  variant = 'light',
  useImage = false,
}) => {
  const isDark = variant === 'dark';

  if (useImage || variant === 'image') {
    const widthClasses = {
      sm: 'w-[160px]',
      md: 'w-[240px] md:w-[300px]',
      lg: 'w-[320px] md:w-[420px]',
      xl: 'w-[380px] md:w-[500px]',
      header: 'w-full max-w-[640px]',
    }[size];

    return (
      <div className={`inline-flex flex-col items-center select-none ${className}`}>
        <img
          src="/assets/aistudio/WhatsApp_Image_2026-11-23_at_16.41.51_15aae449.jpeg"
          alt="সত্যবার্তা২৪ - সত্যের পথে, মানুষের সাথে"
          width={1600}
          height={533}
          className={`${widthClasses} max-w-full h-auto object-contain select-none rounded-md`}
          loading="eager"
          decoding="async"
        />
      </div>
    );
  }

  const sizeClasses = {
    sm: {
      text: 'text-xl sm:text-2xl',
      badge: 'text-[11px] px-1.5 py-0.5',
      tagline: 'text-[10px]',
      icon: 'w-7 h-7',
    },
    md: {
      text: 'text-2xl sm:text-3xl',
      badge: 'text-xs sm:text-sm px-2 py-0.5',
      tagline: 'text-xs',
      icon: 'w-8 h-8 sm:w-9 sm:h-9',
    },
    lg: {
      text: 'text-3xl md:text-4xl',
      badge: 'text-sm md:text-base px-2.5 py-1',
      tagline: 'text-xs md:text-sm',
      icon: 'w-10 h-10',
    },
    xl: {
      text: 'text-4xl md:text-5xl',
      badge: 'text-base md:text-lg px-3 py-1',
      tagline: 'text-sm md:text-base',
      icon: 'w-12 h-12',
    },
    header: {
      text: 'text-3xl md:text-4xl lg:text-5xl',
      badge: 'text-sm md:text-base px-2.5 py-1',
      tagline: 'text-xs md:text-sm',
      icon: 'w-10 h-10 md:w-12 md:h-12',
    },
  }[size];

  return (
    <div className={`inline-flex flex-col select-none ${className}`}>
      <div className="flex items-center gap-2">
        <svg
          viewBox="0 0 64 64"
          className={`${sizeClasses.icon} shrink-0 drop-shadow-xs`}
          aria-hidden="true"
        >
          <rect x="2" y="2" width="60" height="60" rx="14" fill="#0B2C6B" />
          <path d="M2 46H62V48C62 55.732 55.732 62 48 62H16C8.26801 62 2 55.732 2 48V46Z" fill="#E31E24" />
          <rect x="34" y="10" width="22" height="22" rx="6" fill="#E31E24" />
          <text x="45" y="26" textAnchor="middle" fill="#FFFFFF" fontWeight="900" fontSize="13">24</text>
          <text x="19" y="38" textAnchor="middle" fill="#FFFFFF" fontWeight="900" fontSize="27">S</text>
        </svg>

        <div className="flex items-baseline tracking-tight">
          <span
            className={`font-black font-serif-bn ${sizeClasses.text} ${
              isDark ? 'text-white' : 'text-[#0B2C6B]'
            }`}
          >
            সত্যবার্তা
          </span>
          <span
            className={`ml-1 font-black bg-[#E31E24] text-white rounded-md font-sans tracking-normal shadow-sm ${sizeClasses.badge}`}
          >
            ২৪
          </span>
        </div>

        <div className="hidden sm:flex flex-col ml-1 border-l-2 border-[#E31E24] pl-2 justify-center">
          <span
            className={`font-black tracking-wider text-[10px] leading-none ${
              isDark ? 'text-blue-200' : 'text-[#0B2C6B]'
            }`}
          >
            SHOTTOBARTA24
          </span>
          <span className="text-[8px] text-[#E31E24] font-bold tracking-wider mt-0.5">
            ONLINE PORTAL
          </span>
        </div>
      </div>

      {showTagline && (
        <p
          className={`font-semibold tracking-wide mt-1 ${sizeClasses.tagline} ${
            isDark ? 'text-blue-200/80' : 'text-neutral-600'
          }`}
        >
          সত্যের পথে, মানুষের সাথে
        </p>
      )}
    </div>
  );
};
