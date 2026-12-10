import React from 'react';
import { AdsterraSlot } from '../ads/AdsterraSlot';

interface HeaderMainProps {
  onHomeClick: () => void;
  onNavigateToAdminAds?: () => void;
  onSelectCategorySlug?: (slug: string) => void;
  onOpenLiveTv?: () => void;
}

export const HeaderMain: React.FC<HeaderMainProps> = ({
  onHomeClick,
}) => {
  return (
    <header className="bg-white border-b border-neutral-200">
      <div className="max-w-7xl mx-auto px-2 sm:px-4 py-2 sm:py-3">
        {/* Official Panoramic Header Banner Picture (1600x533) */}
        <div className="flex flex-col items-center justify-center text-center">
          <div
            onClick={onHomeClick}
            className="w-full cursor-pointer group flex justify-center items-center transition-opacity hover:opacity-95 select-none"
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onHomeClick();
              }
            }}
            title="সত্যবার্তা২৪ - প্রচ্ছদে যান"
            aria-label="সত্যবার্তা২৪ প্রচ্ছদ পাতা"
          >
            <img
              src="/assets/aistudio/WhatsApp_Image_2026-11-23_at_16.41.51_15aae449.jpeg"
              alt="সত্যবার্তা২৪ - সত্যের পথে, মানুষের সাথে"
              width={1600}
              height={533}
              className="w-full max-w-[1280px] h-auto object-contain select-none rounded-xs"
              style={{ aspectRatio: '1600 / 533' }}
              loading="eager"
              fetchPriority="high"
              decoding="async"
            />
          </div>
        </div>

        {/* Sponsored / Advertisement Banner (Centered below the header picture) */}
        <div className="mt-3 pt-2.5 border-t border-neutral-100 flex flex-col md:flex-row items-center justify-center gap-4">
          <div className="w-full md:w-[500px] lg:w-[650px] xl:w-[728px] max-w-full flex justify-center">
            <AdsterraSlot
              location="leaderboard"
              className="my-0 w-full"
            />
          </div>
        </div>
      </div>
    </header>
  );
};
