import React, { useState } from 'react';
import { AdsterraConfig, UserAccount, AdPlacement } from '../../types/news';
import {
  Megaphone,
  Shield,
  ShieldAlert,
  Save,
  CheckCircle,
  Eye,
  Smartphone,
  Laptop,
  Code,
  AlertTriangle,
} from 'lucide-react';

interface AdsterraManagerProps {
  config: AdsterraConfig;
  currentUser: UserAccount;
  onSave: (config: AdsterraConfig) => boolean;
}

export const AdsterraManager: React.FC<AdsterraManagerProps> = ({
  config,
  currentUser,
  onSave,
}) => {
  const [adConfig, setAdConfig] = useState<AdsterraConfig>(config);
  const [activeTab, setActiveTab] = useState<'banners' | 'popunder' | 'socialbar'>('banners');
  const [selectedBannerId, setSelectedBannerId] = useState<string>(
    config.banners[0]?.id || 'banner-header-top'
  );
  const [saveSuccess, setSaveSuccess] = useState(false);

  const isSuperAdmin = currentUser.role === 'super_admin' || currentUser.role === 'admin';

  const handleBannerChange = (id: string, updates: Partial<AdPlacement>) => {
    const updatedBanners = adConfig.banners.map((b) => (b.id === id ? { ...b, ...updates } : b));
    setAdConfig({ ...adConfig, banners: updatedBanners });
  };

  const handleSaveAll = () => {
    if (!isSuperAdmin) {
      alert('বিজ্ঞাপনের স্ক্রিপ্ট পরিবর্তন করার অনুমতি শুধুমাত্র Super Admin-এর রয়েছে।');
      return;
    }
    const success = onSave(adConfig);
    if (success) {
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3500);
    }
  };

  const selectedBanner = adConfig.banners.find((b) => b.id === selectedBannerId);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-lg border border-neutral-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[#E31E24]">
            <Megaphone className="w-5 h-5" />
            <h2 className="font-serif-bn text-xl md:text-2xl font-bold text-neutral-900">
              Adsterra বিজ্ঞাপন ও মনিটাইজেশন কন্ট্রোল
            </h2>
          </div>
          <p className="text-xs text-neutral-500 mt-0.5">
            Adsterra Popunder, Social Bar এবং প্রতিটি ব্যানারের স্লট কোড ও ডিভাইস পারমিশন নিয়ন্ত্রণ করুন।
          </p>
        </div>

        {/* Security Alert Badge */}
        <div className="flex items-center gap-2">
          {isSuperAdmin ? (
            <span className="flex items-center gap-1.5 text-xs bg-emerald-50 text-emerald-800 border border-emerald-200 px-3 py-1.5 rounded font-medium">
              <Shield className="w-4 h-4 text-emerald-600" />
              <span>Super Admin এক্সেস সক্রিয়</span>
            </span>
          ) : (
            <span className="flex items-center gap-1.5 text-xs bg-amber-50 text-amber-800 border border-amber-200 px-3 py-1.5 rounded font-medium">
              <ShieldAlert className="w-4 h-4 text-amber-600" />
              <span>রিড-অনলি মোড (Super Admin আবশ্যক)</span>
            </span>
          )}

          <button
            onClick={handleSaveAll}
            disabled={!isSuperAdmin}
            className={`flex items-center gap-1.5 text-white text-xs font-bold px-4 py-2 rounded shadow-xs transition-colors cursor-pointer ${
              isSuperAdmin ? 'bg-[#E31E24] hover:bg-[#c9171c]' : 'bg-neutral-400 cursor-not-allowed'
            }`}
          >
            <Save className="w-4 h-4" />
            <span>সেটিংস সংরক্ষণ করুন</span>
          </button>
        </div>
      </div>

      {saveSuccess && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded flex items-center gap-2 font-medium">
          <CheckCircle className="w-4 h-4 text-emerald-600" />
          <span>অ্যাডস্টেরা বিজ্ঞাপনের সেটিংস সফলভাবে সংরক্ষিত ও আপডেট হয়েছে!</span>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex border-b border-neutral-300 gap-2">
        <button
          onClick={() => setActiveTab('banners')}
          className={`pb-2.5 px-4 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
            activeTab === 'banners'
              ? 'border-[#E31E24] text-[#E31E24]'
              : 'border-transparent text-neutral-500 hover:text-neutral-900'
          }`}
        >
          ব্যানার বিজ্ঞাপন স্লট (Banner Placements - 11 Slots)
        </button>
        <button
          onClick={() => setActiveTab('popunder')}
          className={`pb-2.5 px-4 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
            activeTab === 'popunder'
              ? 'border-[#E31E24] text-[#E31E24]'
              : 'border-transparent text-neutral-500 hover:text-neutral-900'
          }`}
        >
          পপ-আন্ডার বিজ্ঞাপন (Popunder Script)
        </button>
        <button
          onClick={() => setActiveTab('socialbar')}
          className={`pb-2.5 px-4 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
            activeTab === 'socialbar'
              ? 'border-[#E31E24] text-[#E31E24]'
              : 'border-transparent text-neutral-500 hover:text-neutral-900'
          }`}
        >
          সোশ্যাল বার বিজ্ঞাপন (Social Bar Script)
        </button>
      </div>

      {/* 1. Banner Placements Tab */}
      {activeTab === 'banners' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Banner Selector Sidebar */}
          <div className="lg:col-span-4 bg-white p-4 rounded-lg border border-neutral-200 shadow-2xs space-y-1">
            <h3 className="font-bold text-xs uppercase tracking-wider text-neutral-400 mb-3 px-2">
              বিজ্ঞাপন স্লট নির্বাচন করুন
            </h3>
            {adConfig.banners.map((b) => (
              <button
                key={b.id}
                onClick={() => setSelectedBannerId(b.id)}
                className={`w-full text-left p-2.5 rounded text-xs flex items-center justify-between transition-colors cursor-pointer ${
                  selectedBannerId === b.id
                    ? 'bg-red-50 text-[#E31E24] font-bold border border-red-200'
                    : 'text-neutral-700 hover:bg-neutral-100'
                }`}
              >
                <div>
                  <p className="leading-snug">{b.name}</p>
                  <span className="text-[10px] text-neutral-400 font-mono">{b.bannerSize}</span>
                </div>
                <span
                  className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                    b.enabled ? 'bg-emerald-100 text-emerald-800' : 'bg-neutral-200 text-neutral-600'
                  }`}
                >
                  {b.enabled ? 'সক্রিয়' : 'বন্ধ'}
                </span>
              </button>
            ))}
          </div>

          {/* Banner Editor & Live Preview */}
          {selectedBanner && (
            <div className="lg:col-span-8 space-y-6">
              <div className="bg-white p-5 rounded-lg border border-neutral-200 shadow-2xs space-y-4">
                <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
                  <div>
                    <h3 className="font-bold text-base text-neutral-900">{selectedBanner.name}</h3>
                    <p className="text-xs text-neutral-400 font-mono">
                      Location ID: {selectedBanner.location} · সাইজ: {selectedBanner.bannerSize}
                    </p>
                  </div>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <span className="text-xs font-semibold text-neutral-700">স্লট স্ট্যাটাস:</span>
                    <input
                      type="checkbox"
                      checked={selectedBanner.enabled}
                      onChange={(e) =>
                        handleBannerChange(selectedBanner.id, { enabled: e.target.checked })
                      }
                      className="rounded text-[#E31E24] focus:ring-[#E31E24]"
                    />
                    <span
                      className={`text-xs font-bold ${
                        selectedBanner.enabled ? 'text-emerald-600' : 'text-neutral-400'
                      }`}
                    >
                      {selectedBanner.enabled ? 'চালু' : 'বন্ধ'}
                    </span>
                  </label>
                </div>

                {/* Device Targeting */}
                <div className="p-3 bg-neutral-50 rounded border border-neutral-200 flex flex-wrap items-center gap-6">
                  <span className="text-xs font-bold text-neutral-700">ডিভাইস টার্গেটিং:</span>
                  <label className="flex items-center gap-2 cursor-pointer text-xs text-neutral-700">
                    <input
                      type="checkbox"
                      checked={selectedBanner.desktop}
                      onChange={(e) =>
                        handleBannerChange(selectedBanner.id, { desktop: e.target.checked })
                      }
                      className="rounded text-[#E31E24]"
                    />
                    <Laptop className="w-3.5 h-3.5" />
                    <span>ডেস্কটপে দেখান (Desktop)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-xs text-neutral-700">
                    <input
                      type="checkbox"
                      checked={selectedBanner.mobile}
                      onChange={(e) =>
                        handleBannerChange(selectedBanner.id, { mobile: e.target.checked })
                      }
                      className="rounded text-[#E31E24]"
                    />
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>মোবাইলে দেখান (Mobile)</span>
                  </label>
                </div>

                {/* Structured Banner Form: Image URL, Target Link, Alt Text */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-neutral-50 rounded border border-neutral-200">
                  <div>
                    <label className="text-xs font-bold text-neutral-700 block mb-1">
                      ব্যানার ছবির লিংক (Image URL):
                    </label>
                    <input
                      type="url"
                      value={selectedBanner.imageUrl || ''}
                      onChange={(e) =>
                        handleBannerChange(selectedBanner.id, { imageUrl: e.target.value })
                      }
                      placeholder="https://images.unsplash.com/... অথবা নিজস্ব ইমেজ লিংক"
                      className="w-full p-2 text-xs bg-white border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-neutral-700 block mb-1">
                      বিজ্ঞাপনের গন্তব্য লিংক (Target URL):
                    </label>
                    <input
                      type="url"
                      value={selectedBanner.targetUrl || ''}
                      onChange={(e) =>
                        handleBannerChange(selectedBanner.id, { targetUrl: e.target.value })
                      }
                      placeholder="https://client-website.com বা প্রমোশনাল লিংক"
                      className="w-full p-2 text-xs bg-white border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-neutral-700 block mb-1">
                      বিকল্প লেখা / টাইটেল (Alt Text):
                    </label>
                    <input
                      type="text"
                      value={selectedBanner.altText || ''}
                      onChange={(e) =>
                        handleBannerChange(selectedBanner.id, { altText: e.target.value })
                      }
                      placeholder="বিজ্ঞাপনের বিবরণ বা প্রতিষ্ঠানের নাম"
                      className="w-full p-2 text-xs bg-white border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-xs font-bold text-neutral-700 block mb-1">
                        শুরুর তারিখ:
                      </label>
                      <input
                        type="date"
                        value={selectedBanner.startDate || ''}
                        onChange={(e) =>
                          handleBannerChange(selectedBanner.id, { startDate: e.target.value })
                        }
                        className="w-full p-2 text-xs bg-white border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-neutral-700 block mb-1">
                        শেষের তারিখ:
                      </label>
                      <input
                        type="date"
                        value={selectedBanner.endDate || ''}
                        onChange={(e) =>
                          handleBannerChange(selectedBanner.id, { endDate: e.target.value })
                        }
                        className="w-full p-2 text-xs bg-white border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
                      />
                    </div>
                  </div>
                </div>

                {/* Ad Code Editor */}
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                    <label className="text-xs font-bold text-neutral-700 flex items-center gap-1.5">
                      <Code className="w-4 h-4 text-[#E31E24]" />
                      <span>অথবা Adsterra / থার্ড-পার্টি কাস্টম স্ক্রিপ্ট কোড (ঐচ্ছিক)</span>
                    </label>
                    
                    <button
                      type="button"
                      onClick={() => handleBannerChange(selectedBanner.id, { adCode: '' })}
                      className="text-[10px] text-neutral-500 hover:text-neutral-800 px-1 py-0.5 cursor-pointer"
                      title="কোড মুছুন"
                    >
                      ক্লিয়ার কোড
                    </button>
                  </div>
                  <textarea
                    rows={3}
                    value={selectedBanner.adCode || ''}
                    onChange={(e) =>
                      handleBannerChange(selectedBanner.id, { adCode: e.target.value })
                    }
                    placeholder={`<!-- কাস্টম স্ক্রিপ্ট কোড থাকলে এখানে পেস্ট করুন, অন্যথায় উপরের ছবির ফরম্যাট ব্যবহার করুন -->`}
                    disabled={!isSuperAdmin}
                    className="w-full p-3 font-mono text-xs bg-neutral-900 text-emerald-400 border border-neutral-700 rounded focus:border-[#E31E24] focus:outline-hidden"
                  />
                </div>

                {/* Live Preview Box */}
                <div className="pt-3 border-t border-neutral-100">
                  <h4 className="text-xs font-bold text-neutral-700 mb-2 flex items-center gap-1.5">
                    <Eye className="w-3.5 h-3.5 text-neutral-500" />
                    <span>লাইভ ব্যানার প্রিভিউ (Preview)</span>
                  </h4>
                  <div className="p-4 bg-neutral-100 rounded border border-dashed border-neutral-300 flex items-center justify-center min-h-[100px] overflow-x-auto">
                    {selectedBanner.adCode ? (
                      <div dangerouslySetInnerHTML={{ __html: selectedBanner.adCode }} />
                    ) : (
                      <span className="text-xs text-neutral-400">
                        বিজ্ঞাপনের কোনো কোড দেওয়া নেই। প্লেসহোল্ডার হিসেবে থাকবে।
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 2. Popunder Tab */}
      {activeTab === 'popunder' && (
        <div className="bg-white p-6 rounded-lg border border-neutral-200 shadow-2xs space-y-4 max-w-3xl">
          <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
            <div>
              <h3 className="font-bold text-base text-neutral-900">
                Adsterra Popunder Ads কন্ট্রোল
              </h3>
              <p className="text-xs text-neutral-500">
                ব্যবহারকারী পেজের যেকোনো অংশে প্রথম ক্লিকে নতুন ট্যাবে বিজ্ঞাপন ওপেন হয়।
              </p>
            </div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={adConfig.popunder.enabled}
                onChange={(e) =>
                  setAdConfig({
                    ...adConfig,
                    popunder: { ...adConfig.popunder, enabled: e.target.checked },
                  })
                }
                className="rounded text-[#E31E24]"
              />
              <span className="text-xs font-bold">গ্লোবালি চালু</span>
            </label>
          </div>

          <div className="flex items-center gap-6 p-3 bg-neutral-50 rounded border border-neutral-200">
            <span className="text-xs font-bold text-neutral-700">ডিভাইস পারমিশন:</span>
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={adConfig.popunder.desktop}
                onChange={(e) =>
                  setAdConfig({
                    ...adConfig,
                    popunder: { ...adConfig.popunder, desktop: e.target.checked },
                  })
                }
                className="rounded text-[#E31E24]"
              />
              <span>Desktop</span>
            </label>
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={adConfig.popunder.mobile}
                onChange={(e) =>
                  setAdConfig({
                    ...adConfig,
                    popunder: { ...adConfig.popunder, mobile: e.target.checked },
                  })
                }
                className="rounded text-[#E31E24]"
              />
              <span>Mobile</span>
            </label>
          </div>

          <div>
            <label className="block text-xs font-bold text-neutral-700 mb-1">
              Adsterra Popunder Script কোড
            </label>
            <textarea
              rows={4}
              value={adConfig.popunder.scriptCode}
              onChange={(e) =>
                setAdConfig({
                  ...adConfig,
                  popunder: { ...adConfig.popunder, scriptCode: e.target.value },
                })
              }
              disabled={!isSuperAdmin}
              className="w-full p-3 font-mono text-xs bg-neutral-900 text-emerald-400 border border-neutral-700 rounded focus:border-[#E31E24] focus:outline-hidden"
            />
          </div>
        </div>
      )}

      {/* 3. Social Bar Tab */}
      {activeTab === 'socialbar' && (
        <div className="bg-white p-6 rounded-lg border border-neutral-200 shadow-2xs space-y-4 max-w-3xl">
          <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
            <div>
              <h3 className="font-bold text-base text-neutral-900">
                Adsterra Social Bar Ads কন্ট্রোল
              </h3>
              <p className="text-xs text-neutral-500">
                মোবাইল ও ডেস্কটপ উভয় ডিভাইসেই নন-ইন্ট্রুসিভ পুশ ও ইন্টারঅ্যাক্টিভ ব্যানার।
              </p>
            </div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={adConfig.socialBar.enabled}
                onChange={(e) =>
                  setAdConfig({
                    ...adConfig,
                    socialBar: { ...adConfig.socialBar, enabled: e.target.checked },
                  })
                }
                className="rounded text-[#E31E24]"
              />
              <span className="text-xs font-bold">গ্লোবালি চালু</span>
            </label>
          </div>

          <div className="flex items-center gap-6 p-3 bg-neutral-50 rounded border border-neutral-200">
            <span className="text-xs font-bold text-neutral-700">ডিভাইস পারমিশন:</span>
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={adConfig.socialBar.desktop}
                onChange={(e) =>
                  setAdConfig({
                    ...adConfig,
                    socialBar: { ...adConfig.socialBar, desktop: e.target.checked },
                  })
                }
                className="rounded text-[#E31E24]"
              />
              <span>Desktop</span>
            </label>
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={adConfig.socialBar.mobile}
                onChange={(e) =>
                  setAdConfig({
                    ...adConfig,
                    socialBar: { ...adConfig.socialBar, mobile: e.target.checked },
                  })
                }
                className="rounded text-[#E31E24]"
              />
              <span>Mobile</span>
            </label>
          </div>

          <div>
            <label className="block text-xs font-bold text-neutral-700 mb-1">
              Adsterra Social Bar Script কোড
            </label>
            <textarea
              rows={4}
              value={adConfig.socialBar.scriptCode}
              onChange={(e) =>
                setAdConfig({
                  ...adConfig,
                  socialBar: { ...adConfig.socialBar, scriptCode: e.target.value },
                })
              }
              disabled={!isSuperAdmin}
              className="w-full p-3 font-mono text-xs bg-neutral-900 text-emerald-400 border border-neutral-700 rounded focus:border-[#E31E24] focus:outline-hidden"
            />
          </div>
        </div>
      )}
    </div>
  );
};
