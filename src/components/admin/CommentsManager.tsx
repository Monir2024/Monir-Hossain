import React, { useState } from 'react';
import { NewsComment, NewsArticle } from '../../types/news';
import { toBengaliNumber, formatRelativeTime } from '../../utils/bengaliDate';
import { MessageSquare, Check, X, Trash2, AlertOctagon, User } from 'lucide-react';

interface CommentsManagerProps {
  comments: NewsComment[];
  news: NewsArticle[];
  onSaveComment: (comment: NewsComment) => void;
  onDeleteComment: (id: string) => void;
}

export const CommentsManager: React.FC<CommentsManagerProps> = ({
  comments,
  news,
  onSaveComment,
  onDeleteComment,
}) => {
  const [filter, setFilter] = useState<'all' | 'approved' | 'pending' | 'spam'>('all');

  const filtered = comments.filter((c) => {
    if (filter === 'all') return true;
    return c.status === filter;
  });

  const getNewsTitle = (newsId: string) => {
    return news.find((n) => n.id === newsId)?.title || 'সংবাদ';
  };

  const handleUpdateStatus = (comment: NewsComment, newStatus: 'approved' | 'pending' | 'spam') => {
    onSaveComment({ ...comment, status: newStatus });
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-lg border border-neutral-200">
        <div className="flex items-center gap-2 text-[#E31E24]">
          <MessageSquare className="w-5 h-5" />
          <h2 className="font-serif-bn text-xl md:text-2xl font-bold text-neutral-900">
            পাঠক মন্তব্য নিয়ন্ত্রণ ও মডারেশন (Comments Moderation)
          </h2>
        </div>
        <p className="text-xs text-neutral-500 mt-1">
          পাঠকদের পাঠানো গঠনমূলক মন্তব্য অনুমোদন ও অবাঞ্ছিত স্প্যাম ফিল্টার করুন।
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="flex border-b border-neutral-300 gap-2">
        <button
          onClick={() => setFilter('all')}
          className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
            filter === 'all' ? 'border-[#E31E24] text-[#E31E24]' : 'border-transparent text-neutral-500'
          }`}
        >
          সকল মন্তব্য ({toBengaliNumber(comments.length)})
        </button>
        <button
          onClick={() => setFilter('approved')}
          className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
            filter === 'approved' ? 'border-[#E31E24] text-[#E31E24]' : 'border-transparent text-neutral-500'
          }`}
        >
          অনুমোদিত ({toBengaliNumber(comments.filter((c) => c.status === 'approved').length)})
        </button>
        <button
          onClick={() => setFilter('pending')}
          className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
            filter === 'pending' ? 'border-[#E31E24] text-[#E31E24]' : 'border-transparent text-neutral-500'
          }`}
        >
          অপেক্ষমাণ ({toBengaliNumber(comments.filter((c) => c.status === 'pending').length)})
        </button>
        <button
          onClick={() => setFilter('spam')}
          className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
            filter === 'spam' ? 'border-[#E31E24] text-[#E31E24]' : 'border-transparent text-neutral-500'
          }`}
        >
          স্প্যাম ({toBengaliNumber(comments.filter((c) => c.status === 'spam').length)})
        </button>
      </div>

      {/* Comments List */}
      <div className="space-y-4">
        {filtered.length === 0 ? (
          <div className="bg-white p-8 text-center rounded border border-neutral-200 text-neutral-400 text-xs">
            কোনো মন্তব্য পাওয়া যায়নি।
          </div>
        ) : (
          filtered.map((cmt) => (
            <div
              key={cmt.id}
              className="bg-white p-4 rounded-lg border border-neutral-200 shadow-2xs flex flex-col md:flex-row items-start justify-between gap-4"
            >
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                  <span className="font-bold text-xs text-neutral-900">{cmt.authorName}</span>
                  <span className="text-[10px] text-neutral-400 font-mono">({cmt.authorEmail})</span>
                  <span className="text-[10px] text-neutral-400">· {formatRelativeTime(cmt.createdAt)}</span>
                  <span
                    className={`text-[9px] font-bold px-1.5 py-0.2 rounded uppercase ${
                      cmt.status === 'approved'
                        ? 'bg-emerald-100 text-emerald-800'
                        : cmt.status === 'pending'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {cmt.status}
                  </span>
                </div>

                <p className="text-xs text-neutral-700 leading-relaxed mb-2 bg-neutral-50 p-2.5 rounded">
                  {cmt.content}
                </p>

                <p className="text-[11px] text-neutral-500 font-serif-bn">
                  সংবাদ: <strong className="text-neutral-800">{getNewsTitle(cmt.newsId)}</strong>
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-1.5 shrink-0">
                {cmt.status !== 'approved' && (
                  <button
                    onClick={() => handleUpdateStatus(cmt, 'approved')}
                    className="flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-2.5 py-1.5 rounded cursor-pointer"
                    title="অনুমোদন করুন"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>অনুমোদন</span>
                  </button>
                )}
                {cmt.status !== 'spam' && (
                  <button
                    onClick={() => handleUpdateStatus(cmt, 'spam')}
                    className="flex items-center gap-1 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold px-2.5 py-1.5 rounded cursor-pointer"
                    title="স্প্যাম হিসেবে চিহ্নিত করুন"
                  >
                    <AlertOctagon className="w-3.5 h-3.5" />
                    <span>স্প্যাম</span>
                  </button>
                )}
                <button
                  onClick={() => onDeleteComment(cmt.id)}
                  className="p-1.5 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                  title="মুছে ফেলুন"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
