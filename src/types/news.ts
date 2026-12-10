export type UserRole = 'super_admin' | 'admin' | 'editor' | 'reporter' | 'author';

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar: string;
  status: 'active' | 'suspended';
  password?: string;
  passwordHash?: string;
  twoFactorEnabled?: boolean;
  phone?: string;
  bio?: string;
  createdAt: string;
  lastLogin: string;
}

export interface Reporter {
  id: string;
  name: string;
  designation: string;
  email: string;
  phone: string;
  avatar: string;
  bio: string;
  articlesCount: number;
  status: 'active' | 'inactive';
}

export interface Category {
  id: string;
  name: string;
  englishName: string;
  slug: string;
  icon?: string;
  description?: string;
  order: number;
  isActive: boolean;
  showInMenu: boolean;
  color?: string;
}

export interface NewsComment {
  id: string;
  newsId: string;
  authorName: string;
  authorEmail: string;
  content: string;
  createdAt: string;
  status: 'approved' | 'pending' | 'spam';
}

export interface NewsArticle {
  id: string;
  title: string;
  slug: string;
  shortDescription: string;
  content: string;
  featuredImage: string;
  imageCaption?: string;
  imageCredit?: string;
  categoryId: string;
  subcategory?: string;
  reporterId: string;
  reporterName: string;
  reporterDesignation?: string;
  tags: string[];
  publishDate: string; // ISO string
  updatedDate: string;
  isFeatured: boolean;
  isBreaking: boolean;
  isPopular: boolean;
  status: 'published' | 'draft' | 'scheduled';
  viewsCount: number;
  seoTitle?: string;
  metaDescription?: string;
  focusKeyword?: string;
  socialImage?: string;
}

export interface BreakingNewsItem {
  id: string;
  title: string;
  link?: string;
  newsId?: string;
  isActive: boolean;
  priority: number; // 1 to 5
  createdAt: string;
  expiresAt?: string;
}

export interface AdPlacement {
  id: string;
  name: string;
  location: 
    | 'leaderboard'
    | 'homepage_board'
    | 'ad_board'
    | 'footer_banner'
    | 'header_top'
    | 'header_bottom'
    | 'home_top'
    | 'hero_bottom'
    | 'article_middle'
    | 'article_bottom'
    | 'sidebar_top'
    | 'sidebar_middle'
    | 'sidebar_bottom'
    | 'mobile_sticky';
  enabled: boolean;
  desktop: boolean;
  mobile: boolean;
  adCode?: string;
  imageUrl?: string;
  targetUrl?: string;
  altText?: string;
  startDate?: string;
  endDate?: string;
  placeholderTitle?: string;
  bannerSize: string; // e.g. "728x90", "970x120", "300x250", "320x50"
}

export interface AdsterraConfig {
  popunder: {
    enabled: boolean;
    scriptCode: string;
    desktop: boolean;
    mobile: boolean;
  };
  socialBar: {
    enabled: boolean;
    scriptCode: string;
    desktop: boolean;
    mobile: boolean;
  };
  banners: AdPlacement[];
}

export interface WebsiteSettings {
  siteName: string;
  englishName: string;
  tagline: string;
  description: string;
  logoUrl: string;
  faviconUrl: string;
  contactEmail: string;
  phone: string;
  address: string;
  editorName: string;
  publisherName: string;
  facebookUrl: string;
  youtubeUrl: string;
  instagramUrl: string;
  xUrl: string;
  googleAnalyticsId: string;
  googleSearchConsoleTag: string;
  headerNotice: string;
  footerNotice: string;
  maintenanceMode: boolean;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  userName: string;
  userRole: string;
  action: string;
  details: string;
  ip: string;
}

export interface MediaItem {
  id: string;
  name: string;
  url: string;
  size: string;
  mimeType: string;
  uploadedAt: string;
  caption?: string;
}

