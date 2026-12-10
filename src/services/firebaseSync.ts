import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  deleteDoc,
  where,
  writeBatch,
  increment,
  Timestamp,
  Unsubscribe,
} from 'firebase/firestore';
import { onAuthStateChanged, signInWithPopup, signOut, User as FirebaseUser } from 'firebase/auth';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './firebase';
import { clearServerSessionToken, exchangeFirebaseIdTokenForSession } from '../utils/authSession';
import {
  AdsterraConfig,
  AuditLog,
  BreakingNewsItem,
  Category,
  CustomPhotocardTemplate,
  MediaItem,
  NewsArticle,
  NewsComment,
  PhotocardItem,
  PhotocardSettings,
  Reporter,
  UserAccount,
  WebsiteSettings,
} from '../types/news';

export const FIREBASE_OWNER_EMAIL = 'monir.lakshmipur34@gmail.com';
export const PENDING_OWNER_PW_SYNC_KEY = 'shottobarta24_pending_owner_pw_sync';

export function readPendingOwnerPwSync(): { email: string; passwordHash: string; updatedAt: number } | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(PENDING_OWNER_PW_SYNC_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { email?: string; passwordHash?: string; updatedAt?: number };
    if (
      !parsed?.email ||
      !parsed?.passwordHash ||
      typeof parsed.updatedAt !== 'number' ||
      Date.now() - parsed.updatedAt > 7 * 24 * 60 * 60 * 1000
    ) {
      localStorage.removeItem(PENDING_OWNER_PW_SYNC_KEY);
      return null;
    }
    return {
      email: parsed.email.toLowerCase(),
      passwordHash: parsed.passwordHash,
      updatedAt: parsed.updatedAt,
    };
  } catch {
    return null;
  }
}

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
  PHOTOCARDS: 'unmochon24_photocards_v1',
  PHOTOCARD_SETTINGS: 'unmochon24_photocard_settings_v1',
  PHOTOCARD_TEMPLATES: 'unmochon24_photocard_templates_v1',
};

const knownRemoteIds: Record<string, Set<string>> = {
  news: new Set(),
  categories: new Set(),
  breaking_news: new Set(),
  reporters: new Set(),
  comments: new Set(),
  media: new Set(),
  photocards: new Set(),
  photocard_templates: new Set(),
  staff_users: new Set(),
  website_settings: new Set(),
  adsterra_config: new Set(),
  photocard_settings: new Set(),
};

let activeUnsubs: Unsubscribe[] = [];
let onSyncUpdateCallback: (() => void) | null = null;
let seedingInProgress = false;

export function sanitizeFirestoreId(raw: string, fallbackPrefix = 'item'): string {
  const cleaned = (raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 120);
  return cleaned || `${fallbackPrefix}-${Date.now()}`;
}

