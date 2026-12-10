import React, { useState } from 'react';
import { WebsiteSettings, NewsArticle } from '../../types/news';
import {
  Search,
  FileCode,
  Share2,
  CheckCircle,
  Copy,
  Download,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react';

interface SeoSettingsManagerProps {
  settings: WebsiteSettings;
  news: NewsArticle[];
  onSaveSettings: (settings: WebsiteSettings) => void;
}

export const SeoSettingsManager: React.FC<SeoSettingsManagerProps> = ({
  settings,
  news,
  onSaveSettings,
}) => {
  const [googleAnalyticsId, setGoogleAnalyticsId] = useState(settings.googleAnalyticsId || '');
  const [googleSearchConsoleTag, setGoogleSearchConsoleTag] = useState(
    settings.googleSearchConsoleTag || ''
  );
  const [siteDomain, setSiteDomain] = useState(
    () => (typeof window !== 'undefined' ? window.location.origin : '').replace(/\/+$/, '')
  );
  const [activeTab, setActiveTab] = useState<'overview' | 'sitemap' | 'robots' | 'opengraph'>('overview');
  const [copied, setCopied] = useState(false);

  const resolvedBaseUrl = (
    siteDomain ||
    (typeof window !== 'undefined' ? window.location.origin : '') ||
    'https://your-custom-domain.com'
  ).replace(/\/+$/, '');

  const generateSitemapXml = () => {
    const urls = news.map(
      (n) => `  <url>
    <loc>${resolvedBaseUrl}/news/${n.slug}</loc>
    <lastmod>${new Date(n.updatedDate || n.publishDate).toISOString().slice(0, 10)}</lastmod>
    <changefreq>daily</changefreq>
    <priority>${n.isFeatured ? '1.0' : '0.8'}</priority>
  </url>`
    ).join('\n');

    return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${resolvedBaseUrl}/</loc>
    <changefreq>always</changefreq>
    <priority>1.0</priority>
  </url>
${urls}
</urlset>`;
  };

  const generateRobotsTxt = () => {
    return `User-agent: *
Allow: /
Disallow: /admin
Disallow: /api/

Sitemap: ${resolvedBaseUrl}/sitemap.xml
Sitemap: ${resolvedBaseUrl}/news-sitemap.xml`;
  };

  const handleCopySitemap = () => {
    navigator.clipboard.writeText(generateSitemapXml());
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleSave = () => {
    onSaveSettings({
      ...settings,
      googleAnalyticsId,
      googleSearchConsoleTag,
    });
    alert('এসইও সেটিংস সফলভাবে সংরক্ষিত হয়েছে!');
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-lg border border-neutral-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[#E31E24]">
            <Search className="w-5 h-5" />
            <h2 className="font-serif-bn text-xl md:text-2xl font-bold text-neutral-900">
              এসইও ও সোশ্যাল মেটাডাটা সেন্টার (Google News & SEO)
            </h2>
          </div>
          <p className="text-xs text-neutral-500 mt-1">
            Google News উপযোগী স্ট্রাকচার, এক্সএমএল সাইটম্যাপ, robots.txt এবং ফেসবুক ওপেন গ্রাফ মেটাডাটা।
          </p>
        </div>

        <button
          onClick={handleSave}
          className="bg-[#E31E24] hover:bg-[#c9171c] text-white text-xs font-bold px-4 py-2 rounded shadow-xs cursor-pointer"
        >
          সেভ করুন
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-neutral-300 gap-2">
        <button
          onClick={() => setActiveTab('overview')}
          className={`pb-2.5 px-3 text-xs font-bold border-b-2 cursor-pointer ${
            activeTab === 'overview' ? 'border-[#E31E24] text-[#E31E24]' : 'border-transparent text-neutral-500'
          }`}
        >
          সার্চ ইঞ্জিন ভেরিফিকেশন (Google Console & Analytics)
        </button>
        <button
          onClick={() => setActiveTab('sitemap')}
          className={`pb-2.5 px-3 text-xs font-bold border-b-2 cursor-pointer ${
            activeTab === 'sitemap' ? 'border-[#E31E24] text-[#E31E24]' : 'border-transparent text-neutral-500'
          }`}
        >
          XML Sitemap জেনারেটর
        </button>
        <button
          onClick={() => setActiveTab('robots')}
          className={`pb-2.5 px-3 text-xs font-bold border-b-2 cursor-pointer ${
            activeTab === 'robots' ? 'border-[#E31E24] text-[#E31E24]' : 'border-transparent text-neutral-500'
          }`}
        >
          Robots.txt ফাইল
        </button>
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="bg-white p-6 rounded-lg border border-neutral-200 shadow-2xs space-y-4 max-w-3xl">
          <h3 className="font-bold text-sm text-neutral-900 border-b border-neutral-100 pb-2">
            গুগল ভেরিফিকেশন ট্যাগ ও ট্র্যাকিং কোড
          </h3>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Google Search Console ভেরিফিকেশন মেটা ট্যাগ
            </label>
            <input
              type="text"
              placeholder="e.g. google-site-verification=abc123xyz"
              value={googleSearchConsoleTag}
              onChange={(e) => setGoogleSearchConsoleTag(e.target.value)}
              className="w-full p-2.5 text-xs font-mono border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              সাইটম্যাপের জন্য ওয়েবসাইট ডোমেইন URL (Sitemap Base URL)
            </label>
            <input
              type="url"
              placeholder="https://your-custom-domain.com"
              value={siteDomain}
              onChange={(e) => setSiteDomain(e.target.value)}
              className="w-full p-2.5 text-xs font-mono border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Google Analytics ৪ মেজারমেন্ট আইডি (GA4 ID)
            </label>
            <input
              type="text"
              placeholder="e.g. G-XXXXXXXXXX"
              value={googleAnalyticsId}
              onChange={(e) => setGoogleAnalyticsId(e.target.value)}
              className="w-full p-2.5 text-xs font-mono border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
            />
          </div>

          {/* Technical SEO Checklist */}
          <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded text-xs space-y-2 mt-4">
            <h4 className="font-bold text-emerald-900 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Google News ও টেকনিক্যাল এসইও সক্রিয় রূপরেখা</span>
            </h4>
            <p className="text-emerald-800">
              ✓ Schema.org NewsArticle এবং NewsMediaOrganization স্ট্রাকচার্ড ডেটা হেডার ও নিউজে সক্রিয়।
            </p>
            <p className="text-emerald-800">
              ✓ প্রতিটি নিউজের জন্য ১২০০x৬৩০ পিক্সেলের Facebook OpenGraph ইমেজ ও Twitter Card নিশ্চিত।
            </p>
            <p className="text-emerald-800">
              ✓ মোবাইল ফ্রেন্ডলি ও Core Web Vitals বান্ধব অপ্টিমাইজড এইচটিএমএল আর্কিটেকচার।
            </p>
          </div>
        </div>
      )}

      {/* Sitemap Tab */}
      {activeTab === 'sitemap' && (
        <div className="bg-white p-6 rounded-lg border border-neutral-200 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
            <div>
              <h3 className="font-bold text-sm text-neutral-900">
                স্বয়ংক্রিয় XML সাইটম্যাপ প্রিভিউ (Dynamic Sitemap)
              </h3>
              <p className="text-xs text-neutral-400">
                সার্চ ইঞ্জিনের দ্রুত ইনডেক্সিংয়ের জন্য এই সাইটম্যাপ ব্যবহৃত হয়।
              </p>
            </div>
            <button
              onClick={handleCopySitemap}
              className="flex items-center gap-1 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-semibold px-3 py-1.5 rounded cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>{copied ? 'কপি হয়েছে!' : 'XML কোড কপি'}</span>
            </button>
          </div>

          <pre className="p-4 bg-neutral-900 text-emerald-400 font-mono text-xs rounded overflow-x-auto max-h-96">
            {generateSitemapXml()}
          </pre>
        </div>
      )}

      {/* Robots.txt Tab */}
      {activeTab === 'robots' && (
        <div className="bg-white p-6 rounded-lg border border-neutral-200 shadow-2xs space-y-4">
          <h3 className="font-bold text-sm text-neutral-900 border-b border-neutral-100 pb-2">
            Robots.txt ফাইল
          </h3>
          <p className="text-xs text-neutral-500">
            সার্চ ক্রলারদের নির্দেশনা প্রদান ও অপ্রয়োজনীয় অ্যাডমিন পেজ ইনডেক্সিং থেকে সুরক্ষিত রাখা।
          </p>
          <pre className="p-4 bg-neutral-900 text-amber-300 font-mono text-xs rounded overflow-x-auto">
            {generateRobotsTxt()}
          </pre>
        </div>
      )}
    </div>
  );
};
