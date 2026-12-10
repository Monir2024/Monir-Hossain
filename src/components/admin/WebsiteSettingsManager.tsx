import React, { useState } from 'react';
import { WebsiteSettings, UserAccount } from '../../types/news';
import { Settings, Save, CheckCircle, Globe, Mail, Phone, MapPin, Share2 } from 'lucide-react';

interface WebsiteSettingsManagerProps {
  settings: WebsiteSettings;
  currentUser: UserAccount;
  onSave: (settings: WebsiteSettings) => void;
}

export const WebsiteSettingsManager: React.FC<WebsiteSettingsManagerProps> = ({
  settings,
  currentUser,
  onSave,
}) => {
  const [form, setForm] = useState<WebsiteSettings>(settings);
  const [saved, setSaved] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(form);
    setSaved(true);
    setTimeout(() => setSaved(false), 3500);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-lg border border-neutral-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[#E31E24]">
            <Settings className="w-5 h-5" />
            <h2 className="font-serif-bn text-xl md:text-2xl font-bold text-neutral-900">
              ওয়েবসাইট ও সম্পাদকীয় সেটিংস (Portal Settings)
            </h2>
          </div>
          <p className="text-xs text-neutral-500 mt-1">
            সত্যবার্তা২৪-এর লোগো, স্লোগান, ঠিকানা, সম্পাদকীয় পর্ষদ ও সোশ্যাল মিডিয়া লিংক নিয়ন্ত্রণ করুন।
          </p>
        </div>

        <button
          onClick={handleSubmit}
          className="flex items-center gap-1.5 bg-[#E31E24] hover:bg-[#c9171c] text-white text-xs font-bold px-4 py-2.5 rounded shadow-xs transition-colors cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>সেটিংস সংরক্ষণ করুন</span>
        </button>
      </div>

      {saved && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded flex items-center gap-2 font-medium">
          <CheckCircle className="w-4 h-4 text-emerald-600" />
          <span>ওয়েবসাইটের সেটিংস সফলভাবে হালনাগাদ ও সংরক্ষণ করা হয়েছে!</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Brand Information */}
        <div className="bg-white p-5 rounded-lg border border-neutral-200 shadow-2xs space-y-4">
          <h3 className="font-bold text-sm text-neutral-900 border-b border-neutral-100 pb-2">
            ব্র্যান্ড পরিচয় ও লোগো (Brand Identity)
          </h3>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              ওয়েবসাইটের নাম (বাংলা) *
            </label>
            <input
              type="text"
              value={form.siteName}
              onChange={(e) => setForm({ ...form, siteName: e.target.value })}
              required
              className="w-full p-2 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              ইংরেজি নাম (English Name) *
            </label>
            <input
              type="text"
              value={form.englishName}
              onChange={(e) => setForm({ ...form, englishName: e.target.value })}
              required
              className="w-full p-2 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              ব্র্যান্ড স্লোগান (Slogan) *
            </label>
            <input
              type="text"
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              required
              className="w-full p-2 text-xs font-bold text-[#E31E24] border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              সংক্ষিপ্ত পরিচিতি ও সম্পাদকীয় মিশন (Description)
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full p-2 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden leading-relaxed"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                সম্পাদক ও প্রকাশক
              </label>
              <input
                type="text"
                value={form.editorName}
                onChange={(e) => setForm({ ...form, editorName: e.target.value })}
                className="w-full p-2 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                প্রকাশনা সংস্থা
              </label>
              <input
                type="text"
                value={form.publisherName}
                onChange={(e) => setForm({ ...form, publisherName: e.target.value })}
                className="w-full p-2 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
              />
            </div>
          </div>
        </div>

        {/* Contacts & Social Links */}
        <div className="bg-white p-5 rounded-lg border border-neutral-200 shadow-2xs space-y-4">
          <h3 className="font-bold text-sm text-neutral-900 border-b border-neutral-100 pb-2">
            যোগাযোগ ও সোশ্যাল মিডিয়া (Contact & Social Links)
          </h3>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              অফিসিয়াল ইমেইল ঠিকানা *
            </label>
            <input
              type="email"
              value={form.contactEmail}
              onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
              required
              className="w-full p-2 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              ফোন নম্বর *
            </label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              required
              className="w-full p-2 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              কার্যালয়ের ঠিকানা *
            </label>
            <textarea
              rows={2}
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              required
              className="w-full p-2 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <div>
              <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                ফেসবুক পেজ লিংক (Facebook URL)
              </label>
              <input
                type="url"
                value={form.facebookUrl}
                onChange={(e) => setForm({ ...form, facebookUrl: e.target.value })}
                className="w-full p-2 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                ইউটিউব চ্যানেল (YouTube URL)
              </label>
              <input
                type="url"
                value={form.youtubeUrl}
                onChange={(e) => setForm({ ...form, youtubeUrl: e.target.value })}
                className="w-full p-2 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                এক্স / টুইটার লিংক (X URL)
              </label>
              <input
                type="url"
                value={form.xUrl}
                onChange={(e) => setForm({ ...form, xUrl: e.target.value })}
                className="w-full p-2 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                ইনস্টাগ্রাম লিংক (Instagram URL)
              </label>
              <input
                type="url"
                value={form.instagramUrl}
                onChange={(e) => setForm({ ...form, instagramUrl: e.target.value })}
                className="w-full p-2 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
              />
            </div>
          </div>
        </div>

        {/* Notices & Footer Disclaimer */}
        <div className="bg-white p-5 rounded-lg border border-neutral-200 shadow-2xs space-y-4 lg:col-span-2">
          <h3 className="font-bold text-sm text-neutral-900 border-b border-neutral-100 pb-2">
            ঘোষণা ও কপিরাইট শর্তাবলি (Notices & Disclaimers)
          </h3>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              হেডার বিশেষ নোটিশ (Header Announcement Bar)
            </label>
            <input
              type="text"
              value={form.headerNotice}
              onChange={(e) => setForm({ ...form, headerNotice: e.target.value })}
              className="w-full p-2 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              ফুটার কপিরাইট ও লিগ্যাল নোটিশ
            </label>
            <textarea
              rows={2}
              value={form.footerNotice}
              onChange={(e) => setForm({ ...form, footerNotice: e.target.value })}
              className="w-full p-2 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
            />
          </div>
        </div>
      </form>
    </div>
  );
};
