import React, { useState } from 'react';
import { BreakingNewsItem } from '../../types/news';
import { AlertCircle, Zap, Pause, Play, ChevronLeft, ChevronRight } from 'lucide-react';

interface BreakingNewsTickerProps {
  items: BreakingNewsItem[];
  onSelectNews: (newsIdOrLink: string) => void;
}

export const BreakingNewsTicker: React.FC<BreakingNewsTickerProps> = ({
  items,
  onSelectNews,
}) => {
  const [isPlaying, setIsPlaying] = useState(true);

  if (!items || items.length === 0) {
    return null;
  }

  // Duplicate items for continuous seamless infinite running loop
  const tickerItems = items.length === 1 ? [...items, ...items, ...items, ...items] : [...items, ...items];

  const handleItemClick = (item: BreakingNewsItem) => {
    if (item.newsId) {
      onSelectNews(item.newsId);
    } else if (item.link) {
      onSelectNews(item.link);
    }
  };

  return (
    <div className="bg-[#151515] text-white border-b border-neutral-800 shadow-xs relative select-none">
      <div className="max-w-7xl mx-auto flex items-stretch overflow-hidden h-10 md:h-11">
        {/* Left Badge: High-impact Red with Live Signal */}
        <div className="bg-[#E31E24] text-white px-3 md:px-4 flex items-center gap-1.5 font-bold text-xs md:text-sm uppercase tracking-wider shrink-0 select-none z-20 shadow-md">
          <Zap className="w-4 h-4 fill-white animate-pulse" />
          <span className="hidden sm:inline">ব্রেকিং নিউজ</span>
          <span className="sm:hidden">ব্রেকিং</span>
          <span className="w-2 h-2 rounded-full bg-white animate-ping ml-0.5"></span>
        </div>

        {/* Continuous Smooth Running Ticker Container */}
        <div className="flex-1 overflow-hidden relative flex items-center bg-neutral-900/80">
          <div
            className={`animate-ticker flex items-center ${
              !isPlaying ? '[animation-play-state:paused]!' : ''
            }`}
            style={{
              animationDuration: `${Math.max(items.length * 12, 28)}s`,
            }}
          >
            {tickerItems.map((item, index) => (
              <div
                key={`${item.id}-${index}`}
                role="button"
                tabIndex={0}
                onClick={() => handleItemClick(item)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleItemClick(item);
                  }
                }}
                className="inline-flex items-center gap-2.5 mx-6 cursor-pointer group text-xs md:text-sm font-medium text-neutral-100 hover:text-red-400 transition-colors shrink-0"
                title="সংবাদটির বিস্তারিত পড়তে ক্লিক করুন (মাউস রাখলে স্ক্রল থামবে)"
              >
                <span className="w-2 h-2 rounded-full bg-[#E31E24] group-hover:scale-125 transition-transform shrink-0"></span>
                <span className="group-hover:underline underline-offset-4 decoration-red-500">
                  {item.title}
                </span>
                <span className="text-neutral-500 font-serif mx-2">✦</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right Running Control (Play/Pause Button) */}
        <div className="flex items-center bg-neutral-900 px-2 border-l border-neutral-800 shrink-0 z-20">
          <button
            type="button"
            onClick={() => setIsPlaying(!isPlaying)}
            aria-label={isPlaying ? 'ব্রেকিং স্ক্রল থামান' : 'ব্রেকিং স্ক্রল চালু করুন'}
            className="p-1.5 text-neutral-400 hover:text-white hover:bg-neutral-800 rounded transition-colors cursor-pointer flex items-center gap-1 text-[11px]"
            title={isPlaying ? 'চলমান স্ক্রল সাময়িক থামান' : 'স্ক্রল আবার চালু করুন'}
          >
            {isPlaying ? (
              <>
                <Pause className="w-3.5 h-3.5 text-neutral-300" />
                <span className="hidden md:inline text-[10px] text-neutral-400">থামান</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 text-emerald-400 fill-emerald-400" />
                <span className="hidden md:inline text-[10px] text-emerald-400 font-semibold">চালু করুন</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
