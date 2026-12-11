import React from 'react';
import { NewsArticle, Category } from '../../types/news';
import { formatRelativeTime } from '../../utils/bengaliDate';
import { formatReadingTime } from '../../utils/readingTime';
import { BookOpen, Clock, User } from 'lucide-react';
import { AdsterraSlot } from '../ads/AdsterraSlot';
import { OptimizedImage } from '../common/OptimizedImage';

interface HeroNewsSectionProps {
  leadArticle?: NewsArticle;
  sideArticles: NewsArticle[];
  bottomArticles: NewsArticle[];
  categories: Category[];
  onSelectArticle: (article: NewsArticle) => void;
  onNavigateToAdminAds?: () => void;
}

export const HeroNewsSection: React.FC<HeroNewsSectionProps> = ({
  leadArticle,
  sideArticles,
  bottomArticles,
  categories,
  onSelectArticle,
  onNavigateToAdminAds,
}) => {
  if (!leadArticle) return null;

  const getCategoryName = (catId: string) => {
    return categories.find((c) => c.id === catId)?.name || 'সংবাদ';
  };

  return (
    <section className="mb-8">
      {/* Top Grid: Lead Story (7 cols) + Side Stories (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pb-6 border-b border-neutral-200">
        {/* Main Lead Story */}
        <div
          onClick={() => onSelectArticle(leadArticle)}
          className="lg:col-span-7 group cursor-pointer flex flex-col"
        >
          <div className="relative overflow-hidden rounded bg-neutral-900 mb-3.5 shadow-xs">
            <OptimizedImage
              src={leadArticle.featuredImage}
              alt={leadArticle.title}
              priority={true}
              aspectRatio="aspect-video"
              className="group-hover:scale-105 transition-transform duration-500"
            />
            {!leadArticle.featuredImage?.startsWith('/photocards/') && (
            <div className="absolute top-3 left-3 flex items-center gap-2">
              <span className="bg-[#E31E24] text-white text-[11px] font-bold px-2.5 py-0.5 rounded tracking-wide shadow-sm uppercase">
                {getCategoryName(leadArticle.categoryId)}
              </span>
              {leadArticle.isBreaking && (
                <span className="bg-black/85 text-red-400 text-[10px] font-bold px-2 py-0.5 rounded border border-red-500/30">
                  ব্রেকিং
                </span>
              )}
            </div>
            )}
          </div>

          <h1 className="font-serif-bn text-2xl sm:text-3xl md:text-4xl font-black text-[#151515] group-hover:text-[#E31E24] transition-colors leading-tight mb-3">
            {leadArticle.title}
          </h1>

          <p className="text-neutral-600 text-sm md:text-base leading-relaxed line-clamp-3 mb-4 font-normal">
            {leadArticle.shortDescription}
          </p>

          <div className="flex flex-wrap items-center gap-3 text-xs text-neutral-500 mt-auto pt-2 border-t border-neutral-100">
            <div className="flex items-center gap-1.5 font-medium text-neutral-700">
              <User className="w-3.5 h-3.5 text-[#E31E24]" />
              <span>{leadArticle.reporterName}</span>
            </div>
            <span aria-hidden="true" className="text-neutral-300">·</span>
            <div className="flex items-center gap-1 text-neutral-500">
              <Clock className="w-3.5 h-3.5" />
              <span>{formatRelativeTime(leadArticle.publishDate)}</span>
            </div>
            <span aria-hidden="true" className="text-neutral-300">·</span>
            <div className="flex items-center gap-1 text-neutral-600 font-medium">
              <BookOpen className="w-3.5 h-3.5 text-[#E31E24]" />
              <span>{formatReadingTime(leadArticle)}</span>
            </div>
          </div>
        </div>

        {/* 2 Side Lead Stories */}
        <div className="lg:col-span-5 flex flex-col justify-between space-y-6 lg:border-l lg:border-neutral-200 lg:pl-6">
          {sideArticles.slice(0, 2).map((item, index) => (
            <div
              key={item.id}
              onClick={() => onSelectArticle(item)}
              className={`group cursor-pointer flex flex-col sm:flex-row gap-4 items-start ${
                index > 0 ? 'pt-6 border-t border-neutral-200' : ''
              }`}
            >
              <div className="sm:w-44 w-full shrink-0 rounded overflow-hidden bg-neutral-100">
                <OptimizedImage
                  src={item.featuredImage}
                  alt={item.title}
                  priority={true}
                  aspectRatio="aspect-video"
                  className="transition-transform duration-300 group-hover:scale-105"
                />
              </div>

              <div className="flex-1 flex flex-col">
                <div className="text-[11px] font-bold text-[#E31E24] mb-1">
                  {getCategoryName(item.categoryId)}
                </div>
                <h3 className="font-serif-bn text-lg md:text-xl font-bold text-[#151515] group-hover:text-[#E31E24] transition-colors leading-snug line-clamp-3 mb-2">
                  {item.title}
                </h3>
                <p className="text-xs text-neutral-500 line-clamp-2 mb-2">
                  {item.shortDescription}
                </p>
                <div className="text-[11px] text-neutral-400 flex flex-wrap items-center gap-1.5 mt-auto">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    <span>{formatRelativeTime(item.publishDate)}</span>
                  </span>
                  <span aria-hidden="true" className="text-neutral-300">·</span>
                  <span className="flex items-center gap-1 text-neutral-500 font-medium">
                    <BookOpen className="w-3 h-3 text-[#E31E24]" />
                    <span>{formatReadingTime(item)}</span>
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 4 Bottom Featured Cards */}
      {bottomArticles.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 pt-6 border-b border-neutral-200 pb-6">
          {bottomArticles.slice(0, 4).map((item) => (
            <div
              key={item.id}
              onClick={() => onSelectArticle(item)}
              className="group cursor-pointer flex flex-col"
            >
              <div className="rounded overflow-hidden bg-neutral-100 mb-2.5">
                <OptimizedImage
                  src={item.featuredImage}
                  alt={item.title}
                  priority={false}
                  aspectRatio="aspect-video"
                  className="transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <span className="text-[10px] font-bold text-[#E31E24] uppercase mb-1">
                {getCategoryName(item.categoryId)}
              </span>
              <h4 className="font-serif-bn text-base font-bold text-[#151515] group-hover:text-[#E31E24] transition-colors leading-snug line-clamp-2 mb-2">
                {item.title}
              </h4>
              <div className="text-[11px] text-neutral-400 mt-auto flex flex-wrap items-center gap-1.5">
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  <span>{formatRelativeTime(item.publishDate)}</span>
                </span>
                <span aria-hidden="true" className="text-neutral-300">·</span>
                <span className="flex items-center gap-1 text-neutral-500 font-medium">
                  <BookOpen className="w-3 h-3 text-[#E31E24]" />
                  <span>{formatReadingTime(item)}</span>
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Homepage Board Ad Slot */}
      <AdsterraSlot
        location="homepage_board"
        className="mt-6"
      />
    </section>
  );
};
