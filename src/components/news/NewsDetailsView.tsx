import React, { useState, useEffect, useMemo } from 'react';
import { NewsArticle, Category, NewsComment, UserAccount } from '../../types/news';
import { StorageService } from '../../services/storage';
import { formatRelativeTime, toBengaliNumber } from '../../utils/bengaliDate';
import { calculateReadingTimeMinutes, formatReadingTime } from '../../utils/readingTime';
import {
  Calendar,
  Clock,
  BookOpen,
  User,
  Share2,
  Facebook,
  Twitter,
  Printer,
  Copy,
  Check,
  Volume2,
  VolumeX,
  MessageSquare,
  Send,
  ArrowLeft,
  Bookmark,
  ChevronRight,
  ExternalLink,
  Eye,
  Edit3,
} from 'lucide-react';
import { AdsterraSlot } from '../ads/AdsterraSlot';
import { LatestAndPopularTabs } from './LatestAndPopularTabs';
import { OptimizedImage } from '../common/OptimizedImage';

interface NewsDetailsViewProps {
  article: NewsArticle;
  categories: Category[];
  allNews: NewsArticle[];
  currentUser: UserAccount;
  onBackToHome: () => void;
  onSelectArticle: (article: NewsArticle) => void;
  onSelectCategory: (cat: Category) => void;
  onNavigateToAdminAds?: () => void;
  onEditArticle?: (article: NewsArticle) => void;
}

