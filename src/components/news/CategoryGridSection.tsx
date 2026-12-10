import React from 'react';
import { Category, NewsArticle } from '../../types/news';
import { formatRelativeTime } from '../../utils/bengaliDate';
import { formatReadingTime } from '../../utils/readingTime';
import { BookOpen, Clock, ChevronRight } from 'lucide-react';

interface CategoryGridSectionProps {
  category: Category;
  articles: NewsArticle[];
  onSelectCategory: (cat: Category) => void;
  onSelectArticle: (article: NewsArticle) => void;
}

export const CategoryGridSection: React.FC<CategoryGridSectionProps> = ({
  category,
  articles,
  onSelectCategory,
  onSelectArticle,
}) => {
  if (articles.length === 0) return null;

  const lead = articles[0];
  const sideArticles = articles.slice(1, 4);

  return (
    <div className="mb-10 bg-white border border-neutral-200 rounded p-4 md:p-5 shadow-xs">
      {/* Category Section Header */}
      <div className="flex items-center justify-between border-b-2 border-neutral-200 pb-2 mb-4">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-6 bg-[#E31E24] rounded-xs"></div>
          <h2 className="font-serif-bn text-xl md:text-2xl font-bold text-[#151515]">
            {category.name}
          </h2>
          <span className="text-xs text-neutral-400 font-mono hidden sm:inline">
            / {category.englishName}
          </span>
        </div>

        <button
          onClick={() => onSelectCategory(category)}
          className="text-xs font-semibold text-[#E31E24] hover:text-[#b81419] flex items-center gap-1 transition-colors cursor-pointer"
        >
          <span>আরও দেখুন</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Grid: 1 Big Lead on Left + 3 Side Items */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Lead card */}
        <div
          onClick={() => onSelectArticle(lead)}
          className="lg:col-span-7 group cursor-pointer flex flex-col"
        >
          <div className="aspect-video rounded overflow-hidden bg-neutral-100 mb-3 shadow-xs">
            <img
              src={lead.featuredImage}
              alt={lead.title}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              loading="lazy"
            />
          </div>
          <h3 className="font-serif-bn text-xl md:text-2xl font-bold text-[#151515] group-hover:text-[#E31E24] transition-colors leading-snug mb-2">
            {lead.title}
          </h3>
          <p className="text-neutral-600 text-xs md:text-sm line-clamp-3 leading-relaxed mb-3">
            {lead.shortDescription}
          </p>
          <div className="text-[11px] text-neutral-400 flex flex-wrap items-center gap-1.5 mt-auto">
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              <span>{formatRelativeTime(lead.publishDate)}</span>
            </span>
            <span aria-hidden="true" className="text-neutral-300">·</span>
            <span className="flex items-center gap-1 text-neutral-500 font-medium">
              <BookOpen className="w-3 h-3 text-[#E31E24]" />
              <span>{formatReadingTime(lead)}</span>
            </span>
          </div>
        </div>

        {/* 3 Side list items */}
        <div className="lg:col-span-5 flex flex-col justify-between space-y-4">
          {sideArticles.map((item, index) => (
            <div
              key={item.id}
              onClick={() => onSelectArticle(item)}
              className={`group cursor-pointer flex gap-3.5 items-start ${
                index > 0 ? 'pt-4 border-t border-neutral-100' : ''
              }`}
            >
              <div className="w-28 sm:w-36 aspect-video rounded overflow-hidden bg-neutral-100 shrink-0">
                <img
                  src={item.featuredImage}
                  alt={item.title}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  loading="lazy"
                />
              </div>
              <div className="flex-1">
                <h4 className="font-serif-bn text-sm md:text-base font-bold text-[#151515] group-hover:text-[#E31E24] transition-colors leading-snug line-clamp-2 mb-1.5">
                  {item.title}
                </h4>
                <div className="text-[11px] text-neutral-400 flex flex-wrap items-center gap-1.5">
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
    </div>
  );
};
