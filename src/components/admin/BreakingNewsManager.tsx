import React, { useState } from 'react';
import { BreakingNewsItem, NewsArticle, UserAccount } from '../../types/news';
import { toBengaliNumber, formatRelativeTime } from '../../utils/bengaliDate';
import { Zap, Plus, Trash2, Edit2, CheckCircle, AlertCircle, ArrowUp, ArrowDown } from 'lucide-react';

interface BreakingNewsManagerProps {
  breakingItems: BreakingNewsItem[];
  allNews: NewsArticle[];
  currentUser: UserAccount;
  onSave: (item: BreakingNewsItem) => void;
  onDelete: (id: string) => void;
}

export const BreakingNewsManager: React.FC<BreakingNewsManagerProps> = ({
  breakingItems,
  allNews,
  currentUser,
  onSave,
  onDelete,
}) => {
  const [editingItem, setEditingItem] = useState<BreakingNewsItem | null>(null);
  const [title, setTitle] = useState('');
  const [selectedNewsId, setSelectedNewsId] = useState('');
  const [priority, setPriority] = useState<number>(1);
  const [isActive, setIsActive] = useState<boolean>(true);

  const startEdit = (item: BreakingNewsItem) => {
    setEditingItem(item);
    setTitle(item.title);
    setSelectedNewsId(item.newsId || '');
    setPriority(item.priority || 1);
    setIsActive(item.isActive);
  };

  const cancelEdit = () => {
    setEditingItem(null);
    setTitle('');
    setSelectedNewsId('');
    setPriority(1);
    setIsActive(true);
  };

  const handleSelectNews = (newsId: string) => {
    setSelectedNewsId(newsId);
    if (newsId) {
      const found = allNews.find((n) => n.id === newsId);
      if (found) {
        setTitle(found.title);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      alert('ব্রেকিং নিউজের শিরোনাম প্রদান করুন।');
      return;
    }

    const newItem: BreakingNewsItem = {
      id: editingItem ? editingItem.id : `brk-${Date.now()}`,
      title: title.trim(),
      newsId: selectedNewsId || undefined,
      link: selectedNewsId ? `/news/${selectedNewsId}` : undefined,
      priority,
      isActive,
      createdAt: editingItem ? editingItem.createdAt : new Date().toISOString(),
    };

    onSave(newItem);
    cancelEdit();
  };

  const toggleItemActive = (item: BreakingNewsItem) => {
    onSave({ ...item, isActive: !item.isActive });
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-lg border border-neutral-200">
        <div className="flex items-center gap-2 text-[#E31E24]">
          <Zap className="w-5 h-5 fill-current" />
          <h2 className="font-serif-bn text-xl md:text-2xl font-bold text-neutral-900">
            ব্রেকিং নিউজ নিয়ন্ত্রণ (Breaking News Management)
          </h2>
        </div>
        <p className="text-xs text-neutral-500 mt-1">
          এখানে যোগ করা সক্রিয় ব্রেকিং নিউজগুলো হোমপেজের শীর্ষ লাল ব্যানারে স্ক্রল করবে।
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Form: Add or Edit */}
        <div className="lg:col-span-5 bg-white p-5 rounded-lg border border-neutral-200 shadow-2xs">
          <h3 className="font-bold text-sm text-neutral-900 mb-3 border-b border-neutral-100 pb-2">
            {editingItem ? 'ব্রেকিং নিউজ সম্পাদনা' : 'নতুন ব্রেকিং নিউজ যোগ করুন'}
          </h3>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                প্রকাশিত সংবাদ থেকে নির্বাচন করুন (ঐচ্ছিক)
              </label>
              <select
                value={selectedNewsId}
                onChange={(e) => handleSelectNews(e.target.value)}
                className="w-full p-2 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden bg-white"
              >
                <option value="">-- সংবাদ তালিকা থেকে বেছে নিন --</option>
                {allNews.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                ব্রেকিং শিরোনাম *
              </label>
              <textarea
                rows={3}
                placeholder="ব্রেকিং নিউজের সংক্ষিপ্ত ও আকর্ষণীয় টেক্সট লিখুন..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                className="w-full p-2.5 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden leading-relaxed"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  অগ্রাধিকার / প্রায়োরিটি (১-৫)
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(Number(e.target.value))}
                  className="w-full p-2 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden bg-white"
                >
                  <option value={1}>১ - সর্বোচ্চ অগ্রাধিকার</option>
                  <option value={2}>২ - উচ্চ অগ্রাধিকার</option>
                  <option value={3}>৩ - সাধারণ অগ্রাধিকার</option>
                  <option value={4}>৪ - নিম্ন অগ্রাধিকার</option>
                  <option value={5}>৫ - সর্বনিম্ন</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  অবস্থা / স্ট্যাটাস
                </label>
                <select
                  value={isActive ? 'active' : 'inactive'}
                  onChange={(e) => setIsActive(e.target.value === 'active')}
                  className="w-full p-2 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden bg-white"
                >
                  <option value="active">সক্রিয় (Active)</option>
                  <option value="inactive">নিষ্ক্রিয় (Inactive)</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="submit"
                className="flex-1 bg-[#E31E24] hover:bg-[#c9171c] text-white text-xs font-bold py-2.5 rounded transition-colors cursor-pointer"
              >
                {editingItem ? 'হালনাগাদ সংরক্ষণ করুন' : 'ব্রেকিং নিউজ প্রকাশ করুন'}
              </button>
              {editingItem && (
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="px-3 py-2.5 bg-neutral-200 text-neutral-700 text-xs font-semibold rounded hover:bg-neutral-300 transition-colors cursor-pointer"
                >
                  বাতিল
                </button>
              )}
            </div>
          </form>
        </div>

        {/* List of Breaking Items */}
        <div className="lg:col-span-7 bg-white p-5 rounded-lg border border-neutral-200 shadow-2xs">
          <h3 className="font-bold text-sm text-neutral-900 mb-3 border-b border-neutral-100 pb-2">
            বর্তমান ব্রেকিং নিউজ তালিকা ({toBengaliNumber(breakingItems.length)})
          </h3>

          <div className="space-y-3">
            {breakingItems.map((item) => (
              <div
                key={item.id}
                className={`p-3.5 rounded border flex items-start justify-between gap-3 transition-colors ${
                  item.isActive
                    ? 'bg-red-50/40 border-red-200'
                    : 'bg-neutral-50 border-neutral-200 opacity-60'
                }`}
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                        item.isActive
                          ? 'bg-[#E31E24] text-white'
                          : 'bg-neutral-300 text-neutral-700'
                      }`}
                    >
                      প্রায়োরিটি {toBengaliNumber(item.priority)}
                    </span>
                    <span className="text-[10px] text-neutral-400">
                      {formatRelativeTime(item.createdAt)}
                    </span>
                  </div>
                  <h4 className="font-serif-bn font-bold text-sm text-neutral-900 leading-snug">
                    {item.title}
                  </h4>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => toggleItemActive(item)}
                    className={`px-2 py-1 text-[10px] font-bold rounded cursor-pointer ${
                      item.isActive
                        ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                        : 'bg-neutral-200 text-neutral-600 hover:bg-neutral-300'
                    }`}
                  >
                    {item.isActive ? 'সক্রিয়' : 'বন্ধ'}
                  </button>
                  <button
                    onClick={() => startEdit(item)}
                    className="p-1.5 text-blue-600 hover:bg-blue-50 rounded cursor-pointer"
                    title="সম্পাদনা"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => onDelete(item.id)}
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                    title="মুছে ফেলুন"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
