import React, { useEffect, useRef, useState } from 'react';
import { StorageService } from '../../services/storage';

interface AdsterraSlotProps {
  location:
    | 'leaderboard'
    | 'homepage_board'
    | 'ad_board'
    | 'footer_banner'
    | 'header_top'
    | 'header_bottom'
    | 'home_top'
    | 'hero_bottom'
    | 'article_middle'
    | 'article_bottom'
    | 'sidebar_top'
    | 'sidebar_middle'
    | 'sidebar_bottom'
    | 'mobile_sticky';
  className?: string;
}

export const AdsterraSlot: React.FC<AdsterraSlotProps> = ({
  location,
  className = '',
}) => {
  // Ads temporarily hidden site-wide (Sumon, 11 Dec 2026).
  // Remove this line to bring the ad slots back.
  return null;
  const containerRef = useRef<HTMLDivElement>(null);
  const [hasError, setHasError] = useState(false);
  const config = StorageService.getAdsterraConfig();

  // Find placement matching location, with fallback aliases
  const placement = config.banners.find((b) => {
    if (b.location === location) return true;
    if (location === 'leaderboard' && (b.location === 'header_top' || b.id === 'slot-leaderboard')) return true;
    if (location === 'homepage_board' && (b.location === 'home_top' || b.location === 'hero_bottom' || b.id === 'slot-homepage-board')) return true;
    if (location === 'ad_board' && (b.location === 'sidebar_top' || b.location === 'sidebar_middle' || b.location === 'article_middle' || b.id === 'slot-ad-board')) return true;
    if (location === 'footer_banner' && (b.location === 'footer_banner' || b.id === 'slot-footer-banner')) return true;
    return false;
  });

  useEffect(() => {
    if (!placement || !placement.enabled || !placement.adCode || !containerRef.current) {
      return;
    }

    const container = containerRef.current;
    container.innerHTML = placement.adCode;

    // Execute scripts safely if present
    const scripts = container.getElementsByTagName('script');
    for (let i = 0; i < scripts.length; i++) {
      const script = scripts[i];
      const newScript = document.createElement('script');
      if (script.src) {
        newScript.src = script.src;
        newScript.async = true;
        newScript.onerror = () => {
          // If script is blocked or fails to load, collapse the box
          setHasError(true);
        };
      } else {
        newScript.textContent = script.textContent;
      }
      script.parentNode?.replaceChild(newScript, script);
    }
  }, [placement]);

  // If placement not found, disabled, or failed: render NOTHING
  if (!placement || !placement.enabled || hasError) {
    return null;
  }

  const hasImage = Boolean(placement.imageUrl && placement.imageUrl.trim());
  const hasCode = Boolean(placement.adCode && placement.adCode.trim());

  if (!hasImage && !hasCode) {
    return null;
  }

  // Check date scheduling if set
  if (placement.startDate && new Date(placement.startDate) > new Date()) {
    return null;
  }
  if (placement.endDate && new Date(placement.endDate) < new Date()) {
    return null;
  }

  const visibilityClass = `${placement.desktop ? 'block' : 'hidden md:hidden'} ${
    placement.mobile ? 'block' : 'hidden sm:block'
  }`;

  // Slot-specific responsive dimensions
  const slotSizeClass = {
    leaderboard: 'max-w-[728px] mx-auto min-h-[50px] sm:min-h-[90px]',
    homepage_board: 'max-w-5xl mx-auto min-h-[60px] sm:min-h-[100px]',
    ad_board: 'max-w-[320px] mx-auto min-h-[250px]',
    footer_banner: 'max-w-[970px] mx-auto min-h-[50px] sm:min-h-[90px]',
    header_top: 'max-w-[728px] mx-auto',
    header_bottom: 'max-w-[728px] mx-auto',
    home_top: 'max-w-5xl mx-auto',
    hero_bottom: 'max-w-5xl mx-auto',
    article_middle: 'max-w-[600px] mx-auto',
    article_bottom: 'max-w-[600px] mx-auto',
    sidebar_top: 'max-w-[300px] mx-auto',
    sidebar_middle: 'max-w-[300px] mx-auto',
    sidebar_bottom: 'max-w-[300px] mx-auto',
    mobile_sticky: 'w-full max-h-[60px]',
  }[location] || 'w-full';

  return (
    <aside
      aria-label="বিজ্ঞাপন"
      className={`ad-container w-full my-3 flex flex-col items-center justify-center overflow-hidden transition-all ${visibilityClass} ${className}`}
    >
      <div className="w-full flex items-center justify-between px-1 mb-1 text-[10px] text-neutral-400">
        <span className="tracking-wider uppercase font-sans">বিজ্ঞাপন / Sponsored</span>
      </div>

      <div className={`w-full ${slotSizeClass} flex justify-center items-center`}>
        {hasImage ? (
          placement.targetUrl ? (
            <a
              href={placement.targetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group block w-full overflow-hidden rounded border border-neutral-200/70 hover:opacity-95 transition-opacity"
            >
              <img
                src={placement.imageUrl}
                alt={placement.altText || placement.name || 'বিজ্ঞাপন'}
                onError={() => setHasError(true)}
                className="w-full h-auto max-h-[140px] object-cover mx-auto"
                loading="lazy"
              />
            </a>
          ) : (
            <div className="block w-full overflow-hidden rounded border border-neutral-200/70">
              <img
                src={placement.imageUrl}
                alt={placement.altText || placement.name || 'বিজ্ঞাপন'}
                onError={() => setHasError(true)}
                className="w-full h-auto max-h-[140px] object-cover mx-auto"
                loading="lazy"
              />
            </div>
          )
        ) : (
          <div
            ref={containerRef}
            className="w-full flex justify-center items-center overflow-hidden"
          />
        )}
      </div>
    </aside>
  );
};
