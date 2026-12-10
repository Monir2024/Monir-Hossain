import React, { useState, useMemo, useEffect } from 'react';
import { NewsArticle, Category, Reporter } from '../../types/news';
import { formatRelativeTime, toBengaliNumber } from '../../utils/bengaliDate';
import { formatReadingTime } from '../../utils/readingTime';
import {
  Search,
  Filter,
  Calendar,
  User,
  Clock,
  BookOpen,
  ArrowLeft,
  X,
  RotateCcw,
  SlidersHorizontal,
  Share2,
  Check,
  Copy,
} from 'lucide-react';
import { OptimizedImage } from '../common/OptimizedImage';

interface SearchAndArchiveViewProps {
  allNews: NewsArticle[];
  categories: Category[];
  reporters: Reporter[];
  initialQuery?: string;
  onSelectArticle: (article: NewsArticle) => void;
  onBackToHome: () => void;
}

export const SearchAndArchiveView: React.FC<SearchAndArchiveViewProps> = ({
  allNews,
  categories,
  reporters,
  initialQuery = '',
  onSelectArticle,
  onBackToHome,
}) => {
  // Read initial values from URL query parameters if available
  const getInitialParam = (param: string, fallback: string = ''): string => {
    if (typeof window === 'undefined') return fallback;
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get(param) || fallback;
  };

  const [query, setQuery] = useState(() => getInitialParam('q', initialQuery));
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(() => getInitialParam('cat', 'all'));
  const [selectedReporterId, setSelectedReporterId] = useState<string>(() => getInitialParam('rep', 'all'));
  const [datePreset, setDatePreset] = useState<string>(() => getInitialParam('date', 'all'));
  const [fromDate, setFromDate] = useState<string>(() => getInitialParam('from', ''));
  const [toDate, setToDate] = useState<string>(() => getInitialParam('to', ''));
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'most_viewed' | 'title_asc'>(() => {
    const s = getInitialParam('sort', 'newest');
    return ['newest', 'oldest', 'most_viewed', 'title_asc'].includes(s)
      ? (s as any)
      : 'newest';
  });
  const [copiedLink, setCopiedLink] = useState(false);

  // Synchronize state with browser URL search parameters for link sharing
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (selectedCategoryId !== 'all') params.set('cat', selectedCategoryId);
    if (selectedReporterId !== 'all') params.set('rep', selectedReporterId);
    if (datePreset !== 'all') params.set('date', datePreset);
    if (fromDate) params.set('from', fromDate);
    if (toDate) params.set('to', toDate);
    if (sortBy !== 'newest') params.set('sort', sortBy);

    const queryString = params.toString();
    const newUrl = queryString ? `${window.location.pathname}?${queryString}` : window.location.pathname;
    window.history.replaceState({}, '', newUrl);
  }, [query, selectedCategoryId, selectedReporterId, datePreset, fromDate, toDate, sortBy]);

  // Comprehensive multi-field filtering & sorting
  const filteredAndSortedNews = useMemo(() => {
    const filtered = allNews.filter((article) => {
      // 1. Text Search across Title, Short Description, Full Content, Tags, Reporter Name, Category Name, Date
      if (query.trim()) {
        const q = query.toLowerCase().trim();
        const matchesTitle = article.title.toLowerCase().includes(q);
        const matchesDesc = (article.shortDescription || '').toLowerCase().includes(q);
        const matchesContent = (article.content || '').toLowerCase().includes(q);
        const matchesTags = (article.tags || []).some((t) => t.toLowerCase().includes(q));
        const matchesReporter = (article.reporterName || '').toLowerCase().includes(q);
        const cat = categories.find((c) => c.id === article.categoryId);
        const matchesCat =
          cat && (cat.name.toLowerCase().includes(q) || cat.englishName.toLowerCase().includes(q));
        const matchesDate = (article.publishDate || '').includes(q);

        if (
          !matchesTitle &&
          !matchesDesc &&
          !matchesContent &&
          !matchesTags &&
          !matchesReporter &&
          !matchesCat &&
          !matchesDate
        ) {
          return false;
        }
      }

      // 2. Category Filter
      if (selectedCategoryId !== 'all' && article.categoryId !== selectedCategoryId) {
        return false;
      }

      // 3. Reporter / Author Filter
      if (selectedReporterId !== 'all' && article.reporterId !== selectedReporterId) {
        return false;
      }

      // 4. Date Filter - Custom Range or Quick Presets
      const articleTime = new Date(article.publishDate).getTime();
      const now = Date.now();
      const dayMs = 86400000;

      if (datePreset === 'today' && now - articleTime > dayMs) return false;
      if (datePreset === 'week' && now - articleTime > dayMs * 7) return false;
      if (datePreset === 'month' && now - articleTime > dayMs * 30) return false;

      if (fromDate) {
        const startTimestamp = new Date(fromDate).getTime();
        if (articleTime < startTimestamp) return false;
      }

      if (toDate) {
        const endTimestamp = new Date(`${toDate}T23:59:59.999Z`).getTime();
        if (articleTime > endTimestamp) return false;
      }

      return true;
    });

    // Sorting
    return filtered.sort((a, b) => {
      if (sortBy === 'newest') {
        return new Date(b.publishDate).getTime() - new Date(a.publishDate).getTime();
      }
      if (sortBy === 'oldest') {
        return new Date(a.publishDate).getTime() - new Date(b.publishDate).getTime();
      }
      if (sortBy === 'most_viewed') {
        return (b.viewsCount || 0) - (a.viewsCount || 0);
      }
      if (sortBy === 'title_asc') {
        return a.title.localeCompare(b.title, 'bn');
      }
      return 0;
    });
  }, [allNews, query, selectedCategoryId, selectedReporterId, datePreset, fromDate, toDate, sortBy, categories]);

  const clearFilters = () => {
    setQuery('');
    setSelectedCategoryId('all');
    setSelectedReporterId('all');
    setDatePreset('all');
    setFromDate('');
    setToDate('');
    setSortBy('newest');
    if (typeof window !== 'undefined') {
      window.history.replaceState({}, '', window.location.pathname);
    }
  };

  const handleShareSearch = () => {
    if (typeof window === 'undefined') return;
    const url = window.location.href;
    if (navigator.share) {
      navigator.share({
        title: 'সত্যবার্তা২৪ - সংবাদ অনুসন্ধান ফলাফল',
        url,
      }).catch(() => {
        navigator.clipboard.writeText(url);
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2500);
      });
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  const hasActiveFilters = Boolean(
    query ||
      selectedCategoryId !== 'all' ||
      selectedReporterId !== 'all' ||
      datePreset !== 'all' ||
      fromDate ||
      toDate ||
      sortBy !== 'newest'
  );

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Top Header with Back to Home & Share */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-3 border-b border-neutral-200">
        <button
          onClick={onBackToHome}
          aria-label="প্রচ্ছদে ফিরে যান"
          className="hover:text-[#E31E24] flex items-center gap-1.5 cursor-pointer font-medium text-sm text-neutral-600 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#E31E24] rounded px-1.5 py-0.5"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>প্রচ্ছদে ফিরে যান</span>
        </button>

        <div className="flex items-center gap-3">
          <button
            onClick={handleShareSearch}
            aria-label="এই সার্চ ফলাফলের লিংক কপি বা শেয়ার করুন"
            className="flex items-center gap-1 bg-white hover:bg-neutral-50 text-neutral-700 text-xs font-semibold px-3 py-1.5 rounded border border-neutral-300 shadow-2xs cursor-pointer transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#E31E24]"
            title="সার্চ ফলাফলের লিংক শেয়ার করুন"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5 text-[#E31E24]" />}
            <span>{copiedLink ? 'লিংক কপি হয়েছে!' : 'ফলাফলের লিংক শেয়ার'}</span>
          </button>

          <h1 className="font-serif-bn text-xl md:text-2xl font-bold text-neutral-900">
            সংবাদ অনুসন্ধান ও আর্কাইভ
          </h1>
        </div>
      </div>

      {/* Main Filter & Search Form */}
      <div className="bg-white p-5 rounded-lg border border-neutral-200 shadow-2xs mb-8 space-y-4">
        {/* Search Query Input */}
        <div className="relative">
          <Search className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            aria-label="সংবাদের শিরোনাম, সারাংশ, পূর্ণ বিবরণ বা ট্যাগ অনুসন্ধান করুন"
            placeholder="সংবাদের শিরোনাম, সারাংশ, পূর্ণ বিবরণ, লেখক বা ট্যাগ লিখে খুঁজুন (বাংলা বা ইংরেজি)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full pl-11 pr-10 py-3 text-sm md:text-base border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden focus:ring-1 focus:ring-[#E31E24]"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              aria-label="অনুসন্ধান টেক্সট মুছে ফেলুন"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 p-1 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Filter Controls Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-neutral-100">
          {/* Category Dropdown */}
          <div>
            <label className="block text-[11px] font-bold text-neutral-600 uppercase mb-1">
              বিভাগ / বিষয়
            </label>
            <select
              aria-label="সংবাদের বিভাগ নির্বাচন করুন"
              value={selectedCategoryId}
              onChange={(e) => setSelectedCategoryId(e.target.value)}
              className="w-full p-2 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden bg-white"
            >
              <option value="all">সকল বিভাগ (সব)</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Reporter / Author Dropdown */}
          <div>
            <label className="block text-[11px] font-bold text-neutral-600 uppercase mb-1">
              লেখক / প্রতিবেদক
            </label>
            <select
              aria-label="লেখক বা প্রতিবেদক নির্বাচন করুন"
              value={selectedReporterId}
              onChange={(e) => setSelectedReporterId(e.target.value)}
              className="w-full p-2 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden bg-white"
            >
              <option value="all">সকল প্রতিবেদক</option>
              {reporters.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} ({r.designation})
                </option>
              ))}
            </select>
          </div>

          {/* Time Preset Dropdown */}
          <div>
            <label className="block text-[11px] font-bold text-neutral-600 uppercase mb-1">
              প্রকাশের সময়কাল
            </label>
            <select
              aria-label="সময়কাল নির্বাচন করুন"
              value={datePreset}
              onChange={(e) => setDatePreset(e.target.value)}
              className="w-full p-2 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden bg-white"
            >
              <option value="all">যেকোনো সময়কাল</option>
              <option value="today">আজকের সংবাদ</option>
              <option value="week">গত ৭ দিনের সংবাদ</option>
              <option value="month">গত ৩০ দিনের সংবাদ</option>
            </select>
          </div>

          {/* Sorting Dropdown */}
          <div>
            <label className="block text-[11px] font-bold text-neutral-600 uppercase mb-1">
              ফলাফল সাজান (Sort)
            </label>
            <select
              aria-label="ফলাফল সাজানোর ক্রম"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="w-full p-2 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden bg-white font-medium"
            >
              <option value="newest">সর্বশেষ প্রকাশিত (নতুনতম)</option>
              <option value="oldest">পূর্বে প্রকাশিত (পুরাতনতম)</option>
              <option value="most_viewed">সর্বাধিক পঠিত সংবাদ</option>
              <option value="title_asc">শিরোনাম অনুসারে (ক-ক্ষ)</option>
            </select>
          </div>
        </div>

        {/* Custom Date Range Picker (Start Date to End Date) */}
        <div className="pt-2 border-t border-neutral-100 flex flex-wrap items-center gap-3 text-xs">
          <span className="font-bold text-neutral-600 flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5 text-[#E31E24]" />
            <span>তারিখের শুরু ও শেষ:</span>
          </span>
          <div className="flex items-center gap-2">
            <input
              type="date"
              aria-label="শুরুর তারিখ"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="p-1.5 text-xs border border-neutral-300 rounded bg-white text-neutral-700 focus:border-[#E31E24] focus:outline-hidden"
            />
            <span className="text-neutral-400">হতে</span>
            <input
              type="date"
              aria-label="শেষ তারিখ"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="p-1.5 text-xs border border-neutral-300 rounded bg-white text-neutral-700 focus:border-[#E31E24] focus:outline-hidden"
            />
          </div>
        </div>

        {/* Filter Summary & Reset Action */}
        <div className="pt-3 border-t border-neutral-100 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="text-neutral-600 font-medium">
            অনুসন্ধান ফলাফল:{' '}
            <strong className="text-[#E31E24] font-bold text-sm">
              {toBengaliNumber(filteredAndSortedNews.length)}
            </strong>{' '}
            টি সংবাদ পাওয়া গেছে
          </span>

          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              aria-label="সব ফিল্টার মুছে ফেলুন"
              className="flex items-center gap-1 text-[#E31E24] hover:text-[#b81419] font-bold cursor-pointer transition-colors bg-red-50 hover:bg-red-100 px-3 py-1.5 rounded border border-red-200"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>সব ফিল্টার মুছুন (Clear All)</span>
            </button>
          )}
        </div>
      </div>

      {/* Results Grid or Clear No-Results State */}
      {filteredAndSortedNews.length === 0 ? (
        <div
          role="region"
          aria-label="অনুসন্ধানের ফলাফল পাওয়া যায়নি"
          className="bg-white p-12 text-center rounded-lg border border-neutral-200 shadow-2xs space-y-4"
        >
          <div className="w-16 h-16 mx-auto rounded-full bg-red-50 flex items-center justify-center text-[#E31E24]">
            <Search className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-neutral-800">কোনো সংবাদ পাওয়া যায়নি</h2>
          <p className="text-xs sm:text-sm text-neutral-600 max-w-lg mx-auto leading-relaxed">
            আপনার প্রদত্ত অনুসন্ধান কি-ওয়ার্ড <strong className="text-neutral-900">"{query}"</strong> বা নির্ধারিত ফিল্টারের সাথে মিলে এমন কোনো সংবাদ পাওয়া যায়নি। অনুগ্রহ করে বানানের শুদ্ধতা যাচাই করুন, অন্য কি-ওয়ার্ড দিয়ে খুঁজুন অথবা ফিল্টার রিসেট করুন।
          </p>
          <div className="pt-2">
            <button
              onClick={clearFilters}
              className="bg-[#E31E24] hover:bg-[#c9171c] text-white text-xs font-bold px-5 py-2.5 rounded shadow-xs cursor-pointer transition-colors"
            >
              সকল ফিল্টার রিসেট করে আবার দেখুন
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredAndSortedNews.map((item) => (
            <div
              key={item.id}
              role="button"
              tabIndex={0}
              onClick={() => onSelectArticle(item)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectArticle(item);
                }
              }}
              aria-label={`সংবাদ পড়ুন: ${item.title}`}
              className="group cursor-pointer bg-white border border-neutral-200 rounded-lg overflow-hidden hover:border-[#E31E24] transition-all flex flex-col shadow-2xs focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#E31E24]"
            >
              <div className="overflow-hidden rounded-t">
                <OptimizedImage
                  src={item.featuredImage}
                  alt={item.title}
                  aspectRatio="aspect-video"
                  priority={false}
                  className="transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-bold text-[#E31E24] uppercase mb-1 block">
                    {categories.find((c) => c.id === item.categoryId)?.name || 'সংবাদ'}
                    {item.subcategory ? ` · ${item.subcategory}` : ''}
                  </span>
                  <h3 className="font-serif-bn text-base font-bold text-neutral-900 group-hover:text-[#E31E24] transition-colors leading-snug line-clamp-2 mb-2">
                    {item.title}
                  </h3>
                  <p className="text-xs text-neutral-600 line-clamp-2 mb-3 leading-relaxed">
                    {item.shortDescription}
                  </p>
                </div>
                <div className="pt-2 border-t border-neutral-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-400">
                  <span className="font-medium text-neutral-500">{item.reporterName}</span>
                  <div className="flex items-center gap-2">
                    <span className="flex items-center gap-1 text-neutral-500 font-medium">
                      <BookOpen className="w-3 h-3 text-[#E31E24]" />
                      {formatReadingTime(item)}
                    </span>
                    <span aria-hidden="true" className="text-neutral-300">·</span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {formatRelativeTime(item.publishDate)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
