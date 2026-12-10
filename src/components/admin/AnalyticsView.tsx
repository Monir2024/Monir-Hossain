import React from 'react';
import { NewsArticle, Category, Reporter } from '../../types/news';
import { toBengaliNumber } from '../../utils/bengaliDate';
import {
  BarChart3,
  TrendingUp,
  Eye,
  Users,
  Smartphone,
  Laptop,
  Globe,
  Share2,
} from 'lucide-react';

interface AnalyticsViewProps {
  news: NewsArticle[];
  categories: Category[];
  reporters: Reporter[];
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  news,
  categories,
  reporters,
}) => {
  const totalViews = news.reduce((acc, curr) => acc + (curr.viewsCount || 0), 0);
  const sortedArticles = [...news].sort((a, b) => (b.viewsCount || 0) - (a.viewsCount || 0));

  const categoryViews = categories.map((cat) => {
    const views = news
      .filter((n) => n.categoryId === cat.id)
      .reduce((acc, curr) => acc + (curr.viewsCount || 0), 0);
    return { name: cat.name, views };
  }).sort((a, b) => b.views - a.views);

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-lg border border-neutral-200">
        <div className="flex items-center gap-2 text-[#E31E24]">
          <BarChart3 className="w-5 h-5" />
          <h2 className="font-serif-bn text-xl md:text-2xl font-bold text-neutral-900">
            ওয়েবসাইট ভিজিটর ও রিডারশিপ অ্যানালিটিক্স (Analytics)
          </h2>
        </div>
        <p className="text-xs text-neutral-500 mt-1">
          সত্যবার্তা২৪-এর পাঠকদের রিয়েলটাইম ট্রাফিক, সর্বাধিক জনপ্রিয় সংবাদ এবং পাঠক আচরণের বিশ্লেষণ।
        </p>
      </div>

      {/* Top 4 KPI Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-lg border border-neutral-200 shadow-2xs">
          <span className="text-xs font-semibold text-neutral-500">আজকের পেজভিউ</span>
          <div className="text-2xl font-black text-neutral-900 mt-1">
            {toBengaliNumber('৪৮,৩৫০')}
          </div>
          <span className="text-[11px] text-emerald-600 font-medium">↑ ১২% গতকালের চেয়ে বেশি</span>
        </div>

        <div className="bg-white p-4 rounded-lg border border-neutral-200 shadow-2xs">
          <span className="text-xs font-semibold text-neutral-500">অনলাইন লাইভ পাঠক</span>
          <div className="text-2xl font-black text-[#E31E24] mt-1 flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[#E31E24] animate-ping"></span>
            <span>{toBengaliNumber('১,৪২০')}</span>
          </div>
          <span className="text-[11px] text-neutral-400">এই মুহূর্তে সাইট ব্রাউজ করছেন</span>
        </div>

        <div className="bg-white p-4 rounded-lg border border-neutral-200 shadow-2xs">
          <span className="text-xs font-semibold text-neutral-500">গড় পড়ার সময় (Time on Page)</span>
          <div className="text-2xl font-black text-neutral-900 mt-1">
            {toBengaliNumber('০২:৪৫')} মিনিট
          </div>
          <span className="text-[11px] text-emerald-600 font-medium">উচ্চ পাঠক সম্পৃক্ততা</span>
        </div>

        <div className="bg-white p-4 rounded-lg border border-neutral-200 shadow-2xs">
          <span className="text-xs font-semibold text-neutral-500">বাউন্স রেট (Bounce Rate)</span>
          <div className="text-2xl font-black text-neutral-900 mt-1">
            {toBengaliNumber('৩২.৪%')}
          </div>
          <span className="text-[11px] text-neutral-400">আন্তর্জাতিক মানসম্পন্ন</span>
        </div>
      </div>

      {/* 2-Columns: Category Distribution + Traffic Sources */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category Performance */}
        <div className="bg-white p-5 rounded-lg border border-neutral-200 shadow-2xs">
          <h3 className="font-bold text-sm text-neutral-900 mb-4 border-b border-neutral-100 pb-2">
            জনপ্রিয় ক্যাটাগরি অনুসারে ভিউ বণ্টন
          </h3>
          <div className="space-y-3">
            {categoryViews.slice(0, 6).map((c, idx) => {
              const percentage = totalViews > 0 ? Math.round((c.views / totalViews) * 100) : 0;
              return (
                <div key={idx}>
                  <div className="flex justify-between text-xs font-medium text-neutral-700 mb-1">
                    <span>{c.name}</span>
                    <span>{toBengaliNumber(c.views)} ভিউ ({toBengaliNumber(percentage)}%)</span>
                  </div>
                  <div className="w-full bg-neutral-100 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-[#E31E24] h-full rounded-full"
                      style={{ width: `${Math.max(5, percentage)}%` }}
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Traffic Sources */}
        <div className="bg-white p-5 rounded-lg border border-neutral-200 shadow-2xs">
          <h3 className="font-bold text-sm text-neutral-900 mb-4 border-b border-neutral-100 pb-2">
            ট্রাফিক উৎস ও রেফারেল চ্যানেল (Traffic Sources)
          </h3>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs font-medium text-neutral-700 mb-1">
                <span className="flex items-center gap-1.5">
                  <Share2 className="w-3.5 h-3.5 text-[#1877F2]" />
                  <span>ফেসবুক ও সোশ্যাল মিডিয়া</span>
                </span>
                <span className="font-bold">৬৪%</span>
              </div>
              <div className="w-full bg-neutral-100 h-2 rounded-full overflow-hidden">
                <div className="bg-[#1877F2] h-full rounded-full" style={{ width: '64%' }}></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-neutral-700 mb-1">
                <span className="flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-emerald-600" />
                  <span>গুগল সার্চ ও গুগল নিউজ (SEO)</span>
                </span>
                <span className="font-bold">২৪%</span>
              </div>
              <div className="w-full bg-neutral-100 h-2 rounded-full overflow-hidden">
                <div className="bg-emerald-600 h-full rounded-full" style={{ width: '24%' }}></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-neutral-700 mb-1">
                <span className="flex items-center gap-1.5">
                  <Laptop className="w-3.5 h-3.5 text-neutral-800" />
                  <span>সরাসরি ভিজিট (Direct Website Traffic)</span>
                </span>
                <span className="font-bold">১২%</span>
              </div>
              <div className="w-full bg-neutral-100 h-2 rounded-full overflow-hidden">
                <div className="bg-neutral-800 h-full rounded-full" style={{ width: '12%' }}></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
