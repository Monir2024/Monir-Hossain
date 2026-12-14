import {
  Category,
  NewsArticle,
  BreakingNewsItem,
  UserAccount,
  Reporter,
  AdsterraConfig,
  WebsiteSettings,
  AuditLog,
  NewsComment,
  MediaItem,
  PhotocardItem,
  PhotocardSettings,
  CustomPhotocardTemplate,
} from '../types/news';
import {
  INITIAL_CATEGORIES,
  INITIAL_NEWS,
  INITIAL_BREAKING_NEWS,
  INITIAL_REPORTERS,
  INITIAL_USERS,
  INITIAL_ADSTERRA,
  INITIAL_SETTINGS,
  INITIAL_AUDIT_LOGS,
  INITIAL_COMMENTS,
  INITIAL_MEDIA,
  INITIAL_PHOTOCARDS,
  INITIAL_PHOTOCARD_SETTINGS,
} from './seedData';
import {
  hashUserPassword,
  verifyUserPassword,
  evaluatePasswordStrength,
  checkLoginLockout,
  recordFailedLoginAttempt,
  clearFailedLoginAttempts,
  createAdminSession,
  validateAdminSession,
  destroyAdminSession,
} from '../utils/security';
import { FirebaseSync, PENDING_OWNER_PW_SYNC_KEY } from './firebaseSync';
import { clearServerSessionToken } from '../utils/authSession';

const OWNER_EMAIL = 'monir.lakshmipur34@gmail.com';
const OWNER_DEFAULT_HASH = '4c451155b310100ecbae3bbed65fddbd1c4ab655322c387b563fa656612e3d0b';

const sanitizeUserForSession = (user: UserAccount): UserAccount => {
  const { password: _p, passwordHash: _h, ...safeUser } = user;
  return safeUser;
};

const STORAGE_KEYS = {
  NEWS: 'unmochon24_news_v1',
  CATEGORIES: 'unmochon24_categories_v1',
  BREAKING: 'unmochon24_breaking_v1',
  REPORTERS: 'unmochon24_reporters_v1',
  USERS: 'unmochon24_users_v1',
  ADSTERRA: 'unmochon24_adsterra_v1',
  SETTINGS: 'unmochon24_settings_v1',
  AUDIT_LOGS: 'unmochon24_audit_logs_v1',
  COMMENTS: 'unmochon24_comments_v1',
  MEDIA: 'unmochon24_media_v1',
  CURRENT_USER: 'unmochon24_current_user_v1',
  PHOTOCARDS: 'unmochon24_photocards_v1',
  PHOTOCARD_SETTINGS: 'unmochon24_photocard_settings_v1',
  PHOTOCARD_TEMPLATES: 'unmochon24_photocard_templates_v1',
};

