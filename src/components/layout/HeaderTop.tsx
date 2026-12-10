import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  CloudSun,
  Search,
  Facebook,
  Youtube,
  Twitter,
  Instagram,
  FileText,
  ShieldCheck,
} from 'lucide-react';
import { getFormattedCurrentDate } from '../../utils/bengaliDate';
import { WebsiteSettings } from '../../types/news';

interface HeaderTopProps {
  settings: WebsiteSettings;
  onOpenSearch: () => void;
}

export const HeaderTop: React.FC<HeaderTopProps> = ({
  settings,
  onOpenSearch,
}) => {
  const [currentDateInfo, setCurrentDateInfo] = useState(getFormattedCurrentDate());
  const [showEpaperNotice, setShowEpaperNotice] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentDateInfo(getFormattedCurrentDate());
    }, 60000);
    return () => clearInterval(timer);
  }, []);

  const handleOpenEpaper = () => {
    setShowEpaperNotice(true);
    setTimeout(() => setShowEpaperNotice(false), 4000);
  };

  return (
    <div className="bg-[#0B2C6B] text-blue-50 text-xs border-b border-[#1E3A8A] relative">
      <div className="max-w-7xl mx-auto px-4 py-1.5 flex flex-wrap items-center justify-between gap-2">
        {/* Left: Date & Time in Bengali */}
        <div className="flex items-center gap-3 md:gap-4 flex-wrap">
          <div className="flex items-center gap-1.5 font-medium text-white">
            <Calendar className="w-3.5 h-3.5 text-[#E31E24]" />
            <span>{currentDateInfo.fullDateString}</span>
          </div>

          <div className="hidden lg:flex items-center gap-1.5 text-blue-200">
            <Clock className="w-3.5 h-3.5 text-blue-300" />
            <span>{currentDateInfo.banglaTime}</span>
          </div>

          <div className="hidden sm:flex items-center gap-1.5 text-blue-100 border-l border-blue-800 pl-3">
            <CloudSun className="w-3.5 h-3.5 text-amber-400" />
            <span>ঢাকা ২৫° সে.</span>
          </div>
        </div>

        {/* Right: Social Media, Search, E-Paper, Auth State */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 pr-2 border-r border-blue-800">
            {settings.facebookUrl && (
              <a
                href={settings.facebookUrl}
                target="_blank"
                rel="noreferrer"
                className="hover:text-[#E31E24] transition-colors p-0.5"
                title="ফেসবুক পেজ"
              >
                <Facebook className="w-3.5 h-3.5" />
              </a>
            )}
            {settings.youtubeUrl && (
              <a
                href={settings.youtubeUrl}
                target="_blank"
                rel="noreferrer"
                className="hover:text-[#E31E24] transition-colors p-0.5"
                title="ইউটিউব চ্যানেল"
              >
                <Youtube className="w-3.5 h-3.5" />
              </a>
            )}
            {settings.xUrl && (
              <a
                href={settings.xUrl}
                target="_blank"
                rel="noreferrer"
                className="hover:text-[#E31E24] transition-colors p-0.5"
                title="এক্স (টুইটার)"
              >
                <Twitter className="w-3.5 h-3.5" />
              </a>
            )}
            {settings.instagramUrl && (
              <a
                href={settings.instagramUrl}
                target="_blank"
                rel="noreferrer"
                className="hover:text-[#E31E24] transition-colors p-0.5"
                title="ইনস্টাগ্রাম"
              >
                <Instagram className="w-3.5 h-3.5" />
              </a>
            )}
          </div>

          {/* Photocard Authenticity Verification */}
          <a
            href="#/verify"
            className="flex items-center gap-1 text-emerald-300 hover:text-emerald-200 transition-colors bg-emerald-950/70 border border-emerald-700/60 px-2 py-0.5 rounded text-[11px] font-semibold"
            title="ভুয়া ফটোকার্ড যাচাই করুন"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden sm:inline">সত্যতা যাচাই</span>
          </a>

          {/* E-Paper button */}
          <button
            onClick={handleOpenEpaper}
            className="hidden md:flex items-center gap-1 text-blue-100 hover:text-white transition-colors cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5 text-[#E31E24]" />
            <span>ই-পেপার</span>
          </button>

          {/* Search Trigger */}
          <button
            onClick={onOpenSearch}
            className="flex items-center gap-1.5 text-blue-100 hover:text-[#E31E24] transition-colors cursor-pointer px-1 py-0.5"
            title="সংবাদ অনুসন্ধান করুন"
          >
            <Search className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">খুঁজুন</span>
          </button>
        </div>
      </div>

      {showEpaperNotice && (
        <div className="bg-[#0F1E42] border-t border-blue-800 px-4 py-1.5 text-center text-[11px] text-blue-100">
          সত্যবার্তা২৪ (SHOTTOBARTA24) ই-পেপার সংস্করণ শীঘ্রই উন্মুক্ত করা হচ্ছে।
        </div>
      )}
    </div>
  );
};