function stripUndefinedDeep<T>(val: T): T {
  if (Array.isArray(val)) {
    return val.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (val && typeof val === 'object' && !(val instanceof Date) && !(val instanceof Timestamp)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return val;
}

function clampUrl(url?: string): string {
  if (!url || typeof url !== 'string') return '';
  if (url.length <= 2000) return url;
  return '';
}

function clampStr(str: string | undefined, maxLen: number, fallback = ''): string {
  const val = typeof str === 'string' ? str : fallback;
  return val.length > maxLen ? val.slice(0, maxLen) : val;
}

function toIsoIfTimestamp(val: unknown): string | undefined {
  if (!val) return undefined;
  if (typeof val === 'string') return val;
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof (val as { toDate?: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return undefined;
}

function writeCacheSlice<T>(storageKey: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(storageKey, JSON.stringify(value));
    onSyncUpdateCallback?.();
  } catch (err) {
    console.warn(`Cache write failed for ${storageKey}:`, err);
  }
}

function readCacheSlice<T>(storageKey: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(storageKey);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function isVerifiedOwner(user: FirebaseUser | null): boolean {
  return Boolean(
    user &&
      user.emailVerified &&
      user.email?.toLowerCase() === FIREBASE_OWNER_EMAIL
  );
}

function isFirebaseWriteReady(): boolean {
  return Boolean(auth.currentUser && auth.currentUser.emailVerified);
}

function buildNewsPayload(article: NewsArticle, uid: string, isCreate: boolean) {
  const base: Record<string, unknown> = {
    title: clampStr(article.title?.trim() || 'শিরোনামহীন সংবাদ', 400),
    slug: clampStr(article.slug?.trim() || sanitizeFirestoreId(article.id, 'news'), 240),
    shortDescription: clampStr(article.shortDescription || '', 1000),
    content: clampStr(article.content?.trim() || article.title || 'বিস্তারিত', 120000),
    featuredImage: clampUrl(article.featuredImage),
    imageCaption: clampStr(article.imageCaption, 500),
    imageCredit: clampStr(article.imageCredit, 200),
    categoryId: sanitizeFirestoreId(article.categoryId || 'cat-1', 'cat'),
    subcategory: clampStr(article.subcategory, 120),
    reporterId: sanitizeFirestoreId(article.reporterId || 'rep-1', 'rep'),
    reporterName: clampStr(article.reporterName || 'সত্যবার্তা২৪ ডেস্ক', 160),
    reporterDesignation: clampStr(article.reporterDesignation, 160),
    tags: Array.isArray(article.tags) ? article.tags.slice(0, 15).map((t) => String(t)) : [],
    publishDate: clampStr(article.publishDate || new Date().toISOString(), 64),
    updatedDate: clampStr(article.updatedDate || new Date().toISOString(), 64),
    isFeatured: Boolean(article.isFeatured),
    isBreaking: Boolean(article.isBreaking),
    isPopular: Boolean(article.isPopular),
    status: article.status || 'published',
    seoTitle: clampStr(article.seoTitle, 200),
    metaDescription: clampStr(article.metaDescription, 500),
    focusKeyword: clampStr(article.focusKeyword, 120),
    socialImage: clampUrl(article.socialImage),
    updatedAt: serverTimestamp(),
  };

  if (isCreate) {
    base.id = sanitizeFirestoreId(article.id, 'news');
    base.viewsCount = Math.max(0, Math.floor(Number(article.viewsCount || 0)));
    base.authorUid = uid;
    base.createdAt = serverTimestamp();
  }
  return stripUndefinedDeep(base);
}

function buildCategoryPayload(cat: Category, uid: string, isCreate: boolean) {
  const base: Record<string, unknown> = {
    name: clampStr(cat.name || 'ক্যাটাগরি', 120),
    englishName: clampStr(cat.englishName || 'Category', 120),
    slug: clampStr(cat.slug || sanitizeFirestoreId(cat.id, 'cat'), 120),
    icon: clampStr(cat.icon, 80),
    description: clampStr(cat.description, 500),
    order: Math.max(0, Math.min(1000, Math.floor(Number(cat.order ?? 0)))),
    isActive: Boolean(cat.isActive),
    showInMenu: Boolean(cat.showInMenu),
    color: clampStr(cat.color, 32),
    updatedAt: serverTimestamp(),
  };
  if (isCreate) {
    base.id = sanitizeFirestoreId(cat.id, 'cat');
    base.authorUid = uid;
    base.createdAt = serverTimestamp();
  }
  return stripUndefinedDeep(base);
}

function buildBreakingPayload(item: BreakingNewsItem, uid: string, isCreate: boolean) {
  const base: Record<string, unknown> = {
    title: clampStr(item.title || 'ব্রেকিং নিউজ', 400),
    link: clampStr(item.link, 500),
    newsId: item.newsId ? sanitizeFirestoreId(item.newsId, 'news') : '',
    isActive: Boolean(item.isActive),
    priority: Math.max(1, Math.min(10, Math.floor(Number(item.priority ?? 1)))),
    expiresAt: clampStr(item.expiresAt, 64),
    updatedAt: serverTimestamp(),
  };
  if (isCreate) {
    base.id = sanitizeFirestoreId(item.id, 'brk');
    base.authorUid = uid;
    base.createdAt = serverTimestamp();
  }
  return stripUndefinedDeep(base);
}

function buildReporterPublicPayload(rep: Reporter, uid: string, isCreate: boolean) {
  const base: Record<string, unknown> = {
    name: clampStr(rep.name || 'প্রতিবেদক', 160),
    designation: clampStr(rep.designation || 'স্টাফ রিপোর্টার', 160),
    avatar: clampUrl(rep.avatar),
    bio: clampStr(rep.bio || '', 1000),
    articlesCount: Math.max(0, Math.floor(Number(rep.articlesCount || 0))),
    status: rep.status || 'active',
    updatedAt: serverTimestamp(),
  };
  if (isCreate) {
    base.id = sanitizeFirestoreId(rep.id, 'rep');
    base.authorUid = uid;
    base.createdAt = serverTimestamp();
  }
  return stripUndefinedDeep(base);
}

function buildWebsiteSettingsPayload(settings: WebsiteSettings, uid: string, isCreate: boolean) {
  const base: Record<string, unknown> = {
    siteName: clampStr(settings.siteName || 'সত্যবার্তা২৪', 120),
    englishName: clampStr(settings.englishName || 'SHOTTOBARTA24', 120),
    tagline: clampStr(settings.tagline || '', 240),
    description: clampStr(settings.description || '', 1000),
    logoUrl: clampUrl(settings.logoUrl),
    faviconUrl: clampUrl(settings.faviconUrl),
    contactEmail: clampStr(settings.contactEmail || '', 200),
    phone: clampStr(settings.phone || '', 60),
    address: clampStr(settings.address || '', 300),
    editorName: clampStr(settings.editorName || '', 120),
    publisherName: clampStr(settings.publisherName || '', 120),
    facebookUrl: clampStr(settings.facebookUrl || '', 500),
    youtubeUrl: clampStr(settings.youtubeUrl || '', 500),
    instagramUrl: clampStr(settings.instagramUrl || '', 500),
    xUrl: clampStr(settings.xUrl || '', 500),
    googleAnalyticsId: clampStr(settings.googleAnalyticsId || '', 80),
    googleSearchConsoleTag: clampStr(settings.googleSearchConsoleTag || '', 200),
    headerNotice: clampStr(settings.headerNotice || '', 500),
    footerNotice: clampStr(settings.footerNotice || '', 500),
    maintenanceMode: Boolean(settings.maintenanceMode),
    updatedAt: serverTimestamp(),
  };
  if (isCreate) {
    base.authorUid = uid;
    base.createdAt = serverTimestamp();
  }
  return stripUndefinedDeep(base);
}

function buildAdsterraPayload(config: AdsterraConfig, uid: string, isCreate: boolean) {
  const base: Record<string, unknown> = {
    popunder: config.popunder || { enabled: false, scriptCode: '', desktop: true, mobile: true },
    socialBar: config.socialBar || { enabled: false, scriptCode: '', desktop: true, mobile: true },
    banners: Array.isArray(config.banners) ? config.banners.slice(0, 30) : [],
    updatedAt: serverTimestamp(),
  };
  if (isCreate) {
    base.authorUid = uid;
    base.createdAt = serverTimestamp();
  }
  return stripUndefinedDeep(base);
}

function buildPhotocardSettingsPayload(settings: PhotocardSettings, uid: string, isCreate: boolean) {
  const base: Record<string, unknown> = {
    autoGenerateOnPublish: Boolean(settings.autoGenerateOnPublish),
    defaultMode: settings.defaultMode || 'normal',
    defaultTemplate: clampStr(settings.defaultTemplate || 'editorial_classic', 80),
    defaultSize: settings.defaultSize || 'landscape',
    defaultFont: clampStr(settings.defaultFont || 'Hind Siliguri', 80),
    footerText: clampStr(settings.footerText || '', 300),
    domainUrl: clampStr(settings.domainUrl || '', 300),
    updatedAt: serverTimestamp(),
  };
  if (isCreate) {
    base.authorUid = uid;
    base.createdAt = serverTimestamp();
  }
  return stripUndefinedDeep(base);
}

function buildPhotocardPayload(card: PhotocardItem, uid: string, isCreate: boolean) {
  const safeConfig = stripUndefinedDeep({
    ...(card.config || {}),
    imageUrl: clampUrl(card.config?.imageUrl),
    speakerPhotoUrl: clampUrl(card.config?.speakerPhotoUrl),
    speakerOriginalPhotoUrl: clampUrl(card.config?.speakerOriginalPhotoUrl),
  });
  const base: Record<string, unknown> = {
    newsId: card.newsId ? sanitizeFirestoreId(card.newsId, 'news') : '',
    headline: clampStr(card.headline || 'ফটোকার্ড', 400),
    categoryName: clampStr(card.categoryName || 'সংবাদ', 120),
    mode: card.mode || 'normal',
    size: card.size || 'landscape',
    template: clampStr(card.template || 'editorial_classic', 80),
    config: safeConfig,
    updatedAt: serverTimestamp(),
  };
  if (isCreate) {
    base.id = sanitizeFirestoreId(card.id, 'card');
    base.authorUid = uid;
    base.createdAt = serverTimestamp();
  }
  return stripUndefinedDeep(base);
}

function buildTemplatePayload(tmpl: CustomPhotocardTemplate, uid: string, isCreate: boolean) {
  const base: Record<string, unknown> = {
    name: clampStr(tmpl.name || 'টেমপ্লেট', 200),
    category: clampStr(tmpl.category || 'সাধারণ', 100),
    description: clampStr(tmpl.description || '', 500),
    template: clampStr(tmpl.template || 'editorial_classic', 80),
    mode: tmpl.mode || 'normal',
    fontFamily: clampStr(tmpl.fontFamily || 'Hind Siliguri', 80),
    headlineFontSize: Math.max(12, Math.min(140, Math.floor(Number(tmpl.headlineFontSize || 48)))),
    textColor: clampStr(tmpl.textColor || '#FFFFFF', 32),
    accentColor: clampStr(tmpl.accentColor || '#E31E24', 32),
    bgOverlayDarkness: Math.max(0, Math.min(1, Number(tmpl.bgOverlayDarkness ?? 0.65))),
    showLogo: Boolean(tmpl.showLogo),
    logoPosition: tmpl.logoPosition === 'top-right' ? 'top-right' : 'top-left',
    logoHighlight: Boolean(tmpl.logoHighlight),
    logoBgStyle: clampStr(tmpl.logoBgStyle || 'clean', 40),
    logoSize: clampStr(tmpl.logoSize || 'normal', 40),
    showTagline: Boolean(tmpl.showTagline),
    showCategory: Boolean(tmpl.showCategory),
    showDate: Boolean(tmpl.showDate),
    showFooter: Boolean(tmpl.showFooter),
    factCheckStampStyle: clampStr(tmpl.factCheckStampStyle || 'ribbon', 40),
    speakerName: clampStr(tmpl.speakerName || '', 120),
    speakerTitle: clampStr(tmpl.speakerTitle || '', 200),
    quoteSource: clampStr(tmpl.quoteSource || '', 200),
    isDefault: Boolean(tmpl.isDefault),
    updatedAt: serverTimestamp(),
  };
  if (isCreate) {
    base.id = sanitizeFirestoreId(tmpl.id, 'tpl');
    base.authorUid = uid;
    base.createdAt = serverTimestamp();
  }
  return stripUndefinedDeep(base);
}

function buildMediaPayload(media: MediaItem, uid: string, isCreate: boolean) {
  const base: Record<string, unknown> = {
    name: clampStr(media.name || 'image', 200),
    url: clampUrl(media.url) || '/favicon.svg',
    size: clampStr(media.size || '0 KB', 40),
    mimeType: clampStr(media.mimeType || 'image/jpeg', 80),
    uploadedAt: clampStr(media.uploadedAt || new Date().toISOString(), 64),
    caption: clampStr(media.caption || '', 300),
    updatedAt: serverTimestamp(),
  };
  if (isCreate) {
    base.id = sanitizeFirestoreId(media.id, 'med');
    base.authorUid = uid;
    base.createdAt = serverTimestamp();
  }
  return stripUndefinedDeep(base);
}

function buildStaffUserPayload(user: UserAccount, uid: string, isCreate: boolean) {
  const base: Record<string, unknown> = {
    name: clampStr(user.name || 'Staff', 160),
    email: clampStr(user.email || '', 200),
    role: user.role || 'reporter',
    avatar: clampUrl(user.avatar),
    status: user.status || 'active',
    passwordHash: clampStr(user.passwordHash || '', 128),
    twoFactorEnabled: Boolean(user.twoFactorEnabled),
    phone: clampStr(user.phone || '', 40),
    bio: clampStr(user.bio || '', 500),
    lastLogin: clampStr(user.lastLogin || new Date().toISOString(), 64),
    updatedAt: serverTimestamp(),
  };
  if (isCreate) {
    base.id = sanitizeFirestoreId(user.id, 'usr');
    base.authorUid = uid;
    base.createdAt = serverTimestamp();
  }
  return stripUndefinedDeep(base);
}

function teardownListeners() {
  activeUnsubs.forEach((unsub) => {
    try {
      unsub();
    } catch {
      // Ignore cleanup error
    }
  });
  activeUnsubs = [];
}

function attachRealtimeListeners(firebaseUser: FirebaseUser | null) {
  teardownListeners();
  const owner = isVerifiedOwner(firebaseUser);

  // 1. News
  const newsQuery = owner
    ? collection(db, 'news')
    : query(collection(db, 'news'), where('status', '==', 'published'));
  activeUnsubs.push(
    onSnapshot(
      newsQuery,
      (snap) => {
        if (snap.empty) return;
        knownRemoteIds.news = new Set(snap.docs.map((d) => d.id));
        const remoteArticles: NewsArticle[] = snap.docs.map((d) => {
          const data = d.data() as Record<string, unknown>;
          return {
            id: (data.id as string) || d.id,
            title: (data.title as string) || '',
            slug: (data.slug as string) || d.id,
            shortDescription: (data.shortDescription as string) || '',
            content: (data.content as string) || '',
            featuredImage: (data.featuredImage as string) || '',
            imageCaption: (data.imageCaption as string) || undefined,
            imageCredit: (data.imageCredit as string) || undefined,
            categoryId: (data.categoryId as string) || 'cat-1',
            subcategory: (data.subcategory as string) || undefined,
            reporterId: (data.reporterId as string) || 'rep-1',
            reporterName: (data.reporterName as string) || '',
            reporterDesignation: (data.reporterDesignation as string) || undefined,
            tags: Array.isArray(data.tags) ? (data.tags as string[]) : [],
            publishDate:
              toIsoIfTimestamp(data.publishDate) ||
              toIsoIfTimestamp(data.createdAt) ||
              new Date().toISOString(),
            updatedDate:
              toIsoIfTimestamp(data.updatedDate) ||
              toIsoIfTimestamp(data.updatedAt) ||
              new Date().toISOString(),
            isFeatured: Boolean(data.isFeatured),
            isBreaking: Boolean(data.isBreaking),
            isPopular: Boolean(data.isPopular),
            status: (data.status as NewsArticle['status']) || 'published',
            viewsCount: Number(data.viewsCount || 0),
            seoTitle: (data.seoTitle as string) || undefined,
            metaDescription: (data.metaDescription as string) || undefined,
            focusKeyword: (data.focusKeyword as string) || undefined,
            socialImage: (data.socialImage as string) || undefined,
          };
        });
        remoteArticles.sort(
          (a, b) => new Date(b.publishDate).getTime() - new Date(a.publishDate).getTime()
        );
        if (owner) {
          writeCacheSlice(STORAGE_KEYS.NEWS, remoteArticles);
        } else {
          // Preserve local drafts only if not conflicting; replace published view with cloud
          const localAll = readCacheSlice<NewsArticle[]>(STORAGE_KEYS.NEWS, []);
          const localDrafts = localAll.filter(
            (n) => n.status !== 'published' && !knownRemoteIds.news.has(n.id)
          );
          writeCacheSlice(STORAGE_KEYS.NEWS, [...remoteArticles, ...localDrafts]);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'news');
      }
    )
  );

  // 2. Categories
  const catQuery = owner
    ? collection(db, 'categories')
    : query(collection(db, 'categories'), where('isActive', '==', true));
  activeUnsubs.push(
    onSnapshot(
      catQuery,
      (snap) => {
        if (snap.empty) return;
        knownRemoteIds.categories = new Set(snap.docs.map((d) => d.id));
        const cats = snap.docs
          .map((d) => {
            const data = d.data() as Record<string, unknown>;
            return {
              id: (data.id as string) || d.id,
              name: (data.name as string) || '',
              englishName: (data.englishName as string) || '',
              slug: (data.slug as string) || d.id,
              icon: (data.icon as string) || undefined,
              description: (data.description as string) || undefined,
              order: Number(data.order ?? 0),
              isActive: Boolean(data.isActive),
              showInMenu: Boolean(data.showInMenu),
              color: (data.color as string) || undefined,
            } as Category;
          })
          .sort((a, b) => a.order - b.order);
        writeCacheSlice(STORAGE_KEYS.CATEGORIES, cats);
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'categories');
      }
    )
  );

  // 3. Breaking News
  const brkQuery = owner
    ? collection(db, 'breaking_news')
    : query(collection(db, 'breaking_news'), where('isActive', '==', true));
  activeUnsubs.push(
    onSnapshot(
      brkQuery,
      (snap) => {
        if (snap.empty) return;
        knownRemoteIds.breaking_news = new Set(snap.docs.map((d) => d.id));
        const items = snap.docs
          .map((d) => {
            const data = d.data() as Record<string, unknown>;
            return {
              id: (data.id as string) || d.id,
              title: (data.title as string) || '',
              link: (data.link as string) || undefined,
              newsId: (data.newsId as string) || undefined,
              isActive: Boolean(data.isActive),
              priority: Number(data.priority ?? 1),
              createdAt: toIsoIfTimestamp(data.createdAt) || new Date().toISOString(),
              expiresAt: (data.expiresAt as string) || undefined,
            } as BreakingNewsItem;
          })
          .sort((a, b) => a.priority - b.priority);
        writeCacheSlice(STORAGE_KEYS.BREAKING, items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'breaking_news');
      }
    )
  );

  // 4. Reporters (public profile + optional private contact for owner)
  const repQuery = owner
    ? collection(db, 'reporters')
    : query(collection(db, 'reporters'), where('status', '==', 'active'));
  activeUnsubs.push(
    onSnapshot(
      repQuery,
      async (snap) => {
        if (snap.empty) return;
        knownRemoteIds.reporters = new Set(snap.docs.map((d) => d.id));
        const existingLocal = readCacheSlice<Reporter[]>(STORAGE_KEYS.REPORTERS, []);
        const reps = await Promise.all(
          snap.docs.map(async (d) => {
            const data = d.data() as Record<string, unknown>;
            const prev = existingLocal.find((r) => r.id === d.id);
            let email = prev?.email || '';
            let phone = prev?.phone || '';
            if (owner) {
              try {
                const privSnap = await getDoc(doc(db, 'reporters', d.id, 'private', 'contact'));
                if (privSnap.exists()) {
                  const p = privSnap.data() as Record<string, unknown>;
                  email = (p.email as string) || email;
                  phone = (p.phone as string) || phone;
                }
              } catch {
                // Keep cached contact if unavailable
              }
            }
            return {
              id: (data.id as string) || d.id,
              name: (data.name as string) || '',
              designation: (data.designation as string) || '',
              email,
              phone,
              avatar: (data.avatar as string) || '',
              bio: (data.bio as string) || '',
              articlesCount: Number(data.articlesCount || 0),
              status: (data.status as Reporter['status']) || 'active',
            } as Reporter;
          })
        );
        writeCacheSlice(STORAGE_KEYS.REPORTERS, reps);
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'reporters');
      }
    )
  );

  // 5. Comments
  const cmtQuery = owner
    ? collection(db, 'comments')
    : query(collection(db, 'comments'), where('status', '==', 'approved'));
  activeUnsubs.push(
    onSnapshot(
      cmtQuery,
      (snap) => {
        if (snap.empty) return;
        knownRemoteIds.comments = new Set(snap.docs.map((d) => d.id));
        const comments = snap.docs
          .map((d) => {
            const data = d.data() as Record<string, unknown>;
            return {
              id: (data.id as string) || d.id,
              newsId: (data.newsId as string) || '',
              authorName: (data.authorName as string) || '',
              authorEmail: '',
              content: (data.content as string) || '',
              createdAt: toIsoIfTimestamp(data.createdAt) || new Date().toISOString(),
              status: (data.status as NewsComment['status']) || 'approved',
            } as NewsComment;
          })
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        writeCacheSlice(STORAGE_KEYS.COMMENTS, comments);
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'comments');
      }
    )
  );

  // 6. Global Website Settings
  activeUnsubs.push(
    onSnapshot(
      doc(db, 'website_settings', 'main'),
      (snap) => {
        if (!snap.exists()) return;
        knownRemoteIds.website_settings.add('main');
        const data = snap.data() as Record<string, unknown>;
        const { authorUid: _a, createdAt: _c, updatedAt: _u, ...cleanSettings } = data;
        writeCacheSlice(STORAGE_KEYS.SETTINGS, cleanSettings as unknown as WebsiteSettings);
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'website_settings/main');
      }
    )
  );

  // 7. Adsterra Config
  activeUnsubs.push(
    onSnapshot(
      doc(db, 'adsterra_config', 'main'),
      (snap) => {
        if (!snap.exists()) return;
        knownRemoteIds.adsterra_config.add('main');
        const data = snap.data() as Record<string, unknown>;
        const { authorUid: _a, createdAt: _c, updatedAt: _u, ...cleanAds } = data;
        writeCacheSlice(STORAGE_KEYS.ADSTERRA, cleanAds as unknown as AdsterraConfig);
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'adsterra_config/main');
      }
    )
  );

  // 8. Owner-only protected collections
  if (owner) {
    activeUnsubs.push(
      onSnapshot(
        collection(db, 'staff_users'),
        (snap) => {
          if (snap.empty) return;
          knownRemoteIds.staff_users = new Set(snap.docs.map((d) => d.id));
          const pendingOwnerSync = readPendingOwnerPwSync();
          const staff = snap.docs.map((d) => {
            const data = d.data() as Record<string, unknown>;
            const email = (data.email as string) || '';
            const syncedHash =
              pendingOwnerSync && email.toLowerCase() === pendingOwnerSync.email
                ? pendingOwnerSync.passwordHash
                : (data.passwordHash as string) || '';
            return {
              id: (data.id as string) || d.id,
              name: (data.name as string) || '',
              email,
              role: (data.role as UserAccount['role']) || 'reporter',
              avatar: (data.avatar as string) || '',
              status: (data.status as UserAccount['status']) || 'active',
              passwordHash: syncedHash,
              twoFactorEnabled: Boolean(data.twoFactorEnabled),
              phone: (data.phone as string) || '',
              bio: (data.bio as string) || '',
              createdAt: toIsoIfTimestamp(data.createdAt) || new Date().toISOString(),
              lastLogin: (data.lastLogin as string) || new Date().toISOString(),
            } as UserAccount;
          });
          writeCacheSlice(STORAGE_KEYS.USERS, staff);
        },
        (error) => {
          handleFirestoreError(error, OperationType.GET, 'staff_users');
        }
      )
    );

    activeUnsubs.push(
      onSnapshot(
        collection(db, 'media'),
        (snap) => {
          if (snap.empty) return;
          knownRemoteIds.media = new Set(snap.docs.map((d) => d.id));
          const items = snap.docs.map((d) => {
            const data = d.data() as Record<string, unknown>;
            return {
              id: (data.id as string) || d.id,
              name: (data.name as string) || '',
              url: (data.url as string) || '',
              size: (data.size as string) || '',
              mimeType: (data.mimeType as string) || 'image/jpeg',
              uploadedAt: (data.uploadedAt as string) || new Date().toISOString(),
              caption: (data.caption as string) || undefined,
            } as MediaItem;
          });
          writeCacheSlice(STORAGE_KEYS.MEDIA, items);
        },
        (error) => {
          handleFirestoreError(error, OperationType.GET, 'media');
        }
      )
    );

    activeUnsubs.push(
      onSnapshot(
        collection(db, 'photocards'),
        (snap) => {
          if (snap.empty) return;
          knownRemoteIds.photocards = new Set(snap.docs.map((d) => d.id));
          const items = snap.docs.map((d) => {
            const data = d.data() as Record<string, unknown>;
            return {
              id: (data.id as string) || d.id,
              newsId: (data.newsId as string) || undefined,
              headline: (data.headline as string) || '',
              categoryName: (data.categoryName as string) || '',
              mode: (data.mode as PhotocardItem['mode']) || 'normal',
              size: (data.size as PhotocardItem['size']) || 'landscape',
              template: (data.template as PhotocardItem['template']) || 'editorial_classic',
              config: data.config as PhotocardItem['config'],
              createdAt: toIsoIfTimestamp(data.createdAt) || new Date().toISOString(),
              updatedAt: toIsoIfTimestamp(data.updatedAt),
            } as PhotocardItem;
          });
          writeCacheSlice(STORAGE_KEYS.PHOTOCARDS, items);
        },
        (error) => {
          handleFirestoreError(error, OperationType.GET, 'photocards');
        }
      )
    );

    activeUnsubs.push(
      onSnapshot(
        collection(db, 'photocard_templates'),
        (snap) => {
          if (snap.empty) return;
          knownRemoteIds.photocard_templates = new Set(snap.docs.map((d) => d.id));
          const items = snap.docs.map((d) => {
            const data = d.data() as Record<string, unknown>;
            const { authorUid: _a, ...rest } = data;
            return {
              ...rest,
              id: (data.id as string) || d.id,
              createdAt: toIsoIfTimestamp(data.createdAt) || new Date().toISOString(),
              updatedAt: toIsoIfTimestamp(data.updatedAt),
            } as CustomPhotocardTemplate;
          });
          writeCacheSlice(STORAGE_KEYS.PHOTOCARD_TEMPLATES, items);
        },
        (error) => {
          handleFirestoreError(error, OperationType.GET, 'photocard_templates');
        }
      )
    );

    activeUnsubs.push(
      onSnapshot(
        collection(db, 'audit_logs'),
        (snap) => {
          if (snap.empty) return;
          const logs = snap.docs
            .map((d) => {
              const data = d.data() as Record<string, unknown>;
              return {
                id: (data.id as string) || d.id,
                timestamp: (data.timestamp as string) || toIsoIfTimestamp(data.createdAt) || '',
                userName: (data.userName as string) || '',
                userRole: (data.userRole as string) || '',
                action: (data.action as string) || '',
                details: (data.details as string) || '',
                ip: (data.ip as string) || '',
              } as AuditLog;
            })
            .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
            .slice(0, 100);
          writeCacheSlice(STORAGE_KEYS.AUDIT_LOGS, logs);
        },
        (error) => {
          handleFirestoreError(error, OperationType.GET, 'audit_logs');
        }
      )
    );
  }
}