const INITIAL_PHOTOCARD_TEMPLATES: CustomPhotocardTemplate[] = [
  {
    id: 'template-ekattor-tv',
    name: 'একাত্তর টিভি স্পেশাল (ডুয়াল কালার ও সেন্ট্রাল ব্যাজ)',
    category: 'টেলিভিশন',
    description: '৭১ টিভির আদলে সেন্ট্রাল চ্যানেল ব্যাজ, সাদা ও হলুদ দুই রঙের হেডলাইন, স্পিকার ডেজিগনেশন ও ওয়ার্ল্ডম্যাপ ব্যাকড্রপ।',
    template: 'ekattor_tv_bold',
    mode: 'normal',
    fontFamily: 'Hind Siliguri',
    headlineFontSize: 52,
    accentColor: '#E31E24',
    bgOverlayDarkness: 0.85,
    showLogo: true,
    logoPosition: 'top-left',
    showCategory: false,
    showDate: true,
    showFooter: true,
    isDefault: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'template-kalbela-tv',
    name: 'কালবেলা ও সময় পোর্ট্রেট (সেন্টার সার্কেল ও কমেন্টে লিংক)',
    category: 'টেলিভিশন',
    description: 'কালবেলা ও সময়ের আদলে টপ-লেফট ভাসমান ডেট পিল, মাঝে গোল সার্কুলার ব্যাজ, গোল্ডেন হেডলাইন ও বিস্তারিত কমেন্টে কলআউট।',
    template: 'kalbela_tv_portrait',
    mode: 'normal',
    fontFamily: 'Noto Serif Bengali',
    headlineFontSize: 50,
    accentColor: '#FFD700',
    bgOverlayDarkness: 0.80,
    showLogo: true,
    logoPosition: 'top-left',
    showCategory: false,
    showDate: true,
    showFooter: true,
    isDefault: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'template-jamuna-tv',
    name: 'যমুনা টিভি ব্রডকাস্ট (হলুদ কিকার ও রেড ব্যান্ড)',
    category: 'টেলিভিশন',
    description: 'যমুনা টিভির আদলে ব্রডকাস্ট ওয়াটারমার্ক, লাল ব্যান্ডের সাথে হলুদ টপিক কিকার ও বোল্ড হেডলাইন।',
    template: 'jamuna_tv_card',
    mode: 'normal',
    fontFamily: 'Hind Siliguri',
    headlineFontSize: 48,
    accentColor: '#E31E24',
    bgOverlayDarkness: 0.75,
    showLogo: true,
    logoPosition: 'top-left',
    showCategory: true,
    showDate: true,
    showFooter: true,
    isDefault: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'template-somoy-tv',
    name: 'সময় টিভি প্রিমিয়াম (রেড-ব্ল্যাক গ্রেডিয়েন্ট ও ভেরিফাইড)',
    category: 'টেলিভিশন',
    description: 'সময় টিভির সিগনেচার রেড-ব্ল্যাক গ্রেডিয়েন্ট, টপ-রাইট ভেরিফাইড ব্র্যান্ডিং ও টু-টোন টেক্সট।',
    template: 'somoy_tv_gradient',
    mode: 'normal',
    fontFamily: 'Noto Serif Bengali',
    headlineFontSize: 50,
    accentColor: '#DC2626',
    bgOverlayDarkness: 0.80,
    showLogo: true,
    logoPosition: 'top-right',
    showCategory: false,
    showDate: true,
    showFooter: true,
    isDefault: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'template-channel24-glass',
    name: 'চ্যানেল ২৪ গ্লাস কার্ড (স্যাফায়ার ব্লু ও রেড অ্যাকসেন্ট)',
    category: 'টেলিভিশন',
    description: 'চ্যানেল ২৪ স্টাইলের মডার্ন ফ্রস্টেড গ্লাস কার্ড, স্যাফায়ার ব্লু টিন্ট ও সিয়ান/হলুদ হাইলাইটার।',
    template: 'channel24_glass_card',
    mode: 'normal',
    fontFamily: 'Hind Siliguri',
    headlineFontSize: 48,
    accentColor: '#0284C7',
    bgOverlayDarkness: 0.70,
    showLogo: true,
    logoPosition: 'top-left',
    showCategory: true,
    showDate: true,
    showFooter: true,
    isDefault: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'template-national-bold',
    name: 'জাতীয় সংবাদ - বোল্ড এডিটোরিয়াল',
    category: 'জাতীয়',
    description: 'জাতীয় গুরুত্বপূর্ণ ও শীর্ষ খবরের জন্য প্রমিত গাঢ় ওভারলে ও লাল অ্যাকসেন্ট লেআউট।',
    template: 'editorial_classic',
    mode: 'normal',
    fontFamily: 'Hind Siliguri',
    headlineFontSize: 48,
    accentColor: '#E31E24',
    bgOverlayDarkness: 0.65,
    showLogo: true,
    logoPosition: 'top-left',
    showCategory: true,
    showDate: true,
    showFooter: true,
    isDefault: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'template-sports-energy',
    name: 'খেলাধুলা - গোল্ডেন এনার্জি',
    category: 'খেলাধুলা',
    description: 'ক্রীড়াঙ্গন, ম্যাচ রিপোর্ট ও ব্রেকিং স্কোরের জন্য ডায়নামিক ব্যানার ও অ্যাম্বার অ্যাকসেন্ট।',
    template: 'breaking_banner',
    mode: 'normal',
    fontFamily: 'Noto Sans Bengali',
    headlineFontSize: 50,
    accentColor: '#F59E0B',
    bgOverlayDarkness: 0.70,
    showLogo: true,
    logoPosition: 'top-left',
    showCategory: true,
    showDate: true,
    showFooter: true,
    isDefault: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'template-politics-classic',
    name: 'রাজনীতি - ব্রডকাস্ট ক্লাসিক',
    category: 'রাজনীতি',
    description: 'রাজনৈতিক বিশ্লেষণ, সংসদ ও সরকারি নীতি বিষয়ক খবরের জন্য গম্ভীর সেরিফ টাইপোগ্রাফি।',
    template: 'editorial_classic',
    mode: 'normal',
    fontFamily: 'Noto Serif Bengali',
    headlineFontSize: 46,
    accentColor: '#DC2626',
    bgOverlayDarkness: 0.75,
    showLogo: true,
    logoPosition: 'top-left',
    showCategory: true,
    showDate: true,
    showFooter: true,
    isDefault: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'template-factcheck-verified',
    name: 'তথ্য যাচাই - সিল স্ট্যাম্প',
    category: 'তথ্য যাচাই',
    description: 'গুজব খণ্ডন, অপতথ্য প্রতিরোধ ও আনুষ্ঠানিক সত্যবার্তা২৪ ফ্যাক্ট চেক ভেরিফিকেশন সিল।',
    template: 'fact_check_standard',
    mode: 'fact_check',
    fontFamily: 'Noto Serif Bengali',
    headlineFontSize: 46,
    accentColor: '#E31E24',
    bgOverlayDarkness: 0.85,
    showLogo: true,
    logoPosition: 'top-left',
    showCategory: true,
    showDate: true,
    showFooter: true,
    isDefault: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'template-international-blue',
    name: 'আন্তর্জাতিক - ক্রিস্টাল স্প্লিট',
    category: 'আন্তর্জাতিক',
    description: 'বিশ্ব সংবাদ, কূটনীতি ও বৈশ্বিক ঘটনার জন্য আধুনিক দ্বৈত প্যানেল ও রয়্যাল ব্লু থিম।',
    template: 'modern_split',
    mode: 'normal',
    fontFamily: 'Hind Siliguri',
    headlineFontSize: 46,
    accentColor: '#2563EB',
    bgOverlayDarkness: 0.60,
    showLogo: true,
    logoPosition: 'top-right',
    showCategory: true,
    showDate: true,
    showFooter: true,
    isDefault: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'template-economy-emerald',
    name: 'অর্থনীতি ও বাণিজ্য - এমারেল্ড প্রফেশনাল',
    category: 'অর্থনীতি ও বাণিজ্য',
    description: 'শেয়ার বাজার, করপোরেট ও অর্থনৈতিক সমীক্ষার জন্য ভারসাম্যপূর্ণ সবুজ রঙের প্রিমিয়াম লেআউট।',
    template: 'editorial_classic',
    mode: 'normal',
    fontFamily: 'Noto Sans Bengali',
    headlineFontSize: 46,
    accentColor: '#059669',
    bgOverlayDarkness: 0.65,
    showLogo: true,
    logoPosition: 'top-left',
    showCategory: true,
    showDate: true,
    showFooter: true,
    isDefault: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'template-entertainment-magenta',
    name: 'বিনোদন ও লাইফস্টাইল - ভাইব্রেন্ট ম্যাজেন্টা',
    category: 'বিনোদন',
    description: 'সিনেমা, তারকা সাক্ষাৎকার ও শিল্প সংস্কৃতির জন্য নজরকাড়া প্রাণবন্ত ভাইব।',
    template: 'editorial_classic',
    mode: 'normal',
    fontFamily: 'Hind Siliguri',
    headlineFontSize: 48,
    accentColor: '#D946EF',
    bgOverlayDarkness: 0.55,
    showLogo: true,
    logoPosition: 'top-left',
    showCategory: true,
    showDate: true,
    showFooter: true,
    isDefault: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'template-technology-cyan',
    name: 'প্রযুক্তি ও গ্যাজেট - সাইবার সায়ান',
    category: 'তথ্যপ্রযুক্তি',
    description: 'স্মার্টফোন, কৃত্রিম বুদ্ধিমত্তা ও বিজ্ঞান গবেষণার জন্য আধুনিক স্প্লিট ও সায়ান অ্যাকসেন্ট।',
    template: 'modern_split',
    mode: 'normal',
    fontFamily: 'Noto Sans Bengali',
    headlineFontSize: 46,
    accentColor: '#06B6D4',
    bgOverlayDarkness: 0.70,
    showLogo: true,
    logoPosition: 'top-right',
    showCategory: true,
    showDate: true,
    showFooter: true,
    isDefault: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'template-print-sutonnymj',
    name: 'মুদ্রণ ও নিউজপ্রিন্ট ঐতিহ্য - সুতন্বী এমজে',
    category: 'জাতীয়',
    description: 'দৈনিক সংবাদপত্রের ঐতিহ্যবাহী ক্লাসিক মুদ্রণ স্টাইল (সুতন্বী এমজে / Bijoy ফন্ট ও ক্লাসিক রেড বার)।',
    template: 'editorial_classic',
    mode: 'normal',
    fontFamily: 'SutonnyMJ',
    headlineFontSize: 50,
    accentColor: '#DC2626',
    bgOverlayDarkness: 0.70,
    showLogo: true,
    logoPosition: 'top-left',
    showCategory: true,
    showDate: true,
    showFooter: true,
    isDefault: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'template-editorial-solaiman',
    name: 'সম্পাদকীয় ও মতামত - সোলায়মানলিপি',
    category: 'রাজনীতি',
    description: 'গবেষণাধর্মী মতামত ও কলামের জন্য সুপরিচিত সোলায়মানলিপি ফন্ট ও রয়্যাল ইন্ডিগো থিম।',
    template: 'editorial_classic',
    mode: 'normal',
    fontFamily: 'SolaimanLipi',
    headlineFontSize: 46,
    accentColor: '#4F46E5',
    bgOverlayDarkness: 0.65,
    showLogo: true,
    logoPosition: 'top-right',
    showCategory: true,
    showDate: true,
    showFooter: true,
    isDefault: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'template-bulletin-kalpurush',
    name: 'লাইভ স্পেশাল বুলেটিন - কালপুরুষ',
    category: 'সারাদেশ',
    description: 'দেশজুড়ে তাৎক্ষণিক সংবাদের স্পষ্ট কালপুরুষ টাইপোগ্রাফি ও ব্রেকিং ব্যানার লেআউট।',
    template: 'breaking_banner',
    mode: 'normal',
    fontFamily: 'Kalpurush',
    headlineFontSize: 48,
    accentColor: '#B91C1C',
    bgOverlayDarkness: 0.75,
    showLogo: true,
    logoPosition: 'top-left',
    showCategory: true,
    showDate: true,
    showFooter: true,
    isDefault: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'template-quote-dbc',
    name: 'ডিবিসি ২৪/৭ নিউজ উক্তি (সার্কুলার স্পিকার ও স্পিচ পয়েন্টার)',
    category: 'বক্তব্য ও উক্তি',
    description: 'ডিবিসি নিউজের আদলে গাঢ় লাল টেক্সচার ব্যাকড্রপ, ডানপাশে বৃত্তাকার স্পিকার পোর্ট্রেট এবং বক্তব্যের দিকে নির্দেশ করা স্পিচ বাবল টেইল।',
    template: 'dbc_quote_circle',
    mode: 'quote',
    fontFamily: 'Hind Siliguri',
    headlineFontSize: 46,
    accentColor: '#E31E24',
    bgOverlayDarkness: 0.90,
    showLogo: true,
    logoPosition: 'top-left',
    showCategory: false,
    showDate: true,
    showFooter: true,
    isDefault: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'template-quote-kalbela',
    name: 'কালবেলা প্রিমিয়াম হোয়াইট (রেড কোটেশন ও কার্ভড ওয়েভ)',
    category: 'বক্তব্য ও উক্তি',
    description: 'কালবেলার সিগনেচার স্টাইল: পরিষ্কার সাদা ব্যাকগ্রাউন্ড, উপরে লাল ডাবল কোটেশন মার্ক, লাল শব্দ হাইলাইট এবং নিচে কার্ভড রিবনের উপর স্পিকার পোর্ট্রেট।',
    template: 'kalbela_white_quote',
    mode: 'quote',
    fontFamily: 'Noto Serif Bengali',
    headlineFontSize: 46,
    accentColor: '#E31E24',
    bgOverlayDarkness: 0,
    showLogo: true,
    logoPosition: 'top-right',
    showCategory: false,
    showDate: true,
    showFooter: true,
    isDefault: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'template-quote-modern-card',
    name: 'মডার্ন ফ্লোটিং কার্ড উক্তি (গোল্ডেন কোটেশন ও ওভারল্যাপ স্পিকার)',
    category: 'বক্তব্য ও উক্তি',
    description: 'আধুনিক সোশ্যাল মিডিয়া স্টাইলের এলিগ্যান্ট ফ্লোটিং রাউন্ডেড গ্রিন কার্ড, গোল্ডেন কোটেশন মার্ক, হলুদ হাইলাইটার ও কোণা জুড়ে ওভারল্যাপিং স্পিকার।',
    template: 'modern_card_speech',
    mode: 'quote',
    fontFamily: 'Noto Sans Bengali',
    headlineFontSize: 48,
    accentColor: '#10B981',
    bgOverlayDarkness: 0.80,
    showLogo: true,
    logoPosition: 'top-left',
    showCategory: false,
    showDate: true,
    showFooter: true,
    isDefault: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'template-quote-spotlight',
    name: 'সত্যবার্তা২৪ সিগনেচার স্পটলাইট (সানসেট হেলো ও ডার্ক ব্যানার)',
    category: 'বক্তব্য ও উক্তি',
    description: 'সত্যবার্তা২৪-এর অফিশিয়াল স্টাইল: নরম সানসেট হেলো গ্লো, নিচের বামে স্পিকারের পদবি বার এবং প্রফেশনাল ডার্ক ফুটার ব্যানার।',
    template: 'quote_spotlight',
    mode: 'quote',
    fontFamily: 'Noto Serif Bengali',
    headlineFontSize: 48,
    accentColor: '#E31E24',
    bgOverlayDarkness: 0,
    showLogo: true,
    logoPosition: 'top-left',
    showCategory: false,
    showDate: true,
    showFooter: true,
    isDefault: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
];

// Safe localStorage helper
const getStored = <T>(key: string, defaultValue: T): T => {
  if (typeof window === 'undefined') return defaultValue;
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch (err) {
    console.error(`Error reading ${key} from storage:`, err);
    return defaultValue;
  }
};

const setStored = <T>(key: string, value: T): void => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error(`Error writing ${key} to storage:`, err);
  }
};