// --- PHOTOCARD STUDIO TYPES ---
export type PhotocardMode = 'normal' | 'fact_check' | 'quote';
export type PhotocardSize = 'landscape' | 'square' | 'portrait'; // 1200x630, 1080x1080, 1080x1350
export type PhotocardTemplate =
  | 'editorial_classic'
  | 'breaking_banner'
  | 'modern_split'
  | 'fact_check_standard'
  | 'quote_spotlight'
  | 'dbc_quote_circle' // ডিবিসি ২৪/৭ নিউজ: গাঢ় লাল ব্যাকড্রপ, সার্কুলার স্পিকার ব্যাজ, পয়েন্টার অ্যারো ও বোল্ড সাদা উক্তি
  | 'kalbela_white_quote' // কালবেলা স্টাইল: ক্লিন হোয়াইট ক্যানভাস, লাল কোটেশন মার্ক, কার্ভড স্পিকার ওয়েভ ও লাল শব্দ হাইলাইট
  | 'modern_card_speech' // আধুনিক ফ্লোটিং কার্ড: রাউন্ডেড বক্স, গোল্ডেন কোটেশন ও ওভারল্যাপিং স্পিকার
  | 'ekattor_tv_bold' // ৭১ টিভি স্টাইল: সেন্ট্রাল চ্যানেল ব্যাজ, ডুয়াল কালার হেডলাইন, স্পিকার ডেজিগনেশন, ওয়ার্ল্ডম্যাপ ও মাল্টি-সোশ্যাল
  | 'kalbela_tv_portrait' // কালবেলা/সময় পোর্ট্রেট স্টাইল: টপ-লেফট ডেট পিল, মিডল সার্কুলার ব্যাজ, গোল্ডেন হেডলাইন, বিস্তারিত কমেন্টে >>>
  | 'jamuna_tv_card' // যমুনা টিভি কার্ড: ডার্ক রেড ব্যান্ড, ফ্লোটিং ব্রডকাস্ট ব্যাজ, বোল্ড ইয়েলো কিকার
  | 'somoy_tv_gradient' // সময় টিভি প্রিমিয়াম: আইকনিক রেড-ব্ল্যাক গ্রেডিয়েন্ট, ভেরিফায়েড ব্যাজ, ডুয়াল টোন
  | 'channel24_glass_card'; // চ্যানেল ২৪ গ্লাস: মডার্ন ব্লার লোয়ার থার্ড, নীল ও লাল অ্যাকসেন্ট
export type BengaliFontFamily =
  | 'Hind Siliguri'
  | 'Noto Serif Bengali'
  | 'Noto Sans Bengali'
  | 'SolaimanLipi'
  | 'Kalpurush'
  | 'Anek Bangla'
  | 'SutonnyMJ';

export interface PhotocardDesignConfig {
  headline: string;
  description?: string;
  categoryName: string;
  mode: PhotocardMode;
  template: PhotocardTemplate;
  size: PhotocardSize;
  imageUrl: string;
  imageScale?: number; // 0.8 to 2.5
  imagePositionX?: number; // -100 to 100
  imagePositionY?: number; // -100 to 100
  bgOverlayDarkness?: number; // 0 to 1
  fontFamily: BengaliFontFamily;
  headlineFontSize?: number;
  textColor?: string;
  accentColor?: string;
  showLogo: boolean;
  logoPosition?: 'top-left' | 'top-right';
  logoHighlight?: boolean;
  logoBgStyle?: 'clean' | 'dark' | 'navy' | 'white_glass' | 'ribbon' | 'gold' | 'red' | 'transparent';
  logoSize?: 'compact' | 'normal' | 'large';
  showTagline?: boolean;
  showDate: boolean;
  showCategory: boolean;
  showFooter: boolean;
  footerText?: string;
  // Fact Check specific
  factCheckVerdict?: 'মিথ্যা / ভুয়া' | 'সত্য / সঠিক' | 'বিভ্রান্তিকর' | 'অসম্পূর্ণ দাবি' | 'প্রমাণ মেলেনি' | 'সংশোধিত';
  factCheckEvidence?: string;
  factCheckStampStyle?: 'ribbon' | 'classic' | 'badge';
  // Quote / Statement specific (বক্তার বক্তব্য ও উক্তি)
  speakerName?: string; // বক্তার নাম (যেমন: মাসুম আহমেদ)
  speakerTitle?: string; // পদবি বা পরিচয় (যেমন: অর্থমন্ত্রী আমীর খসরু মাহমুদ চৌধুরী)
  speakerPhotoUrl?: string; // বক্তার ছবি
  speakerOriginalPhotoUrl?: string; // ব্যাকগ্রাউন্ড রিমুভের আগের মূল ছবি
  speakerAutoCutout?: boolean; // স্বয়ংক্রিয় ব্যাকগ্রাউন্ড রিমুভ (Auto PNG)
  speakerCutoutTolerance?: number; // কাটআউট সংবেদনশীলতা (15 to 70)
  speakerBlendMode?: 'ai_cutout' | 'feather_fade' | 'original' | 'cutout'; // ব্লেন্ড স্টাইল
  speakerAiPolygon?: Array<{ x: number; y: number }>; // এআই ডিটেক্টেড সিলুয়েট পলিগন
  speakerFeatherMargin?: number; // মার্জিন অ্যাডজাস্ট (-15 to +15)
  speakerFeatherBlur?: number; // এজ ব্লার / স্মুথিং (0 to 10)
  quoteSource?: string; // সূত্র (যেমন: ফেসবুক পোস্ট, সংবাদ সম্মেলন)
  highlightWords?: string; // বিশেষ হাইলাইট শব্দসমূহ
  headlineHighlightColor?: string; // হাইলাইট শব্দের রঙ (যেমন: #FFE600 হলুদ)
  dateText?: string;
  datePillText?: string; // টপ-লেফট ভাসমান ডেট পিল (যেমন: ১০ নভেম্বর, ২০২৬)
  commentCalloutText?: string; // বিস্তারিত কমেন্টে >>> টেক্সট
  showCommentCallout?: boolean; // বিস্তারিত কমেন্টে কলআউট অন/অফ
  imageCreditText?: string; // ছবি কৃতজ্ঞতা (যেমন: ছবি: একাত্তর / সত্যবার্তা২৪)
  socialHandlesText?: string; // সোশ্যাল মিডিয়া হ্যান্ডেল
  exportScale?: 1 | 2 | 3; // রেজ্যুলেশন স্কেল: ১x (HD 1080p), ২x (Ultra HD 4K 2160p), ৩x (Broadcast 4K 3240p)
  // Anti-Fake QR Verification (ভুয়া ফটোকার্ড প্রতিরোধ ও সত্যতা যাচাই)
  showQrVerification?: boolean; // কিউআর কোড যাচাই ডিসপ্লে অন/অফ
  qrVerificationUrl?: string; // নির্দিষ্ট যাচাইকরণ লিঙ্ক
  qrPosition?: 'bottom-right' | 'bottom-left' | 'top-right'; // কিউআর কোডের পজিশন
  qrLabel?: string; // কিউআর কোড লেবেল (যেমন: "স্ক্যান করে সত্যতা যাচাই করুন")
}

