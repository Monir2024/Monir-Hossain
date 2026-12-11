import React, { useState } from 'react';
import { WebsiteSettings } from '../../types/news';
import { Logo } from '../brand/Logo';
import { AdsterraSlot } from '../ads/AdsterraSlot';
import {
  Facebook,
  Youtube,
  Twitter,
  Instagram,
  Mail,
  Phone,
  MapPin,
  CheckCircle,
  FileCheck,
  Shield,
  BookOpen,
} from 'lucide-react';

interface FooterProps {
  settings: WebsiteSettings;
  onNavigateToAdmin: () => void;
  onNavigateToAdminAds?: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  settings,
  onNavigateToAdmin,
  onNavigateToAdminAds,
}) => {
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [hpWebsite, setHpWebsite] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [newsletterError, setNewsletterError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activePolicyModal, setActivePolicyModal] = useState<string | null>(null);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewsletterError(null);

    if (!newsletterEmail.trim()) {
      setNewsletterError('অনুগ্রহ করে আপনার ইমেইল ঠিকানা দিন।');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: newsletterEmail.trim(),
          hp_website: hpWebsite, // Honeypot spam trap
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setNewsletterError(data.error || 'সাবস্ক্রিপশন ব্যর্থ হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।');
      } else {
        setSubscribed(true);
        setNewsletterEmail('');
        setTimeout(() => setSubscribed(false), 6000);
      }
    } catch (err: any) {
      setNewsletterError('সার্ভারে যোগাযোগ করা যায়নি। অনুগ্রহ করে ইন্টারনেট সংযোগ চেক করুন।');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <footer className="bg-[#09152E] text-[#D4D4D4] border-t-4 border-[#E31E24] mt-12 pt-8">
      {/* Footer Banner Ad Slot */}
      <div className="max-w-7xl mx-auto px-4 mb-8">
        <AdsterraSlot
          location="footer_banner"
        />
      </div>

      <div className="max-w-7xl mx-auto px-4 pb-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-10">
          {/* Column 1: Brand Info */}
          <div className="space-y-4">
            <Logo variant="dark" size="md" />
            <p className="text-xs text-blue-200/80 leading-relaxed">
              সত্যবার্তা২৪ (SHOTTOBARTA24) একটি নির্ভরযোগ্য, স্বাধীন ও অনুসন্ধানী বাংলা অনলাইন সংবাদপত্র। সত্যের পথে, মানুষের সাথে থেকে বস্তুনিষ্ঠ সংবাদ তুলে ধরাই আমাদের প্রধান সম্পাদকীয় লক্ষ্য।
            </p>
            {(settings.facebookUrl || settings.youtubeUrl || settings.xUrl || settings.instagramUrl) && (
            <div className="pt-2">
              <span className="text-[11px] font-bold text-neutral-300 block mb-2 uppercase tracking-wider">
                সামাজিক যোগাযোগ মাধ্যমে যুক্ত থাকুন
              </span>
              <div className="flex items-center gap-3">
                {settings.facebookUrl && (
                  <a
                    href={settings.facebookUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="w-8 h-8 rounded-full bg-neutral-800 flex items-center justify-center text-neutral-300 hover:text-white hover:bg-[#1877F2] transition-colors"
                    title="Facebook"
                  >
                    <Facebook className="w-4 h-4" />
                  </a>
                )}
                {settings.youtubeUrl && (
                  <a
                    href={settings.youtubeUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="w-8 h-8 rounded-full bg-neutral-800 flex items-center justify-center text-neutral-300 hover:text-white hover:bg-[#FF0000] transition-colors"
                    title="YouTube"
                  >
                    <Youtube className="w-4 h-4" />
                  </a>
                )}
                {settings.xUrl && (
                  <a
                    href={settings.xUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="w-8 h-8 rounded-full bg-neutral-800 flex items-center justify-center text-neutral-300 hover:text-white hover:bg-neutral-700 transition-colors"
                    title="X (Twitter)"
                  >
                    <Twitter className="w-4 h-4" />
                  </a>
                )}
                {settings.instagramUrl && (
                  <a
                    href={settings.instagramUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="w-8 h-8 rounded-full bg-neutral-800 flex items-center justify-center text-neutral-300 hover:text-white hover:bg-[#E4405F] transition-colors"
                    title="Instagram"
                  >
                    <Instagram className="w-4 h-4" />
                  </a>
                )}
              </div>
            </div>
            )}
          </div>

          {/* Column 2: Editorial & Governance */}
          <div className="space-y-3">
            <h3 className="font-serif-bn text-base font-bold text-white border-b border-neutral-800 pb-2 flex items-center gap-2">
              <span className="w-1.5 h-4 bg-[#E31E24]"></span>
              <span>সম্পাদকীয় ও ব্যবস্থাপনা</span>
            </h3>
            <div className="text-xs space-y-2 text-neutral-300">
              <p>
                <strong className="text-white">সম্পাদক ও প্রকাশক:</strong> {settings.editorName || 'মনির হোসেন'}
              </p>
              <p>
                <strong className="text-white">প্রকাশনা সংস্থা:</strong> {settings.publisherName}
              </p>
              <div className="pt-2 border-t border-neutral-800 space-y-1.5">
                <button
                  onClick={() => setActivePolicyModal('editorial')}
                  className="block text-neutral-400 hover:text-white transition-colors cursor-pointer text-xs"
                >
                  • সম্পাদকীয় নীতিমালা (Editorial Policy)
                </button>
                <button
                  onClick={() => setActivePolicyModal('privacy')}
                  className="block text-neutral-400 hover:text-white transition-colors cursor-pointer text-xs"
                >
                  • গোপনীয়তা নীতি (Privacy Policy)
                </button>
                <button
                  onClick={() => setActivePolicyModal('terms')}
                  className="block text-neutral-400 hover:text-white transition-colors cursor-pointer text-xs"
                >
                  • ব্যবহারের শর্তাবলি (Terms of Use)
                </button>
                <a
                  href="#/verify"
                  className="block text-emerald-400 hover:text-emerald-300 transition-colors font-bold text-xs"
                >
                  • ফটোকার্ড সত্যতা যাচাই (Anti-Fake Verification)
                </a>
                <button
                  onClick={() => setActivePolicyModal('advertise')}
                  className="block text-[#E31E24] hover:underline cursor-pointer font-semibold text-xs"
                >
                  • বিজ্ঞাপন দিন / Ad Rates & Inquiries
                </button>
              </div>
            </div>
          </div>

          {/* Column 3: Contact Details */}
          <div className="space-y-3">
            <h3 className="font-serif-bn text-base font-bold text-white border-b border-neutral-800 pb-2 flex items-center gap-2">
              <span className="w-1.5 h-4 bg-[#E31E24]"></span>
              <span>যোগাযোগের ঠিকানা</span>
            </h3>
            <ul className="space-y-2.5 text-xs text-neutral-400">
              <li className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#E31E24] shrink-0 mt-0.5" />
                <span>{settings.address}</span>
              </li>
              {settings.phone && !settings.phone.includes('1712-345678') && (
              <li className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#E31E24] shrink-0" />
                <span>{settings.phone}</span>
              </li>
              )}
              <li className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#E31E24] shrink-0" />
                <a
                  href={`mailto:${settings.contactEmail}`}
                  className="hover:text-white transition-colors"
                >
                  {settings.contactEmail}
                </a>
              </li>
            </ul>
          </div>

          {/* Column 4: Newsletter & Admin Portal link */}
          <div className="space-y-3">
            <h3 className="font-serif-bn text-base font-bold text-white border-b border-neutral-800 pb-2 flex items-center gap-2">
              <span className="w-1.5 h-4 bg-[#E31E24]"></span>
              <span>নিউজলেটার সাবস্ক্রিপশন</span>
            </h3>
            <p className="text-xs text-neutral-400">
              প্রতিদিনের সেরা তাজা সংবাদ ও বিশেষ সম্পাদকীয় বিশ্লেষণ আপনার ইনবক্সে পেতে সাবস্ক্রাইব করুন।
            </p>
            {subscribed ? (
              <div
                role="status"
                aria-live="polite"
                className="bg-emerald-950/80 border border-emerald-700 text-emerald-200 text-xs p-3 rounded flex items-center gap-2"
              >
                <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>ধন্যবাদ! আপনি সফলভাবে সাবস্ক্রাইব করেছেন।</span>
              </div>
            ) : (
              <form onSubmit={handleSubscribe} className="space-y-2">
                {/* Honeypot field for bot prevention - hidden from humans & screen readers */}
                <input
                  type="text"
                  name="website_hp_check"
                  value={hpWebsite}
                  onChange={(e) => setHpWebsite(e.target.value)}
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  className="hidden"
                />

                <div className="relative">
                  <input
                    type="email"
                    aria-label="আপনার ইমেইল ঠিকানা"
                    placeholder="আপনার ইমেইল ঠিকানা..."
                    value={newsletterEmail}
                    onChange={(e) => setNewsletterEmail(e.target.value)}
                    required
                    disabled={isSubmitting}
                    className="w-full p-2.5 text-xs bg-neutral-900 border border-neutral-700 text-white rounded focus:border-[#E31E24] focus:outline-hidden disabled:opacity-50"
                  />
                </div>

                {newsletterError && (
                  <p
                    role="alert"
                    className="text-[11px] text-red-400 bg-red-950/60 p-2 rounded border border-red-800 leading-snug"
                  >
                    {newsletterError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-[#E31E24] hover:bg-[#b81419] text-white text-xs font-bold py-2 rounded transition-colors cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? 'যাচাই করা হচ্ছে...' : 'সাবস্ক্রাইব করুন'}
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Bottom Copyright and Legal disclaimer */}
        <div className="pt-6 border-t border-blue-900/70 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-blue-200/70">
          <div className="flex items-center gap-3">
            <p>© {new Date().getFullYear()} সত্যবার্তা২৪ (SHOTTOBARTA24)। সর্বস্বত্ব সংরক্ষিত।</p>
            <span className="text-blue-700">•</span>
            <button
              onClick={onNavigateToAdmin}
              className="text-blue-300/70 hover:text-white text-[10px] cursor-pointer transition-colors"
              title="অভ্যন্তরীণ সম্পাদকীয় ও ব্যবস্থাপনা লগইন"
            >
              স্টাফ লগইন
            </button>
          </div>
          <p className="text-center sm:text-right text-blue-200/80">
            {settings.footerNotice}
          </p>
        </div>
      </div>

      {/* Policy Modals */}
      {activePolicyModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-[#09152E] border border-blue-800 rounded-lg max-w-2xl w-full p-6 text-white relative max-h-[80vh] overflow-y-auto">
            <h3 className="font-serif-bn text-xl font-bold mb-3 text-[#E31E24] flex items-center gap-2">
              <BookOpen className="w-5 h-5" />
              <span>
                {activePolicyModal === 'editorial' && 'সত্যবার্তা২৪ সম্পাদকীয় নীতিমালা'}
                {activePolicyModal === 'privacy' && 'গোপনীয়তা নীতি (Privacy Policy)'}
                {activePolicyModal === 'terms' && 'ব্যবহারের শর্তাবলি (Terms of Use)'}
                {activePolicyModal === 'advertise' && 'বিজ্ঞাপন হার ও যোগাযোগ'}
              </span>
            </h3>

            <div className="text-xs text-blue-100/90 leading-relaxed space-y-3">
              {activePolicyModal === 'editorial' && (
                <>
                  <p>১. সত্যবার্তা২৪ সবসময় তথ্যের সত্যতা, নির্ভুলতা ও যাচাইকৃত সূত্রের ওপর ভিত্তি করে সংবাদ প্রকাশ করে।</p>
                  <p>২. আমরা কোনো রাজনৈতিক দল, মতাদর্শ বা বাণিজ্যিক স্বার্থের দ্বারা পরিচালিত নই। জনস্বার্থই আমাদের প্রথম অগ্রাধিকার।</p>
                  <p>৩. কারো বিরুদ্ধে অভিযোগ থাকলে তার বক্তব্য প্রকাশের সমান সুযোগ প্রদান করা সত্যবার্তা২৪-এর সম্পাদকীয় বাধ্যবাধকতা।</p>
                </>
              )}
              {activePolicyModal === 'privacy' && (
                <>
                  <p>সত্যবার্তা২৪ ব্যবহারকারীদের ব্যক্তিগত তথ্যের গোপনীয়তাকে সম্মান করে। আমরা কোনো অননুমোদিত তৃতীয় পক্ষের কাছে আপনার ব্যক্তিগত ইমেইল বা পরিচয় প্রকাশ করি না।</p>
                  <p>ওয়েবসাইটে ব্রাউজিং পারফরম্যান্স উন্নয়নের জন্য কুকি ব্যবহৃত হতে পারে যা যেকোনো সময় ব্রাউজার সেটিংস থেকে নিষ্ক্রিয় করা সম্ভব।</p>
                </>
              )}
              {activePolicyModal === 'terms' && (
                <>
                  <p>সত্যবার্তা২৪-এ প্রকাশিত কোনো প্রতিবেদন, ছবি বা ভিডিও লিখিত অনুমতি ব্যতীত হুবহু কপি বা অন্য প্ল্যাটফর্মে বাণিজ্যিকভাবে ব্যবহার করা কপিরাইট আইনের লঙ্ঘন।</p>
                </>
              )}
              {activePolicyModal === 'advertise' && (
                <>
                  <p>সত্যবার্তা২৪ বাংলাদেশের শীর্ষ ক্রমবর্ধমান পাঠকদের কাছে আপনার ব্র্যান্ড ও পণ্যের বার্তা পৌঁছে দিতে বিভিন্ন ডিজিটাল বিজ্ঞাপন প্যাকেজ অফার করে।</p>
                  <p>বিজ্ঞাপনের স্থান ও বিশেষ প্যাকেজের জন্য সরাসরি যোগাযোগ করুন: <strong className="text-white">{settings.contactEmail}</strong>{settings.phone && !settings.phone.includes('1712-345678') ? <> অথবা ফোন: <strong className="text-white">{settings.phone}</strong></> : null}।</p>
                </>
              )}
            </div>

            <div className="mt-6 pt-4 border-t border-blue-900 flex justify-end">
              <button
                onClick={() => setActivePolicyModal(null)}
                className="bg-[#E31E24] text-white px-4 py-1.5 rounded text-xs font-semibold cursor-pointer"
              >
                বন্ধ করুন
              </button>
            </div>
          </div>
        </div>
      )}
    </footer>
  );
};
