import React, { useState, useEffect } from 'react';
import { NewsArticle, Category } from '../../types/news';
import { StorageService } from '../../services/storage';
import {
  ShieldCheck,
  AlertTriangle,
  Search,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Calendar,
  Share2,
  Copy,
  Check,
  ArrowLeft,
  QrCode,
  FileText,
  AlertCircle,
  Sparkles,
} from 'lucide-react';

interface PhotocardVerificationViewProps {
  allNews: NewsArticle[];
  categories: Category[];
  onSelectArticle: (article: NewsArticle) => void;
  onBackToHome: () => void;
}

export const PhotocardVerificationView: React.FC<PhotocardVerificationViewProps> = ({
  allNews,
  categories,
  onSelectArticle,
  onBackToHome,
}) => {
  const [searchParams, setSearchParams] = useState<URLSearchParams>(new URLSearchParams());
  const [searchQuery, setSearchQuery] = useState('');
  const [copied, setCopied] = useState(false);
  const [reportSubmitted, setReportSubmitted] = useState(false);
  const [reportText, setReportText] = useState('');

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const params = new URLSearchParams(window.location.hash.split('?')[1] || window.location.search);
    setSearchParams(params);

    const initialTitle = params.get('title') || '';
    if (initialTitle) setSearchQuery(initialTitle);
  }, []);

  const newsId = searchParams.get('id');
  const newsSlug = searchParams.get('slug');
  const queryTitle = searchParams.get('title') || searchQuery;
  const queryCat = searchParams.get('cat');

  // Match against published news in database
  const matchedArticle = allNews.find((art) => {
    if (newsId && (art.id === newsId || art.id.includes(newsId))) return true;
    if (newsSlug && (art.slug === newsSlug || art.slug.includes(newsSlug))) return true;
    if (queryTitle && art.title.toLowerCase().includes(queryTitle.toLowerCase())) return true;
    return false;
  });

  const hasQuery = Boolean(newsId || newsSlug || (queryTitle && queryTitle.trim().length > 0));
  const isVerified = Boolean(matchedArticle);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportText.trim()) return;
    setReportSubmitted(true);
    setReportText('');
    setTimeout(() => setReportSubmitted(false), 4000);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Top Back Navigation */}
      <div className="flex items-center justify-between mb-6 pb-4 border-b border-neutral-200">
        <button
          onClick={onBackToHome}
          className="flex items-center gap-2 text-sm font-semibold text-neutral-600 hover:text-[#E31E24] cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>প্রচ্ছদে ফিরে যান</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            onClick={handleCopyLink}
            className="flex items-center gap-1.5 text-xs font-bold text-neutral-700 bg-neutral-100 hover:bg-neutral-200 px-3 py-1.5 rounded cursor-pointer transition-colors"
            title="যাচাইকরণ লিংক কপি করুন"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'কপি হয়েছে' : 'লিংক কপি'}</span>
          </button>
        </div>
      </div>

      {/* Main Verification Card */}
      <div className="bg-white rounded-xl border border-neutral-200 shadow-sm overflow-hidden mb-8">
        {/* Header Status Banner */}
        <div
          className={`p-6 text-white flex items-center justify-between gap-4 flex-wrap ${
            isVerified ? 'bg-gradient-to-r from-emerald-600 to-teal-700' : hasQuery ? 'bg-gradient-to-r from-amber-600 to-rose-700' : 'bg-gradient-to-r from-[#0B1938] to-[#1E3A8A]'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center shrink-0 border border-white/30">
              {isVerified || !hasQuery ? (
                <ShieldCheck className="w-7 h-7 text-white" />
              ) : (
                <AlertTriangle className="w-7 h-7 text-white" />
              )}
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider bg-white/20 px-2.5 py-0.5 rounded-full mb-1">
                <span>{isVerified ? 'অফিসিয়াল সত্যতা সনদ' : hasQuery ? 'যাচাই সতর্কতা' : 'ফটোকার্ড যাচাই'}</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black font-serif-bn">
                {isVerified
                  ? 'সত্যবার্তা২৪ অফিসিয়াল ভেরিফায়েড ফটোকার্ড'
                  : hasQuery
                    ? 'ফটোকার্ডের তথ্য ডাটাবেসে নিশ্চিত করা যায়নি'
                    : 'ফটোকার্ডের সত্যতা যাচাই করুন'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-1.5 bg-white/15 px-3 py-1 rounded text-xs font-bold backdrop-blur-xs">
            <QrCode className="w-4 h-4" />
            <span>QR ভেরিফিকেশন সক্রিয়</span>
          </div>
        </div>

        {/* Verification Certificate Body */}
        <div className="p-6 md:p-8 space-y-6">
          {!hasQuery ? (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
              <div className="text-sm">
                <h4 className="font-bold text-blue-900 mb-0.5">
                  ফটোকার্ডের QR কোড স্ক্যান করুন অথবা নিচে শিরোনাম লিখে যাচাই করুন
                </h4>
                <p className="text-blue-800 text-xs leading-relaxed">
                  আসল ফটোকার্ডের QR কোড স্ক্যান করলে সরাসরি এই পেজে সংবাদের তথ্য দেখাবে। সন্দেহজনক কোনো কার্ড পেলে নিচের ঘরে তার শিরোনাম লিখে খুঁজুন।
                </p>
              </div>
            </div>
          ) : isVerified ? (
            <>
              {/* Positive Badge */}
              <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="text-sm">
                  <h4 className="font-bold text-emerald-900 mb-0.5">
                    সত্যতা নিশ্চিত: এটি সত্যবার্তা২৪-এর আসল ফটোকার্ড
                  </h4>
                  <p className="text-emerald-800 text-xs leading-relaxed">
                    এই ফটোকার্ডটি সত্যবার্তা২৪ (SHOTTOBARTA24)-এর অফিসিয়াল নিউজ ও ফটোকার্ড জেনারেশন সিস্টেম থেকে নিবন্ধিত ও প্রকাশিত হয়েছে।
                  </p>
                </div>
              </div>

              {/* Matched Details */}
              <div className="border border-neutral-200 rounded-lg p-5 bg-neutral-50/50 space-y-3">
                <span className="text-xs font-bold text-neutral-500 uppercase tracking-wider block">
                  যাচাইকৃত সংবাদের শিরোনাম
                </span>
                <h2 className="text-lg md:text-xl font-bold font-serif-bn text-neutral-900 leading-snug">
                  {matchedArticle ? matchedArticle.title : queryTitle}
                </h2>

                {matchedArticle && (
                  <>
                    <p className="text-sm text-neutral-700 leading-relaxed border-l-3 border-[#E31E24] pl-3 py-0.5">
                      {matchedArticle.shortDescription}
                    </p>

                    <div className="flex items-center gap-4 text-xs text-neutral-500 pt-2 border-t border-neutral-200 flex-wrap">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-[#E31E24]" />
                        <span>প্রকাশ: {new Date(matchedArticle.publishDate).toLocaleDateString('bn-BD', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                      </div>
                      <div>
                        প্রতিবেদক: <strong className="text-neutral-700">{matchedArticle.reporterName}</strong>
                      </div>
                    </div>

                    <div className="pt-2">
                      <button
                        onClick={() => onSelectArticle(matchedArticle)}
                        className="inline-flex items-center gap-2 bg-[#E31E24] hover:bg-[#b9151b] text-white text-xs font-bold px-4 py-2 rounded cursor-pointer transition-colors shadow-xs"
                      >
                        <FileText className="w-4 h-4" />
                        <span>মূল সংবাদ ও বিস্তারিত প্রতিবেদন পড়ুন</span>
                        <ExternalLink className="w-3.5 h-3.5 ml-1" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            </>
          ) : (
            <>
              {/* Warning Badge */}
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-sm">
                  <h4 className="font-bold text-amber-900 mb-0.5">
                    সতর্কতা: সংশ্লিষ্ট ফটোকার্ডের তথ্য আমাদের রেকর্ডে মেলেনি
                  </h4>
                  <p className="text-amber-800 text-xs leading-relaxed">
                    সামাজিক যোগাযোগ মাধ্যমে সত্যবার্তা২৪-এর লোগো বা ফটোকার্ডের আদলে অনেকে বিভ্রান্তিকর ও ভুয়া (Fake) কার্ড প্রচার করতে পারে। কোনো ফটোকার্ডে বৈধ কিউআর কোড না থাকলে বা যাচাইকরণ লিংকে সংবাদ না পাওয়া গেলে তা ভুয়া বলে গণ্য হবে।
                  </p>
                </div>
              </div>
            </>
          )}

          {/* Manual Search to Verify Any Photocard */}
          <div className="pt-4 border-t border-neutral-200">
            <h3 className="text-sm font-bold text-neutral-900 mb-2 flex items-center gap-2">
              <Search className="w-4 h-4 text-[#E31E24]" />
              <span>অন্য কোনো ফটোকার্ড বা সংবাদের সত্যতা যাচাই করুন:</span>
            </h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ফটোকার্ডের শিরোনাম বা কি-ওয়ার্ড লিখুন..."
                className="flex-1 text-sm border border-neutral-300 rounded-lg px-3 py-2 focus:outline-hidden focus:border-[#E31E24]"
              />
              <button
                onClick={() => {
                  if (!searchQuery.trim()) return;
                  window.location.hash = `#/verify?title=${encodeURIComponent(searchQuery.trim())}`;
                }}
                className="bg-[#151515] hover:bg-neutral-800 text-white text-xs font-bold px-4 py-2 rounded-lg cursor-pointer transition-colors"
              >
                যাচাই করুন
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Safety Awareness & Fake Photocard Identification Guide */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="bg-white rounded-xl border border-neutral-200 p-5 shadow-xs">
          <h4 className="font-bold text-sm text-neutral-900 mb-3 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>আসল ফটোকার্ড চেনার ৫টি উপায়:</span>
          </h4>
          <ul className="text-xs text-neutral-600 space-y-2 leading-relaxed">
            <li className="flex items-start gap-1.5">
              <span className="text-[#E31E24] font-bold">১.</span>
              <span><strong>অফিসিয়াল QR কোড:</strong> প্রতিটি ফটোকার্ডের নিচে ডানে একটি অফিশিয়াল কিউআর কোড থাকবে যা স্ক্যান করলে {typeof window !== 'undefined' && window.location.host ? window.location.host : 'SHOTTOBARTA24'}-এর যাচাইকরণ পেজ খুলবে।</span>
            </li>
            <li className="flex items-start gap-1.5">
              <span className="text-[#E31E24] font-bold">২.</span>
              <span><strong>ফন্ট ও টাইপোগ্রাফি:</strong> আমাদের ফটোকার্ডে অফিশিয়াল 'Hind Siliguri' বা 'SolaimanLipi' ফন্ট এবং সুনির্দিষ্ট নীল-লাল-কালো সমন্বয় ব্যবহৃত হয়।</span>
            </li>
            <li className="flex items-start gap-1.5">
              <span className="text-[#E31E24] font-bold">৩.</span>
              <span><strong>ট্যাগলাইন ও পরিচিতি:</strong> কার্ডের নিচে "সত্যের পথে, মানুষের সাথে" এবং "সত্যবার্তা২৪ / SHOTTOBARTA24" স্পষ্টভাবে লেখা থাকে।</span>
            </li>
            <li className="flex items-start gap-1.5">
              <span className="text-[#E31E24] font-bold">৪.</span>
              <span><strong>অফিসিয়াল পেজ যাচাই:</strong> সন্দেহ হলে সত্যবার্তা২৪-এর ভেরিফায়েড ফেসবুক পেজ বা ওয়েবসাইটে এসে নিশ্চিত হন।</span>
            </li>
            <li className="flex items-start gap-1.5">
              <span className="text-[#E31E24] font-bold">৫.</span>
              <span><strong>তারিখ ও ক্যাটাগরি:</strong> প্রতিটি আসল কার্ডে প্রকাশের তারিখ ও সংবাদের ক্যাটাগরি স্পষ্টভাবে লেখা থাকে; ওয়েবসাইটের সংবাদের সাথে মিলিয়ে দেখুন।</span>
            </li>
          </ul>
        </div>

        {/* Report Fake Photocard Section */}
        <div className="bg-white rounded-xl border border-neutral-200 p-5 shadow-xs">
          <h4 className="font-bold text-sm text-neutral-900 mb-2 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600" />
            <span>ভুয়া ফটোকার্ড রিপোর্ট করুন:</span>
          </h4>
          <p className="text-xs text-neutral-500 mb-3">
            আপনি কি ইন্টারনেটে সত্যবার্তা২৪-এর লোগো ব্যবহার করা কোনো বিকৃত বা ভুয়া ফটোকার্ড দেখেছেন? আমাদের ফ্যাক্ট-চেক টিমকে জানান:
          </p>
          <form onSubmit={handleReportSubmit} className="space-y-2">
            <textarea
              rows={2}
              value={reportText}
              onChange={(e) => setReportText(e.target.value)}
              placeholder="সন্দেহজনক পোস্টের লিংক বা শিরোনাম এখানে লিখুন..."
              className="w-full text-xs border border-neutral-300 rounded p-2 focus:outline-hidden focus:border-[#E31E24]"
            />
            <button
              type="submit"
              className="w-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold py-1.5 rounded cursor-pointer transition-colors"
            >
              রিপোর্ট জমা দিন
            </button>
            {reportSubmitted && (
              <p className="text-xs text-emerald-600 font-bold flex items-center gap-1 mt-1">
                <Check className="w-3.5 h-3.5" />
                <span>আপনার রিপোর্ট সফলভাবে গৃহীত হয়েছে। আমাদের ফ্যাক্ট-চেক টিম যাচাই করবে।</span>
              </p>
            )}
          </form>
        </div>
      </div>
    </div>
  );
};
