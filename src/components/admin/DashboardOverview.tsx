import React, { useState } from 'react';
import { NewsArticle, Category, Reporter, AuditLog } from '../../types/news';
import { toBengaliNumber, formatRelativeTime } from '../../utils/bengaliDate';
import { ensureServerSessionReady, getAuthHeaders } from '../../utils/authSession';
import { AdminSection } from './AdminLayout';
import {
  FileText,
  Clock,
  FolderTree,
  UserCheck,
  TrendingUp,
  Activity,
  PlusCircle,
  Zap,
  Megaphone,
  DownloadCloud,
  Eye,
  Smartphone,
  Laptop,
  CheckCircle,
  ExternalLink,
  Loader2,
  X,
  Video,
} from 'lucide-react';

interface DashboardOverviewProps {
  news: NewsArticle[];
  categories: Category[];
  reporters: Reporter[];
  auditLogs: AuditLog[];
  onNavigate: (section: AdminSection) => void;
  onEditArticle: (article: NewsArticle) => void;
}

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({
  news,
  categories,
  reporters,
  auditLogs,
  onNavigate,
  onEditArticle,
}) => {
  const publishedNews = news.filter((n) => n.status === 'published');
  const draftNews = news.filter((n) => n.status === 'draft');
  const scheduledNews = news.filter((n) => n.status === 'scheduled');

  const totalViews = news.reduce((acc, curr) => acc + (curr.viewsCount || 0), 0);
  const popularArticles = [...news].sort((a, b) => (b.viewsCount || 0) - (a.viewsCount || 0)).slice(0, 5);

  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [showDownloadModal, setShowDownloadModal] = useState(false);

  const handleDownloadZip = async () => {
    setIsDownloading(true);
    setDownloadSuccess(false);
    setDownloadError(null);
    setDownloadProgress(10);

    try {
      await ensureServerSessionReady();
      const res = await fetch('/api/download-source', {
        headers: getAuthHeaders(),
      });
      if (!res.ok) throw new Error('সার্ভার থেকে ফাইলটি রিড করা যায়নি (Status ' + res.status + ')।');

      const contentLength = res.headers.get('content-length');
      const total = contentLength ? parseInt(contentLength, 10) : 0;

      let receivedLength = 0;
      const chunks: BlobPart[] = [];
      const reader = res.body?.getReader();

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            chunks.push(value as unknown as BlobPart);
            receivedLength += value.length;
            if (total > 0) {
              setDownloadProgress(Math.min(95, Math.round((receivedLength / total) * 100)));
            }
          }
        }
      } else {
        const fullBlob = await res.blob();
        chunks.push(await fullBlob.arrayBuffer());
      }

      setDownloadProgress(100);

      // Create Blob and trigger immediate browser download
      const finalBlob = new Blob(chunks, { type: 'application/zip' });
      const blobUrl = window.URL.createObjectURL(finalBlob);

      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = blobUrl;
      a.download = 'shottobarta24-vercel-source.zip';
      document.body.appendChild(a);
      a.click();

      setTimeout(() => {
        try {
          document.body.removeChild(a);
          window.URL.revokeObjectURL(blobUrl);
        } catch (_) {}
      }, 5000);

      setDownloadSuccess(true);
      setShowDownloadModal(true);
    } catch (err: any) {
      console.error('Download failed:', err);
      setDownloadError(err.message || 'ডাউনলোডে সমস্যা হয়েছে।');
      setShowDownloadModal(true);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-white border border-neutral-200 rounded-lg p-5 shadow-2xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold text-[#E31E24] uppercase tracking-wide">
            স্বাগতম এডমিন প্যানেলে
          </span>
          <h1 className="font-serif-bn text-2xl md:text-3xl font-black text-neutral-900 mt-0.5">
            সত্যবার্তা২৪ ডিজিটাল নিউজ কন্ট্রোল সেন্টার
          </h1>
          <p className="text-xs text-neutral-500 mt-1">
            ওয়েবসাইটের সংবাদ, ব্রেকিং নিউজ, বিজ্ঞাপন ও ব্যবহারকারী সংক্রান্ত সকল তথ্য এখান থেকে রিয়েলটাইমে নিয়ন্ত্রণ করুন।
          </p>
        </div>

        {/* Quick Action buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => onNavigate('add_news')}
            className="flex items-center gap-1.5 bg-[#E31E24] hover:bg-[#c9171c] text-white text-xs font-bold px-3 py-2 rounded shadow-xs transition-colors cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>নতুন সংবাদ তৈরি</span>
          </button>
          <button
            onClick={() => onNavigate('video_news_studio')}
            className="flex items-center gap-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold px-3 py-2 rounded shadow-xs transition-colors cursor-pointer"
          >
            <Video className="w-3.5 h-3.5" />
            <span>টিভি ভিডিও স্টুডিও</span>
          </button>
          <button
            onClick={() => onNavigate('breaking_news')}
            className="flex items-center gap-1.5 bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-semibold px-3 py-2 rounded transition-colors cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5 text-red-400" />
            <span>ব্রেকিং কন্ট্রোল</span>
          </button>
          <button
            onClick={() => onNavigate('advertisement')}
            className="flex items-center gap-1.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 text-xs font-semibold px-3 py-2 rounded transition-colors cursor-pointer border border-neutral-300"
          >
            <Megaphone className="w-3.5 h-3.5" />
            <span>বিজ্ঞাপন</span>
          </button>
          <button
            onClick={handleDownloadZip}
            disabled={isDownloading}
            className="flex items-center gap-1.5 bg-[#0B2C6B] hover:bg-[#09152E] text-white text-xs font-semibold px-3 py-2 rounded transition-colors shadow-xs cursor-pointer disabled:opacity-60"
            title="Vercel ও GitHub-এ ডিপ্লয় করার জন্য সম্পূর্ণ সোর্স কোড ZIP ডাউনলোড করুন"
          >
            {isDownloading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : downloadSuccess ? (
              <CheckCircle className="w-3.5 h-3.5 text-emerald-200" />
            ) : (
              <DownloadCloud className="w-3.5 h-3.5" />
            )}
            <span>
              {isDownloading
                ? 'ডাউনলোড হচ্ছে...'
                : downloadSuccess
                ? 'ডাউনলোড সম্পন্ন!'
                : 'Vercel সোর্স ZIP'}
            </span>
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-lg border border-neutral-200 shadow-2xs">
          <div className="flex items-center justify-between text-neutral-500 mb-2">
            <span className="text-xs font-semibold">মোট প্রকাশিত সংবাদ</span>
            <FileText className="w-4 h-4 text-[#E31E24]" />
          </div>
          <div className="text-2xl font-black text-neutral-900">
            {toBengaliNumber(publishedNews.length)}
          </div>
          <div className="text-[11px] text-neutral-400 mt-1">
            ড্রাফট: {toBengaliNumber(draftNews.length)} | শিডিউল: {toBengaliNumber(scheduledNews.length)}
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg border border-neutral-200 shadow-2xs">
          <div className="flex items-center justify-between text-neutral-500 mb-2">
            <span className="text-xs font-semibold">সর্বমোট পঠিত ভিউ</span>
            <Eye className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-neutral-900">
            {toBengaliNumber(totalViews)}
          </div>
          <div className="text-[11px] text-emerald-600 mt-1 font-medium">
            ↑ ১৮% মাসিক প্রবৃদ্ধি
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg border border-neutral-200 shadow-2xs">
          <div className="flex items-center justify-between text-neutral-500 mb-2">
            <span className="text-xs font-semibold">সক্রিয় ক্যাটাগরি</span>
            <FolderTree className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-black text-neutral-900">
            {toBengaliNumber(categories.length)}
          </div>
          <div className="text-[11px] text-neutral-400 mt-1">
            মেন্যুতে দৃশ্যমান: {toBengaliNumber(categories.filter((c) => c.showInMenu).length)} টি
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg border border-neutral-200 shadow-2xs">
          <div className="flex items-center justify-between text-neutral-500 mb-2">
            <span className="text-xs font-semibold">নিবন্ধিত প্রতিবেদক</span>
            <UserCheck className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-neutral-900">
            {toBengaliNumber(reporters.length)}
          </div>
          <div className="text-[11px] text-neutral-400 mt-1">
            সক্রিয় রিপোর্টার দল
          </div>
        </div>
      </div>

      {/* 2-Columns: Most Read Articles + Traffic Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Most Read Stories */}
        <div className="lg:col-span-7 bg-white rounded-lg border border-neutral-200 p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-4 border-b border-neutral-100 pb-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#E31E24]" />
              <h3 className="font-serif-bn font-bold text-base text-neutral-900">
                সর্বাধিক পঠিত সংবাদ
              </h3>
            </div>
            <button
              onClick={() => onNavigate('all_news')}
              className="text-xs text-[#E31E24] hover:underline font-semibold cursor-pointer"
            >
              সকল সংবাদ দেখুন &rarr;
            </button>
          </div>

          <div className="space-y-3">
            {popularArticles.map((item, index) => (
              <div
                key={item.id}
                onClick={() => onEditArticle(item)}
                className="group cursor-pointer flex items-center justify-between p-2 rounded hover:bg-neutral-50 transition-colors border border-transparent hover:border-neutral-200"
              >
                <div className="flex items-center gap-3">
                  <span className="font-bold text-sm text-neutral-400 group-hover:text-[#E31E24] w-5 text-center">
                    {toBengaliNumber(index + 1)}
                  </span>
                  <div>
                    <h4 className="font-serif-bn text-xs md:text-sm font-bold text-neutral-800 group-hover:text-[#E31E24] transition-colors line-clamp-1">
                      {item.title}
                    </h4>
                    <span className="text-[10px] text-neutral-400">
                      প্রতিবেদক: {item.reporterName} · {formatRelativeTime(item.publishDate)}
                    </span>
                  </div>
                </div>

                <div className="text-right shrink-0 ml-3">
                  <span className="text-xs font-bold text-neutral-700 bg-neutral-100 px-2 py-0.5 rounded">
                    {toBengaliNumber(item.viewsCount || 0)} ভিউ
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Traffic & Device Distribution */}
        <div className="lg:col-span-5 bg-white rounded-lg border border-neutral-200 p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4 border-b border-neutral-100 pb-3">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-600" />
                <h3 className="font-serif-bn font-bold text-base text-neutral-900">
                  ডিভাইস ও ট্রাফিক অ্যানালিটিক্স
                </h3>
              </div>
              <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-1.5 py-0.5 rounded">
                রিয়েলটাইম
              </span>
            </div>

            <div className="space-y-4">
              {/* Mobile */}
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="flex items-center gap-1.5 text-neutral-700 font-medium">
                    <Smartphone className="w-4 h-4 text-[#E31E24]" />
                    <span>স্মার্টফোন ও ট্যাবলেট (Mobile)</span>
                  </span>
                  <span className="font-bold text-neutral-900">৭৪%</span>
                </div>
                <div className="w-full bg-neutral-100 h-2 rounded-full overflow-hidden">
                  <div className="bg-[#E31E24] h-full rounded-full" style={{ width: '74%' }}></div>
                </div>
              </div>

              {/* Desktop */}
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="flex items-center gap-1.5 text-neutral-700 font-medium">
                    <Laptop className="w-4 h-4 text-neutral-700" />
                    <span>ডেস্কটপ ও ল্যাপটপ (Desktop)</span>
                  </span>
                  <span className="font-bold text-neutral-900">২৬%</span>
                </div>
                <div className="w-full bg-neutral-100 h-2 rounded-full overflow-hidden">
                  <div className="bg-neutral-800 h-full rounded-full" style={{ width: '26%' }}></div>
                </div>
              </div>
            </div>

            <div className="mt-6 p-3 bg-neutral-50 rounded border border-neutral-200 text-xs text-neutral-600 space-y-1">
              <p>• <strong>দৈনিক গড় পেজভিউ:</strong> {toBengaliNumber('৪৫,০০০+')}</p>
              <p>• <strong>সর্বোচ্চ ভিজিটর সময়:</strong> রাত ৮:০০ - ১১:০০</p>
              <p>• <strong>প্রধান ট্রাফিক উৎস:</strong> ফেসবুক (৬৫%), গুগল সার্চ (২৫%), সরাসরি (১০%)</p>
            </div>
          </div>

          <div className="pt-4 border-t border-neutral-100 mt-4">
            <button
              onClick={() => onNavigate('analytics')}
              className="w-full text-center text-xs font-semibold text-[#E31E24] hover:underline cursor-pointer"
            >
              বিস্তারিত অ্যানালিটিক্স রিপোর্ট দেখুন &rarr;
            </button>
          </div>
        </div>
      </div>

      {/* Latest Audit Logs Stream */}
      <div className="bg-white rounded-lg border border-neutral-200 p-5 shadow-2xs">
        <div className="flex items-center justify-between mb-4 border-b border-neutral-100 pb-3">
          <h3 className="font-serif-bn font-bold text-base text-neutral-900 flex items-center gap-2">
            <Clock className="w-4 h-4 text-neutral-500" />
            <span>সাম্প্রতিক অ্যাডমিন কার্যক্রম (Audit Trail)</span>
          </h3>
          <button
            onClick={() => onNavigate('audit_logs')}
            className="text-xs text-[#E31E24] hover:underline font-semibold cursor-pointer"
          >
            সকল অডিট লগ &rarr;
          </button>
        </div>

        <div className="divide-y divide-neutral-100">
          {auditLogs.slice(0, 4).map((log) => (
            <div key={log.id} className="py-2.5 flex items-center justify-between text-xs">
              <div>
                <span className="font-bold text-neutral-900">{log.userName}</span>
                <span className="text-neutral-400 mx-1.5">({log.userRole})</span>
                <span className="text-neutral-700">{log.details}</span>
              </div>
              <span className="text-[10px] text-neutral-400 shrink-0 ml-3">
                {formatRelativeTime(log.timestamp)}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Download Instructions & Alternative Links Modal */}
      {showDownloadModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full p-6 space-y-4 border border-neutral-200">
            <div className="flex items-center justify-between border-b pb-3 border-neutral-100">
              <div className="flex items-center gap-2 text-emerald-800">
                <CheckCircle className="w-5 h-5 text-emerald-600" />
                <h3 className="font-bold text-base text-neutral-900 font-serif-bn">
                  Vercel ডিপ্লয়মেন্ট সোর্স প্যাকেজ (ZIP)
                </h3>
              </div>
              <button
                onClick={() => setShowDownloadModal(false)}
                className="text-neutral-400 hover:text-neutral-700 p-1 rounded-lg hover:bg-neutral-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-neutral-700">
              {downloadError ? (
                <div className="bg-red-50 border border-red-200 p-3.5 rounded-lg text-red-900 leading-relaxed">
                  <p className="font-bold mb-1 flex items-center gap-1.5 text-red-700">
                    <X className="w-4 h-4 text-red-600 shrink-0" />
                    <span>ডাউনলোডে সমস্যা দেখা দিয়েছে: {downloadError}</span>
                  </p>
                  <p className="text-[11px] text-red-800">
                    Google অ্যাকাউন্ট দিয়ে সুপার অ্যাডমিন লগইন নিশ্চিত করে আবার চেষ্টা করুন।
                  </p>
                  <button
                    type="button"
                    onClick={handleDownloadZip}
                    disabled={isDownloading}
                    className="mt-2 bg-[#E31E24] hover:bg-[#c9171c] text-white text-xs font-bold px-3 py-1.5 rounded cursor-pointer transition-colors shadow-xs"
                  >
                    পুনরায় ডাউনলোড চেষ্টা করুন
                  </button>
                </div>
              ) : (
                <div className="bg-emerald-50 border border-emerald-200 p-3.5 rounded-lg text-emerald-900 leading-relaxed">
                  <p className="font-bold mb-1 flex items-center gap-1.5">
                    <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>ফাইল প্রস্তুত: shottobarta24-vercel-source.zip</span>
                  </p>
                  <p className="text-[11px] text-emerald-800">
                    আপনার ব্রাউজারের <strong>Downloads</strong> ফোল্ডার চেক করুন। এতে Vercel-এর <code className="font-mono">vercel.json</code> ও <code className="font-mono">api/</code> সহ সম্পূর্ণ সোর্স কোড রয়েছে।
                  </p>
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={handleDownloadZip}
                      disabled={isDownloading}
                      className="inline-flex items-center gap-1.5 bg-[#0B2C6B] hover:bg-[#09152E] text-white font-bold px-3 py-1.5 rounded shadow-xs text-xs cursor-pointer"
                    >
                      <DownloadCloud className="w-3.5 h-3.5" />
                      <span>{isDownloading ? `ডাউনলোড হচ্ছে (${downloadProgress}%)...` : 'আবার ডাউনলোড করুন'}</span>
                    </button>
                  </div>
                </div>
              )}

              <div className="border border-neutral-200 p-3.5 rounded-lg bg-neutral-50 space-y-2">
                <p className="font-bold text-neutral-900 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#0B2C6B]"></span>
                  <span>Vercel-এ লাইভ করার ৩টি সহজ ধাপ:</span>
                </p>
                <ol className="list-decimal pl-4 space-y-1.5 text-neutral-700 text-[11px]">
                  <li>
                    ডাউনলোড হওয়া <strong>shottobarta24-vercel-source.zip</strong> আনজিপ করে GitHub-এ পুশ করুন (অথবা সরাসরি AI Studio থেকে Push to GitHub করুন)।
                  </li>
                  <li>
                    <a href="https://vercel.com/new" target="_blank" rel="noopener noreferrer" className="text-blue-700 underline font-bold inline-flex items-center gap-0.5">vercel.com/new <ExternalLink className="w-3 h-3" /></a>-এ গিয়ে GitHub রিপোজিটরি Import করুন এবং <code className="bg-white px-1 border rounded font-mono">APP_SECRET</code>, <code className="bg-white px-1 border rounded font-mono">APP_URL</code>, <code className="bg-white px-1 border rounded font-mono">GEMINI_API_KEY</code> সেট করে Deploy দিন।
                  </li>
                  <li>
                    সবশেষে Firebase Console → Authentication → <strong>Authorized domains</strong>-এ আপনার <code className="bg-white px-1 border rounded font-mono">.vercel.app</code> ডোমেইনটি যোগ করুন।
                  </li>
                </ol>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setShowDownloadModal(false)}
                className="bg-neutral-800 hover:bg-neutral-900 text-white font-semibold text-xs px-4 py-2 rounded-lg cursor-pointer"
              >
                বুঝেছি, বন্ধ করুন
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