export const NewsDetailsView: React.FC<NewsDetailsViewProps> = ({
  article,
  categories,
  allNews,
  currentUser,
  onBackToHome,
  onSelectArticle,
  onSelectCategory,
  onNavigateToAdminAds,
  onEditArticle,
}) => {
  const [fontSize, setFontSize] = useState<'normal' | 'large' | 'xlarge'>('normal');
  const [copied, setCopied] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [comments, setComments] = useState<NewsComment[]>([]);
  const [newCommentName, setNewCommentName] = useState(
    currentUser.email === 'visitor@local.portal' ? '' : currentUser.name || ''
  );
  const [newCommentEmail, setNewCommentEmail] = useState(
    currentUser.email === 'visitor@local.portal' ? '' : currentUser.email || ''
  );
  const [newCommentText, setNewCommentText] = useState('');
  const [commentSuccess, setCommentSuccess] = useState(false);
  const [showFbPreview, setShowFbPreview] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    StorageService.incrementNewsViews(article.id);
    setComments(StorageService.getCommentsByNewsId(article.id));

    // Dynamically update document head meta tags for Facebook and Social crawlers
    document.title = `${article.title} | সত্যবার্তা২৪`;

    const setMetaTag = (selector: string, attr: string, value: string) => {
      let element = document.querySelector(selector) as HTMLMetaElement | null;
      if (!element) {
        element = document.createElement('meta');
        const [attrName, attrVal] = selector.replace(/[\[\]]/g, '').split('=');
        element.setAttribute(attrName, attrVal.replace(/["']/g, ''));
        document.head.appendChild(element);
      }
      element.setAttribute(attr, value);
    };

    const ogImage = article.socialImage || article.featuredImage;
    const pageUrl = typeof window !== 'undefined' ? window.location.href : `/#/news/${article.slug}`;

    setMetaTag('meta[property="og:title"]', 'content', article.title);
    setMetaTag('meta[property="og:description"]', 'content', article.shortDescription);
    setMetaTag('meta[property="og:image"]', 'content', ogImage);
    setMetaTag('meta[property="og:image:width"]', 'content', '1200');
    setMetaTag('meta[property="og:image:height"]', 'content', '630');
    setMetaTag('meta[property="og:url"]', 'content', pageUrl);
    setMetaTag('meta[property="og:type"]', 'content', 'article');
    setMetaTag('meta[property="og:site_name"]', 'content', 'সত্যবার্তা২৪ | SHOTTOBARTA24');

    setMetaTag('meta[name="twitter:card"]', 'content', 'summary_large_image');
    setMetaTag('meta[name="twitter:title"]', 'content', article.title);
    setMetaTag('meta[name="twitter:description"]', 'content', article.shortDescription);
    setMetaTag('meta[name="twitter:image"]', 'content', ogImage);

    // Update canonical link
    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', pageUrl);
  }, [article.id, article.title, article.shortDescription, article.featuredImage, article.socialImage, article.slug]);

  const category = categories.find((c) => c.id === article.categoryId);

  // Smart related articles matching category OR tags, strictly excluding current article
  const relatedArticles = useMemo(() => {
    const currentTags = new Set((article.tags || []).map((t) => t.trim().toLowerCase()));
    const cutoff = Date.now() - 30 * 24 * 3600 * 1000;
    return allNews
      .filter((n) => n.id !== article.id && new Date(n.publishDate).getTime() >= cutoff)
      .map((n) => {
        let score = 0;
        if (n.categoryId === article.categoryId) score += 3;
        if (n.subcategory && article.subcategory && n.subcategory === article.subcategory) score += 2;
        if (n.tags && currentTags.size > 0) {
          for (const t of n.tags) {
            if (currentTags.has(t.trim().toLowerCase())) score += 2;
          }
        }
        return { news: n, score };
      })
      .filter((item) => item.score > 0)
      .sort(
        (a, b) =>
          b.score - a.score ||
          new Date(b.news.publishDate).getTime() - new Date(a.news.publishDate).getTime()
      )
      .map((item) => item.news)
      .slice(0, 6);
  }, [allNews, article]);

  const popularArticles = [...allNews]
    .filter((n) => Date.now() - new Date(n.publishDate).getTime() < 7 * 24 * 3600 * 1000)
    .sort((a, b) => (b.viewsCount || 0) - (a.viewsCount || 0))
    .slice(0, 6);

  const currentUrl = typeof window !== 'undefined' ? window.location.href : `/#/news/${article.slug}`;

  // Copy link handler with visual feedback
  const handleCopyLink = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(currentUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  // Primary Web Share API with clipboard fallback
  const handlePrimaryShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: article.title,
          text: article.shortDescription,
          url: currentUrl,
        });
        return;
      } catch (err: any) {
        if (err.name !== 'AbortError') {
          handleCopyLink();
        }
      }
    } else {
      handleCopyLink();
    }
  };

  // Social sharing handlers
  const handleFacebookShare = () => {
    const shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
      currentUrl
    )}&quote=${encodeURIComponent(article.title)}`;
    window.open(shareUrl, '_blank', 'width=620,height=580,menubar=no,toolbar=no');
  };

  const handleWhatsAppShare = () => {
    const text = `${article.title} - সত্যবার্তা২৪\n${currentUrl}`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
  };

  const handleTwitterShare = () => {
    const tweetText = `${article.title} | #SHOTTOBARTA24`;
    window.open(
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(
        tweetText
      )}&url=${encodeURIComponent(currentUrl)}`,
      '_blank',
      'width=600,height=400'
    );
  };

  const handlePrint = () => {
    window.print();
  };

  // Audio reader simulation using Web Speech API if supported
  const toggleAudioReader = () => {
    if (!('speechSynthesis' in window)) {
      alert('আপনার ব্রাউজার অডিও রিডার সমর্থন করে না।');
      return;
    }

    if (isPlayingAudio) {
      window.speechSynthesis.cancel();
      setIsPlayingAudio(false);
    } else {
      const textToRead = `${article.title}. ${article.shortDescription}`;
      const utterance = new SpeechSynthesisUtterance(textToRead);
      utterance.lang = 'bn-BD';
      utterance.onend = () => setIsPlayingAudio(false);
      utterance.onerror = () => setIsPlayingAudio(false);
      window.speechSynthesis.speak(utterance);
      setIsPlayingAudio(true);
    }
  };

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCommentText.trim() || !newCommentName.trim()) return;

    const newComment: NewsComment = {
      id: `cmt-${Date.now()}`,
      newsId: article.id,
      authorName: newCommentName.trim(),
      authorEmail: newCommentEmail.trim() || 'reader@shottobarta24.com',
      content: newCommentText.trim(),
      createdAt: new Date().toISOString(),
      status: 'approved',
    };

    StorageService.saveComment(newComment);
    setComments([newComment, ...comments]);
    setNewCommentText('');
    setCommentSuccess(true);
    setTimeout(() => setCommentSuccess(false), 3000);
  };

  const fontSizeClass = {
    normal: 'text-base leading-relaxed',
    large: 'text-lg leading-loose',
    xlarge: 'text-xl leading-loose',
  }[fontSize];

  return (
    <article className="max-w-7xl mx-auto px-4 py-6">
      {/* Top Breadcrumb & Back */}
      <div className="no-print flex items-center justify-between gap-2 text-xs text-neutral-500 mb-4 pb-3 border-b border-neutral-200">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            onClick={onBackToHome}
            className="hover:text-[#E31E24] flex items-center gap-1 cursor-pointer font-medium"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>প্রচ্ছদ</span>
          </button>
          <ChevronRight className="w-3 h-3 text-neutral-400" />
          {category && (
            <button
              onClick={() => onSelectCategory(category)}
              className="text-[#E31E24] font-semibold hover:underline cursor-pointer"
            >
              {category.name}
            </button>
          )}
          {article.subcategory && (
            <>
              <ChevronRight className="w-3 h-3 text-neutral-400" />
              <span className="text-neutral-600">{article.subcategory}</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          {onEditArticle && StorageService.isAuthenticated() && (currentUser.role === 'super_admin' || currentUser.role === 'admin' || currentUser.role === 'editor') && (
            <button
              onClick={() => onEditArticle(article)}
              className="flex items-center gap-1.5 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-3 py-1 rounded cursor-pointer transition-colors shadow-xs"
              title="এই সংবাদটি এখনই এডিট করুন"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>সম্পাদনা করুন</span>
            </button>
          )}
          <button
            onClick={handlePrint}
            className="flex items-center gap-1 text-neutral-600 hover:text-neutral-900 cursor-pointer font-medium"
            title="মুদ্রণ করুন"
          >
            <Printer className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">প্রিন্ট</span>
          </button>
        </div>
      </div>

      {/* Main Grid: Article content (8 cols) + Sidebar (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8">
          {/* Category Badge & Headline */}
          {category && (
            <span className="inline-block text-xs font-bold text-[#E31E24] uppercase tracking-wider mb-2">
              {category.name} {article.subcategory ? `· ${article.subcategory}` : ''}
            </span>
          )}

          <h1 className="font-serif-bn text-2xl sm:text-3xl md:text-4xl lg:text-[40px] font-black text-[#151515] leading-tight mb-4">
            {article.title}
          </h1>

          {/* Subhead / Short summary */}
          <p className="text-neutral-700 text-base md:text-lg font-medium leading-relaxed mb-6 border-l-4 border-[#E31E24] pl-4 py-1 bg-neutral-50 rounded-r">
            {article.shortDescription}
          </p>

          {/* Reporter byline & Published Date */}
          <div className="flex flex-wrap items-center justify-between gap-4 py-3 border-y border-neutral-200 mb-6 bg-neutral-50/50 px-3 rounded">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-neutral-200 overflow-hidden shrink-0 border border-neutral-300">
                <img
                  src={
                    article.reporterId === 'rep-1'
                      ? 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop'
                      : 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop'
                  }
                  alt={article.reporterName}
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <h4 className="font-bold text-sm text-neutral-900 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-[#E31E24]" />
                  <span>{article.reporterName}</span>
                </h4>
                <p className="text-[11px] text-neutral-500">
                  {article.reporterDesignation || 'বিশেষ প্রতিবেদক, সত্যবার্তা২৪'}
                </p>
              </div>
            </div>

            <div className="text-right text-[11px] text-neutral-500 flex flex-col items-end">
              <div className="flex items-center gap-1 text-neutral-700 font-medium">
                <Calendar className="w-3.5 h-3.5 text-[#E31E24]" />
                <span>প্রকাশ: {formatRelativeTime(article.publishDate)}</span>
              </div>
              <div className="flex items-center justify-end flex-wrap gap-2 text-neutral-400 mt-1">
                <span className="flex items-center gap-1 text-neutral-700 font-semibold bg-white border border-neutral-200 px-2 py-0.5 rounded">
                  <BookOpen className="w-3 h-3 text-[#E31E24]" />
                  <span>পড়তে সময়: {toBengaliNumber(calculateReadingTimeMinutes(article))} মিনিট</span>
                </span>
                <span className="flex items-center gap-1">
                  <Eye className="w-3 h-3" />
                  <span>পঠিত: {toBengaliNumber(article.viewsCount || 1)} বার</span>
                </span>
              </div>
            </div>
          </div>

          {/* Social Share Bar + Audio Listen + Font Sizing (No-print) */}
          <div className="no-print flex flex-wrap items-center justify-between gap-3 p-3 bg-white border border-neutral-200 rounded mb-6 shadow-2xs">
            <div className="flex items-center gap-2 flex-wrap">
              {/* Primary Native Web Share button (Web Share API with copy fallback) */}
              <button
                onClick={handlePrimaryShare}
                aria-label="সংবাদটি শেয়ার করুন"
                className="flex items-center gap-1.5 bg-[#E31E24] hover:bg-[#c9171c] text-white text-xs font-bold px-3 py-1.5 rounded transition-all cursor-pointer shadow-xs focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-[#E31E24]"
                title="সরাসরি শেয়ার করুন"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>শেয়ার</span>
              </button>

              {/* Dedicated Copy Link Button */}
              <button
                onClick={handleCopyLink}
                aria-label="সংবাদের লিংক কপি করুন"
                className="flex items-center gap-1 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 text-xs font-semibold px-2.5 py-1.5 rounded transition-colors cursor-pointer border border-neutral-300 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#E31E24]"
                title="সংবাদের লিংক ক্লিপবোর্ডে কপি করুন"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'কপি হয়েছে!' : 'লিংক কপি'}</span>
              </button>

              {/* Dedicated Print Button */}
              <button
                onClick={handlePrint}
                aria-label="সংবাদটি প্রিন্ট করুন"
                className="flex items-center gap-1 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-medium px-2.5 py-1.5 rounded transition-colors cursor-pointer border border-neutral-200 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#E31E24]"
                title="মুদ্রণ বা পিডিএফ প্রিন্ট করুন"
              >
                <Printer className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">প্রিন্ট</span>
              </button>

              {/* 1-click Facebook Share with image & title */}
              <button
                onClick={handleFacebookShare}
                aria-label="ফেসবুকে শেয়ার করুন"
                className="flex items-center gap-1.5 bg-[#1877F2] hover:bg-[#166fe5] text-white text-xs font-bold px-3 py-1.5 rounded transition-colors cursor-pointer shadow-xs"
                title="ফেসবুকে শেয়ার করুন"
              >
                <Facebook className="w-3.5 h-3.5 fill-white" />
                <span className="hidden md:inline">Facebook</span>
              </button>

              {/* WhatsApp Share */}
              <button
                onClick={handleWhatsAppShare}
                aria-label="হোয়াটসঅ্যাপে শেয়ার করুন"
                className="flex items-center gap-1 bg-[#25D366] hover:bg-[#20ba59] text-white text-xs font-semibold px-2.5 py-1.5 rounded transition-colors cursor-pointer shadow-2xs"
                title="হোয়াটসঅ্যাপে শেয়ার করুন"
              >
                <span>WhatsApp</span>
              </button>

              {/* X Share */}
              <button
                onClick={handleTwitterShare}
                aria-label="এক্সে (টুইটার) শেয়ার করুন"
                className="flex items-center gap-1 bg-black hover:bg-neutral-800 text-white text-xs font-semibold px-2.5 py-1.5 rounded transition-colors cursor-pointer shadow-2xs"
                title="এক্সে শেয়ার করুন"
              >
                <Twitter className="w-3.5 h-3.5 fill-white" />
                <span>X</span>
              </button>
            </div>

            {/* Font Resize & Audio Reader */}
            <div className="flex items-center gap-2">
              <button
                onClick={toggleAudioReader}
                aria-label={isPlayingAudio ? 'অডিও বন্ধ করুন' : 'সংবাদটি অডিওতে শুনুন'}
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-semibold transition-colors cursor-pointer ${
                  isPlayingAudio
                    ? 'bg-red-100 text-[#E31E24] border border-red-300'
                    : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                }`}
                title="সংবাদটি অডিওতে শুনুন"
              >
                {isPlayingAudio ? <VolumeX className="w-3.5 h-3.5 animate-pulse" /> : <Volume2 className="w-3.5 h-3.5" />}
                <span>{isPlayingAudio ? 'থামান' : 'শুনুন'}</span>
              </button>

              <div className="flex items-center border border-neutral-300 rounded overflow-hidden text-xs">
                <button
                  onClick={() => setFontSize('normal')}
                  aria-label="স্বাভাবিক ফন্ট সাইজ"
                  className={`px-2 py-1 font-bold ${fontSize === 'normal' ? 'bg-[#E31E24] text-white' : 'hover:bg-neutral-100'}`}
                  title="স্বাভাবিক ফন্ট"
                >
                  A
                </button>
                <button
                  onClick={() => setFontSize('large')}
                  aria-label="বড় ফন্ট সাইজ"
                  className={`px-2 py-1 font-bold border-l border-neutral-300 ${fontSize === 'large' ? 'bg-[#E31E24] text-white' : 'hover:bg-neutral-100'}`}
                  title="বড় ফন্ট"
                >
                  A+
                </button>
                <button
                  onClick={() => setFontSize('xlarge')}
                  aria-label="আরও বড় ফন্ট সাইজ"
                  className={`px-2 py-1 font-bold border-l border-neutral-300 ${fontSize === 'xlarge' ? 'bg-[#E31E24] text-white' : 'hover:bg-neutral-100'}`}
                  title="আরও বড় ফন্ট"
                >
                  A++
                </button>
              </div>
            </div>
          </div>

          {/* Featured Image with Responsive WebP/AVIF & CLS Prevention */}
          <div className="mb-6">
            <div className="rounded overflow-hidden bg-neutral-100 shadow-xs">
              {article.featuredImage?.startsWith('/photocards/') ? (
                <img
                  src={article.featuredImage}
                  alt={article.title}
                  loading="eager"
                  className="w-full h-auto block bg-black"
                />
              ) : (
                <OptimizedImage
                  src={article.featuredImage}
                  alt={article.title}
                  aspectRatio="aspect-video"
                  priority={true}
                  caption={article.imageCaption || article.title}
                  credit={article.imageCredit}
                />
              )}
            </div>
            {(article.imageCaption || article.imageCredit) && (
              <div className="mt-2 text-xs text-neutral-500 flex flex-col sm:flex-row justify-between gap-1 italic border-b border-neutral-200 pb-2">
                <span>{article.imageCaption || article.title}</span>
                {article.imageCredit && (
                  <span className="text-neutral-400 font-semibold not-italic shrink-0">
                    ছবি: {article.imageCredit}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Article Full Rich HTML Content */}
          <div
            className={`prose prose-neutral max-w-none text-neutral-800 font-serif-bn ${fontSizeClass} space-y-4`}
            dangerouslySetInnerHTML={{ __html: article.content }}
          />

          {/* In-Article Advertisement Board */}
          <div className="my-6">
            <AdsterraSlot
              location="ad_board"
            />
          </div>

          {/* Tags */}
          {article.tags && article.tags.length > 0 && (
            <div className="my-6 pt-4 border-t border-neutral-200">
              <span className="text-xs font-bold text-neutral-500 uppercase tracking-wider block mb-2">
                সম্পর্কিত বিষয় / Tags:
              </span>
              <div className="flex flex-wrap gap-2">
                {article.tags.map((tag, idx) => (
                  <span
                    key={idx}
                    className="text-xs font-medium text-neutral-700 bg-neutral-100 hover:bg-neutral-200 px-3 py-1 rounded transition-colors"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Reporter Bio Card */}
          <div className="my-8 p-4 bg-neutral-50 border border-neutral-200 rounded flex gap-4 items-center">
            <img
              src={
                article.reporterId === 'rep-1'
                  ? 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&h=120&fit=crop'
                  : 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&h=120&fit=crop'
              }
              alt={article.reporterName}
              className="w-14 h-14 rounded-full object-cover border-2 border-[#E31E24]"
            />
            <div>
              <h4 className="font-bold text-base text-neutral-900">{article.reporterName}</h4>
              <p className="text-xs text-[#E31E24] font-medium mb-1">
                {article.reporterDesignation || 'বিশেষ প্রতিবেদক, সত্যবার্তা২৪'}
              </p>
              <p className="text-xs text-neutral-600">
                সত্যবার্তা২৪-এ জাতীয় ও আন্তর্জাতিক বিষয়ের গভীর অনুসন্ধানী সংবাদ তৈরি করেন। বস্তুনিষ্ঠতা ও গণমানুষের অধিকার প্রতিষ্ঠায় প্রতিশ্রুতিবদ্ধ।
              </p>
            </div>
          </div>

          {/* Comments Section */}
          <section className="my-8 pt-6 border-t border-neutral-200">
            <div className="flex items-center gap-2 mb-4">
              <MessageSquare className="w-5 h-5 text-[#E31E24]" />
              <h3 className="font-serif-bn text-xl font-bold text-neutral-900">
                মন্তব্যসমূহ ({toBengaliNumber(comments.length)})
              </h3>
            </div>

            {/* Leave a comment form */}
            <form onSubmit={handleCommentSubmit} className="bg-white border border-neutral-200 rounded p-4 mb-6 shadow-2xs">
              <h4 className="font-bold text-sm text-neutral-800 mb-3">আপনার মতামত জানান</h4>
              {commentSuccess && (
                <div className="mb-3 p-2 text-xs bg-emerald-50 text-emerald-800 border border-emerald-200 rounded">
                  আপনার মন্তব্য সফলভাবে প্রকাশিত হয়েছে। ধন্যবাদ!
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                <input
                  type="text"
                  placeholder="আপনার নাম *"
                  value={newCommentName}
                  onChange={(e) => setNewCommentName(e.target.value)}
                  required
                  className="p-2 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
                />
                <input
                  type="email"
                  placeholder="ইমেইল (প্রকাশিত হবে না)"
                  value={newCommentEmail}
                  onChange={(e) => setNewCommentEmail(e.target.value)}
                  className="p-2 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
                />
              </div>
              <textarea
                rows={3}
                placeholder="আপনার গঠনমূলক মন্তব্য লিখুন... *"
                value={newCommentText}
                onChange={(e) => setNewCommentText(e.target.value)}
                required
                className="w-full p-2.5 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden mb-3"
              />
              <button
                type="submit"
                className="flex items-center gap-1.5 bg-[#E31E24] hover:bg-[#c9171c] text-white text-xs font-semibold px-4 py-2 rounded transition-colors cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>মন্তব্য প্রকাশ করুন</span>
              </button>
            </form>

            {/* Comments List */}
            <div className="space-y-3">
              {comments.map((cmt) => (
                <div key={cmt.id} className="p-3 bg-neutral-50 border border-neutral-200 rounded">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-bold text-xs text-neutral-900">{cmt.authorName}</span>
                    <span className="text-[10px] text-neutral-400">{formatRelativeTime(cmt.createdAt)}</span>
                  </div>
                  <p className="text-xs text-neutral-700 leading-relaxed">{cmt.content}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Related News Grid (Excluding Current Article, Matching Category/Tags) */}
          {relatedArticles.length > 0 && (
            <div className="my-8 pt-6 border-t-2 border-neutral-200">
              <h3 className="font-serif-bn text-xl font-bold text-neutral-900 mb-4 flex items-center gap-2">
                <span className="w-2.5 h-5 bg-[#E31E24] rounded-xs"></span>
                <span>সম্পর্কিত আরও গুরুত্বপূর্ণ সংবাদ</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {relatedArticles.map((rel) => (
                  <div
                    key={rel.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => onSelectArticle(rel)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectArticle(rel);
                      }
                    }}
                    aria-label={`সংবাদ পড়ুন: ${rel.title}`}
                    className="group cursor-pointer flex gap-3 p-2 rounded hover:bg-neutral-50 transition-colors border border-transparent hover:border-neutral-200 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#E31E24]"
                  >
                    <div className="w-24 sm:w-28 rounded overflow-hidden bg-neutral-100 shrink-0">
                      <OptimizedImage
                        src={rel.featuredImage}
                        alt={rel.title}
                        aspectRatio="aspect-video"
                        priority={false}
                        className="group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-serif-bn text-sm font-bold text-neutral-800 group-hover:text-[#E31E24] transition-colors line-clamp-2 leading-snug">
                        {rel.title}
                      </h4>
                      <div className="text-[10px] text-neutral-400 mt-1 flex flex-wrap items-center gap-1.5">
                        <span className="flex items-center gap-1">
                          <Clock className="w-2.5 h-2.5" />
                          <span>{formatRelativeTime(rel.publishDate)}</span>
                        </span>
                        <span aria-hidden="true" className="text-neutral-300">·</span>
                        <span className="flex items-center gap-1 text-neutral-500 font-medium">
                          <BookOpen className="w-2.5 h-2.5 text-[#E31E24]" />
                          <span>{formatReadingTime(rel)}</span>
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar (4 cols) */}
        <aside className="lg:col-span-4 space-y-6">
          {/* Adsterra Sidebar Top Banner */}
          <AdsterraSlot
            location="ad_board"
          />

          {/* Latest & Popular News Widget */}
          <LatestAndPopularTabs
            latestNews={allNews.filter((n) => n.id !== article.id)}
            popularNews={popularArticles}
            onSelectArticle={onSelectArticle}
          />
        </aside>
      </div>

      {/* Facebook Sharing Preview Modal */}
      {showFbPreview && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-xl max-w-xl w-full overflow-hidden shadow-2xl border border-neutral-200">
            <div className="flex items-center justify-between p-4 border-b border-neutral-100 bg-[#1877F2] text-white">
              <div className="flex items-center gap-2">
                <Facebook className="w-5 h-5 fill-white" />
                <h3 className="font-bold text-sm">ফেসবুক সোশ্যাল শেয়ার প্রিভিউ (1200 × 630 px)</h3>
              </div>
              <button
                onClick={() => setShowFbPreview(false)}
                className="text-white/80 hover:text-white p-1 rounded cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-5 space-y-4">
              <p className="text-xs text-neutral-600">
                এই সংবাদটি ফেসবুকে শেয়ার করলে নিউজফিডে স্বয়ংক্রিয়ভাবে নিচের মতো বড় আকর্ষণীয় ছবি, শিরোনাম এবং ডেসক্রিপশন প্রিভিউ হিসেবে দৃশ্যমান হবে:
              </p>

              {/* Simulated Facebook Post Card */}
              <div className="border border-neutral-300 rounded-lg overflow-hidden bg-white shadow-xs">
                {/* FB Post Author Header */}
                <div className="p-3 flex items-center gap-2.5 bg-neutral-50 border-b border-neutral-200">
                  <div className="w-9 h-9 rounded-full bg-[#0B2C6B] border-2 border-[#E31E24] text-white font-serif-bn font-black text-xs flex items-center justify-center">
                    ২৪
                  </div>
                  <div>
                    <h5 className="font-bold text-xs text-neutral-900 leading-none">সত্যবার্তা২৪ - SHOTTOBARTA24</h5>
                    <span className="text-[10px] text-neutral-500">Just now · 🌐 Public</span>
                  </div>
                </div>

                {/* 1200x630 Facebook OpenGraph Image Preview */}
                <div className="aspect-1200/630 bg-neutral-900 overflow-hidden relative">
                  <img
                    src={article.socialImage || article.featuredImage}
                    alt={article.title}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute bottom-2 right-2 bg-black/70 text-white text-[9px] px-1.5 py-0.5 rounded font-mono">
                    1200 × 630 Pixels
                  </span>
                </div>

                {/* FB Post Bottom Card Info */}
                <div className="p-3 bg-neutral-50 border-t border-neutral-200">
                  <span className="text-[10px] font-mono text-neutral-500 uppercase tracking-wider block mb-0.5">
                    {(typeof window !== 'undefined' && window.location.host ? window.location.host : 'SHOTTOBARTA24').toUpperCase()} | সত্যের পথে, মানুষের সাথে
                  </span>
                  <h4 className="font-serif-bn font-bold text-sm text-neutral-900 leading-snug line-clamp-2">
                    {article.title}
                  </h4>
                  <p className="text-[11px] text-neutral-600 line-clamp-2 mt-1 leading-relaxed">
                    {article.shortDescription}
                  </p>
                </div>
              </div>

              {/* Actions in Modal */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                <a
                  href={`https://developers.facebook.com/tools/debug/?q=${encodeURIComponent(currentUrl)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-[#1877F2] hover:underline flex items-center gap-1 font-semibold"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Facebook Debugger-এ মেটাডাটা টেস্ট করুন</span>
                </a>

                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <button
                    onClick={() => setShowFbPreview(false)}
                    className="px-3 py-2 text-xs font-semibold text-neutral-600 hover:bg-neutral-100 rounded cursor-pointer"
                  >
                    বন্ধ করুন
                  </button>
                  <button
                    onClick={() => {
                      setShowFbPreview(false);
                      handleFacebookShare();
                    }}
                    className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 bg-[#1877F2] hover:bg-[#166fe5] text-white text-xs font-bold px-4 py-2 rounded shadow-xs cursor-pointer"
                  >
                    <Facebook className="w-3.5 h-3.5 fill-white" />
                    <span>এখনই ফেসবুকে শেয়ার করুন</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </article>
  );
};