export const StorageService = {
  // --- NEWS ---
  getNews(): NewsArticle[] {
    const stored = getStored<NewsArticle[]>(STORAGE_KEYS.NEWS, INITIAL_NEWS);
    // Merge any seed stories missing from local storage (newly published
    // seed news) so returning visitors see them too, and refresh
    // photocard images when the seed image has changed.
    const storedIds = new Set(stored.map((n) => n.id));
    const additions = INITIAL_NEWS.filter((n) => !storedIds.has(n.id));
    let changed = additions.length > 0;
    const refreshed = stored.map((n) => {
      const seed = INITIAL_NEWS.find((s) => s.id === n.id);
      if (
        seed &&
        seed.featuredImage.startsWith('/photocards/') &&
        n.featuredImage !== seed.featuredImage
      ) {
        changed = true;
        n = { ...n, featuredImage: seed.featuredImage };
      }
      if (seed && n.categoryId !== seed.categoryId) {
        changed = true;
        n = { ...n, categoryId: seed.categoryId };
      }
      if (seed && n.reporterName !== seed.reporterName) {
        changed = true;
        n = { ...n, reporterName: seed.reporterName, reporterDesignation: seed.reporterDesignation };
      }
      return n;
    });
    if (changed) {
      const merged = [...refreshed, ...additions];
      setStored(STORAGE_KEYS.NEWS, merged);
      return merged;
    }
    return stored;
  },

  getPublishedNews(): NewsArticle[] {
    return this.getNews().filter((item) => item.status === 'published');
  },

  getNewsById(id: string): NewsArticle | undefined {
    return this.getNews().find((n) => n.id === id);
  },

  getNewsBySlug(slug: string): NewsArticle | undefined {
    return this.getNews().find((n) => n.slug === slug || n.id === slug);
  },

  saveNews(article: NewsArticle, currentUser?: UserAccount): NewsArticle {
    if (!this.canMutate(currentUser)) {
      console.warn('অননুমোদিত সংবাদ পরিবর্তন প্রচেষ্টা প্রতিহত করা হয়েছে।');
      this.addAuditLog(currentUser?.name || 'Anonymous', 'guest', 'Unauthorized Blocked', `লগইন ব্যতীত সংবাদ সংরক্ষণের চেষ্টা প্রতিহত: "${article.title}"`);
      return article;
    }
    const list = this.getNews();
    const index = list.findIndex((n) => n.id === article.id);
    let updatedList: NewsArticle[];

    if (index >= 0) {
      updatedList = [...list];
      updatedList[index] = { ...article, updatedDate: new Date().toISOString() };
      this.addAuditLog(
        currentUser?.name || 'Admin',
        currentUser?.role || 'admin',
        'Update News',
        `সংবাদ সম্পাদিত: "${article.title}"`
      );
    } else {
      updatedList = [article, ...list];
      this.addAuditLog(
        currentUser?.name || 'Admin',
        currentUser?.role || 'admin',
        'Create News',
        `নতুন সংবাদ তৈরি: "${article.title}"`
      );
    }

    setStored(STORAGE_KEYS.NEWS, updatedList);
    const savedRecord = index >= 0 ? updatedList[index] : article;
    void FirebaseSync.saveNews(savedRecord).catch((err) => console.warn('Cloud news sync warning:', err));
    return article;
  },

  deleteNews(id: string, currentUser?: UserAccount): void {
    if (!this.canMutate(currentUser)) {
      this.addAuditLog(currentUser?.name || 'Anonymous', 'guest', 'Unauthorized Blocked', `লগইন ব্যতীত সংবাদ মুছে ফেলার চেষ্টা প্রতিহত: ID "${id}"`);
      return;
    }
    const list = this.getNews();
    const target = list.find((n) => n.id === id);
    const updated = list.filter((n) => n.id !== id);
    setStored(STORAGE_KEYS.NEWS, updated);
    void FirebaseSync.deleteNews(id).catch((err) => console.warn('Cloud news delete warning:', err));
    
    if (target) {
      this.addAuditLog(
        currentUser?.name || 'Admin',
        currentUser?.role || 'admin',
        'Delete News',
        `সংবাদ মুছে ফেলা হয়েছে: "${target.title}"`
      );
    }
  },

  incrementNewsViews(id: string): void {
    const list = this.getNews();
    const index = list.findIndex((n) => n.id === id);
    if (index >= 0) {
      list[index].viewsCount = (list[index].viewsCount || 0) + 1;
      setStored(STORAGE_KEYS.NEWS, list);
      void FirebaseSync.incrementNewsViews(id);
    }
  },

  // --- CATEGORIES ---
  getCategories(): Category[] {
    const cats = getStored<Category[]>(STORAGE_KEYS.CATEGORIES, INITIAL_CATEGORIES);
    const hasHealth = cats.some((c) => c.slug === 'health' || c.name === 'স্বাস্থ্য');
    if (!hasHealth) {
      const healthCat: Category = {
        id: 'cat-10',
        name: 'স্বাস্থ্য',
        englishName: 'Health',
        slug: 'health',
        order: 9,
        isActive: true,
        showInMenu: true,
        color: '#16A34A',
      };
      const updated = [...cats, healthCat].sort((a, b) => a.order - b.order);
      setStored(STORAGE_KEYS.CATEGORIES, updated);
      return updated;
    }
    const hasLakshmipur = cats.some((c) => c.slug === 'lakshmipur' || c.name === 'লক্ষ্মীপুর');
    if (!hasLakshmipur) {
      const lakshmipurCat: Category = {
        id: 'cat-13',
        name: 'লক্ষ্মীপুর',
        englishName: 'Lakshmipur',
        slug: 'lakshmipur',
        order: 4,
        isActive: true,
        showInMenu: true,
        color: '#0F766E',
      };
      const updated = [...cats, lakshmipurCat].sort((a, b) => a.order - b.order);
      setStored(STORAGE_KEYS.CATEGORIES, updated);
      return updated;
    }
    return cats;
  },

  saveCategory(category: Category, currentUser?: UserAccount): void {
    const list = this.getCategories();
    const index = list.findIndex((c) => c.id === category.id);
    let updated: Category[];
    if (index >= 0) {
      updated = [...list];
      updated[index] = category;
      this.addAuditLog(currentUser?.name || 'Admin', currentUser?.role || 'admin', 'Update Category', `ক্যাটাগরি হালনাগাদ: ${category.name}`);
    } else {
      updated = [...list, category];
      this.addAuditLog(currentUser?.name || 'Admin', currentUser?.role || 'admin', 'Create Category', `নতুন ক্যাটাগরি যুক্ত: ${category.name}`);
    }
    setStored(STORAGE_KEYS.CATEGORIES, updated);
    void FirebaseSync.saveCategory(category).catch((err) => console.warn('Cloud category sync warning:', err));
  },

  deleteCategory(id: string, currentUser?: UserAccount): void {
    const list = this.getCategories();
    const target = list.find((c) => c.id === id);
    const updated = list.filter((c) => c.id !== id);
    setStored(STORAGE_KEYS.CATEGORIES, updated);
    void FirebaseSync.deleteCategory(id).catch((err) => console.warn('Cloud category delete warning:', err));
    if (target) {
      this.addAuditLog(currentUser?.name || 'Admin', currentUser?.role || 'admin', 'Delete Category', `ক্যাটাগরি মুছে ফেলা হয়েছে: ${target.name}`);
    }
  },

  // --- BREAKING NEWS ---
  getBreakingNews(): BreakingNewsItem[] {
    return getStored<BreakingNewsItem[]>(STORAGE_KEYS.BREAKING, INITIAL_BREAKING_NEWS);
  },

  getActiveBreakingNews(): BreakingNewsItem[] {
    return this.getBreakingNews()
      .filter((b) => b.isActive)
      .sort((a, b) => a.priority - b.priority);
  },

  saveBreakingNews(item: BreakingNewsItem, currentUser?: UserAccount): void {
    const list = this.getBreakingNews();
    const index = list.findIndex((b) => b.id === item.id);
    let updated: BreakingNewsItem[];
    if (index >= 0) {
      updated = [...list];
      updated[index] = item;
      this.addAuditLog(currentUser?.name || 'Admin', currentUser?.role || 'admin', 'Update Breaking News', `ব্রেকিং নিউজ আপডেট: "${item.title}"`);
    } else {
      updated = [item, ...list];
      this.addAuditLog(currentUser?.name || 'Admin', currentUser?.role || 'admin', 'Create Breaking News', `নতুন ব্রেকিং নিউজ যোগ: "${item.title}"`);
    }
    setStored(STORAGE_KEYS.BREAKING, updated);
    void FirebaseSync.saveBreakingNews(item).catch((err) => console.warn('Cloud breaking news sync warning:', err));
  },

  deleteBreakingNews(id: string, currentUser?: UserAccount): void {
    const list = this.getBreakingNews();
    const target = list.find((b) => b.id === id);
    setStored(STORAGE_KEYS.BREAKING, list.filter((b) => b.id !== id));
    void FirebaseSync.deleteBreakingNews(id).catch((err) => console.warn('Cloud breaking delete warning:', err));
    if (target) {
      this.addAuditLog(currentUser?.name || 'Admin', currentUser?.role || 'admin', 'Delete Breaking News', `ব্রেকিং নিউজ বাদ: "${target.title}"`);
    }
  },

  // --- REPORTERS ---
  getReporters(): Reporter[] {
    return INITIAL_REPORTERS;
  },

  saveReporter(reporter: Reporter, currentUser?: UserAccount): void {
    const list = this.getReporters();
    const index = list.findIndex((r) => r.id === reporter.id);
    let updated: Reporter[];
    if (index >= 0) {
      updated = [...list];
      updated[index] = reporter;
      this.addAuditLog(currentUser?.name || 'Admin', currentUser?.role || 'admin', 'Update Reporter', `প্রতিবেদক প্রোফাইল আপডেট: ${reporter.name}`);
    } else {
      updated = [...list, reporter];
      this.addAuditLog(currentUser?.name || 'Admin', currentUser?.role || 'admin', 'Create Reporter', `নতুন প্রতিবেদক যুক্ত: ${reporter.name}`);
    }
    setStored(STORAGE_KEYS.REPORTERS, updated);
    void FirebaseSync.saveReporter(reporter).catch((err) => console.warn('Cloud reporter sync warning:', err));
  },

  deleteReporter(id: string, currentUser?: UserAccount): void {
    const list = this.getReporters();
    const target = list.find((r) => r.id === id);
    setStored(STORAGE_KEYS.REPORTERS, list.filter((r) => r.id !== id));
    void FirebaseSync.deleteReporter(id).catch((err) => console.warn('Cloud reporter delete warning:', err));
    if (target) {
      this.addAuditLog(currentUser?.name || 'Admin', currentUser?.role || 'admin', 'Delete Reporter', `প্রতিবেদক অপসারিত: ${target.name}`);
    }
  },

  // --- USERS & AUTH ---
  isSuperAdminUser(user?: UserAccount | null): boolean {
    if (!user) return false;
    return user.role === 'super_admin' || user.email?.toLowerCase() === OWNER_EMAIL;
  },

  getUsers(): UserAccount[] {
    const list = getStored<UserAccount[]>(STORAGE_KEYS.USERS, INITIAL_USERS);
    let changed = false;

    // 1. Migrate any legacy plaintext passwords into salted SHA-256 hashes immediately
    list.forEach((u, idx) => {
      if (u.password) {
        const computedHash = u.passwordHash || hashUserPassword(u.password, u.email);
        const { password: _removed, ...rest } = u;
        list[idx] = { ...rest, passwordHash: computedHash };
        changed = true;
      }
    });

    // 2. Ensure Monir is always present, active, and the master Super Admin
    const monirIndex = list.findIndex(
      (u) => u.email.toLowerCase() === OWNER_EMAIL
    );

    if (monirIndex === -1) {
      list.unshift(INITIAL_USERS[0]);
      changed = true;
    } else {
      if (
        list[monirIndex].role !== 'super_admin' ||
        !list[monirIndex].passwordHash ||
        !list[monirIndex].phone ||
        list[monirIndex].status !== 'active' ||
        list[monirIndex].twoFactorEnabled !== true
      ) {
        list[monirIndex] = {
          ...list[monirIndex],
          role: 'super_admin',
          name: 'মনির হোসেন (Super Admin & Owner)',
          passwordHash: list[monirIndex].passwordHash || OWNER_DEFAULT_HASH,
          twoFactorEnabled: true,
          phone: list[monirIndex].phone || '01712345678',
          status: 'active',
        };
        changed = true;
      }
    }

    if (changed) {
      setStored(STORAGE_KEYS.USERS, list);
    }
    return list;
  },

  getCurrentUser(): UserAccount {
    if (!this.isAuthenticated()) {
      return {
        id: 'visitor',
        name: 'সাধারণ পাঠক (Visitor)',
        email: 'visitor@local.portal',
        role: 'author',
        avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&h=100&fit=crop',
        status: 'active',
        createdAt: '2026-01-01T00:00:00.000Z',
        lastLogin: '2026-01-01T00:00:00.000Z',
      };
    }
    const current = getStored<UserAccount | null>(STORAGE_KEYS.CURRENT_USER, null);
    if (current && current.id !== 'visitor') {
      return sanitizeUserForSession(current);
    }
    const users = this.getUsers();
    const fallback = users.find((u) => u.email.toLowerCase() === OWNER_EMAIL) || users[0];
    return sanitizeUserForSession(fallback);
  },

  canMutate(user?: UserAccount): boolean {
    if (!this.isAuthenticated()) return false;
    const activeUser = user || this.getCurrentUser();
    if (!activeUser || activeUser.id === 'visitor' || activeUser.status === 'suspended') return false;
    return activeUser.role === 'super_admin' || activeUser.role === 'admin' || activeUser.role === 'editor';
  },

  setCurrentUser(user: UserAccount): void {
    const safeUser = sanitizeUserForSession(user);
    setStored(STORAGE_KEYS.CURRENT_USER, safeUser);
    this.addAuditLog(safeUser.name, safeUser.role, 'User Switch/Login', `${safeUser.name} হিসেবে সেশন চালু করা হয়েছে।`);
  },

  isTwoFactorRequired(user?: UserAccount | null): boolean {
    if (!user) return false;
    if (
      user.role === 'super_admin' ||
      user.role === 'admin' ||
      user.email?.toLowerCase() === OWNER_EMAIL
    ) {
      return true;
    }
    return user.twoFactorEnabled === true;
  },

  verifyCredentialsForLogin(
    identifier: string,
    password: string
  ): {
    success: boolean;
    requires2FA?: boolean;
    pendingUser?: UserAccount;
    user?: UserAccount;
    error?: string;
    lockedSeconds?: number;
  } {
    const lockout = checkLoginLockout();
    if (lockout.locked) {
      const mins = Math.floor(lockout.remainingSeconds / 60);
      const secs = lockout.remainingSeconds % 60;
      return {
        success: false,
        lockedSeconds: lockout.remainingSeconds,
        error: `নিরাপত্তার স্বার্থে একাধিক ভুল চেষ্টার কারণে লগইন ${mins}:${secs.toString().padStart(2, '0')} মিনিটের জন্য লক রয়েছে।`,
      };
    }

    const cleanId = (identifier || '').trim().toLowerCase();
    const cleanPass = (password || '').trim();

    if (!cleanId || !cleanPass) {
      return {
        success: false,
        error: 'অনুগ্রহ করে আপনার স্টাফ আইডি, মোবাইল নম্বর অথবা ইমেইল এবং পাসওয়ার্ড উভয়ই প্রদান করুন।',
      };
    }

    const users = this.getUsers();
    const extractDigits = (val: string) => val.replace(/\D/g, '');
    const idDigits = extractDigits(cleanId);

    const foundUser = users.find((u) => {
      if (u.email && u.email.toLowerCase() === cleanId) return true;
      if (u.id && u.id.toLowerCase() === cleanId) return true;
      if (u.email && u.email.split('@')[0]?.toLowerCase() === cleanId) return true;
      if (u.name && u.name.toLowerCase() === cleanId) return true;
      if (u.phone && idDigits.length >= 8) {
        const userPhoneDigits = extractDigits(u.phone);
        if (
          userPhoneDigits === idDigits ||
          userPhoneDigits.endsWith(idDigits) ||
          idDigits.endsWith(userPhoneDigits)
        ) {
          return true;
        }
      }
      return false;
    });

    if (!foundUser) {
      const attemptRes = recordFailedLoginAttempt();
      this.addAuditLog('Security Guard', 'guest', 'Failed Login Attempt', `অপরিচিত আইডি দিয়ে লগইনের চেষ্টা: ${cleanId.slice(0, 40)}`);
      if (attemptRes.locked) {
        return {
          success: false,
          lockedSeconds: attemptRes.remainingSeconds,
          error: 'পরপর ৫ বার ভুল তথ্যের কারণে নিরাপত্তার স্বার্থে ৩ মিনিটের জন্য লগইন লক করা হয়েছে।',
        };
      }
      return {
        success: false,
        error: `প্রদত্ত আইডি বা ইমেইলে কোনো সক্রিয় অ্যাকাউন্ট পাওয়া যায়নি। (বাকি চেষ্টা: ${attemptRes.attemptsLeft} বার)`,
      };
    }

    if (foundUser.status === 'suspended') {
      return {
        success: false,
        error: 'আপনার অ্যাকাউন্টটি বর্তমানে স্থগিত (Suspended) রয়েছে। প্রধান সুপার অ্যাডমিন (মনির হোসেন)-এর সাথে যোগাযোগ করুন।',
      };
    }

    // Strict Salted SHA-256 Password Verification
    const isPasswordValid = verifyUserPassword(
      cleanPass,
      foundUser.email,
      foundUser.passwordHash,
      foundUser.password
    );

    if (!isPasswordValid) {
      const attemptRes = recordFailedLoginAttempt();
      this.addAuditLog(
        foundUser.name,
        foundUser.role,
        'Wrong Password Blocked',
        `${foundUser.email} অ্যাকাউন্টে ভুল পাসওয়ার্ড দিয়ে প্রবেশের চেষ্টা প্রতিহত হয়েছে।`
      );
      if (attemptRes.locked) {
        return {
          success: false,
          lockedSeconds: attemptRes.remainingSeconds,
          error: 'পরপর ৫ বার ভুল পাসওয়ার্ড দেওয়ার কারণে নিরাপত্তার স্বার্থে ৩ মিনিটের জন্য লগইন লক করা হয়েছে।',
        };
      }
      return {
        success: false,
        error: `ভুল পাসওয়ার্ড! সঠিক পাসওয়ার্ড দিন। (আর ${attemptRes.attemptsLeft} বার ভুল করলে অ্যাকাউন্ট ৩ মিনিট লক হবে)`,
      };
    }

    clearFailedLoginAttempts();

    // Ensure password hash exists without leaking plaintext
    const updatedHash = foundUser.passwordHash || hashUserPassword(cleanPass, foundUser.email);
    const { password: _removed, ...restUser } = foundUser;
    const normalizedUser: UserAccount = {
      ...restUser,
      passwordHash: updatedHash,
    };

    // If 2FA is required, halt before issuing any session!
    if (this.isTwoFactorRequired(normalizedUser)) {
      const updatedList = users.map((u) => (u.id === normalizedUser.id ? normalizedUser : u));
      setStored(STORAGE_KEYS.USERS, updatedList);
      this.addAuditLog(
        normalizedUser.name,
        normalizedUser.role,
        '2FA Challenge Initiated',
        `${normalizedUser.name} (${normalizedUser.email}) পাসওয়ার্ড যাচাই সম্পন্ন করেছেন; ইমেইল ২FA কোড যাচাইয়ের অপেক্ষায়।`
      );
      return {
        success: true,
        requires2FA: true,
        pendingUser: sanitizeUserForSession(normalizedUser),
      };
    }

    // Standard non-2FA staff login
    const updatedUserRecord: UserAccount = {
      ...normalizedUser,
      lastLogin: new Date().toISOString(),
    };
    const updatedList = users.map((u) => (u.id === updatedUserRecord.id ? updatedUserRecord : u));
    setStored(STORAGE_KEYS.USERS, updatedList);

    const safeSessionUser = sanitizeUserForSession(updatedUserRecord);
    createAdminSession(safeSessionUser.id, safeSessionUser.role);
    setStored('unmochon24_is_authenticated_v1', true);
    setStored(STORAGE_KEYS.CURRENT_USER, safeSessionUser);

    const roleNameMap: Record<string, string> = {
      super_admin: 'সুপার অ্যাডমিন',
      admin: 'অ্যাডমিন',
      editor: 'সম্পাদক',
      reporter: 'প্রতিবেদক',
      author: 'কলামিস্ট',
    };
    const bnRole = roleNameMap[safeSessionUser.role] || safeSessionUser.role;

    this.addAuditLog(
      safeSessionUser.name,
      safeSessionUser.role,
      'Staff Login Success',
      `${safeSessionUser.name} (${bnRole}) পাসওয়ার্ড যাচাইয়ের মাধ্যমে নিরাপদে লগইন করেছেন।`
    );
    return { success: true, requires2FA: false, user: safeSessionUser };
  },

  completeTwoFactorLogin(
    userId: string,
    verifiedToken: string
  ): { success: boolean; user?: UserAccount; error?: string } {
    if (!verifiedToken || typeof verifiedToken !== 'string' || verifiedToken.trim().length < 16) {
      return { success: false, error: 'অবৈধ ২FA ভেরিফিকেশন টোকেন।' };
    }

    const users = this.getUsers();
    const target = users.find((u) => u.id === userId);
    if (!target) {
      return { success: false, error: 'ব্যবহারকারীর অ্যাকাউন্ট খুঁজে পাওয়া যায়নি।' };
    }
    if (target.status === 'suspended') {
      return { success: false, error: 'আপনার অ্যাকাউন্টটি বর্তমানে স্থগিত (Suspended) রয়েছে।' };
    }

    clearFailedLoginAttempts();
    const { password: _removed, ...restUser } = target;
    const updatedUserRecord: UserAccount = {
      ...restUser,
      lastLogin: new Date().toISOString(),
    };
    const updatedList = users.map((u) => (u.id === updatedUserRecord.id ? updatedUserRecord : u));
    setStored(STORAGE_KEYS.USERS, updatedList);

    const safeSessionUser = sanitizeUserForSession(updatedUserRecord);
    createAdminSession(safeSessionUser.id, safeSessionUser.role);
    setStored('unmochon24_is_authenticated_v1', true);
    setStored(STORAGE_KEYS.CURRENT_USER, safeSessionUser);

    const roleNameMap: Record<string, string> = {
      super_admin: 'সুপার অ্যাডমিন',
      admin: 'অ্যাডমিন',
      editor: 'সম্পাদক',
      reporter: 'প্রতিবেদক',
      author: 'কলামিস্ট',
    };
    const bnRole = roleNameMap[safeSessionUser.role] || safeSessionUser.role;

    this.addAuditLog(
      safeSessionUser.name,
      safeSessionUser.role,
      '2FA Login Verified',
      `${safeSessionUser.name} (${bnRole}) নিবন্ধিত ইমেইল ২FA কোড যাচাইয়ের মাধ্যমে নিরাপদে লগইন করেছেন।`
    );
    return { success: true, user: safeSessionUser };
  },

  login(identifier: string, password: string): { success: boolean; user?: UserAccount; error?: string; lockedSeconds?: number } {
    const res = this.verifyCredentialsForLogin(identifier, password);
    if (!res.success) {
      return { success: false, error: res.error, lockedSeconds: res.lockedSeconds };
    }
    if (res.requires2FA) {
      return { success: false, error: 'অ্যাডমিনিস্ট্রেটিভ লগইনের জন্য ইমেইল ২FA যাচাইকরণ আবশ্যক।' };
    }
    return { success: true, user: res.user };
  },

  findAccountForPasswordReset(
    identifierOrEmail: string
  ): { success: boolean; user?: UserAccount; error?: string } {
    const cleanId = (identifierOrEmail || '').trim().toLowerCase();
    if (!cleanId) {
      return { success: false, error: 'অনুগ্রহ করে আপনার নিবন্ধিত ইমেইল বা স্টাফ আইডি দিন।' };
    }

    const users = this.getUsers();
    const extractDigits = (val: string) => val.replace(/\D/g, '');
    const idDigits = extractDigits(cleanId);

    const foundUser = users.find((u) => {
      if (u.email && u.email.toLowerCase() === cleanId) return true;
      if (u.id && u.id.toLowerCase() === cleanId) return true;
      if (u.email && u.email.split('@')[0]?.toLowerCase() === cleanId) return true;
      if (u.phone && idDigits.length >= 8) {
        const userPhoneDigits = extractDigits(u.phone);
        if (
          userPhoneDigits === idDigits ||
          userPhoneDigits.endsWith(idDigits) ||
          idDigits.endsWith(userPhoneDigits)
        ) {
          return true;
        }
      }
      return false;
    });

    if (!foundUser) {
      this.addAuditLog(
        'Security Guard',
        'guest',
        'Password Reset Unknown ID',
        `অপরিচিত আইডি/ইমেইলে পাসওয়ার্ড রিসেটের চেষ্টা: ${cleanId.slice(0, 40)}`
      );
      return {
        success: false,
        error: 'এই ইমেইল বা আইডিতে কোনো নিবন্ধিত অ্যাকাউন্ট পাওয়া যায়নি।',
      };
    }

    if (foundUser.status === 'suspended') {
      return {
        success: false,
        error: 'আপনার অ্যাকাউন্টটি বর্তমানে স্থগিত (Suspended) রয়েছে। সুপার অ্যাডমিনের সাথে যোগাযোগ করুন।',
      };
    }

    if (!foundUser.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(foundUser.email.trim())) {
      return {
        success: false,
        error: 'এই অ্যাকাউন্টের সাথে কোনো বৈধ নিবন্ধিত ইমেইল যুক্ত নেই।',
      };
    }

    this.addAuditLog(
      foundUser.name,
      foundUser.role,
      'Password Reset Requested',
      `${foundUser.name} (${foundUser.email}) পাসওয়ার্ড রিসেট লিংকের জন্য অনুরোধ করেছেন।`
    );

    return {
      success: true,
      user: sanitizeUserForSession(foundUser),
    };
  },

  resetPasswordWithVerifiedToken(
    email: string,
    newPassword: string,
    verifiedResetProof: string
  ): { success: boolean; error?: string } {
    if (!verifiedResetProof || typeof verifiedResetProof !== 'string' || verifiedResetProof.trim().length < 16) {
      return { success: false, error: 'পাসওয়ার্ড রিসেট ভেরিফিকেশন প্রমাণ বৈধ নয়।' };
    }

    const strength = evaluatePasswordStrength(newPassword);
    if (!strength.valid) {
      return { success: false, error: strength.error || 'পাসওয়ার্ডটি কমপক্ষে ৬ অক্ষরের হতে হবে।' };
    }

    const cleanEmail = (email || '').trim().toLowerCase();
    const users = this.getUsers();
    const targetIdx = users.findIndex((u) => u.email.toLowerCase() === cleanEmail);
    if (targetIdx === -1) {
      return { success: false, error: 'অ্যাকাউন্ট খুঁজে পাওয়া যায়নি।' };
    }

    const target = users[targetIdx];
    if (target.status === 'suspended') {
      return { success: false, error: 'স্থগিত অ্যাকাউন্টের পাসওয়ার্ড রিসেট করা যাবে না।' };
    }

    const { password: _removed, ...restTarget } = target;
    const updatedUser: UserAccount = {
      ...restTarget,
      passwordHash: hashUserPassword(newPassword.trim(), target.email),
    };

    const nextUsers = [...users];
    nextUsers[targetIdx] = updatedUser;
    setStored(STORAGE_KEYS.USERS, nextUsers);
    clearFailedLoginAttempts();
    if (typeof window !== 'undefined' && updatedUser.email.toLowerCase() === OWNER_EMAIL && updatedUser.passwordHash) {
      localStorage.setItem(
        PENDING_OWNER_PW_SYNC_KEY,
        JSON.stringify({
          email: OWNER_EMAIL,
          passwordHash: updatedUser.passwordHash,
          updatedAt: Date.now(),
        })
      );
    }
    void FirebaseSync.saveStaffUser(updatedUser)
      .then((saved) => {
        if (saved && typeof window !== 'undefined' && updatedUser.email.toLowerCase() === OWNER_EMAIL) {
          localStorage.removeItem(PENDING_OWNER_PW_SYNC_KEY);
        }
      })
      .catch((err) => console.warn('Cloud password reset sync deferred:', err));

    this.addAuditLog(
      updatedUser.name,
      updatedUser.role,
      'Password Reset Completed',
      `${updatedUser.name} (${updatedUser.email}) ইমেইল রিসেট লিংকের মাধ্যমে সফলভাবে নতুন পাসওয়ার্ড সেট করেছেন।`
    );

    return { success: true };
  },

  loginWithGoogleFirebase(
    verifiedEmail: string,
    displayName?: string | null,
    photoURL?: string | null
  ): { success: boolean; user?: UserAccount; error?: string } {
    const cleanEmail = (verifiedEmail || '').trim().toLowerCase();
    if (!cleanEmail) {
      return { success: false, error: 'Google অ্যাকাউন্টের ইমেইল পাওয়া যায়নি।' };
    }

    const users = this.getUsers();
    const foundUser = users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (!foundUser) {
      this.addAuditLog(
        displayName || cleanEmail,
        'guest',
        'Unauthorized Google Sign-In',
        `অননুমোদিত Google ইমেইল দিয়ে লগইন প্রচেষ্টা প্রতিহত: ${cleanEmail}`
      );
      return {
        success: false,
        error: `এই Google ইমেইলটি (${cleanEmail}) অনুমোদিত স্টাফ তালিকায় নিবন্ধিত নয়।`,
      };
    }

    if (foundUser.status === 'suspended') {
      return {
        success: false,
        error: 'আপনার অ্যাকাউন্টটি বর্তমানে স্থগিত (Suspended) রয়েছে।',
      };
    }

    clearFailedLoginAttempts();
    const { password: _removed, ...restUser } = foundUser;
    const updatedUserRecord: UserAccount = {
      ...restUser,
      avatar: foundUser.avatar || photoURL || '',
      lastLogin: new Date().toISOString(),
    };

    const updatedList = users.map((u) => (u.id === updatedUserRecord.id ? updatedUserRecord : u));
    setStored(STORAGE_KEYS.USERS, updatedList);

    const safeSessionUser = sanitizeUserForSession(updatedUserRecord);
    createAdminSession(safeSessionUser.id, safeSessionUser.role);
    setStored('unmochon24_is_authenticated_v1', true);
    setStored(STORAGE_KEYS.CURRENT_USER, safeSessionUser);

    this.addAuditLog(
      safeSessionUser.name,
      safeSessionUser.role,
      'Google Cloud Login Success',
      `${safeSessionUser.name} ভেরিফাইড Google অ্যাকাউন্টের মাধ্যমে ক্লাউড ডেটাবেজসহ লগইন করেছেন।`
    );

    return { success: true, user: safeSessionUser };
  },

  logout(reason?: string): void {
    destroyAdminSession();
    clearServerSessionToken();
    void FirebaseSync.signOutCloud();
    if (typeof window !== 'undefined') {
      localStorage.removeItem('unmochon24_is_authenticated_v1');
      localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    }
    this.addAuditLog('System', 'guest', 'User Logout', reason || 'ব্যবহারকারী অ্যাডমিন প্যানেল থেকে সফলভাবে লগআউট করেছেন।');
  },

  isAuthenticated(): boolean {
    if (typeof window === 'undefined') return false;
    if (localStorage.getItem('unmochon24_is_authenticated_v1') !== 'true') return false;
    const current = getStored<UserAccount | null>(STORAGE_KEYS.CURRENT_USER, null);
    const sessionCheck = validateAdminSession(current?.id);
    if (!sessionCheck.valid) {
      destroyAdminSession();
      localStorage.removeItem('unmochon24_is_authenticated_v1');
      localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
      return false;
    }
    return true;
  },

  updateOwnProfile(
    userId: string,
    currentPassword: string,
    newPhone: string,
    newPassword?: string
  ): { success: boolean; user?: UserAccount; error?: string } {
    if (!this.isAuthenticated()) {
      return { success: false, error: 'আপনার সেশন মেয়াদোত্তীর্ণ হয়েছে। অনুগ্রহ করে পুনরায় লগইন করুন।' };
    }
    const activeUser = this.getCurrentUser();
    if (activeUser.id !== userId) {
      this.addAuditLog(activeUser.name, activeUser.role, 'Unauthorized Profile Change', `অন্যের প্রোফাইল পরিবর্তনের চেষ্টা প্রতিহত: ${userId}`);
      return { success: false, error: 'আপনি শুধুমাত্র নিজের প্রোফাইল ও পাসওয়ার্ড পরিবর্তন করতে পারবেন।' };
    }

    const users = this.getUsers();
    const targetIdx = users.findIndex((u) => u.id === userId);
    if (targetIdx === -1) {
      return { success: false, error: 'ব্যবহারকারীর অ্যাকাউন্ট খুঁজে পাওয়া যায়নি।' };
    }
    const target = users[targetIdx];

    // Verify current password before making sensitive changes
    if (!verifyUserPassword(currentPassword, target.email, target.passwordHash, target.password)) {
      this.addAuditLog(activeUser.name, activeUser.role, 'Profile Verification Failed', 'প্রোফাইল আপডেটের সময় ভুল বর্তমান পাসওয়ার্ড প্রদান।');
      return { success: false, error: 'বর্তমান পাসওয়ার্ডটি সঠিক নয়।' };
    }

    let finalHash = target.passwordHash;
    if (newPassword && newPassword.trim()) {
      const strength = evaluatePasswordStrength(newPassword);
      if (!strength.valid) {
        return { success: false, error: strength.error };
      }
      finalHash = hashUserPassword(newPassword.trim(), target.email);
    }

    const { password: _removed, ...restTarget } = target;
    const updatedUser: UserAccount = {
      ...restTarget,
      phone: newPhone.trim(),
      passwordHash: finalHash,
    };

    const nextUsers = [...users];
    nextUsers[targetIdx] = updatedUser;
    setStored(STORAGE_KEYS.USERS, nextUsers);
    if (
      typeof window !== 'undefined' &&
      updatedUser.email.toLowerCase() === OWNER_EMAIL &&
      newPassword &&
      newPassword.trim() &&
      updatedUser.passwordHash
    ) {
      localStorage.setItem(
        PENDING_OWNER_PW_SYNC_KEY,
        JSON.stringify({
          email: OWNER_EMAIL,
          passwordHash: updatedUser.passwordHash,
          updatedAt: Date.now(),
        })
      );
    }
    void FirebaseSync.saveStaffUser(updatedUser)
      .then((saved) => {
        if (saved && typeof window !== 'undefined' && updatedUser.email.toLowerCase() === OWNER_EMAIL) {
          localStorage.removeItem(PENDING_OWNER_PW_SYNC_KEY);
        }
      })
      .catch((err) => console.warn('Cloud profile update sync deferred:', err));

    const safeSession = sanitizeUserForSession(updatedUser);
    setStored(STORAGE_KEYS.CURRENT_USER, safeSession);

    this.addAuditLog(
      safeSession.name,
      safeSession.role,
      'Self Profile Updated',
      `${safeSession.name} নিজের মোবাইল নম্বর ও পাসওয়ার্ড নিরাপদে হালনাগাদ করেছেন।`
    );

    return { success: true, user: safeSession };
  },

  saveUser(user: UserAccount, currentUser?: UserAccount): void {
    const activeUser = currentUser || this.getCurrentUser();
    if (!this.isAuthenticated() || !this.isSuperAdminUser(activeUser)) {
      this.addAuditLog(activeUser?.name || 'Anonymous', activeUser?.role || 'guest', 'Unauthorized Blocked', `সুপার অ্যাডমিন ব্যতীত ব্যবহারকারী ব্যবস্থাপনার চেষ্টা প্রতিহত: ${user.name}`);
      return;
    }

    const list = this.getUsers();
    const index = list.findIndex((u) => u.id === user.id);

    // Hash plaintext password if supplied, never persist raw password or hardcoded fallback
    const existingHash = index >= 0 ? list[index].passwordHash : undefined;
    const finalHash = user.password?.trim()
      ? hashUserPassword(user.password.trim(), user.email)
      : user.passwordHash || existingHash;

    if (!finalHash) {
      this.addAuditLog(activeUser.name, activeUser.role, 'Invalid User Save Blocked', `পাসওয়ার্ড ছাড়া ইউজার সংরক্ষণ বাতিল: ${user.email}`);
      return;
    }

    const { password: _removed, ...restUser } = user;
    const sanitizedRecord: UserAccount = {
      ...restUser,
      passwordHash: finalHash,
      twoFactorEnabled:
        restUser.role === 'super_admin' ||
        restUser.role === 'admin' ||
        restUser.email.toLowerCase() === OWNER_EMAIL
          ? true
          : Boolean(restUser.twoFactorEnabled),
    };

    let updated: UserAccount[];
    if (index >= 0) {
      // Protect Owner's role/status from accidental downgrade
      if (list[index].email.toLowerCase() === OWNER_EMAIL) {
        sanitizedRecord.role = 'super_admin';
        sanitizedRecord.status = 'active';
        sanitizedRecord.twoFactorEnabled = true;
      }
      updated = [...list];
      updated[index] = sanitizedRecord;
      this.addAuditLog(activeUser.name, activeUser.role, 'Update User', `ইউজার আপডেট: ${sanitizedRecord.name} (${sanitizedRecord.role})`);
    } else {
      updated = [...list, sanitizedRecord];
      this.addAuditLog(activeUser.name, activeUser.role, 'Create User', `নতুন ইউজার সৃষ্টি: ${sanitizedRecord.name} (${sanitizedRecord.role})`);
    }
    setStored(STORAGE_KEYS.USERS, updated);
    void FirebaseSync.saveStaffUser(sanitizedRecord).catch((err) => console.warn('Cloud user sync warning:', err));
  },

  deleteUser(id: string, currentUser?: UserAccount): void {
    const activeUser = currentUser || this.getCurrentUser();
    if (!this.isAuthenticated() || !this.isSuperAdminUser(activeUser)) {
      this.addAuditLog(activeUser?.name || 'Anonymous', activeUser?.role || 'guest', 'Unauthorized Blocked', `সুপার অ্যাডমিন ব্যতীত ব্যবহারকারী অপসারণের চেষ্টা প্রতিহত: ID ${id}`);
      return;
    }
    const list = this.getUsers();
    const target = list.find((u) => u.id === id);
    if (target?.email.toLowerCase() === OWNER_EMAIL) {
      alert('সুপার অ্যাডমিন ও সাইট ওনারের অ্যাকাউন্ট মুছে ফেলা অসম্ভব!');
      return;
    }
    setStored(STORAGE_KEYS.USERS, list.filter((u) => u.id !== id));
    void FirebaseSync.deleteStaffUser(id).catch((err) => console.warn('Cloud user delete warning:', err));
    if (target) {
      this.addAuditLog(activeUser.name, activeUser.role, 'Delete User', `ইউজার অপসারিত: ${target.name}`);
    }
  },

  // --- ADSTERRA ADS ---
  getAdsterraConfig(): AdsterraConfig {
    const config = getStored<AdsterraConfig>(STORAGE_KEYS.ADSTERRA, INITIAL_ADSTERRA);
    const requiredLocations = ['leaderboard', 'homepage_board', 'ad_board', 'footer_banner'];
    const hasRequired = requiredLocations.every((loc) => config.banners.some((b) => b.location === loc));
    if (!hasRequired) {
      setStored(STORAGE_KEYS.ADSTERRA, INITIAL_ADSTERRA);
      return INITIAL_ADSTERRA;
    }
    // Non-destructive seed migration for old default banner links/alt text
    let migrated = false;
    const upgradedBanners = config.banners.map((b) => {
      let next = b;
      if (next.targetUrl === 'https://unmochon24.com') {
        next = { ...next, targetUrl: '' };
        migrated = true;
      }
      if (next.altText && next.altText.includes('উন্মোচন২৪')) {
        next = { ...next, altText: next.altText.replace(/উন্মোচন২৪/g, 'সত্যবার্তা২৪') };
        migrated = true;
      }
      return next;
    });
    if (migrated) {
      const nextConfig = { ...config, banners: upgradedBanners };
      setStored(STORAGE_KEYS.ADSTERRA, nextConfig);
      return nextConfig;
    }
    return config;
  },

  saveAdsterraConfig(config: AdsterraConfig, currentUser?: UserAccount): boolean {
    const activeUser = currentUser || this.getCurrentUser();
    if (!this.isAuthenticated() || !this.isSuperAdminUser(activeUser)) {
      this.addAuditLog(activeUser?.name || 'Anonymous', activeUser?.role || 'guest', 'Unauthorized Adsterra Edit', 'সুপার অ্যাডমিন ব্যতীত অ্যাডস্টেরা পরিবর্তনের চেষ্টা প্রতিহত।');
      alert('বিজ্ঞাপনের স্ক্রিপ্ট বা সেটিংস শুধুমাত্র লগইনকৃত Super Admin পরিবর্তন করতে পারেন।');
      return false;
    }
    setStored(STORAGE_KEYS.ADSTERRA, config);
    void FirebaseSync.saveAdsterraConfig(config).catch((err) => console.warn('Cloud ads sync warning:', err));
    this.addAuditLog(
      activeUser.name,
      activeUser.role,
      'Adsterra Settings Updated',
      'অ্যাডস্টেরা বিজ্ঞাপন সেটিংস ও ব্যানার কোড সফলভাবে হালনাগাদ করা হয়েছে।'
    );
    return true;
  },

  // --- WEBSITE SETTINGS ---
  getWebsiteSettings(): WebsiteSettings {
    const stored = getStored<WebsiteSettings>(STORAGE_KEYS.SETTINGS, INITIAL_SETTINGS);
    let changed = false;
    const next: WebsiteSettings = { ...stored };

    if (!next.siteName || next.siteName === 'উন্মোচন২৪') {
      next.siteName = INITIAL_SETTINGS.siteName;
      changed = true;
    }
    if (!next.englishName || next.englishName.toUpperCase() === 'UNMOCHON24') {
      next.englishName = INITIAL_SETTINGS.englishName;
      changed = true;
    }
    if (!next.tagline || next.tagline === 'আড়ালের সত্য, সবার সামনে।') {
      next.tagline = INITIAL_SETTINGS.tagline;
      changed = true;
    }
    if (next.publisherName === 'উন্মোচন২৪ মিডিয়া পাবলিকেশনস লিমিটেড') {
      next.publisherName = INITIAL_SETTINGS.publisherName;
      changed = true;
    }
    if (next.facebookUrl === 'https://facebook.com/unmochon24' || !next.facebookUrl) {
      next.facebookUrl = 'https://www.facebook.com/profile.php?id=61597356353700';
      changed = true;
    }
    if (next.youtubeUrl === 'https://youtube.com/@unmochon24') {
      next.youtubeUrl = '';
      changed = true;
    }
    if (next.instagramUrl === 'https://instagram.com/unmochon24') {
      next.instagramUrl = '';
      changed = true;
    }
    if (next.xUrl === 'https://x.com/unmochon24') {
      next.xUrl = '';
      changed = true;
    }
    if (next.googleAnalyticsId === 'G-UNMOCHON24') {
      next.googleAnalyticsId = '';
      changed = true;
    }
    if (next.googleSearchConsoleTag === 'google-site-verification=unmochon24_secure_token') {
      next.googleSearchConsoleTag = '';
      changed = true;
    }
    if (next.headerNotice && next.headerNotice.includes('উন্মোচন২৪ এর নতুন মোবাইল অ্যাপ শীঘ্রই')) {
      next.headerNotice = INITIAL_SETTINGS.headerNotice;
      changed = true;
    }
    if (next.footerNotice && next.footerNotice.includes('উন্মোচন২৪ এ প্রকাশিত সকল সংবাদ')) {
      next.footerNotice = INITIAL_SETTINGS.footerNotice;
      changed = true;
    }

    if (changed) {
      setStored(STORAGE_KEYS.SETTINGS, next);
    }
    return next;
  },

  saveWebsiteSettings(settings: WebsiteSettings, currentUser?: UserAccount): void {
    const activeUser = currentUser || this.getCurrentUser();
    if (!this.isAuthenticated() || !this.isSuperAdminUser(activeUser)) {
      this.addAuditLog(activeUser?.name || 'Anonymous', activeUser?.role || 'guest', 'Unauthorized Blocked', 'সুপার অ্যাডমিন ব্যতীত ওয়েবসাইট সেটিংস পরিবর্তনের চেষ্টা প্রতিহত।');
      return;
    }
    setStored(STORAGE_KEYS.SETTINGS, settings);
    void FirebaseSync.saveWebsiteSettings(settings).catch((err) => console.warn('Cloud settings sync warning:', err));
    this.addAuditLog(
      activeUser.name,
      activeUser.role,
      'Website Settings Updated',
      'ওয়েবসাইটের ব্র্যান্ডিং, লোগো ও সার্বিক সেটিংস হালনাগাদ করা হয়েছে।'
    );
  },

  // --- AUDIT LOGS ---
  getAuditLogs(): AuditLog[] {
    return getStored<AuditLog[]>(STORAGE_KEYS.AUDIT_LOGS, INITIAL_AUDIT_LOGS);
  },

  addAuditLog(userName: string, userRole: string, action: string, details: string): void {
    // Strict security sanitization: Never log passwords, API keys, or secret tokens
    const sanitizedDetails = details
      .replace(/password[:=]\s*["']?[^"'\s,]+["']?/gi, 'password=***')
      .replace(/pass[:=]\s*["']?[^"'\s,]+["']?/gi, 'pass=***')
      .replace(/secret[:=]\s*["']?[^"'\s,]+["']?/gi, 'secret=***')
      .replace(/api[_-]?key[:=]\s*["']?[^"'\s,]+["']?/gi, 'apiKey=***')
      .replace(/bearer\s+[a-zA-Z0-9_\-\.]+/gi, 'Bearer ***');

    const logs = this.getAuditLogs();
    const newLog: AuditLog = {
      id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: new Date().toISOString(),
      userName: (userName || 'Staff').replace(/<[^>]*>/g, '').trim(),
      userRole,
      action: (action || 'Action').replace(/<[^>]*>/g, '').trim(),
      details: sanitizedDetails,
      ip: '103.145.22.4',
    };
    setStored(STORAGE_KEYS.AUDIT_LOGS, [newLog, ...logs.slice(0, 99)]);
    void FirebaseSync.addAuditLog(newLog);
  },

  // --- COMMENTS ---
  getComments(): NewsComment[] {
    return getStored<NewsComment[]>(STORAGE_KEYS.COMMENTS, INITIAL_COMMENTS);
  },

  getCommentsByNewsId(newsId: string): NewsComment[] {
    return this.getComments().filter((c) => c.newsId === newsId && c.status === 'approved');
  },

  saveComment(comment: NewsComment): void {
    const comments = this.getComments();
    const index = comments.findIndex((c) => c.id === comment.id);
    if (index >= 0) {
      comments[index] = comment;
      setStored(STORAGE_KEYS.COMMENTS, comments);
    } else {
      setStored(STORAGE_KEYS.COMMENTS, [comment, ...comments]);
    }
    void FirebaseSync.saveComment(comment).catch((err) => console.warn('Cloud comment sync warning:', err));
  },

  deleteComment(id: string): void {
    const comments = this.getComments();
    setStored(STORAGE_KEYS.COMMENTS, comments.filter((c) => c.id !== id));
    void FirebaseSync.deleteComment(id).catch((err) => console.warn('Cloud comment delete warning:', err));
  },

  // --- MEDIA ---
  getMedia(): MediaItem[] {
    return getStored<MediaItem[]>(STORAGE_KEYS.MEDIA, INITIAL_MEDIA);
  },

  saveMedia(media: MediaItem, currentUser?: UserAccount): void {
    const list = this.getMedia();
    setStored(STORAGE_KEYS.MEDIA, [media, ...list]);
    void FirebaseSync.saveMedia(media).catch((err) => console.warn('Cloud media sync warning:', err));
    this.addAuditLog(
      currentUser?.name || 'Admin',
      currentUser?.role || 'admin',
      'Media Uploaded',
      `নতুন ছবি আপলোড: ${media.name}`
    );
  },

  deleteMedia(id: string): void {
    const list = this.getMedia();
    setStored(STORAGE_KEYS.MEDIA, list.filter((m) => m.id !== id));
    void FirebaseSync.deleteMedia(id).catch((err) => console.warn('Cloud media delete warning:', err));
  },

  // --- RESET & EXPORT ---
  resetAllToDefaults(): void {
    const activeUser = this.getCurrentUser();
    if (!this.isAuthenticated() || !this.isSuperAdminUser(activeUser)) {
      this.addAuditLog(activeUser?.name || 'Anonymous', activeUser?.role || 'guest', 'Unauthorized Reset Blocked', 'সুপার অ্যাডমিন ব্যতীত ডেটাবেস রিসেটের চেষ্টা প্রতিহত।');
      return;
    }
    setStored(STORAGE_KEYS.NEWS, INITIAL_NEWS);
    setStored(STORAGE_KEYS.CATEGORIES, INITIAL_CATEGORIES);
    setStored(STORAGE_KEYS.BREAKING, INITIAL_BREAKING_NEWS);
    setStored(STORAGE_KEYS.REPORTERS, INITIAL_REPORTERS);
    setStored(STORAGE_KEYS.USERS, INITIAL_USERS);
    setStored(STORAGE_KEYS.ADSTERRA, INITIAL_ADSTERRA);
    setStored(STORAGE_KEYS.SETTINGS, INITIAL_SETTINGS);
    setStored(STORAGE_KEYS.AUDIT_LOGS, INITIAL_AUDIT_LOGS);
    setStored(STORAGE_KEYS.COMMENTS, INITIAL_COMMENTS);
    setStored(STORAGE_KEYS.MEDIA, INITIAL_MEDIA);
    setStored(STORAGE_KEYS.CURRENT_USER, sanitizeUserForSession(INITIAL_USERS[0]));
  },

  // --- PHOTOCARDS ---
  getPhotocards(): PhotocardItem[] {
    return getStored<PhotocardItem[]>(STORAGE_KEYS.PHOTOCARDS, INITIAL_PHOTOCARDS);
  },

  getPhotocardById(id: string): PhotocardItem | undefined {
    return this.getPhotocards().find((c) => c.id === id);
  },

  savePhotocard(card: PhotocardItem, currentUser?: UserAccount): PhotocardItem {
    const list = this.getPhotocards();
    const index = list.findIndex((c) => c.id === card.id);
    let updated: PhotocardItem[];
    if (index >= 0) {
      updated = [...list];
      updated[index] = { ...card, updatedAt: new Date().toISOString() };
      this.addAuditLog(
        currentUser?.name || 'Staff',
        currentUser?.role || 'editor',
        'Update Photocard',
        `ফটো কার্ড সম্পাদিত: "${card.headline.slice(0, 30)}..."`
      );
    } else {
      updated = [card, ...list];
      this.addAuditLog(
        currentUser?.name || 'Staff',
        currentUser?.role || 'editor',
        'Create Photocard',
        `নতুন ফটো কার্ড তৈরি: "${card.headline.slice(0, 30)}..."`
      );
    }
    setStored(STORAGE_KEYS.PHOTOCARDS, updated);
    const savedCard = index >= 0 ? updated[index] : card;
    void FirebaseSync.savePhotocard(savedCard).catch((err) => console.warn('Cloud photocard sync warning:', err));
    return card;
  },

  deletePhotocard(id: string, currentUser?: UserAccount): void {
    const list = this.getPhotocards();
    const target = list.find((c) => c.id === id);
    setStored(STORAGE_KEYS.PHOTOCARDS, list.filter((c) => c.id !== id));
    void FirebaseSync.deletePhotocard(id).catch((err) => console.warn('Cloud photocard delete warning:', err));
    if (target) {
      this.addAuditLog(
        currentUser?.name || 'Staff',
        currentUser?.role || 'editor',
        'Delete Photocard',
        `ফটো কার্ড মুছে ফেলা হয়েছে: "${target.headline.slice(0, 30)}..."`
      );
    }
  },

  getPhotocardSettings(): PhotocardSettings {
    const settings = getStored<PhotocardSettings>(STORAGE_KEYS.PHOTOCARD_SETTINGS, INITIAL_PHOTOCARD_SETTINGS);
    let changed = false;
    const next: PhotocardSettings = { ...settings };
    if (next.footerText && next.footerText.includes('unmochon24.com')) {
      next.footerText = INITIAL_PHOTOCARD_SETTINGS.footerText;
      changed = true;
    }
    if (next.domainUrl && next.domainUrl.includes('unmochon24.com')) {
      next.domainUrl = '';
      changed = true;
    }
    if (changed) {
      setStored(STORAGE_KEYS.PHOTOCARD_SETTINGS, next);
    }
    return next;
  },

  savePhotocardSettings(settings: PhotocardSettings, currentUser?: UserAccount): PhotocardSettings {
    setStored(STORAGE_KEYS.PHOTOCARD_SETTINGS, settings);
    void FirebaseSync.savePhotocardSettings(settings).catch((err) => console.warn('Cloud photocard settings warning:', err));
    this.addAuditLog(
      currentUser?.name || 'Admin',
      currentUser?.role || 'admin',
      'Update Photocard Settings',
      'ফটো কার্ড স্টুডিও সেটিংস আপডেট করা হয়েছে।'
    );
    return settings;
  },

  // --- PHOTOCARD TEMPLATE LIBRARY ---
  getPhotocardTemplates(): CustomPhotocardTemplate[] {
    const list = getStored<CustomPhotocardTemplate[]>(
      STORAGE_KEYS.PHOTOCARD_TEMPLATES,
      INITIAL_PHOTOCARD_TEMPLATES
    );
    let changed = false;
    let updatedList = list.map((item) => {
      if (
        (item.id === 'template-factcheck-verified' || item.id === 'template-quote-spotlight') &&
        (item.name.includes('উন্মোচন২৪') || item.description.includes('উন্মোচন২৪'))
      ) {
        changed = true;
        return {
          ...item,
          name: item.name.replace(/উন্মোচন২৪/g, 'সত্যবার্তা২৪'),
          description: item.description.replace(/উন্মোচন২৪/g, 'সত্যবার্তা২৪'),
        };
      }
      return item;
    });
    // Ensure all default templates exist
    const hasDefaults = INITIAL_PHOTOCARD_TEMPLATES.every((def) =>
      updatedList.some((item) => item.id === def.id)
    );
    if (!hasDefaults) {
      const missingDefaults = INITIAL_PHOTOCARD_TEMPLATES.filter(
        (def) => !updatedList.some((item) => item.id === def.id)
      );
      updatedList = [...updatedList, ...missingDefaults];
      changed = true;
    }
    if (changed) {
      setStored(STORAGE_KEYS.PHOTOCARD_TEMPLATES, updatedList);
    }
    return updatedList;
  },

  savePhotocardTemplate(
    template: CustomPhotocardTemplate,
    currentUser?: UserAccount
  ): CustomPhotocardTemplate {
    const list = this.getPhotocardTemplates();
    const index = list.findIndex((t) => t.id === template.id);
    let updated: CustomPhotocardTemplate[];
    if (index >= 0) {
      updated = [...list];
      updated[index] = { ...template, updatedAt: new Date().toISOString() };
      this.addAuditLog(
        currentUser?.name || 'Admin',
        currentUser?.role || 'admin',
        'Update Photocard Template',
        `ফটো কার্ড টেমপ্লেট আপডেট করা হয়েছে: "${template.name}"`
      );
    } else {
      updated = [
        { ...template, createdAt: template.createdAt || new Date().toISOString() },
        ...list,
      ];
      this.addAuditLog(
        currentUser?.name || 'Admin',
        currentUser?.role || 'admin',
        'Create Photocard Template',
        `নতুন ফটো কার্ড টেমপ্লেট তৈরি করা হয়েছে: "${template.name}" (${template.category})`
      );
    }
    setStored(STORAGE_KEYS.PHOTOCARD_TEMPLATES, updated);
    const savedTpl = index >= 0 ? updated[index] : updated[0];
    void FirebaseSync.savePhotocardTemplate(savedTpl).catch((err) => console.warn('Cloud template sync warning:', err));
    return template;
  },

  deletePhotocardTemplate(id: string, currentUser?: UserAccount): void {
    const list = this.getPhotocardTemplates();
    const target = list.find((t) => t.id === id);
    if (target?.isDefault) {
      return;
    }
    const filtered = list.filter((t) => t.id !== id);
    setStored(STORAGE_KEYS.PHOTOCARD_TEMPLATES, filtered);
    void FirebaseSync.deletePhotocardTemplate(id).catch((err) => console.warn('Cloud template delete warning:', err));
    if (target) {
      this.addAuditLog(
        currentUser?.name || 'Admin',
        currentUser?.role || 'admin',
        'Delete Photocard Template',
        `ফটো কার্ড টেমপ্লেট মুছে ফেলা হয়েছে: "${target.name}"`
      );
    }
  },

  resetPhotocardTemplates(): CustomPhotocardTemplate[] {
    setStored(STORAGE_KEYS.PHOTOCARD_TEMPLATES, INITIAL_PHOTOCARD_TEMPLATES);
    return INITIAL_PHOTOCARD_TEMPLATES;
  },

  getCloudSeedSnapshot() {
    return {
      categories: this.getCategories(),
      reporters: this.getReporters(),
      news: this.getNews(),
      breakingNews: this.getBreakingNews(),
      comments: this.getComments(),
      settings: this.getWebsiteSettings(),
      adsterra: this.getAdsterraConfig(),
      photocardSettings: this.getPhotocardSettings(),
      photocards: this.getPhotocards(),
      photocardTemplates: this.getPhotocardTemplates(),
      media: this.getMedia(),
      users: this.getUsers(),
    };
  },

  exportDatabaseJSON(): string {
    const activeUser = this.getCurrentUser();
    if (!this.isAuthenticated() || !this.isSuperAdminUser(activeUser)) {
      this.addAuditLog(activeUser?.name || 'Anonymous', activeUser?.role || 'guest', 'Unauthorized Export Blocked', 'সুপার অ্যাডমিন ব্যতীত ডেটাবেস ব্যাকআপ এক্সপোর্টের চেষ্টা প্রতিহত।');
      return JSON.stringify({ error: 'Unauthorized' });
    }
    // Strip password hashes from exported JSON for safety
    const safeUsers = this.getUsers().map(({ password: _p, passwordHash: _h, ...rest }) => rest);
    const data = {
      exportDate: new Date().toISOString(),
      site: 'SHOTTOBARTA24',
      news: this.getNews(),
      categories: this.getCategories(),
      breaking: this.getBreakingNews(),
      reporters: this.getReporters(),
      users: safeUsers,
      adsterra: this.getAdsterraConfig(),
      settings: this.getWebsiteSettings(),
      comments: this.getComments(),
      media: this.getMedia(),
      photocards: this.getPhotocards(),
      photocardSettings: this.getPhotocardSettings(),
      photocardTemplates: this.getPhotocardTemplates(),
    };
    return JSON.stringify(data, null, 2);
  },

  importDatabaseJSON(jsonStr: string): boolean {
    const activeUser = this.getCurrentUser();
    if (!this.isAuthenticated() || !this.isSuperAdminUser(activeUser)) {
      this.addAuditLog(activeUser?.name || 'Anonymous', activeUser?.role || 'guest', 'Unauthorized Import Blocked', 'সুপার অ্যাডমিন ব্যতীত ডেটাবেস ইমপোর্টের চেষ্টা প্রতিহত।');
      return false;
    }
    try {
      const data = JSON.parse(jsonStr);
      if (data.news) setStored(STORAGE_KEYS.NEWS, data.news);
      if (data.categories) setStored(STORAGE_KEYS.CATEGORIES, data.categories);
      if (data.breaking) setStored(STORAGE_KEYS.BREAKING, data.breaking);
      if (data.reporters) setStored(STORAGE_KEYS.REPORTERS, data.reporters);
      if (data.users) setStored(STORAGE_KEYS.USERS, data.users);
      if (data.adsterra) setStored(STORAGE_KEYS.ADSTERRA, data.adsterra);
      if (data.settings) setStored(STORAGE_KEYS.SETTINGS, data.settings);
      if (data.comments) setStored(STORAGE_KEYS.COMMENTS, data.comments);
      if (data.media) setStored(STORAGE_KEYS.MEDIA, data.media);
      if (data.photocards) setStored(STORAGE_KEYS.PHOTOCARDS, data.photocards);
      if (data.photocardSettings) setStored(STORAGE_KEYS.PHOTOCARD_SETTINGS, data.photocardSettings);
      if (data.photocardTemplates) setStored(STORAGE_KEYS.PHOTOCARD_TEMPLATES, data.photocardTemplates);
      return true;
    } catch (e) {
      console.error('Failed to import database:', e);
      return false;
    }
  },
};
