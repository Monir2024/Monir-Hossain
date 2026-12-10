import React, { useState } from 'react';
import { NewsArticle } from '../../types/news';
import { formatRelativeTime, toBengaliNumber } from '../../utils/bengaliDate';
import { formatReadingTime } from '../../utils/readingTime';
import { BookOpen, Clock, TrendingUp, Sparkles } from 'lucide-react';

interface LatestAndPopularTabsProps {
  latestNews: NewsArticle[];
  popularNews: NewsArticle[];
  onSelectArticle: (article: NewsArticle) => void;
}

export const LatestAndPopularTabs: React.FC<LatestAndPopularTabsProps> = ({
  latestNews,
  popularNews,
  onSelectArticle,
}) => {
  const [activeTab, setActiveTab] = useState<'latest' | 'popular'>('latest');

  const activeList = activeTab === 'latest' ? latestNews.slice(0, 7) : popularNews.slice(0, 7);

  return (
    <div className="bg-white border border-neutral-200 rounded p-4 shadow-xs">
      {/* Header Tabs */}
      <div className="flex border-b-2 border-neutral-200 mb-4">
        <button
          onClick={() => setActiveTab('latest')}
          className={`flex-1 py-2 text-center text-sm font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer border-b-2 -mb-0.5 ${
            activeTab === 'latest'
              ? 'border-[#E31E24] text-[#E31E24]'
              : 'border-transparent text-neutral-500 hover:text-neutral-900'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>সর্বশেষ</span>
        </button>
        <button
          onClick={() => setActiveTab('popular')}
          className={`flex-1 py-2 text-center text-sm font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer border-b-2 -mb-0.5 ${
            activeTab === 'popular'
              ? 'border-[#E31E24] text-[#E31E24]'
              : 'border-transparent text-neutral-500 hover:text-neutral-900'
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          <span>সর্বাধিক পঠিত</span>
        </button>
      </div>

      {/* Article List */}
      <div className="space-y-3.5">
        {activeList.map((article, idx) => (
          <div
            key={article.id}
            onClick={() => onSelectArticle(article)}
            className="group cursor-pointer flex items-start gap-3 pb-3 border-b border-neutral-100 last:border-0 last:pb-0"
          >
            {activeTab === 'popular' ? (
              <span className="font-serif-bn font-black text-2xl text-neutral-300 group-hover:text-[#E31E24] transition-colors w-6 shrink-0 leading-none pt-0.5 text-center">
                {toBengaliNumber(idx + 1)}
              </span>
            ) : (
              <span className="w-2 h-2 rounded-full bg-[#E31E24] shrink-0 mt-2"></span>
            )}

            <div className="flex-1">
              <h4 className="font-serif-bn text-sm font-bold text-neutral-800 group-hover:text-[#E31E24] transition-colors leading-snug line-clamp-2">
                {article.title}
              </h4>
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-neutral-400 mt-1">
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  <span>{formatRelativeTime(article.publishDate)}</span>
                </span>
                <span aria-hidden="true" className="text-neutral-300">·</span>
                <span className="flex items-center gap-1 text-neutral-500 font-medium">
                  <BookOpen className="w-3 h-3 text-[#E31E24]" />
                  <span>{formatReadingTime(article)}</span>
                </span>
              </div>
            </div>

            {article.featuredImage && (
              <div className="w-20 aspect-video rounded overflow-hidden bg-neutral-100 shrink-0">
                <img
                  src={article.featuredImage}
                  alt={article.title}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
