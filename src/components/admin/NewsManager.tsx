import React, { useState, useMemo } from 'react';
import { NewsArticle, Category, UserAccount } from '../../types/news';
import { toBengaliNumber, formatRelativeTime } from '../../utils/bengaliDate';
import {
  PlusCircle,
  Search,
  Filter,
  Edit3,
  Trash2,
  Copy,
  Eye,
  CheckCircle,
  AlertTriangle,
  Star,
  Zap,
} from 'lucide-react';

interface NewsManagerProps {
  news: NewsArticle[];
  categories: Category[];
  currentUser: UserAccount;
  onAddNew: () => void;
  onEdit: (article: NewsArticle) => void;
  onDelete: (id: string) => void;
  onDuplicate: (article: NewsArticle) => void;
  onToggleStatus: (article: NewsArticle) => void;
}

export const NewsManager: React.FC<NewsManagerProps> = ({
  news,
  categories,
  currentUser,
  onAddNew,
  onEdit,
  onDelete,
  onDuplicate,
  onToggleStatus,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [articleToDelete, setArticleToDelete] = useState<NewsArticle | null>(null);

  const filteredArticles = useMemo(() => {
    return news.filter((item) => {
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        if (!item.title.toLowerCase().includes(q) && !item.reporterName.toLowerCase().includes(q)) {
          return false;
        }
      }
      if (categoryFilter !== 'all' && item.categoryId !== categoryFilter) {
        return false;
      }
      if (statusFilter !== 'all' && item.status !== statusFilter) {
        return false;
      }
      return true;
    });
  }, [news, searchTerm, categoryFilter, statusFilter]);

  const confirmDelete = () => {
    if (articleToDelete) {
      onDelete(articleToDelete.id);
      setArticleToDelete(null);
    }
  };

  const getCategoryName = (id: string) => {
    return categories.find((c) => c.id === id)?.name || 'ক্যাটাগরি';
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-lg border border-neutral-200">
        <div>
          <h2 className="font-serif-bn text-xl md:text-2xl font-bold text-neutral-900">
            সকল সংবাদ ব্যবস্থাপনা (All News Management)
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            মোট <strong>{toBengaliNumber(news.length)}</strong> টি সংবাদ সংরক্ষিত রয়েছে।
          </p>
        </div>

        <button
          onClick={onAddNew}
          className="flex items-center gap-1.5 bg-[#E31E24] hover:bg-[#c9171c] text-white text-xs font-bold px-4 py-2.5 rounded shadow-xs transition-colors cursor-pointer"
        >
          <PlusCircle className="w-4 h-4" />
          <span>নতুন সংবাদ যোগ করুন</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-lg border border-neutral-200 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            placeholder="সংবাদের শিরোনাম বা প্রতিবেদকের নাম দিয়ে খুঁজুন..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="p-2 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden bg-white"
          >
            <option value="all">সকল বিভাগ</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="p-2 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden bg-white"
          >
            <option value="all">সকল স্ট্যাটাস</option>
            <option value="published">প্রকাশিত (Published)</option>
            <option value="draft">ড্রাফট (Draft)</option>
            <option value="scheduled">শিডিউল (Scheduled)</option>
          </select>
        </div>
      </div>

      {/* News Table */}
      <div className="bg-white rounded-lg border border-neutral-200 overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-neutral-600">
            <thead className="bg-neutral-50 text-[11px] font-bold uppercase text-neutral-700 border-b border-neutral-200">
              <tr>
                <th className="py-3 px-4">সংবাদ ও ছবি</th>
                <th className="py-3 px-3">বিভাগ</th>
                <th className="py-3 px-3">প্রতিবেদক</th>
                <th className="py-3 px-3">স্ট্যাটাস</th>
                <th className="py-3 px-3 text-center">ভিউ</th>
                <th className="py-3 px-3">প্রকাশের তারিখ</th>
                <th className="py-3 px-4 text-right">অ্যাকশন</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 font-medium">
              {filteredArticles.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-neutral-400">
                    কোনো সংবাদ খুঁজে পাওয়া যায়নি।
                  </td>
                </tr>
              ) : (
                filteredArticles.map((article) => (
                  <tr key={article.id} className="hover:bg-neutral-50/80 transition-colors">
                    <td className="py-3 px-4 max-w-xs">
                      <div className="flex items-center gap-3">
                        <img
                          src={article.featuredImage}
                          alt=""
                          className="w-12 h-10 object-cover rounded bg-neutral-200 shrink-0"
                        />
                        <div className="truncate">
                          <h4
                            onClick={() => onEdit(article)}
                            className="font-serif-bn font-bold text-neutral-900 text-sm hover:text-[#E31E24] transition-colors cursor-pointer truncate"
                          >
                            {article.title}
                          </h4>
                          <div className="flex items-center gap-1.5 mt-0.5 text-[10px]">
                            {article.isFeatured && (
                              <span className="text-amber-700 bg-amber-50 px-1 rounded flex items-center gap-0.5">
                                <Star className="w-2.5 h-2.5 fill-current" />
                                <span>Featured</span>
                              </span>
                            )}
                            {article.isBreaking && (
                              <span className="text-red-700 bg-red-50 px-1 rounded flex items-center gap-0.5">
                                <Zap className="w-2.5 h-2.5 fill-current" />
                                <span>Breaking</span>
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className="bg-neutral-100 text-neutral-800 px-2 py-0.5 rounded text-[11px] font-semibold">
                        {getCategoryName(article.categoryId)}
                      </span>
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap text-neutral-700">
                      {article.reporterName}
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      <button
                        onClick={() => onToggleStatus(article)}
                        className={`text-[10px] font-bold px-2 py-0.5 rounded cursor-pointer transition-colors ${
                          article.status === 'published'
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                            : article.status === 'scheduled'
                            ? 'bg-indigo-100 text-indigo-800 hover:bg-indigo-200'
                            : 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                        }`}
                        title="স্ট্যাটাস পরিবর্তন করুন"
                      >
                        {article.status === 'published'
                          ? 'প্রকাশিত'
                          : article.status === 'scheduled'
                          ? 'শিডিউল'
                          : 'ড্রাফট'}
                      </button>
                    </td>

                    <td className="py-3 px-3 text-center whitespace-nowrap font-mono text-neutral-600">
                      {toBengaliNumber(article.viewsCount || 0)}
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap text-[11px] text-neutral-400">
                      {formatRelativeTime(article.publishDate)}
                    </td>

                    <td className="py-3 px-4 text-right whitespace-nowrap space-x-1">
                      <button
                        onClick={() => onDuplicate(article)}
                        className="p-1.5 text-neutral-500 hover:text-neutral-800 hover:bg-neutral-100 rounded transition-colors cursor-pointer"
                        title="কপি / Duplicate করুন"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onEdit(article)}
                        className="p-1.5 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded transition-colors cursor-pointer"
                        title="সম্পাদনা (Edit)"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setArticleToDelete(article)}
                        className="p-1.5 text-red-600 hover:text-red-800 hover:bg-red-50 rounded transition-colors cursor-pointer"
                        title="মুছে ফেলুন (Delete)"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Confirmation Modal for Delete */}
      {articleToDelete && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-lg max-w-md w-full p-6 shadow-xl border border-neutral-200">
            <div className="flex items-center gap-3 text-red-600 mb-3">
              <AlertTriangle className="w-6 h-6" />
              <h3 className="font-bold text-lg text-neutral-900">সংবাদ মুছে ফেলার নিশ্চিতকরণ</h3>
            </div>
            <p className="text-xs text-neutral-600 mb-4 leading-relaxed">
              আপনি কি নিশ্চিত যে আপনি এই সংবাদটি স্থায়ীভাবে মুছে ফেলতে চান? <br />
              <strong className="text-neutral-900 mt-1 block font-serif-bn">
                "{articleToDelete.title}"
              </strong>
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setArticleToDelete(null)}
                className="px-4 py-2 text-xs font-semibold text-neutral-600 hover:bg-neutral-100 rounded cursor-pointer"
              >
                বাতিল করুন
              </button>
              <button
                onClick={confirmDelete}
                className="px-4 py-2 text-xs font-bold bg-[#E31E24] hover:bg-[#c9171c] text-white rounded cursor-pointer"
              >
                হ্যাঁ, মুছে ফেলুন
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
