import React from 'react';
import { NewsArticle } from '../../types/news';
import { Star, CheckCircle, Clock } from 'lucide-react';
import { formatRelativeTime } from '../../utils/bengaliDate';

interface FeaturedNewsManagerProps {
  news: NewsArticle[];
  onToggleFeatured: (article: NewsArticle) => void;
}

export const FeaturedNewsManager: React.FC<FeaturedNewsManagerProps> = ({
  news,
  onToggleFeatured,
}) => {
  const featuredArticles = news.filter((n) => n.isFeatured);
  const otherArticles = news.filter((n) => !n.isFeatured);

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-lg border border-neutral-200">
        <div className="flex items-center gap-2 text-amber-600">
          <Star className="w-5 h-5 fill-current" />
          <h2 className="font-serif-bn text-xl md:text-2xl font-bold text-neutral-900">
            ফিচার্ড ও প্রধান সংবাদ কন্ট্রোল (Featured Stories)
          </h2>
        </div>
        <p className="text-xs text-neutral-500 mt-1">
          প্রথম পাতার বড় হেডলাইন ও প্রধান সংবাদ গ্রিডে কোন সংবাদগুলো প্রদর্শিত হবে তা এখানে পিন ও আনপিন করুন।
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Currently Featured Stories */}
        <div className="bg-white p-5 rounded-lg border border-neutral-200 shadow-2xs">
          <h3 className="font-bold text-sm text-neutral-900 mb-3 border-b border-neutral-100 pb-2 flex items-center justify-between">
            <span>বর্তমানে পিন করা সংবাদ ({featuredArticles.length})</span>
            <span className="text-[10px] bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded">
              হোমপেজে দৃশ্যমান
            </span>
          </h3>

          <div className="space-y-3">
            {featuredArticles.length === 0 ? (
              <p className="text-xs text-neutral-400 py-4 text-center">
                কোনো সংবাদ ফিচার্ড করা নেই। ডানপাশ থেকে সংবাদ যুক্ত করুন।
              </p>
            ) : (
              featuredArticles.map((article, idx) => (
                <div
                  key={article.id}
                  className="flex items-center justify-between p-3 rounded border border-amber-200 bg-amber-50/40 gap-3"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={article.featuredImage}
                      alt=""
                      className="w-12 h-10 object-cover rounded bg-neutral-200 shrink-0"
                    />
                    <div className="truncate">
                      <h4 className="font-serif-bn font-bold text-xs text-neutral-900 truncate">
                        {article.title}
                      </h4>
                      <span className="text-[10px] text-neutral-400">
                        {formatRelativeTime(article.publishDate)} · {article.reporterName}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => onToggleFeatured(article)}
                    className="shrink-0 text-xs font-semibold text-red-600 hover:bg-red-50 px-2 py-1 rounded cursor-pointer"
                  >
                    আনপিন
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Other Available Stories */}
        <div className="bg-white p-5 rounded-lg border border-neutral-200 shadow-2xs">
          <h3 className="font-bold text-sm text-neutral-900 mb-3 border-b border-neutral-100 pb-2">
            অন্যান্য সংবাদ তালিকা
          </h3>

          <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
            {otherArticles.map((article) => (
              <div
                key={article.id}
                className="flex items-center justify-between p-2.5 rounded border border-neutral-200 hover:border-neutral-300 gap-3"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={article.featuredImage}
                    alt=""
                    className="w-10 h-8 object-cover rounded bg-neutral-100 shrink-0"
                  />
                  <div className="truncate">
                    <h4 className="font-serif-bn font-bold text-xs text-neutral-900 truncate">
                      {article.title}
                    </h4>
                    <span className="text-[10px] text-neutral-400">
                      {formatRelativeTime(article.publishDate)}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => onToggleFeatured(article)}
                  className="shrink-0 text-xs font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-2.5 py-1 rounded cursor-pointer"
                >
                  + পিন করুন
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