export async function seedDatabaseToFirestoreIfNeeded(snapshot: {
  categories: Category[];
  reporters: Reporter[];
  news: NewsArticle[];
  breakingNews: BreakingNewsItem[];
  comments: NewsComment[];
  settings: WebsiteSettings;
  adsterra: AdsterraConfig;
  photocardSettings: PhotocardSettings;
  photocards: PhotocardItem[];
  photocardTemplates: CustomPhotocardTemplate[];
  media: MediaItem[];
  users: UserAccount[];
}): Promise<{ seeded: boolean; counts: Record<string, number> }> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || !isVerifiedOwner(user)) {
    return { seeded: false, counts: {} };
  }
  if (seedingInProgress) {
    return { seeded: false, counts: {} };
  }

  seedingInProgress = true;
  const uid = user.uid;
  const counts: Record<string, number> = {};

  try {
    // 1. Ensure /admins/{uid} grant exists
    const adminRef = doc(db, 'admins', uid);
    const adminSnap = await getDoc(adminRef);
    if (!adminSnap.exists()) {
      await setDoc(adminRef, {
        uid,
        email: user.email || FIREBASE_OWNER_EMAIL,
        role: 'super_admin',
        createdAt: serverTimestamp(),
      });
    }

    // Check if categories or settings already populated in Firestore
    const [existingCats, existingSettings] = await Promise.all([
      getDocs(collection(db, 'categories')),
      getDoc(doc(db, 'website_settings', 'main')),
    ]);

    if (!existingCats.empty && existingSettings.exists()) {
      return { seeded: false, counts: {} };
    }

    // Phase 1: Independent Root Collections (Categories, Reporters, Settings, Users, Templates)
    const batch1 = writeBatch(db);

    for (const cat of snapshot.categories) {
      const id = sanitizeFirestoreId(cat.id, 'cat');
      batch1.set(doc(db, 'categories', id), buildCategoryPayload({ ...cat, id }, uid, true));
      knownRemoteIds.categories.add(id);
    }
    counts.categories = snapshot.categories.length;

    for (const rep of snapshot.reporters) {
      const id = sanitizeFirestoreId(rep.id, 'rep');
      batch1.set(doc(db, 'reporters', id), buildReporterPublicPayload({ ...rep, id }, uid, true));
      batch1.set(doc(db, 'reporters', id, 'private', 'contact'), {
        email: clampStr(rep.email || '', 200),
        phone: clampStr(rep.phone || '', 40),
        updatedAt: serverTimestamp(),
      });
      knownRemoteIds.reporters.add(id);
    }
    counts.reporters = snapshot.reporters.length;

    batch1.set(
      doc(db, 'website_settings', 'main'),
      buildWebsiteSettingsPayload(snapshot.settings, uid, true)
    );
    knownRemoteIds.website_settings.add('main');

    batch1.set(
      doc(db, 'adsterra_config', 'main'),
      buildAdsterraPayload(snapshot.adsterra, uid, true)
    );
    knownRemoteIds.adsterra_config.add('main');

    batch1.set(
      doc(db, 'photocard_settings', 'main'),
      buildPhotocardSettingsPayload(snapshot.photocardSettings, uid, true)
    );
    knownRemoteIds.photocard_settings.add('main');

    for (const u of snapshot.users) {
      const id = sanitizeFirestoreId(u.id, 'usr');
      batch1.set(doc(db, 'staff_users', id), buildStaffUserPayload({ ...u, id }, uid, true));
      knownRemoteIds.staff_users.add(id);
    }
    counts.staff_users = snapshot.users.length;

    for (const tpl of snapshot.photocardTemplates) {
      const id = sanitizeFirestoreId(tpl.id, 'tpl');
      batch1.set(
        doc(db, 'photocard_templates', id),
        buildTemplatePayload({ ...tpl, id }, uid, true)
      );
      knownRemoteIds.photocard_templates.add(id);
    }

    await batch1.commit();

    // Phase 2: Dependent Entities (News requires categoryId + reporterId to exist!)
    const validCatIds = new Set(snapshot.categories.map((c) => sanitizeFirestoreId(c.id, 'cat')));
    const validRepIds = new Set(snapshot.reporters.map((r) => sanitizeFirestoreId(r.id, 'rep')));
    const fallbackCatId = Array.from(validCatIds)[0] || 'cat-1';
    const fallbackRepId = Array.from(validRepIds)[0] || 'rep-1';

    const batch2 = writeBatch(db);
    for (const article of snapshot.news) {
      const id = sanitizeFirestoreId(article.id, 'news');
      const safeCat = validCatIds.has(sanitizeFirestoreId(article.categoryId, 'cat'))
        ? sanitizeFirestoreId(article.categoryId, 'cat')
        : fallbackCatId;
      const safeRep = validRepIds.has(sanitizeFirestoreId(article.reporterId, 'rep'))
        ? sanitizeFirestoreId(article.reporterId, 'rep')
        : fallbackRepId;
      batch2.set(
        doc(db, 'news', id),
        buildNewsPayload({ ...article, id, categoryId: safeCat, reporterId: safeRep }, uid, true)
      );
      knownRemoteIds.news.add(id);
    }
    counts.news = snapshot.news.length;

    for (const brk of snapshot.breakingNews) {
      const id = sanitizeFirestoreId(brk.id, 'brk');
      batch2.set(doc(db, 'breaking_news', id), buildBreakingPayload({ ...brk, id }, uid, true));
      knownRemoteIds.breaking_news.add(id);
    }
    counts.breaking_news = snapshot.breakingNews.length;

    for (const med of snapshot.media) {
      const id = sanitizeFirestoreId(med.id, 'med');
      batch2.set(doc(db, 'media', id), buildMediaPayload({ ...med, id }, uid, true));
      knownRemoteIds.media.add(id);
    }

    for (const card of snapshot.photocards) {
      const id = sanitizeFirestoreId(card.id, 'card');
      batch2.set(doc(db, 'photocards', id), buildPhotocardPayload({ ...card, id }, uid, true));
      knownRemoteIds.photocards.add(id);
    }

    await batch2.commit();

    // Phase 3: Comments (requires newsId to exist + batch atomicity with private/info!)
    const validNewsIds = new Set(snapshot.news.map((n) => sanitizeFirestoreId(n.id, 'news')));
    const batch3 = writeBatch(db);
    let commentSeeded = 0;
    for (const cmt of snapshot.comments) {
      const id = sanitizeFirestoreId(cmt.id, 'cmt');
      const newsId = sanitizeFirestoreId(cmt.newsId, 'news');
      if (!validNewsIds.has(newsId)) continue;
      batch3.set(doc(db, 'comments', id), {
        id,
        newsId,
        authorName: clampStr(cmt.authorName || 'পাঠক', 120),
        content: clampStr(cmt.content || '', 2000),
        status: cmt.status || 'approved',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch3.set(doc(db, 'comments', id, 'private', 'info'), {
        authorEmail: clampStr(cmt.authorEmail || 'visitor@local.portal', 200),
        createdAt: serverTimestamp(),
      });
      knownRemoteIds.comments.add(id);
      commentSeeded += 1;
    }
    if (commentSeeded > 0) {
      await batch3.commit();
    }
    counts.comments = commentSeeded;

    return { seeded: true, counts };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seed_database');
  } finally {
    seedingInProgress = false;
  }
}

export const FirebaseSync = {
  init(
    onDataChanged: () => void,
    getSeedSnapshot: () => Parameters<typeof seedDatabaseToFirestoreIfNeeded>[0]
  ): Unsubscribe {
    onSyncUpdateCallback = onDataChanged;
    attachRealtimeListeners(auth.currentUser);

    return onAuthStateChanged(auth, async (firebaseUser) => {
      attachRealtimeListeners(firebaseUser);
      if (firebaseUser && firebaseUser.emailVerified) {
        try {
          const idToken = await firebaseUser.getIdToken();
          await exchangeFirebaseIdTokenForSession(idToken);
        } catch (err) {
          console.warn('Server Bearer session exchange deferred:', err);
        }
      } else {
        clearServerSessionToken();
      }
      if (isVerifiedOwner(firebaseUser)) {
        try {
          await seedDatabaseToFirestoreIfNeeded(getSeedSnapshot());
        } catch (err) {
          console.warn('Firestore initial seed check skipped/deferred:', err);
        }

        const pendingOwnerSync = readPendingOwnerPwSync();
        if (pendingOwnerSync) {
          try {
            const cachedUsers = readCacheSlice<UserAccount[]>(STORAGE_KEYS.USERS, []);
            const ownerAccount = cachedUsers.find(
              (u) => u.email.toLowerCase() === pendingOwnerSync.email
            );
            if (ownerAccount) {
              const saved = await FirebaseSync.saveStaffUser({
                ...ownerAccount,
                passwordHash: pendingOwnerSync.passwordHash,
              });
              if (saved && typeof window !== 'undefined') {
                localStorage.removeItem(PENDING_OWNER_PW_SYNC_KEY);
              }
            }
          } catch (err) {
            console.warn('Pending owner password cloud sync deferred:', err);
          }
        }
      }
    });
  },

  isCloudAuthActive(): boolean {
    return isFirebaseWriteReady();
  },

  getFirebaseUser(): FirebaseUser | null {
    return auth.currentUser;
  },

  async signInWithGoogle(): Promise<{
    success: boolean;
    firebaseUser?: FirebaseUser;
    error?: string;
  }> {
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (!cred.user.emailVerified) {
        await signOut(auth);
        return {
          success: false,
          error: 'আপনার Google অ্যাকাউন্টের ইমেইলটি ভেরিফাইড নয়।',
        };
      }
      return { success: true, firebaseUser: cred.user };
    } catch (err: unknown) {
      const code = typeof (err as { code?: unknown })?.code === 'string' ? (err as { code: string }).code : '';
      const message = err instanceof Error ? err.message : String(err);
      const currentHost = typeof window !== 'undefined' ? window.location.hostname : '';

      if (code === 'auth/popup-closed-by-user' || message.includes('popup-closed-by-user')) {
        return { success: false, error: 'Google সাইন-ইন পপ-আপটি বন্ধ করা হয়েছে।' };
      }
      if (code === 'auth/popup-blocked' || message.includes('popup-blocked')) {
        return {
          success: false,
          error: 'ব্রাউজার বা প্রিভিউ ফ্রেম Google সাইন-ইন পপ-আপ ব্লক করেছে। অনুগ্রহ করে ব্রাউজারে পপ-আপ Allow করুন অথবা নতুন ট্যাবে প্রিভিউ খুলে লগইন করুন।',
        };
      }
      if (code === 'auth/unauthorized-domain' || message.includes('unauthorized-domain')) {
        return {
          success: false,
          error: `এই ডোমেইনটি (${currentHost}) Firebase Authentication → Authorized Domains তালিকায় যুক্ত নেই। Firebase Console-এ ডোমেইনটি যোগ করুন অথবা "পাসওয়ার্ড ভুলে গেছেন?" দিয়ে পাসওয়ার্ড রিসেট করে লগইন করুন।`,
        };
      }
      if (code === 'auth/operation-not-allowed' || message.includes('operation-not-allowed')) {
        return {
          success: false,
          error: 'Firebase Console-এ Google Sign-In প্রোভাইডার চালু (Enable) করা নেই। পাসওয়ার্ড রিসেট অপশন ব্যবহার করে লগইন করুন।',
        };
      }
      if (code === 'auth/cancelled-popup-request') {
        return {
          success: false,
          error: 'আগের Google সাইন-ইন পপ-আপটি বাতিল হয়েছে। অনুগ্রহ করে আবার ক্লিক করুন।',
        };
      }
      return {
        success: false,
        error: `Google সাইন-ইন সম্পন্ন করা যায়নি${code ? ` (${code})` : ''}। বিকল্প হিসেবে "পাসওয়ার্ড ভুলে গেছেন?" ব্যবহার করে পাসওয়ার্ড রিসেট করুন।`,
      };
    }
  },

  async signOutCloud(): Promise<void> {
    try {
      await signOut(auth);
    } catch {
      // Ignore signout error
    }
  },

  async saveNews(article: NewsArticle): Promise<void> {
    const user = auth.currentUser;
    if (!user || !user.emailVerified) return;
    const id = sanitizeFirestoreId(article.id, 'news');
    const ref = doc(db, 'news', id);
    const isExisting = knownRemoteIds.news.has(id);
    try {
      if (isExisting) {
        await updateDoc(ref, buildNewsPayload(article, user.uid, false));
      } else {
        const snap = await getDoc(ref);
        if (snap.exists()) {
          knownRemoteIds.news.add(id);
          await updateDoc(ref, buildNewsPayload(article, user.uid, false));
        } else {
          await setDoc(ref, buildNewsPayload(article, user.uid, true));
          knownRemoteIds.news.add(id);
        }
      }
    } catch (error) {
      handleFirestoreError(error, isExisting ? OperationType.UPDATE : OperationType.CREATE, `news/${id}`);
    }
  },

  async deleteNews(id: string): Promise<void> {
    if (!isFirebaseWriteReady()) return;
    const safeId = sanitizeFirestoreId(id, 'news');
    try {
      await deleteDoc(doc(db, 'news', safeId));
      knownRemoteIds.news.delete(safeId);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `news/${safeId}`);
    }
  },

  async incrementNewsViews(id: string): Promise<void> {
    const safeId = sanitizeFirestoreId(id, 'news');
    try {
      await updateDoc(doc(db, 'news', safeId), {
        viewsCount: increment(1),
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Silently ignore if article is only in local draft cache
    }
  },

  async saveCategory(cat: Category): Promise<void> {
    const user = auth.currentUser;
    if (!user || !user.emailVerified) return;
    const id = sanitizeFirestoreId(cat.id, 'cat');
    const ref = doc(db, 'categories', id);
    try {
      const snap = knownRemoteIds.categories.has(id) ? { exists: () => true } : await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, buildCategoryPayload(cat, user.uid, false));
      } else {
        await setDoc(ref, buildCategoryPayload(cat, user.uid, true));
        knownRemoteIds.categories.add(id);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `categories/${id}`);
    }
  },

  async deleteCategory(id: string): Promise<void> {
    if (!isFirebaseWriteReady()) return;
    const safeId = sanitizeFirestoreId(id, 'cat');
    try {
      await deleteDoc(doc(db, 'categories', safeId));
      knownRemoteIds.categories.delete(safeId);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `categories/${safeId}`);
    }
  },

  async saveBreakingNews(item: BreakingNewsItem): Promise<void> {
    const user = auth.currentUser;
    if (!user || !user.emailVerified) return;
    const id = sanitizeFirestoreId(item.id, 'brk');
    const ref = doc(db, 'breaking_news', id);
    try {
      const snap = knownRemoteIds.breaking_news.has(id) ? { exists: () => true } : await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, buildBreakingPayload(item, user.uid, false));
      } else {
        await setDoc(ref, buildBreakingPayload(item, user.uid, true));
        knownRemoteIds.breaking_news.add(id);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `breaking_news/${id}`);
    }
  },

  async deleteBreakingNews(id: string): Promise<void> {
    if (!isFirebaseWriteReady()) return;
    const safeId = sanitizeFirestoreId(id, 'brk');
    try {
      await deleteDoc(doc(db, 'breaking_news', safeId));
      knownRemoteIds.breaking_news.delete(safeId);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `breaking_news/${safeId}`);
    }
  },

  async saveReporter(rep: Reporter): Promise<void> {
    const user = auth.currentUser;
    if (!user || !user.emailVerified) return;
    const id = sanitizeFirestoreId(rep.id, 'rep');
    const ref = doc(db, 'reporters', id);
    try {
      const snap = knownRemoteIds.reporters.has(id) ? { exists: () => true } : await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, buildReporterPublicPayload(rep, user.uid, false));
      } else {
        await setDoc(ref, buildReporterPublicPayload(rep, user.uid, true));
        knownRemoteIds.reporters.add(id);
      }
      if (isVerifiedOwner(user)) {
        await setDoc(doc(db, 'reporters', id, 'private', 'contact'), {
          email: clampStr(rep.email || '', 200),
          phone: clampStr(rep.phone || '', 40),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `reporters/${id}`);
    }
  },

  async deleteReporter(id: string): Promise<void> {
    if (!isFirebaseWriteReady()) return;
    const safeId = sanitizeFirestoreId(id, 'rep');
    try {
      await deleteDoc(doc(db, 'reporters', safeId, 'private', 'contact')).catch(() => {});
      await deleteDoc(doc(db, 'reporters', safeId));
      knownRemoteIds.reporters.delete(safeId);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `reporters/${safeId}`);
    }
  },

  async saveComment(comment: NewsComment): Promise<void> {
    const id = sanitizeFirestoreId(comment.id, 'cmt');
    const newsId = sanitizeFirestoreId(comment.newsId, 'news');
    const ref = doc(db, 'comments', id);
    try {
      const snap = knownRemoteIds.comments.has(id) ? { exists: () => true } : await getDoc(ref);
      if (snap.exists() && isFirebaseWriteReady()) {
        await updateDoc(ref, {
          status: comment.status,
          content: clampStr(comment.content || '', 2000),
          updatedAt: serverTimestamp(),
        });
      } else if (!snap.exists()) {
        // Enforce pending on public unauthenticated creation, atomic batch with private/info
        const batch = writeBatch(db);
        const targetStatus = isVerifiedOwner(auth.currentUser) ? comment.status : 'pending';
        batch.set(ref, {
          id,
          newsId,
          authorName: clampStr(comment.authorName || 'পাঠক', 120),
          content: clampStr(comment.content || '', 2000),
          status: targetStatus,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, 'comments', id, 'private', 'info'), {
          authorEmail: clampStr(comment.authorEmail || 'visitor@local.portal', 200),
          createdAt: serverTimestamp(),
        });
        await batch.commit();
        knownRemoteIds.comments.add(id);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `comments/${id}`);
    }
  },

  async deleteComment(id: string): Promise<void> {
    if (!isFirebaseWriteReady()) return;
    const safeId = sanitizeFirestoreId(id, 'cmt');
    try {
      await deleteDoc(doc(db, 'comments', safeId, 'private', 'info')).catch(() => {});
      await deleteDoc(doc(db, 'comments', safeId));
      knownRemoteIds.comments.delete(safeId);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `comments/${safeId}`);
    }
  },

  async saveWebsiteSettings(settings: WebsiteSettings): Promise<void> {
    const user = auth.currentUser;
    if (!user || !user.emailVerified) return;
    const ref = doc(db, 'website_settings', 'main');
    try {
      const snap = knownRemoteIds.website_settings.has('main')
        ? { exists: () => true }
        : await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, buildWebsiteSettingsPayload(settings, user.uid, false));
      } else {
        await setDoc(ref, buildWebsiteSettingsPayload(settings, user.uid, true));
        knownRemoteIds.website_settings.add('main');
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'website_settings/main');
    }
  },

  async saveAdsterraConfig(config: AdsterraConfig): Promise<void> {
    const user = auth.currentUser;
    if (!user || !user.emailVerified) return;
    const ref = doc(db, 'adsterra_config', 'main');
    try {
      const snap = knownRemoteIds.adsterra_config.has('main')
        ? { exists: () => true }
        : await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, buildAdsterraPayload(config, user.uid, false));
      } else {
        await setDoc(ref, buildAdsterraPayload(config, user.uid, true));
        knownRemoteIds.adsterra_config.add('main');
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'adsterra_config/main');
    }
  },

  async savePhotocardSettings(settings: PhotocardSettings): Promise<void> {
    const user = auth.currentUser;
    if (!user || !user.emailVerified) return;
    const ref = doc(db, 'photocard_settings', 'main');
    try {
      const snap = knownRemoteIds.photocard_settings.has('main')
        ? { exists: () => true }
        : await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, buildPhotocardSettingsPayload(settings, user.uid, false));
      } else {
        await setDoc(ref, buildPhotocardSettingsPayload(settings, user.uid, true));
        knownRemoteIds.photocard_settings.add('main');
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'photocard_settings/main');
    }
  },

  async savePhotocard(card: PhotocardItem): Promise<void> {
    const user = auth.currentUser;
    if (!user || !user.emailVerified) return;
    const id = sanitizeFirestoreId(card.id, 'card');
    const ref = doc(db, 'photocards', id);
    try {
      const snap = knownRemoteIds.photocards.has(id) ? { exists: () => true } : await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, buildPhotocardPayload(card, user.uid, false));
      } else {
        await setDoc(ref, buildPhotocardPayload(card, user.uid, true));
        knownRemoteIds.photocards.add(id);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `photocards/${id}`);
    }
  },

  async deletePhotocard(id: string): Promise<void> {
    if (!isFirebaseWriteReady()) return;
    const safeId = sanitizeFirestoreId(id, 'card');
    try {
      await deleteDoc(doc(db, 'photocards', safeId));
      knownRemoteIds.photocards.delete(safeId);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `photocards/${safeId}`);
    }
  },

  async savePhotocardTemplate(tmpl: CustomPhotocardTemplate): Promise<void> {
    const user = auth.currentUser;
    if (!user || !user.emailVerified) return;
    const id = sanitizeFirestoreId(tmpl.id, 'tpl');
    const ref = doc(db, 'photocard_templates', id);
    try {
      const snap = knownRemoteIds.photocard_templates.has(id)
        ? { exists: () => true }
        : await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, buildTemplatePayload(tmpl, user.uid, false));
      } else {
        await setDoc(ref, buildTemplatePayload(tmpl, user.uid, true));
        knownRemoteIds.photocard_templates.add(id);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `photocard_templates/${id}`);
    }
  },

  async deletePhotocardTemplate(id: string): Promise<void> {
    if (!isFirebaseWriteReady()) return;
    const safeId = sanitizeFirestoreId(id, 'tpl');
    try {
      await deleteDoc(doc(db, 'photocard_templates', safeId));
      knownRemoteIds.photocard_templates.delete(safeId);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `photocard_templates/${safeId}`);
    }
  },

  async saveMedia(media: MediaItem): Promise<void> {
    const user = auth.currentUser;
    if (!user || !user.emailVerified) return;
    const id = sanitizeFirestoreId(media.id, 'med');
    const ref = doc(db, 'media', id);
    try {
      const snap = knownRemoteIds.media.has(id) ? { exists: () => true } : await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, buildMediaPayload(media, user.uid, false));
      } else {
        await setDoc(ref, buildMediaPayload(media, user.uid, true));
        knownRemoteIds.media.add(id);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `media/${id}`);
    }
  },

  async deleteMedia(id: string): Promise<void> {
    if (!isFirebaseWriteReady()) return;
    const safeId = sanitizeFirestoreId(id, 'med');
    try {
      await deleteDoc(doc(db, 'media', safeId));
      knownRemoteIds.media.delete(safeId);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `media/${safeId}`);
    }
  },

  async saveStaffUser(staffUser: UserAccount): Promise<boolean> {
    const user = auth.currentUser;
    if (!user || !user.emailVerified || !isVerifiedOwner(user)) return false;
    const id = sanitizeFirestoreId(staffUser.id, 'usr');
    const ref = doc(db, 'staff_users', id);
    try {
      const snap = knownRemoteIds.staff_users.has(id) ? { exists: () => true } : await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, buildStaffUserPayload(staffUser, user.uid, false));
      } else {
        await setDoc(ref, buildStaffUserPayload(staffUser, user.uid, true));
        knownRemoteIds.staff_users.add(id);
      }
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `staff_users/${id}`);
      return false;
    }
  },

  async deleteStaffUser(id: string): Promise<void> {
    const user = auth.currentUser;
    if (!user || !user.emailVerified || !isVerifiedOwner(user)) return;
    const safeId = sanitizeFirestoreId(id, 'usr');
    try {
      await deleteDoc(doc(db, 'staff_users', safeId));
      knownRemoteIds.staff_users.delete(safeId);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `staff_users/${safeId}`);
    }
  },

  async addAuditLog(log: AuditLog): Promise<void> {
    const user = auth.currentUser;
    if (!user || !user.emailVerified) return;
    const id = sanitizeFirestoreId(log.id, 'log');
    try {
      await setDoc(doc(db, 'audit_logs', id), {
        id,
        timestamp: clampStr(log.timestamp || new Date().toISOString(), 64),
        userName: clampStr(log.userName || 'Staff', 160),
        userRole: clampStr(log.userRole || 'admin', 40),
        action: clampStr(log.action || 'Action', 120),
        details: clampStr(log.details || '', 1000),
        ip: clampStr(log.ip || '103.145.22.4', 80),
        authorUid: user.uid,
        createdAt: serverTimestamp(),
      });
    } catch {
      // Audit log background sync should not break UX if user is non-staff or offline
    }
  },
};
