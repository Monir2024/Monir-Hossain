import React from 'react';
import { NewsArticle } from '../../types/news';
import { BookOpen, PenTool, Quote } from 'lucide-react';
import { formatReadingTime } from '../../utils/readingTime';

interface OpinionSectionProps {
  articles: NewsArticle[];
  onSelectArticle: (article: NewsArticle) => void;
}

export const OpinionSection: React.FC<OpinionSectionProps> = ({
  articles,
  onSelectArticle,
}) => {
  if (articles.length === 0) return null;

  return (
    <section className="mb-10 bg-neutral-900 text-white rounded p-6 shadow-md border border-neutral-800">
      <div className="flex items-center justify-between border-b border-neutral-800 pb-3 mb-6">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 bg-[#E31E24] rounded text-white">
            <PenTool className="w-4 h-4" />
          </div>
          <h2 className="font-serif-bn text-2xl font-bold">মতামত ও সম্পাদকীয়</h2>
          <span className="text-xs text-neutral-400 font-mono hidden sm:inline">
            / Columns & Perspectives
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {articles.slice(0, 3).map((item) => (
          <div
            key={item.id}
            onClick={() => onSelectArticle(item)}
            className="group cursor-pointer bg-neutral-800/60 rounded p-4 border border-neutral-700/60 hover:border-[#E31E24] transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center gap-3 mb-3">
                <img
                  src={
                    item.reporterId === 'rep-1'
                      ? 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop'
                      : 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&h=100&fit=crop'
                  }
                  alt={item.reporterName}
                  className="w-11 h-11 rounded-full object-cover border-2 border-[#E31E24]"
                />
                <div>
                  <h4 className="font-bold text-sm text-neutral-100 group-hover:text-red-400 transition-colors">
                    {item.reporterName}
                  </h4>
                  <p className="text-[11px] text-neutral-400">
                    {item.reporterDesignation || 'কলামিস্ট ও বিশ্লেষক'}
                  </p>
                </div>
              </div>

              <div className="relative pl-3 border-l-2 border-[#E31E24] mb-3">
                <Quote className="w-3.5 h-3.5 text-neutral-500 absolute -top-1 -left-2 fill-neutral-700" />
                <h3 className="font-serif-bn text-base md:text-lg font-bold text-white group-hover:text-[#E31E24] transition-colors leading-snug">
                  {item.title}
                </h3>
              </div>

              <p className="text-xs text-neutral-400 line-clamp-3 leading-relaxed mb-4">
                {item.shortDescription}
              </p>
            </div>

            <div className="text-[11px] text-[#E31E24] font-semibold mt-auto flex items-center justify-between pt-2 border-t border-neutral-700/50">
              <span>পূর্ণ মতামত পড়ুন &rarr;</span>
              <span className="flex items-center gap-1 text-neutral-300 font-normal">
                <BookOpen className="w-3 h-3 text-[#E31E24]" />
                <span>{formatReadingTime(item)}</span>
              </span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