export interface PhotocardItem {
  id: string;
  newsId?: string;
  headline: string;
  categoryName: string;
  mode: PhotocardMode;
  size: PhotocardSize;
  template: PhotocardTemplate;
  config: PhotocardDesignConfig;
  previewDataUrl?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface CustomPhotocardTemplate {
  id: string;
  name: string;
  category: string;
  description?: string;
  template: PhotocardTemplate;
  mode: PhotocardMode;
  fontFamily: BengaliFontFamily;
  headlineFontSize: number;
  textColor?: string;
  accentColor: string;
  bgOverlayDarkness: number;
  showLogo: boolean;
  logoPosition: 'top-left' | 'top-right';
  logoHighlight?: boolean;
  logoBgStyle?: 'clean' | 'dark' | 'navy' | 'white_glass' | 'ribbon' | 'gold' | 'red' | 'transparent';
  logoSize?: 'compact' | 'normal' | 'large';
  showTagline?: boolean;
  showCategory: boolean;
  showDate: boolean;
  showFooter: boolean;
  factCheckStampStyle?: 'ribbon' | 'classic' | 'badge';
  speakerName?: string;
  speakerTitle?: string;
  quoteSource?: string;
  isDefault?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface PhotocardSettings {
  autoGenerateOnPublish: boolean;
  defaultMode: PhotocardMode;
  defaultTemplate: PhotocardTemplate;
  defaultSize: PhotocardSize;
  defaultFont: BengaliFontFamily;
  footerText: string;
  domainUrl: string;
}

// ===================================================================
// TV News Video Thumbnail & Lower-Third Types (যেমন যমুনা/সময় টিভি স্টাইল)
// ===================================================================
export type VideoThumbnailLayout = 'split_dual' | 'single_full' | 'split_triple' | 'pip_corner';
export type VideoThumbnailTheme =
  | 'jamuna_burgundy'
  | 'somoy_navy'
  | 'ekattor_red'
  | 'breaking_flash'
  | 'dark_cinematic'
  | 'ch71_gold';

export interface VideoThumbnailConfig {
  headline: string;
  subHeadline?: string;
  kickerText?: string; // যেমন: 'সংসদে উত্তপ্ত বিতর্ক', 'বিশেষ প্রতিবেদন'
  badgeText?: string; // 'ব্রেকিং', 'সরাসরি', 'টকশো'
  duration: string; // যেমন: '০২:৫৭'
  layout: VideoThumbnailLayout;
  theme: VideoThumbnailTheme;
  fontFamily: BengaliFontFamily;
  headlineFontSize: number;
  textColor?: string;
  // Frame 1 (Left / Main)
  image1Url: string;
  image1Scale: number;
  image1PosX: number;
  image1PosY: number;
  image1Label?: string; // যেমন: 'হাসনাত আব্দুল্লাহ'
  // Frame 2 (Right)
  image2Url: string;
  image2Scale: number;
  image2PosX: number;
  image2PosY: number;
  image2Label?: string; // যেমন: 'সংসদ অধিবেশন'
  // Frame 3 (Center/Third for triple layout)
  image3Url: string;
  image3Scale: number;
  image3PosX: number;
  image3PosY: number;
  image3Label?: string;
  // Design Elements
  showLogoWatermark: boolean;
  logoPosition: 'left-frame' | 'right-frame' | 'top-left' | 'top-right';
  showDurationBadge: boolean;
  showLivePulse: boolean;
  borderColor: string; // যেমন: '#E31E24' বা '#FFFFFF'
  borderWidth: number; // 2, 3, 4
  lowerThirdHeight: number; // 90 to 160 px
  overlayGradientDarkness: number; // 0 to 1
}
