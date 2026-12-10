import React, { useState, useRef, useEffect } from 'react';
import { ensureServerSessionReady, getAuthHeaders } from '../../utils/authSession';
import {
  Sparkles,
  Image as ImageIcon,
  Upload,
  Download,
  Share2,
  Trash2,
  Edit3,
  Copy,
  Check,
  RefreshCw,
  Sliders,
  Layers,
  ShieldCheck,
  CheckCircle,
  AlertCircle,
  ZoomIn,
  Move,
  Type,
  Eye,
  FileText,
  ExternalLink,
  Settings,
  Plus,
  HelpCircle,
  FolderOpen,
  Bookmark,
  BookmarkPlus,
  Palette,
  LayoutTemplate,
  Tag,
  RotateCcw,
  Quote,
  User,
  Scissors,
  Wand2,
  Video,
} from 'lucide-react';
import {
  Category,
  NewsArticle,
  UserAccount,
  PhotocardItem,
  PhotocardDesignConfig,
  PhotocardMode,
  PhotocardSize,
  PhotocardTemplate,
  BengaliFontFamily,
  PhotocardSettings,
  CustomPhotocardTemplate,
} from '../../types/news';
import { StorageService } from '../../services/storage';
import { PhotocardCanvas, PhotocardCanvasRef } from './PhotocardCanvas';
import { TemplateLibrary } from './TemplateLibrary';
import {
  convertUnicodeToBijoy,
  convertBijoyToUnicode,
  isBrokenBengaliText,
  fixBrokenBengaliText,
} from '../../utils/bengaliConverter';
import {
  removeImageBackgroundAi,
  renderCutoutWithPolygon,
  renderFeatherFade,
  loadImageSafely,
  SAMPLE_TRANSPARENT_PORTRAITS,
  DEFAULT_TRANSPARENT_SPEAKER,
} from '../../utils/backgroundRemover';

interface PhotocardStudioProps {
  categories: Category[];
  allNews: NewsArticle[];
  currentUser: UserAccount;
  initialNewsArticle?: NewsArticle | null;
  onOpenNewsDetails?: (article: NewsArticle) => void;
  onNavigateToVideoStudio?: () => void;
}

export const PhotocardStudio: React.FC<PhotocardStudioProps> = ({
  categories,
  allNews,
  currentUser,
  initialNewsArticle,
  onOpenNewsDetails,
  onNavigateToVideoStudio,
}) => {
  const [activeTab, setActiveTab] = useState<'editor' | 'library' | 'templates' | 'settings'>('editor');
  const canvasRef = useRef<PhotocardCanvasRef>(null);

  // Settings state
  const [studioSettings, setStudioSettings] = useState<PhotocardSettings>(
    StorageService.getPhotocardSettings()
  );

  // Active Design Config State
  const [config, setConfig] = useState<PhotocardDesignConfig>({
    headline:
      initialNewsArticle?.title ||
      'মেঘনা সেতুতে নতুন দিগন্ত: ঢাকা-চট্টগ্রাম ও দক্ষিণাঞ্চলের যোগাযোগ সহজতর হচ্ছে',
    description:
      initialNewsArticle?.shortDescription ||
      'অনুমোদিত নকশায় আধুনিক ৪ লেনের এক্সপ্রেস সেতু নির্মিত হবে। সময় বাঁচবে আড়াই ঘণ্টা।',
    categoryName:
      categories.find((c) => c.id === initialNewsArticle?.categoryId)?.name ||
      categories[0]?.name ||
      'জাতীয়',
    mode: (studioSettings.defaultMode as PhotocardMode) || 'normal',
    template: (studioSettings.defaultTemplate as PhotocardTemplate) || 'editorial_classic',
    size: (studioSettings.defaultSize as PhotocardSize) || 'square',
    imageUrl:
      initialNewsArticle?.featuredImage ||
      'https://images.unsplash.com/photo-1545558014-8692077e9b5c?w=1200&h=800&fit=crop',
    imageScale: 1.05,
    imagePositionX: 0,
    imagePositionY: 0,
    bgOverlayDarkness: 0.65,
    fontFamily: (studioSettings.defaultFont as BengaliFontFamily) || 'Hind Siliguri',
    headlineFontSize: 46,
    textColor: '#FFFFFF',
    accentColor: '#E31E24',
    showLogo: true,
    logoPosition: 'top-left',
    logoHighlight: true,
    logoBgStyle: 'clean',
    showDate: true,
    showCategory: true,
    showFooter: true,
    footerText: studioSettings.footerText || 'সত্যের পথে, মানুষের সাথে',
    factCheckVerdict: 'মিথ্যা / ভুয়া',
    factCheckEvidence: 'দাবিটি সম্পূর্ণ ভিত্তিহীন ও তথ্যগতভাবে ভুল।',
    speakerName: 'মাসুম আহমেদ',
    speakerTitle: 'অনলাইন অ্যাক্টিভিস্ট',
    quoteSource: 'সূত্র: ফেসবুক পোস্ট',
    highlightWords: 'শিবিরের সাথে কখনো পল্ট নিবেন না!',
    speakerPhotoUrl: DEFAULT_TRANSPARENT_SPEAKER,
    speakerOriginalPhotoUrl: DEFAULT_TRANSPARENT_SPEAKER,
    speakerAutoCutout: true,
    speakerCutoutTolerance: 32,
    showQrVerification: true,
    qrPosition: 'bottom-right',
    qrLabel: 'স্ক্যান করে সত্যতা যাচাই করুন',
    dateText: new Date().toLocaleDateString('bn-BD', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }),
  });

  // Background removal state
  const [isRemovingBackground, setIsRemovingBackground] = useState(false);

  // Background removal handler using Gemini AI Vision
  const handleAutoBackgroundRemoval = async (
    sourceUrl: string,
    options?: {
      mode?: 'ai_cutout' | 'feather_fade' | 'original' | 'cutout';
      padding?: number;
      blur?: number;
      forceReAnalyze?: boolean;
    }
  ) => {
    if (!sourceUrl) return;
    setIsRemovingBackground(true);
    setStatusMessage(null);
    try {
      const targetMode = options?.mode || config.speakerBlendMode || 'ai_cutout';

      if (targetMode === 'original') {
        const orig = config.speakerOriginalPhotoUrl || sourceUrl;
        setConfig((prev) => ({
          ...prev,
          speakerPhotoUrl: orig,
          imageUrl: orig,
          speakerAutoCutout: false,
          speakerBlendMode: 'original',
        }));
        setStatusMessage({ type: 'success', text: 'মূল ছবি কার্ডে প্রদর্শিত হচ্ছে।' });
        return;
      }

      // If we already have the AI polygon and user is just tweaking padding/blur sliders:
      if (!options?.forceReAnalyze && config.speakerAiPolygon && config.speakerAiPolygon.length >= 10 && targetMode === 'ai_cutout') {
        const img = await loadImageSafely(config.speakerOriginalPhotoUrl || sourceUrl);
        const newPad = options?.padding !== undefined ? options.padding : (config.speakerFeatherMargin ?? 3);
        const newBlur = options?.blur !== undefined ? options.blur : (config.speakerFeatherBlur ?? 2.5);
        const png = renderCutoutWithPolygon(img, config.speakerAiPolygon, {
          padding: newPad,
          blur: newBlur,
          fadeBottom: true,
        });

        setConfig((prev) => ({
          ...prev,
          speakerPhotoUrl: png,
          imageUrl: png,
          speakerFeatherMargin: newPad,
          speakerFeatherBlur: newBlur,
          speakerBlendMode: 'ai_cutout',
          speakerAutoCutout: true,
        }));
        setStatusMessage({ type: 'success', text: '✨ এআই কাটআউট অ্যাডজাস্টমেন্ট সম্পন্ন হয়েছে!' });
        return;
      }

      // Full AI Segmentation with In-Browser Neural AI & Gemini Vision
      const result = await removeImageBackgroundAi(sourceUrl, {
        mode: targetMode === 'feather_fade' ? 'feather_fade' : 'ai_cutout',
        padding: options?.padding ?? config.speakerFeatherMargin ?? 3,
        blur: options?.blur ?? config.speakerFeatherBlur ?? 2.5,
        fadeBottom: true,
      });

      setConfig((prev) => ({
        ...prev,
        speakerPhotoUrl: result.dataUrl,
        imageUrl: result.dataUrl,
        speakerOriginalPhotoUrl: prev.speakerOriginalPhotoUrl || sourceUrl,
        speakerAiPolygon: result.polygon || prev.speakerAiPolygon,
        speakerBlendMode: result.modeUsed === 'smart_feather' ? 'feather_fade' : 'ai_cutout',
        speakerAutoCutout: true,
        // Auto-adjust scale & position to fit seamlessly into the quote card halo
        imageScale: 1.05,
        imagePositionX: 0,
        imagePositionY: 0,
      }));

      setStatusMessage({
        type: 'success',
        text: result.modeUsed === 'neural_ai'
          ? '✨ অটো নিউরাল এআই দিয়ে ব্যাকগ্রাউন্ড রিমুভ করে স্বচ্ছ PNG তৈরি ও কার্ডে অটো-অ্যাডজাস্ট করা হয়েছে!'
          : result.modeUsed === 'gemini_ai'
          ? '✨ Gemini AI দিয়ে মানুষ ও পোশাক শনাক্ত করে নিখুঁত স্বচ্ছ পোর্ট্রেট কার্ডে অটো-অ্যাডজাস্ট করা হয়েছে!'
          : '🌫️ সফট স্টুডিও পোর্ট্রেট ব্লেন্ডিং ও অটো-সেন্টারিং প্রয়োগ করা হয়েছে।',
      });
    } catch (err: any) {
      console.error('Auto BG removal failed:', err);
      setStatusMessage({
        type: 'error',
        text: 'স্বয়ংক্রিয় ব্যাকগ্রাউন্ড রিমুভ প্রক্রিয়াকরণে সমস্যা হয়েছে। সফট ব্লেন্ডার সক্রিয় রয়েছে।',
      });
    } finally {
      setIsRemovingBackground(false);
    }
  };

  // AI & Generation States
  const [isAiAnalyzing, setIsAiAnalyzing] = useState(false);
  const [aiAnalysisResult, setAiAnalysisResult] = useState<any | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [photocardsList, setPhotocardsList] = useState<PhotocardItem[]>(StorageService.getPhotocards());
  const [templatesList, setTemplatesList] = useState<CustomPhotocardTemplate[]>(StorageService.getPhotocardTemplates());
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('all');
  const [isSaveTemplateModalOpen, setIsSaveTemplateModalOpen] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [previewScale, setPreviewScale] = useState(0.46);

  // Sync with initial article if passed
  useEffect(() => {
    if (initialNewsArticle) {
      setConfig((prev) => ({
        ...prev,
        headline: initialNewsArticle.title,
        description: initialNewsArticle.shortDescription || '',
        imageUrl: initialNewsArticle.featuredImage || prev.imageUrl,
        categoryName: categories.find((c) => c.id === initialNewsArticle.categoryId)?.name || prev.categoryName,
      }));
    }
  }, [initialNewsArticle, categories]);

  // Handle Photo File Upload
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setStatusMessage({ type: 'error', text: 'শুধুমাত্র ছবি ফাইল (JPG, PNG, WebP) আপলোড করুন।' });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      setConfig((prev) => ({
        ...prev,
        imageUrl: result,
      }));
      setStatusMessage({ type: 'success', text: 'ছবি সফলভাবে সংযুক্ত হয়েছে।' });
    };
    reader.readAsDataURL(file);
  };

  // AI Design Engine Call
  const handleAiAutoDesign = async () => {
    if (!config.headline.trim()) {
      setStatusMessage({ type: 'error', text: 'অনুগ্রহ করে সংবাদের শিরোনাম লিখুন।' });
      return;
    }

    setIsAiAnalyzing(true);
    setStatusMessage(null);

    try {
      await ensureServerSessionReady();
      const res = await fetch('/api/ai/analyze-photocard', {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          headline: config.headline,
          description: config.description,
          categoryName: config.categoryName,
          mode: config.mode,
          imageBase64: config.imageUrl.startsWith('data:image') ? config.imageUrl : undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'এআই ডিজাইন বিশ্লেষণ ব্যর্থ হয়েছে।');
      }

      const rec = data.data;
      setAiAnalysisResult(rec);

      // Apply AI recommendations to current configuration
      setConfig((prev) => ({
        ...prev,
        headline: rec.formattedHeadline || prev.headline,
        description: rec.punchline || prev.description,
        template: rec.recommendedTemplate || prev.template,
        bgOverlayDarkness: rec.recommendedOverlayDarkness || prev.bgOverlayDarkness,
        accentColor: rec.accentColor || prev.accentColor,
        factCheckVerdict: rec.suggestedVerdict || prev.factCheckVerdict,
        imagePositionY: rec.recommendedCrop === 'top' ? -20 : rec.recommendedCrop === 'bottom' ? 20 : 0,
      }));

      setStatusMessage({
        type: 'success',
        text: '✨ সত্যবার্তা২৪ এআই সফলভাবে ফটোর বিষয়বস্তু ও শিরোনাম বিশ্লেষণ করে প্রিমিয়াম ডিজাইন প্রস্তুত করেছে!',
      });
    } catch (err: any) {
      console.error(err);
      setStatusMessage({ type: 'error', text: err.message || 'এআই ডিজাইন সার্ভারে সংযোগে সমস্যা হয়েছে।' });
    } finally {
      setIsAiAnalyzing(false);
    }
  };

  // Download High-Resolution Photocard
  const handleDownload = async (format: 'png' | 'jpeg', customScale?: number) => {
    if (!canvasRef.current) return;
    setIsDownloading(true);
    try {
      const ext = format === 'jpeg' ? 'jpg' : 'png';
      const cleanSlug = config.headline.slice(0, 30).replace(/[^a-zA-Z0-9\u0980-\u09FF]/g, '-');
      const scale = customScale || config.exportScale || 2;
      const resLabel = scale === 3 ? '3240p-broadcast' : scale === 2 ? '2160p-4k' : '1080p-hd';
      const filename = `shottobarta24-${cleanSlug}-${resLabel}-${Date.now()}.${ext}`;
      await canvasRef.current.downloadImage(filename, format, scale);
      setStatusMessage({
        type: 'success',
        text: `উচ্চ রেজোলিউশন (${scale}x - ${scale === 3 ? '৩২৪০p ব্রডকাস্ট' : scale === 2 ? '২১৬০p 4K Ultra HD' : '১০৮০p HD'}) ${format.toUpperCase()} ডাউনলোড সম্পন্ন হয়েছে!`,
      });
    } catch (err) {
      console.error(err);
      setStatusMessage({ type: 'error', text: 'ডাউনলোডে সমস্যা দেখা দিয়েছে।' });
    } finally {
      setIsDownloading(false);
    }
  };

  // Save to Library
  const handleSaveToLibrary = async () => {
    if (!canvasRef.current) return;
    try {
      const dataUrl = await canvasRef.current.exportImage('png', 0.92);
      const newCard: PhotocardItem = {
        id: `card-${Date.now()}`,
        newsId: initialNewsArticle?.id,
        headline: config.headline,
        categoryName: config.categoryName,
        mode: config.mode,
        size: config.size,
        template: config.template,
        config: { ...config },
        previewDataUrl: dataUrl,
        createdAt: new Date().toISOString(),
      };

      StorageService.savePhotocard(newCard, currentUser);
      setPhotocardsList(StorageService.getPhotocards());
      setStatusMessage({ type: 'success', text: 'ফটো কার্ডটি লাইব্রেরিতে সফলভাবে সংরক্ষিত হয়েছে!' });
    } catch (err) {
      console.error(err);
      setStatusMessage({ type: 'error', text: 'সংরক্ষণ ব্যর্থ হয়েছে।' });
    }
  };

  // Delete from Library
  const handleDeleteCard = (id: string) => {
    if (confirm('আপনি কি এই ফটো কার্ডটি মুছে ফেলতে চান?')) {
      StorageService.deletePhotocard(id, currentUser);
      setPhotocardsList(StorageService.getPhotocards());
      setStatusMessage({ type: 'success', text: 'ফটো কার্ড অপসারিত হয়েছে।' });
    }
  };

  // Load Card from Library into Editor
  const handleLoadCard = (card: PhotocardItem) => {
    setConfig({ ...card.config });
    setActiveTab('editor');
    setStatusMessage({ type: 'success', text: `"${card.headline.slice(0, 25)}..." এডিটরে লোড করা হয়েছে।` });
  };

  // --- TEMPLATE LIBRARY ACTIONS ---
  const applyTemplate = (template: CustomPhotocardTemplate, switchTab: boolean = true) => {
    setConfig((prev) => ({
      ...prev,
      template: template.template,
      mode: template.mode,
      fontFamily: template.fontFamily,
      headlineFontSize: template.headlineFontSize,
      accentColor: template.accentColor,
      bgOverlayDarkness: template.bgOverlayDarkness,
      showLogo: template.showLogo,
      logoPosition: template.logoPosition,
      showCategory: template.showCategory,
      showDate: template.showDate,
      showFooter: template.showFooter,
      // If fact check template is applied, ensure verdict is set
      factCheckVerdict: template.mode === 'fact_check' ? (prev.factCheckVerdict || 'মিথ্যা / ভুয়া') : prev.factCheckVerdict,
    }));

    if (switchTab) {
      setActiveTab('editor');
    }

    setStatusMessage({
      type: 'success',
      text: `✨ "${template.name}" টেমপ্লেটের লেআউট ও কালার স্কিম সফলভাবে প্রয়োগ করা হয়েছে!`,
    });
  };

  const openSaveTemplateModal = () => {
    setIsSaveTemplateModalOpen(true);
  };

  const handleDeleteTemplate = (id: string, name: string) => {
    if (confirm(`আপনি কি "${name}" টেমপ্লেটটি স্থায়ীভাবে মুছে ফেলতে চান?`)) {
      StorageService.deletePhotocardTemplate(id, currentUser);
      setTemplatesList(StorageService.getPhotocardTemplates());
      setStatusMessage({ type: 'success', text: `"${name}" টেমপ্লেট মুছে ফেলা হয়েছে।` });
    }
  };

  const handleResetTemplates = () => {
    if (confirm('আপনি কি সব টেমপ্লেট রিসেট করে সত্যবার্তা২৪-এর অফিশিয়াল ডিফল্ট অবস্থায় ফিরিয়ে নিতে চান?')) {
      const reset = StorageService.resetPhotocardTemplates();
      setTemplatesList(reset);
      setStatusMessage({ type: 'success', text: 'সকল ক্যাটাগরির ডিফল্ট টেমপ্লেট সফলভাবে রিস্টোর হয়েছে।' });
    }
  };

  // Save Studio Settings
  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    StorageService.savePhotocardSettings(studioSettings, currentUser);
    setStatusMessage({ type: 'success', text: 'ফটো কার্ড স্টুডিও সেটিংস সফলভাবে সংরক্ষিত হয়েছে!' });
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-linear-to-r from-[#0B2C6B] via-[#0F1E42] to-[#E31E24] text-white p-6 rounded-xl shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-red-200 mb-1">
            <Sparkles className="w-5 h-5 text-amber-400 animate-pulse" />
            <span className="text-xs font-mono font-bold tracking-widest uppercase">
              SHOTTOBARTA24 AI PHOTOCARD STUDIO
            </span>
          </div>
          <h2 className="font-serif-bn text-2xl md:text-3xl font-black">
            এআই ফটো কার্ড স্টুডিও ও গ্রাফিক জেনারেটর
          </h2>
          <p className="text-xs text-slate-200 mt-1 max-w-2xl leading-relaxed">
            ছবি ও শিরোনাম দিন—সত্যবার্তা২৪ এআই স্বয়ংক্রিয়ভাবে প্রমিত বাংলা টাইপোগ্রাফি, আকর্ষণীয় ফ্রেম ও সত্যতা যাচাইয়ের সিলমোহর সহ আন্তর্জাতিক মানের সোশ্যাল মিডিয়া ফটো কার্ড তৈরি করবে।
          </p>
        </div>

        {/* Tab Switcher Buttons */}
        <div className="flex flex-wrap items-center gap-1.5 bg-black/40 p-1 rounded-lg border border-white/10 shrink-0 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('editor')}
            className={`px-3 py-1.5 rounded transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'editor' ? 'bg-[#E31E24] text-white font-bold shadow-xs' : 'text-neutral-300 hover:text-white'
            }`}
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>স্টুডিও ও এডিটর</span>
          </button>

          <button
            onClick={() => setActiveTab('templates')}
            className={`px-3 py-1.5 rounded transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'templates' ? 'bg-[#E31E24] text-white font-bold shadow-xs' : 'text-neutral-300 hover:text-white'
            }`}
          >
            <LayoutTemplate className="w-3.5 h-3.5" />
            <span>টেমপ্লেট লাইব্রেরি ({templatesList.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('library')}
            className={`px-3 py-1.5 rounded transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'library' ? 'bg-[#E31E24] text-white font-bold shadow-xs' : 'text-neutral-300 hover:text-white'
            }`}
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span>সংরক্ষিত কার্ড ({photocardsList.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('settings')}
            className={`px-3 py-1.5 rounded transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'settings' ? 'bg-[#E31E24] text-white font-bold shadow-xs' : 'text-neutral-300 hover:text-white'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            <span>সেটিংস</span>
          </button>

          {onNavigateToVideoStudio && (
            <button
              onClick={onNavigateToVideoStudio}
              className="px-3 py-1.5 rounded transition-all cursor-pointer flex items-center gap-1.5 bg-gradient-to-r from-red-600 to-rose-700 hover:from-red-500 hover:to-rose-600 text-white font-bold shadow-xs"
              title="টিভি ভিডিও নিউজ থাম্বনেইল স্টুডিও খুলুন"
            >
              <Video className="w-3.5 h-3.5" />
              <span>টিভি ভিডিও স্টুডিও &rarr;</span>
            </button>
          )}
        </div>
      </div>

      {/* Global Status Message */}
      {statusMessage && (
        <div
          className={`p-3.5 rounded-lg text-xs flex items-center justify-between gap-2 shadow-xs transition-all ${
            statusMessage.type === 'success'
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-800 font-medium'
              : 'bg-red-50 border border-red-200 text-red-700 font-medium'
          }`}
        >
          <div className="flex items-center gap-2">
            {statusMessage.type === 'success' ? (
              <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            )}
            <span>{statusMessage.text}</span>
          </div>
          <button
            onClick={() => setStatusMessage(null)}
            className="text-neutral-500 hover:text-neutral-800 text-xs font-bold cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 1: STUDIO & LIVE WYSIWYG EDITOR */}
      {/* ========================================================= */}
      {activeTab === 'editor' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT COLUMN: CONTROLS & AI GENERATOR (5 Cols) */}
          <div className="lg:col-span-5 space-y-5 bg-white p-5 rounded-xl border border-neutral-200 shadow-xs">
            {/* Mode Selector: Normal vs Fact Check vs Quote */}
            <div>
              <label className="block text-xs font-bold text-neutral-800 mb-2">
                ফটো কার্ডের মোড নির্বাচন করুন *
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() =>
                    setConfig((prev) => ({
                      ...prev,
                      mode: 'normal',
                      template: 'editorial_classic',
                    }))
                  }
                  className={`p-2.5 rounded-lg border text-left cursor-pointer transition-all flex items-start gap-2 ${
                    config.mode === 'normal'
                      ? 'border-[#E31E24] bg-red-50/70 text-[#E31E24] shadow-xs'
                      : 'border-neutral-200 hover:bg-neutral-50 text-neutral-700'
                  }`}
                >
                  <FileText className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block text-xs">সাধারণ সংবাদ</span>
                    <span className="text-[10px] text-neutral-500 font-normal">
                      জাতীয়, রাজনীতি, খেলা ও ফিচার
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setConfig((prev) => ({
                      ...prev,
                      mode: 'fact_check',
                      template: 'fact_check_standard',
                      categoryName: 'তথ্য যাচাই',
                    }))
                  }
                  className={`p-2.5 rounded-lg border text-left cursor-pointer transition-all flex items-start gap-2 ${
                    config.mode === 'fact_check'
                      ? 'border-[#E31E24] bg-red-50/70 text-[#E31E24] shadow-xs'
                      : 'border-neutral-200 hover:bg-neutral-50 text-neutral-700'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block text-xs">তথ্য যাচাই</span>
                    <span className="text-[10px] text-neutral-500 font-normal">
                      গুজব ও ভেরিফিকেশন স্ট্যাম্প
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setConfig((prev) => ({
                      ...prev,
                      mode: 'quote',
                      template: 'quote_spotlight',
                      categoryName: 'বক্তব্য ও উক্তি',
                      headline: prev.headline.includes('মেঘনা সেতু')
                        ? 'ভাইয়ারা, শিবিরের সাথে কখনো পল্ট নিবেন না! কারণ এই শিবির ১০ টাকার সিঙ্গাড়ার ভাউচারও যত্ন করে সেইভ করে রাখে! সাবধান!'
                        : prev.headline,
                      highlightWords: prev.highlightWords || 'শিবিরের সাথে কখনো পল্ট নিবেন না!',
                      speakerName: prev.speakerName || 'মাসুম আহমেদ',
                      speakerTitle: prev.speakerTitle || 'অনলাইন অ্যাক্টিভিস্ট',
                      quoteSource: prev.quoteSource || 'সূত্র: ফেসবুক পোস্ট',
                      speakerPhotoUrl:
                        prev.speakerPhotoUrl || DEFAULT_TRANSPARENT_SPEAKER,
                    }))
                  }
                  className={`p-2.5 rounded-lg border text-left cursor-pointer transition-all flex items-start gap-2 ${
                    config.mode === 'quote'
                      ? 'border-[#E31E24] bg-red-50/70 text-[#E31E24] shadow-xs'
                      : 'border-neutral-200 hover:bg-neutral-50 text-neutral-700'
                  }`}
                >
                  <Quote className="w-4 h-4 shrink-0 mt-0.5 text-[#E31E24]" />
                  <div>
                    <span className="font-bold block text-xs">বক্তব্য ও উক্তি</span>
                    <span className="text-[10px] text-neutral-500 font-normal">
                      ব্যক্তির বক্তব্য, ছবি ও পদবি
                    </span>
                  </div>
                </button>
              </div>
            </div>

            {/* AI Auto-Design Trigger */}
            <div className="bg-linear-to-r from-neutral-900 to-neutral-800 p-3.5 rounded-lg text-white space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Gemini 3.8 Flash অটো-ডিজাইন ইঞ্জিন</span>
                </span>
                <span className="text-[10px] bg-red-600 px-1.5 py-0.5 rounded uppercase font-mono">
                  Smart AI
                </span>
              </div>
              <p className="text-[11px] text-neutral-300">
                ছবি ও শিরোনাম অনুযায়ী এআই স্বয়ংক্রিয়ভাবে নিখুঁত লাইন-ব্রেক, সঠিক ক্রপ ও ভিজ্যুয়াল ব্যালেন্স ঠিক করে দেবে।
              </p>
              <button
                type="button"
                onClick={handleAiAutoDesign}
                disabled={isAiAnalyzing || !config.headline.trim()}
                className="w-full bg-[#E31E24] hover:bg-[#c9171c] text-white text-xs font-bold py-2 rounded flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs disabled:opacity-50"
              >
                {isAiAnalyzing ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>এআই বিশ্লেষণ করছে...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>এআই দিয়ে ফটো কার্ড প্রস্তুত করুন</span>
                  </>
                )}
              </button>
            </div>

            {/* AI Result Callout if available */}
            {aiAnalysisResult && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs space-y-1">
                <span className="font-bold text-amber-900 block flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-amber-600" />
                  <span>এআই আর্ট ডিরেক্টরের বিশ্লেষণ:</span>
                </span>
                <p className="text-neutral-700 text-[11px] leading-relaxed">
                  {aiAnalysisResult.designRationale || 'ছবি ও সংবাদের জন্য সর্বোত্তম বাংলা ফ্রেম ও কন্ট্রাস্ট সেট করা হয়েছে।'}
                </p>
              </div>
            )}

            {/* Form Inputs: Quote Mode vs Normal/Fact Check Modes */}
            <div className="space-y-3.5 pt-2 border-t border-neutral-100">
              {config.mode === 'quote' ? (
                /* ============================================================== */
                /* 3 CLEARLY NUMBERED BOXES FOR QUOTE / STATEMENT PHOTOCARDS      */
                /* ============================================================== */
                <div className="space-y-4">
                  {/* বক্তব্য ও উক্তি টেমপ্লেট নির্বাচন (TV News Quote Styles) */}
                  <div className="bg-white p-3.5 rounded-xl border border-neutral-200 shadow-2xs space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-neutral-800 flex items-center gap-1.5">
                        <LayoutTemplate className="w-3.5 h-3.5 text-[#E31E24]" />
                        <span>উক্তি ফটো কার্ড টেমপ্লেট নির্বাচন করুন (TV News Styles):</span>
                      </span>
                      <span className="text-[10px] text-neutral-500 font-medium">
                        ৪টি এক্সক্লুসিভ স্টাইল
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      {/* 1. DBC Style */}
                      <button
                        type="button"
                        onClick={() =>
                          setConfig((prev) => ({
                            ...prev,
                            template: 'dbc_quote_circle',
                            fontFamily: 'Hind Siliguri',
                            headlineFontSize: 46,
                            accentColor: '#E31E24',
                            bgOverlayDarkness: 0.9,
                          }))
                        }
                        className={`p-2.5 rounded-lg border text-left cursor-pointer transition-all ${
                          config.template === 'dbc_quote_circle'
                            ? 'border-[#E31E24] bg-red-50/80 ring-2 ring-red-400'
                            : 'border-neutral-200 hover:bg-neutral-50'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[11px] font-black text-red-950 flex items-center gap-1">
                            <span className="w-2.5 h-2.5 rounded-full bg-[#E31E24] inline-block" />
                            DBC নিউজ স্টাইল
                          </span>
                          <span className="text-[9px] bg-red-600 text-white font-mono px-1 py-0.2 rounded font-bold">DBC</span>
                        </div>
                        <p className="text-[10px] text-neutral-600 leading-tight">
                          গাঢ় লাল ব্যাকড্রপ, গোল স্পিকার ব্যাজ, পয়েন্টার ও সাদা উক্তি।
                        </p>
                      </button>

                      {/* 2. Kalbela Style */}
                      <button
                        type="button"
                        onClick={() =>
                          setConfig((prev) => ({
                            ...prev,
                            template: 'kalbela_white_quote',
                            fontFamily: 'Noto Serif Bengali',
                            headlineFontSize: 46,
                            accentColor: '#E31E24',
                            bgOverlayDarkness: 0,
                          }))
                        }
                        className={`p-2.5 rounded-lg border text-left cursor-pointer transition-all ${
                          config.template === 'kalbela_white_quote'
                            ? 'border-[#E31E24] bg-red-50/80 ring-2 ring-red-400'
                            : 'border-neutral-200 hover:bg-neutral-50'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[11px] font-black text-red-950 flex items-center gap-1">
                            <span className="w-2.5 h-2.5 rounded-full bg-slate-900 inline-block" />
                            কালবেলা হোয়াইট
                          </span>
                          <span className="text-[9px] bg-neutral-900 text-white font-mono px-1 py-0.2 rounded font-bold">WHITE</span>
                        </div>
                        <p className="text-[10px] text-neutral-600 leading-tight">
                          পরিষ্কার সাদা ক্যানভাস, লাল কোটেশন মার্ক ও কার্ভড রিবন।
                        </p>
                      </button>

                      {/* 3. Modern Green Card */}
                      <button
                        type="button"
                        onClick={() =>
                          setConfig((prev) => ({
                            ...prev,
                            template: 'modern_card_speech',
                            fontFamily: 'Noto Sans Bengali',
                            headlineFontSize: 48,
                            accentColor: '#10B981',
                            bgOverlayDarkness: 0.8,
                          }))
                        }
                        className={`p-2.5 rounded-lg border text-left cursor-pointer transition-all ${
                          config.template === 'modern_card_speech'
                            ? 'border-emerald-600 bg-emerald-50/80 ring-2 ring-emerald-400'
                            : 'border-neutral-200 hover:bg-neutral-50'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[11px] font-black text-emerald-950 flex items-center gap-1">
                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" />
                            মডার্ন গ্রিন কার্ড
                          </span>
                          <span className="text-[9px] bg-emerald-700 text-white font-mono px-1 py-0.2 rounded font-bold">CARD</span>
                        </div>
                        <p className="text-[10px] text-neutral-600 leading-tight">
                          রাউন্ডেড গ্রিন কার্ড, গোল্ডেন কোটেশন ও ওভারল্যাপ স্পিকার।
                        </p>
                      </button>

                      {/* 4. Classic Spotlight */}
                      <button
                        type="button"
                        onClick={() =>
                          setConfig((prev) => ({
                            ...prev,
                            template: 'quote_spotlight',
                            fontFamily: 'Noto Serif Bengali',
                            headlineFontSize: 48,
                            accentColor: '#E31E24',
                            bgOverlayDarkness: 0,
                          }))
                        }
                        className={`p-2.5 rounded-lg border text-left cursor-pointer transition-all ${
                          config.template === 'quote_spotlight'
                            ? 'border-amber-500 bg-amber-50/80 ring-2 ring-amber-400'
                            : 'border-neutral-200 hover:bg-neutral-50'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[11px] font-black text-amber-950 flex items-center gap-1">
                            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" />
                            ক্লাসিক স্পটলাইট
                          </span>
                          <span className="text-[9px] bg-amber-600 text-white font-mono px-1 py-0.2 rounded font-bold">HALO</span>
                        </div>
                        <p className="text-[10px] text-neutral-600 leading-tight">
                          সানসেট হেলো গ্লো, স্পিকার পদবি বার ও ডার্ক ব্যানার।
                        </p>
                      </button>
                    </div>

                    {/* Quick Demo Pre-fill Buttons */}
                    <div className="pt-2 border-t border-neutral-100 flex items-center justify-between flex-wrap gap-1 text-[11px]">
                      <span className="text-neutral-500 font-medium">ছবি ও নমুনা বক্তব্য লোড করুন:</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setConfig((prev) => ({
                              ...prev,
                              template: 'dbc_quote_circle',
                              headline: 'দুই হাজারেরও বেশি শহীদ তাদের রক্ত দিয়ে এই স্বাধীনতা আমাদের কাছে আমানত রেখে গেছেন, এক পাল চোর, লুটেরা এবং সন্ত্রাসীর কাছে এই স্বাধীনতাকে আমরা ক্ষতিগ্রস্ত হতে দিতে পারি না।',
                              speakerName: 'হাসনাত আব্দুল্লাহ',
                              speakerTitle: 'সংসদ সদস্য',
                              dateText: '১০ নভেম্বর ২০২৬ | মঙ্গলবার',
                              fontFamily: 'Hind Siliguri',
                              speakerPhotoUrl: prev.speakerPhotoUrl || DEFAULT_TRANSPARENT_SPEAKER,
                            }));
                            setStatusMessage({ type: 'success', text: 'ডিবিসি নিউজ স্টাইলের ডেমো লোড হয়েছে।' });
                          }}
                          className="px-2 py-0.5 bg-red-100 text-red-800 rounded font-bold hover:bg-red-200 cursor-pointer"
                        >
                          DBC ডেমো
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setConfig((prev) => ({
                              ...prev,
                              template: 'kalbela_white_quote',
                              headline: 'শেখ হাসিনা আন্তর্জাতিক অপরাধ ট্রাইব্যুনাল কর্তৃক মৃত্যুদণ্ডপ্রাপ্ত। তিনি মানবতাবিরোধী অপরাধে দণ্ডপ্রাপ্ত। এই মানবতাবিরোধী অপরাধকে মোরাল টার্পিটিউড বলা হয়। তাই সঙ্গত কারণেই তার পাসপোর্ট বাতিল করেছে বাংলাদেশ সরকার।',
                              highlightWords: 'মৃত্যুদণ্ডপ্রাপ্ত, মানবতাবিরোধী অপরাধে দণ্ডপ্রাপ্ত, মোরাল টার্পিটিউড',
                              speakerName: 'মো. আমিনুল ইসলাম',
                              speakerTitle: 'চিফ প্রসিকিউটর',
                              quoteSource: 'আন্তর্জাতিক অপরাধ ট্রাইব্যুনাল',
                              dateText: '১০ নভেম্বর ২০২৬',
                              fontFamily: 'Noto Serif Bengali',
                              speakerPhotoUrl: prev.speakerPhotoUrl || DEFAULT_TRANSPARENT_SPEAKER,
                            }));
                            setStatusMessage({ type: 'success', text: 'কালবেলা হোয়াইট স্টাইলের ডেমো লোড হয়েছে।' });
                          }}
                          className="px-2 py-0.5 bg-neutral-100 text-neutral-800 rounded font-bold hover:bg-neutral-200 cursor-pointer"
                        >
                          কালবেলা ডেমো
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setConfig((prev) => ({
                              ...prev,
                              template: 'modern_card_speech',
                              headline: 'দুর্নীতির বিরুদ্ধে আমাদের অবস্থান আপসহীন — মানুষের পাশে থেকেই রাজনীতি করব।',
                              highlightWords: 'দুর্নীতির বিরুদ্ধে',
                              speakerName: 'বক্তার নাম',
                              speakerTitle: 'রাজনৈতিক সংগঠক',
                              fontFamily: 'Noto Sans Bengali',
                              speakerPhotoUrl: prev.speakerPhotoUrl || DEFAULT_TRANSPARENT_SPEAKER,
                            }));
                            setStatusMessage({ type: 'success', text: 'মডার্ন গ্রিন কার্ড ডেমো লোড হয়েছে।' });
                          }}
                          className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded font-bold hover:bg-emerald-200 cursor-pointer"
                        >
                          গ্রিন কার্ড ডেমো
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* ১ম ঘর: ব্যক্তির বক্তব্য বা উক্তি */}
                  <div className="p-3.5 bg-red-50/60 rounded-xl border-2 border-red-200 space-y-2.5 shadow-2xs">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-black text-slate-900 flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-[#E31E24] text-white flex items-center justify-center text-[11px] font-bold shadow-xs">১</span>
                        <span>১ম ঘর: ব্যক্তির বক্তব্য বা উক্তি (Statement) <span className="text-[#E31E24]">*</span></span>
                      </label>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            const repaired = fixBrokenBengaliText(config.headline);
                            setConfig((prev) => ({
                              ...prev,
                              headline: repaired,
                              fontFamily: prev.fontFamily === 'SutonnyMJ' ? 'Hind Siliguri' : prev.fontFamily,
                            }));
                            setStatusMessage({
                              type: 'success',
                              text: 'উক্তি ইউনিকোডে মেরামত করা হয়েছে।',
                            });
                          }}
                          className="text-[10px] bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-300 px-2 py-0.5 rounded font-bold cursor-pointer transition-colors"
                        >
                          ✓ ইউনিকোড
                        </button>
                      </div>
                    </div>

                    <textarea
                      value={config.headline}
                      onChange={(e) => setConfig((prev) => ({ ...prev, headline: e.target.value }))}
                      rows={3}
                      required
                      placeholder="বক্তার মূল বক্তব্য বা উক্তি লিখুন..."
                      style={{ fontFamily: config.fontFamily }}
                      className="w-full p-2.5 text-xs font-bold border border-neutral-300 rounded-lg focus:border-[#E31E24] focus:outline-hidden bg-white text-slate-900 shadow-2xs"
                    />

                    {/* Red Highlight Words Controller */}
                    <div className="space-y-1 bg-white p-2.5 rounded-lg border border-red-200">
                      <label className="text-[11px] font-bold text-slate-800 flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#E31E24] inline-block" />
                        <span>লাল রঙে বিশেষ হাইলাইট করার শব্দসমূহ (Highlight in Red):</span>
                      </label>
                      <input
                        type="text"
                        value={config.highlightWords || ''}
                        onChange={(e) => setConfig((prev) => ({ ...prev, highlightWords: e.target.value }))}
                        placeholder="যেমন: শিবিরের সাথে কখনো পল্ট নিবেন না!"
                        className="w-full p-1.5 text-xs border border-red-300 bg-red-50/40 rounded focus:border-[#E31E24] focus:outline-hidden font-bold text-[#E31E24]"
                      />
                      <p className="text-[10px] text-neutral-500">
                        💡 যে শব্দগুলো লাল দেখাবেন তা এখানে লিখুন, অথবা বক্তব্যের মাঝে <strong>**শব্দ**</strong> এভাবে লিখলেও সেটি লাল হবে।
                      </p>
                    </div>
                  </div>

                  {/* ২য় ঘর: ব্যক্তির ছবি (স্বয়ংক্রিয় PNG কাটআউট ও ব্যাকগ্রাউন্ড রিমুভার) */}
                  <div className="p-3.5 bg-amber-50/60 rounded-xl border-2 border-amber-200 space-y-3 shadow-2xs">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-black text-slate-900 flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-amber-600 text-white flex items-center justify-center text-[11px] font-bold shadow-xs">২</span>
                        <span>২য় ঘর: ব্যক্তির ছবি (Speaker Portrait Picture) <span className="text-amber-600">*</span></span>
                      </label>
                      <div className="flex items-center gap-1.5">
                        {isRemovingBackground ? (
                          <span className="text-[10px] bg-amber-200 text-amber-900 px-2 py-0.5 rounded-full font-bold flex items-center gap-1 animate-pulse">
                            <RefreshCw className="w-3 h-3 animate-spin text-amber-800" />
                            <span>PNG রূপান্তর হচ্ছে...</span>
                          </span>
                        ) : config.speakerPhotoUrl?.startsWith('data:image/png') || config.speakerAutoCutout ? (
                          <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
                            <Check className="w-3 h-3 text-emerald-600" />
                            <span>স্বচ্ছ PNG ব্লেন্ডিং সক্রিয়</span>
                          </span>
                        ) : null}
                      </div>
                    </div>

                    {/* Photo URL & File Upload Input */}
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={
                          config.speakerPhotoUrl?.startsWith('data:')
                            ? '✨ স্বয়ংক্রিয় স্বচ্ছ PNG কাটআউট (অটো ব্লেন্ড সক্রিয়)'
                            : (config.speakerPhotoUrl || config.imageUrl)
                        }
                        onChange={(e) => {
                          const val = e.target.value;
                          setConfig((prev) => ({
                            ...prev,
                            speakerPhotoUrl: val,
                            imageUrl: val,
                            speakerOriginalPhotoUrl: val,
                          }));
                        }}
                        placeholder="ছবির লিংক (URL) অথবা ফাইল আপলোড করুন..."
                        className="flex-1 p-2 text-xs border border-neutral-300 rounded-lg focus:border-amber-600 focus:outline-hidden font-mono bg-white"
                      />

                      {/* Manual Trigger AI Cutout Button for URL */}
                      {(config.speakerOriginalPhotoUrl || config.speakerPhotoUrl) && (
                        <button
                          type="button"
                          onClick={() =>
                            handleAutoBackgroundRemoval(
                              config.speakerOriginalPhotoUrl || config.speakerPhotoUrl || '',
                              { mode: 'ai_cutout', forceReAnalyze: true }
                            )
                          }
                          disabled={isRemovingBackground}
                          title="Gemini AI দিয়ে ব্যাকগ্রাউন্ড বাদ দিয়ে নিখুঁত স্বচ্ছ PNG করুন"
                          className="bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-bold px-2.5 py-2 rounded-lg border border-amber-300 flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors disabled:opacity-50"
                        >
                          <Wand2 className="w-3.5 h-3.5 text-amber-700" />
                          <span>AI কাটআউট</span>
                        </button>
                      )}

                      <label className="bg-white hover:bg-neutral-50 text-neutral-800 text-xs font-bold px-3 py-2 rounded-lg border border-neutral-300 flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors shadow-2xs">
                        <Upload className="w-3.5 h-3.5 text-amber-600" />
                        <span>ছবি আপলোড</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const reader = new FileReader();
                            reader.onload = async () => {
                              const originalData = reader.result as string;
                              setConfig((prev) => ({
                                ...prev,
                                speakerOriginalPhotoUrl: originalData,
                                speakerPhotoUrl: originalData,
                                imageUrl: originalData,
                                speakerAiPolygon: undefined,
                                imageScale: 1.05,
                                imagePositionX: 0,
                                imagePositionY: 0,
                              }));
                              // Auto-remove background using Neural AI & smart centering
                              await handleAutoBackgroundRemoval(originalData, {
                                mode: 'ai_cutout',
                                forceReAnalyze: true,
                              });
                            };
                            reader.readAsDataURL(file);
                          }}
                          className="hidden"
                        />
                      </label>
                    </div>

                    {/* AI Cutout Loading State Banner */}
                    {isRemovingBackground && (
                      <div className="p-3 bg-amber-500/10 border border-amber-300 rounded-lg flex items-center gap-2.5 text-xs text-amber-900 font-bold animate-pulse">
                        <RefreshCw className="w-4 h-4 text-amber-600 animate-spin shrink-0" />
                        <span>স্মার্ট এআই দিয়ে ব্যাকগ্রাউন্ড রিমুভ করে ফটো কার্ডে অটো-অ্যাডজাস্ট হচ্ছে...</span>
                      </div>
                    )}

                    {/* Auto PNG Cutout & Blending Mode Bar */}
                    <div className="p-2.5 bg-white rounded-lg border border-amber-200/90 space-y-2">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-slate-800 flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                          <span>কাটআউট ও ব্লেন্ডিং মোড:</span>
                        </span>
                        <span className="text-[10px] text-amber-800 font-semibold px-2 py-0.5 bg-amber-50 rounded border border-amber-200">
                          {config.speakerBlendMode === 'ai_cutout' || config.speakerBlendMode === 'cutout'
                            ? '✨ অটো স্বচ্ছ PNG'
                            : config.speakerBlendMode === 'feather_fade'
                            ? '🌫️ সফট স্টুডিও ফেদার'
                            : 'মূল ছবি'}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-1.5 text-xs">
                        <button
                          type="button"
                          onClick={() => {
                            const src = config.speakerOriginalPhotoUrl || config.speakerPhotoUrl || '';
                            handleAutoBackgroundRemoval(src, { mode: 'ai_cutout', forceReAnalyze: true });
                          }}
                          disabled={isRemovingBackground}
                          className={`py-1.5 px-2 rounded-md border text-center font-bold text-[11px] cursor-pointer transition-colors flex items-center justify-center gap-1 ${
                            config.speakerBlendMode === 'ai_cutout' || config.speakerBlendMode === 'cutout'
                              ? 'bg-amber-600 text-white border-amber-600 shadow-2xs'
                              : 'bg-neutral-50 text-neutral-700 border-neutral-200 hover:bg-neutral-100'
                          }`}
                        >
                          <Wand2 className="w-3 h-3 shrink-0" />
                          <span>অটো PNG</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            const src = config.speakerOriginalPhotoUrl || config.speakerPhotoUrl || '';
                            handleAutoBackgroundRemoval(src, { mode: 'feather_fade' });
                          }}
                          disabled={isRemovingBackground}
                          className={`py-1.5 px-2 rounded-md border text-center font-bold text-[11px] cursor-pointer transition-colors flex items-center justify-center gap-1 ${
                            config.speakerBlendMode === 'feather_fade'
                              ? 'bg-amber-600 text-white border-amber-600 shadow-2xs'
                              : 'bg-neutral-50 text-neutral-700 border-neutral-200 hover:bg-neutral-100'
                          }`}
                        >
                          <Sparkles className="w-3 h-3 shrink-0" />
                          <span>সফট ফেদার</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            const orig = config.speakerOriginalPhotoUrl || config.speakerPhotoUrl || '';
                            setConfig((prev) => ({
                              ...prev,
                              speakerPhotoUrl: orig,
                              imageUrl: orig,
                              speakerAutoCutout: false,
                              speakerBlendMode: 'original',
                              imageScale: 1.05,
                              imagePositionX: 0,
                              imagePositionY: 0,
                            }));
                            setStatusMessage({ type: 'success', text: 'মূল ছবি প্রদর্শন করা হচ্ছে।' });
                          }}
                          className={`py-1.5 px-2 rounded-md border text-center font-bold text-[11px] cursor-pointer transition-colors ${
                            config.speakerBlendMode === 'original' || !config.speakerAutoCutout
                              ? 'bg-neutral-800 text-white border-neutral-800'
                              : 'bg-neutral-50 text-neutral-700 border-neutral-200 hover:bg-neutral-100'
                          }`}
                        >
                          মূল ছবি
                        </button>
                      </div>

                      {/* Re-Analyze Button */}
                      <button
                        type="button"
                        onClick={() => {
                          const src = config.speakerOriginalPhotoUrl || config.speakerPhotoUrl || '';
                          handleAutoBackgroundRemoval(src, { mode: 'ai_cutout', forceReAnalyze: true });
                        }}
                        disabled={isRemovingBackground}
                        className="w-full py-1 text-[10.5px] bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 rounded font-bold cursor-pointer transition-colors flex items-center justify-center gap-1.5"
                      >
                        <RefreshCw className="w-3 h-3 text-amber-700" />
                        <span>🔄 ব্যাকগ্রাউন্ড পুনরায় রিমুভ ও অটো-ফিট করুন</span>
                      </button>
                    </div>

                    {/* Auto-Fit Action & Position Alignment Header */}
                    <div className="bg-amber-50/70 border border-amber-200 p-2.5 rounded-lg space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="text-[11px] font-bold text-slate-800 flex items-center gap-1.5">
                          <span>🎯 পজিশন ও সাইজ অ্যাডজাস্টমেন্ট</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setConfig((prev) => ({
                              ...prev,
                              imageScale: 1.05,
                              imagePositionX: 0,
                              imagePositionY: 0,
                            }));
                            setStatusMessage({ type: 'success', text: '🎯 ছবি কার্ডের হ্যালো সেন্টারে অটো-অ্যাডজাস্ট করা হয়েছে!' });
                          }}
                          className="bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold px-2.5 py-1 rounded shadow-2xs flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <span>🎯 অটো-অ্যাডজাস্ট (Center Fit)</span>
                        </button>
                      </div>

                      {/* Quick Direction Nudge Buttons */}
                      <div className="grid grid-cols-5 gap-1 text-[10px] font-bold text-neutral-700">
                        <button
                          type="button"
                          onClick={() => setConfig((p) => ({ ...p, imagePositionX: (p.imagePositionX || 0) - 25 }))}
                          className="p-1 bg-white hover:bg-neutral-100 rounded border border-neutral-200 text-center cursor-pointer"
                          title="বামে সরান"
                        >
                          ⬅️ বামে
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfig((p) => ({ ...p, imagePositionX: (p.imagePositionX || 0) + 25 }))}
                          className="p-1 bg-white hover:bg-neutral-100 rounded border border-neutral-200 text-center cursor-pointer"
                          title="ডানে সরান"
                        >
                          ➡️ ডানে
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfig((p) => ({ ...p, imagePositionY: (p.imagePositionY || 0) - 25 }))}
                          className="p-1 bg-white hover:bg-neutral-100 rounded border border-neutral-200 text-center cursor-pointer"
                          title="উপরে সরান"
                        >
                          ⬆️ উপরে
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfig((p) => ({ ...p, imagePositionY: (p.imagePositionY || 0) + 25 }))}
                          className="p-1 bg-white hover:bg-neutral-100 rounded border border-neutral-200 text-center cursor-pointer"
                          title="নিচে সরান"
                        >
                          ⬇️ নিচে
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfig((p) => ({ ...p, imageScale: Math.min(2.4, (p.imageScale || 1.0) + 0.1) }))}
                          className="p-1 bg-white hover:bg-neutral-100 rounded border border-neutral-200 text-center cursor-pointer"
                          title="আকার বড় করুন"
                        >
                          🔍 বড়
                        </button>
                      </div>

                      {/* Detailed Sliders */}
                      <div className="grid grid-cols-3 gap-2 bg-white p-2 rounded border border-neutral-200 text-[10.5px]">
                        <div>
                          <div className="flex justify-between text-neutral-600 font-semibold mb-0.5">
                            <span>জুম (Zoom)</span>
                            <span className="font-mono text-neutral-500">{(config.imageScale || 1).toFixed(2)}x</span>
                          </div>
                          <input
                            type="range"
                            min="0.4"
                            max="2.4"
                            step="0.02"
                            value={config.imageScale || 1.0}
                            onChange={(e) => setConfig((prev) => ({ ...prev, imageScale: parseFloat(e.target.value) }))}
                            className="w-full accent-amber-600 cursor-pointer"
                          />
                        </div>
                        <div>
                          <div className="flex justify-between text-neutral-600 font-semibold mb-0.5">
                            <span>ডানে-বামে (X)</span>
                            <span className="font-mono text-neutral-500">{config.imagePositionX || 0}px</span>
                          </div>
                          <input
                            type="range"
                            min="-250"
                            max="250"
                            step="2"
                            value={config.imagePositionX || 0}
                            onChange={(e) => setConfig((prev) => ({ ...prev, imagePositionX: parseInt(e.target.value) }))}
                            className="w-full accent-amber-600 cursor-pointer"
                          />
                        </div>
                        <div>
                          <div className="flex justify-between text-neutral-600 font-semibold mb-0.5">
                            <span>উপরে-নিচে (Y)</span>
                            <span className="font-mono text-neutral-500">{config.imagePositionY || 0}px</span>
                          </div>
                          <input
                            type="range"
                            min="-250"
                            max="250"
                            step="2"
                            value={config.imagePositionY || 0}
                            onChange={(e) => setConfig((prev) => ({ ...prev, imagePositionY: parseInt(e.target.value) }))}
                            className="w-full accent-amber-600 cursor-pointer"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Verified Transparent Preset Samples */}
                    <div className="flex items-center justify-between text-[11px] pt-1 border-t border-amber-200/50">
                      <span className="text-neutral-600 font-medium">নমুনা স্বচ্ছ পোর্ট্রেট:</span>
                      <div className="flex gap-1.5">
                        {SAMPLE_TRANSPARENT_PORTRAITS.map((sample) => (
                          <button
                            key={sample.id}
                            type="button"
                            onClick={async () => {
                              setConfig((prev) => ({
                                ...prev,
                                speakerOriginalPhotoUrl: sample.url,
                                imageScale: 1.05,
                                imagePositionX: 0,
                                imagePositionY: 0,
                              }));
                              await handleAutoBackgroundRemoval(sample.url, { mode: 'ai_cutout' });
                            }}
                            className="text-[10px] bg-white hover:bg-amber-50 text-amber-900 border border-amber-200 px-2 py-0.5 rounded font-bold cursor-pointer transition-colors"
                          >
                            {sample.name.split(' ')[0]}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* ৩য় ঘর: নাম, পদবি বা পোস্ট ও সূত্র */}
                  <div className="p-3.5 bg-slate-50 rounded-xl border-2 border-slate-200 space-y-3 shadow-2xs">
                    <label className="text-xs font-black text-slate-900 flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-slate-900 text-white flex items-center justify-center text-[11px] font-bold shadow-xs">৩</span>
                      <span>৩য় ঘর: নাম, পদবি বা পোস্ট ও বক্তব্য সূত্র (Speaker Details & Source) <span className="text-[#E31E24]">*</span></span>
                    </label>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-bold text-neutral-700 mb-1">
                          বক্তার নাম (Speaker Name) *
                        </label>
                        <input
                          type="text"
                          value={config.speakerName || ''}
                          onChange={(e) => setConfig((prev) => ({ ...prev, speakerName: e.target.value }))}
                          placeholder="যেমন: মাসুম আহমেদ"
                          className="w-full p-2 text-xs border border-neutral-300 rounded-lg bg-white font-bold text-slate-900 focus:border-[#E31E24] focus:outline-hidden"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-neutral-700 mb-1">
                          পদবি বা পোস্ট (Post / Designation) *
                        </label>
                        <input
                          type="text"
                          value={config.speakerTitle || ''}
                          onChange={(e) => setConfig((prev) => ({ ...prev, speakerTitle: e.target.value }))}
                          placeholder="যেমন: অনলাইন অ্যাক্টিভিস্ট / মুখপাত্র"
                          className="w-full p-2 text-xs border border-neutral-300 rounded-lg bg-white font-medium text-slate-700 focus:border-[#E31E24] focus:outline-hidden"
                        />
                      </div>
                    </div>

                    {/* Quote Source & Date */}
                    <div className="space-y-1.5 pt-1">
                      <div className="flex items-center justify-between">
                        <label className="block text-[11px] font-bold text-neutral-700">
                          বক্তব্যের সূত্র (Source):
                        </label>
                        <span className="text-[10px] text-neutral-500">কার্ডের ওপরের ডানপাশে প্রদর্শিত হবে</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          'সূত্র: ফেসবুক পোস্ট',
                          'সূত্র: সংবাদ সম্মেলন',
                          'সূত্র: প্রেস বিজ্ঞপ্তি',
                          'সূত্র: বিশেষ সাক্ষাৎকার',
                          'সূত্র: টেলিভিশন টকশো',
                        ].map((src) => (
                          <button
                            key={src}
                            type="button"
                            onClick={() => setConfig((prev) => ({ ...prev, quoteSource: src }))}
                            className={`px-2 py-1 rounded text-[11px] border font-medium cursor-pointer transition-colors ${
                              config.quoteSource === src
                                ? 'bg-red-50 text-[#E31E24] border-red-300 font-bold'
                                : 'bg-white text-neutral-600 border-neutral-200 hover:bg-neutral-50'
                            }`}
                          >
                            {src}
                          </button>
                        ))}
                      </div>
                      <input
                        type="text"
                        value={config.quoteSource || ''}
                        onChange={(e) => setConfig((prev) => ({ ...prev, quoteSource: e.target.value }))}
                        placeholder="কাস্টম সূত্র লিখুন (যেমন: সূত্র: ফেসবুক পোস্ট)..."
                        className="w-full p-2 text-xs border border-neutral-300 rounded-lg bg-white focus:border-[#E31E24] focus:outline-hidden"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                /* ============================================================== */
                /* NORMAL & FACT CHECK FORM INPUTS                                */
                /* ============================================================== */
                <div className="space-y-3.5">
                  {/* Photo Input / Upload */}
                  <div>
                    <label className="block text-xs font-bold text-neutral-700 mb-1">
                      সংবাদের ছবি নির্বাচন / আপলোড করুন *
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={config.imageUrl}
                        onChange={(e) => setConfig((prev) => ({ ...prev, imageUrl: e.target.value }))}
                        placeholder="ছবির লিংক (URL) অথবা নিচের ফাইল বাটন চাপুন..."
                        className="flex-1 p-2 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden font-mono"
                      />
                      <label className="bg-neutral-100 hover:bg-neutral-200 text-neutral-800 text-xs font-bold px-3 py-2 rounded border border-neutral-300 flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors">
                        <Upload className="w-3.5 h-3.5 text-[#E31E24]" />
                        <span>ফাইল আপলোড</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handlePhotoUpload}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>

                  {/* Broken Bengali Detection & Auto-Repair Banner */}
                  {(isBrokenBengaliText(config.headline) || isBrokenBengaliText(config.description || '')) && (
                    <div className="p-3 bg-amber-50 border border-amber-300 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-amber-900 shadow-xs animate-pulse">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-bold block">লেখায় ভাঙ্গা বর্ণ শনাক্ত হয়েছে (যেমন: দিগšÍ, চÆগ্রাম, Âল)!</span>
                          <p className="text-[11px] text-amber-800 leading-tight mt-0.5">
                            সুতন্বী এমজে ও ইউনিকোড এনকোডিংয়ের অমিলের কারণে এটি হয়েছে। ১-ক্লিকে পরিষ্কার ইউনিকোডে ফিরিয়ে নিন।
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setConfig((prev) => ({
                            ...prev,
                            headline: fixBrokenBengaliText(prev.headline),
                            description: prev.description ? fixBrokenBengaliText(prev.description) : prev.description,
                            fontFamily: prev.fontFamily === 'SutonnyMJ' ? 'Hind Siliguri' : prev.fontFamily,
                          }));
                          setStatusMessage({
                            type: 'success',
                            text: '✨ ভাঙ্গা লেখা সফলভাবে পরিষ্কার ইউনিকোডে পুনরুদ্ধার করা হয়েছে!',
                          });
                        }}
                        className="bg-[#E31E24] hover:bg-[#c9171c] text-white font-bold px-3 py-1.5 rounded-lg shrink-0 cursor-pointer text-xs flex items-center gap-1.5 shadow-sm transition-all"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>ভাঙ্গা লেখা মেরামত করুন</span>
                      </button>
                    </div>
                  )}

                  {/* Headline */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-bold text-neutral-700">
                        সংবাদের শিরোনাম (Headline) <span className="text-[#E31E24]">*</span>
                      </label>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const repaired = fixBrokenBengaliText(config.headline);
                            setConfig((prev) => ({
                              ...prev,
                              headline: repaired,
                              fontFamily: prev.fontFamily === 'SutonnyMJ' ? 'Hind Siliguri' : prev.fontFamily,
                            }));
                            setStatusMessage({
                              type: 'success',
                              text: 'শিরোনাম ইউনিকোডে পুনরুদ্ধার করা হয়েছে।',
                            });
                          }}
                          className="text-[10px] bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-300 px-2 py-0.5 rounded font-bold cursor-pointer transition-colors"
                          title="ভাঙ্গা যুক্তাক্ষর ঠিক করে মূল ইউনিকোডে রূপান্তর করুন"
                        >
                          ✓ ইউনিকোড ফিক্স
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const converted = convertUnicodeToBijoy(config.headline);
                            setConfig((prev) => ({ ...prev, headline: converted, fontFamily: 'SutonnyMJ' }));
                            setStatusMessage({
                              type: 'success',
                              text: 'শিরোনাম সুতন্বী এমজে (Bijoy) কোডে রূপান্তর করা হয়েছে।',
                            });
                          }}
                          className="text-[10px] bg-neutral-100 hover:bg-neutral-200 text-neutral-800 border border-neutral-300 px-2 py-0.5 rounded font-medium cursor-pointer transition-colors"
                          title="ইউনিকোড লেখা সুতন্বী এমজে (বিজয় কিবোর্ড) কোডে কনভার্ট করুন"
                        >
                          সুতন্বী এমজে
                        </button>
                      </div>
                    </div>
                    <textarea
                      value={config.headline}
                      onChange={(e) => setConfig((prev) => ({ ...prev, headline: e.target.value }))}
                      rows={2}
                      required
                      placeholder="আকর্ষণীয় ও স্পষ্ট সংবাদ শিরোনাম..."
                      style={{ fontFamily: config.fontFamily }}
                      className="w-full p-2.5 text-xs font-bold border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
                    />
                  </div>

                  {/* Sub-description / Punchline */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-semibold text-neutral-700">
                        সংক্ষিপ্ত বিবরণ / পাঞ্চলাইন (ঐচ্ছিক)
                      </label>
                      {config.fontFamily === 'SutonnyMJ' && (
                        <button
                          type="button"
                          onClick={() => {
                            if (config.description) {
                              const converted = convertUnicodeToBijoy(config.description);
                              setConfig((prev) => ({ ...prev, description: converted }));
                            }
                          }}
                          className="text-[10px] text-amber-800 hover:underline font-semibold cursor-pointer"
                        >
                          বিবরণ সুতন্বীতে রূপান্তর
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={config.description || ''}
                      onChange={(e) => setConfig((prev) => ({ ...prev, description: e.target.value }))}
                      placeholder="১ লাইনের সাব-টাইটেল বা বিশেষ তথ্য..."
                      style={{ fontFamily: config.fontFamily }}
                      className="w-full p-2 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
                    />
                  </div>

                  {/* Category Template Preset Quick-Bar */}
                  <div className="p-3 bg-neutral-50 rounded-lg border border-neutral-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-neutral-800 flex items-center gap-1.5">
                        <Bookmark className="w-3.5 h-3.5 text-[#E31E24]" />
                        <span>ক্যাটাগরি টেমপ্লেট ও স্টাইল প্রিসেট</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => setActiveTab('templates')}
                        className="text-[11px] text-[#E31E24] hover:underline font-semibold cursor-pointer"
                      >
                        লাইব্রেরি দেখুন ({templatesList.length}) →
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        onChange={(e) => {
                          const tpl = templatesList.find((t) => t.id === e.target.value);
                          if (tpl) applyTemplate(tpl, false);
                        }}
                        value=""
                        className="flex-1 p-2 text-xs border border-neutral-300 rounded bg-white font-medium"
                      >
                        <option value="" disabled>
                          সংরক্ষিত টেমপ্লেট নির্বাচন করে দ্রুত প্রয়োগ করুন...
                        </option>
                        {templatesList.map((tpl) => (
                          <option key={tpl.id} value={tpl.id}>
                            {tpl.name} ({tpl.category}) {tpl.isDefault ? '⭐' : '✨'}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Quick Recommendation pill for currently selected category */}
                    {(() => {
                      const matchingTemplate = templatesList.find(
                        (t) => t.category.toLowerCase() === config.categoryName.toLowerCase()
                      );
                      if (!matchingTemplate) return null;
                      return (
                        <div className="flex items-center justify-between text-[11px] bg-red-50 text-[#E31E24] px-2.5 py-1.5 rounded border border-red-200">
                          <span className="truncate">
                            প্রস্তাবিত লেআউট: <strong className="font-bold">{matchingTemplate.name}</strong>
                          </span>
                          <button
                            type="button"
                            onClick={() => applyTemplate(matchingTemplate, false)}
                            className="underline font-bold shrink-0 cursor-pointer ml-2 hover:text-red-800"
                          >
                            প্রয়োগ করুন
                          </button>
                        </div>
                      );
                    })()}
                  </div>

                  {/* Category & Template Grid */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-neutral-700 mb-1">
                        ক্যাটাগরি
                      </label>
                      <select
                        value={config.categoryName}
                        onChange={(e) => setConfig((prev) => ({ ...prev, categoryName: e.target.value }))}
                        className="w-full p-2 text-xs border border-neutral-300 rounded bg-white"
                      >
                        {categories.map((c) => (
                          <option key={c.id} value={c.name}>
                            {c.name}
                          </option>
                        ))}
                        <option value="বক্তব্য ও উক্তি">বক্তব্য ও উক্তি</option>
                        <option value="তথ্য যাচাই">তথ্য যাচাই (Fact Check)</option>
                        <option value="ব্রেকিং নিউজ">ব্রেকিং নিউজ</option>
                        <option value="বিশেষ প্রতিবেদন">বিশেষ প্রতিবেদন</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-neutral-700 mb-1 flex items-center justify-between">
                        <span>ডিজাইন টেমপ্লেট</span>
                        <span className="text-[10px] text-[#E31E24] font-bold">১০টি স্টাইল</span>
                      </label>
                      <select
                        value={config.template}
                        onChange={(e) => {
                          const val = e.target.value as any;
                          setConfig((prev) => ({
                            ...prev,
                            template: val,
                            ...(val === 'ekattor_tv_bold'
                              ? {
                                  headlineHighlightColor: '#FFE600',
                                  speakerTitle: prev.speakerTitle || 'অর্থমন্ত্রী আমীর খসরু মাহমুদ চৌধুরী',
                                  imageCreditText: prev.imageCreditText || 'ছবি: একাত্তর',
                                  datePillText: prev.datePillText || '৩ অক্টোবর ২০২৬',
                                  size: 'portrait',
                                }
                              : val === 'kalbela_tv_portrait'
                              ? {
                                  headlineHighlightColor: '#FFD700',
                                  commentCalloutText: prev.commentCalloutText || 'বিস্তারিত কমেন্টে >>>',
                                  datePillText: prev.datePillText || '১০ নভেম্বর, ২০২৬',
                                  size: 'portrait',
                                }
                              : val === 'jamuna_tv_card'
                              ? {
                                  headlineHighlightColor: '#FFE600',
                                  accentColor: '#E31E24',
                                }
                              : {}),
                          }));
                        }}
                        className="w-full p-2 text-xs border border-neutral-300 rounded bg-white font-medium"
                      >
                        <optgroup label="📺 শীর্ষ টিভি চ্যানেল ফটোকার্ড স্টাইল">
                          <option value="ekattor_tv_bold">একাত্তর টিভি স্পেশাল (ডুয়াল কালার ও সেন্ট্রাল ব্যাজ)</option>
                          <option value="kalbela_tv_portrait">কালবেলা ও সময় পোর্ট্রেট (সেন্টার সার্কেল ও কমেন্টে লিংক)</option>
                          <option value="jamuna_tv_card">যমুনা টিভি ব্রডকাস্ট (হলুদ কিকার ও রেড ব্যান্ড)</option>
                          <option value="somoy_tv_gradient">সময় টিভি প্রিমিয়াম (রেড-ব্ল্যাক গ্রেডিয়েন্ট ও ভেরিফাইড)</option>
                          <option value="channel24_glass_card">চ্যানেল ২৪ গ্লাস কার্ড (স্যাফায়ার ব্লু ও রেড অ্যাকসেন্ট)</option>
                        </optgroup>
                        <optgroup label="📰 পোর্টাল ও নিউজপেপার স্টাইল">
                          <option value="editorial_classic">এডিটোরিয়াল ক্লাসিক (ফুল ব্যাকগ্রাউন্ড)</option>
                          <option value="breaking_banner">ব্রেকিং নিউজ ব্যানার</option>
                          <option value="modern_split">মডার্ন স্প্লিট (ডার্ক প্যানেল)</option>
                          <option value="fact_check_standard">ফ্যাক্ট চেক স্পেশাল</option>
                          <option value="quote_spotlight">স্পটলাইট উক্তি ও বক্তব্য কার্ড</option>
                        </optgroup>
                      </select>
                    </div>
                  </div>

                  {/* TV News Card Special Controls (Ekattor / Kalbela / Somoy / Jamuna) */}
                  {(config.template === 'ekattor_tv_bold' ||
                    config.template === 'kalbela_tv_portrait' ||
                    config.template === 'jamuna_tv_card' ||
                    config.template === 'somoy_tv_gradient' ||
                    config.template === 'channel24_glass_card') && (
                    <div className="p-3 bg-red-50/70 border border-red-200/80 rounded-lg space-y-3">
                      <div className="flex items-center justify-between text-xs font-bold text-red-700">
                        <span className="flex items-center gap-1.5">
                          <Video className="w-4 h-4 text-[#E31E24]" />
                          <span>টিভি নিউজ ফটোকার্ড বিশেষ সেটিংস:</span>
                        </span>
                        <span className="text-[10px] bg-red-100 text-red-800 px-2 py-0.5 rounded-full font-bold">
                          টিভি ব্রডকাস্ট লুক
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                        <div>
                          <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                            বক্তার নাম / পদবি (Speaker Subtitle):
                          </label>
                          <input
                            type="text"
                            value={config.speakerTitle || ''}
                            onChange={(e) => setConfig((prev) => ({ ...prev, speakerTitle: e.target.value }))}
                            placeholder="যেমন: অর্থমন্ত্রী আমীর খসরু মাহমুদ চৌধুরী"
                            className="w-full p-1.5 text-xs border border-neutral-300 rounded bg-white"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                            তারিখ পিল / সময় (Date Pill):
                          </label>
                          <input
                            type="text"
                            value={config.datePillText || ''}
                            onChange={(e) => setConfig((prev) => ({ ...prev, datePillText: e.target.value }))}
                            placeholder="যেমন: ১০ নভেম্বর, ২০২৬ বা ৩ অক্টোবর ২০২৬"
                            className="w-full p-1.5 text-xs border border-neutral-300 rounded bg-white"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-neutral-700 mb-1 flex items-center justify-between">
                            <span>হাইলাইট শব্দের রঙ:</span>
                            <span className="font-mono text-[10px] uppercase font-bold text-amber-600">
                              {config.headlineHighlightColor || '#FFE600'}
                            </span>
                          </label>
                          <div className="flex items-center gap-2">
                            {['#FFE600', '#FFD700', '#E31E24', '#38BDF8', '#FFFFFF'].map((c) => (
                              <button
                                key={c}
                                type="button"
                                onClick={() => setConfig((prev) => ({ ...prev, headlineHighlightColor: c }))}
                                className={`w-5 h-5 rounded-full border border-neutral-400 cursor-pointer ${
                                  (config.headlineHighlightColor || '#FFE600') === c ? 'ring-2 ring-neutral-900 scale-110' : ''
                                }`}
                                style={{ backgroundColor: c }}
                              />
                            ))}
                            <input
                              type="color"
                              value={config.headlineHighlightColor || '#FFE600'}
                              onChange={(e) => setConfig((prev) => ({ ...prev, headlineHighlightColor: e.target.value }))}
                              className="w-6 h-6 p-0.5 rounded border border-neutral-300 cursor-pointer ml-auto"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                            {config.template === 'kalbela_tv_portrait' ? 'কমেন্ট কলআউট:' : 'ছবি কৃতজ্ঞতা (Credit):'}
                          </label>
                          {config.template === 'kalbela_tv_portrait' ? (
                            <input
                              type="text"
                              value={config.commentCalloutText || 'বিস্তারিত কমেন্টে >>>'}
                              onChange={(e) => setConfig((prev) => ({ ...prev, commentCalloutText: e.target.value }))}
                              placeholder="বিস্তারিত কমেন্টে >>>"
                              className="w-full p-1.5 text-xs border border-neutral-300 rounded bg-white"
                            />
                          ) : (
                            <input
                              type="text"
                              value={config.imageCreditText || '• ছবি: একাত্তর'}
                              onChange={(e) => setConfig((prev) => ({ ...prev, imageCreditText: e.target.value }))}
                              placeholder="• ছবি: সত্যবার্তা২৪ / সংগৃহীত"
                              className="w-full p-1.5 text-xs border border-neutral-300 rounded bg-white"
                            />
                          )}
                        </div>
                      </div>

                      <p className="text-[10px] text-neutral-600">
                        💡 <strong>টিপস:</strong> দুই লাইনের শিরোনাম দিলে ২য় লাইনটি স্বয়ংক্রিয়ভাবে উজ্জ্বল হলুদ রঙে হাইলাইট হবে (একাত্তর ও কালবেলা টিভির মতো)।
                      </p>
                    </div>
                  )}

                  {/* Fact Check Verdict (If Fact Check mode active) */}
                  {config.mode === 'fact_check' && (
                    <div className="p-3 bg-red-50/80 border border-red-200 rounded-lg space-y-2.5">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#E31E24]">
                        <ShieldCheck className="w-4 h-4" />
                        <span>ফ্যাক্ট চেক ফলাফল ও রায় (Verdict):</span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs">
                        {(
                          [
                            'মিথ্যা / ভুয়া',
                            'সত্য / সঠিক',
                            'বিভ্রান্তিকর',
                            'অসম্পূর্ণ দাবি',
                            'প্রমাণ মেলেনি',
                            'সংশোধিত',
                          ] as const
                        ).map((v) => (
                          <button
                            key={v}
                            type="button"
                            onClick={() => setConfig((prev) => ({ ...prev, factCheckVerdict: v }))}
                            className={`py-1.5 px-2 rounded border text-center font-bold text-[11px] cursor-pointer transition-colors ${
                              config.factCheckVerdict === v
                                ? 'bg-[#E31E24] text-white border-[#E31E24] shadow-xs'
                                : 'bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-100'
                            }`}
                          >
                            {v}
                          </button>
                        ))}
                      </div>

                      <p className="text-[10px] text-neutral-500">
                        * নীতি অনুসারে কোনো দাবি স্বয়ংক্রিয়ভাবে মিথ্যা বা সত্য করা হয় না; সম্পাদকের অনুমোদনের ভিত্তিতে রায় নির্ধারিত হয়।
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Fine-Tuning Collapsible Controls */}
              <div className="pt-3 border-t border-neutral-200 space-y-3.5">
                <div className="flex items-center justify-between text-xs font-bold text-neutral-800">
                  <span className="flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5 text-[#E31E24]" />
                    <span>টাইপোগ্রাফি, কালার ও লেআউট কন্ট্রোল</span>
                  </span>
                </div>

                {/* Font Family & Size */}
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block text-[11px] font-semibold text-neutral-600 mb-1">
                      বাংলা ফন্ট (Font Pairing)
                    </label>
                    <select
                      value={config.fontFamily}
                      onChange={(e) => {
                        const newFont = e.target.value as BengaliFontFamily;
                        if (newFont !== 'SutonnyMJ' && (isBrokenBengaliText(config.headline) || isBrokenBengaliText(config.description || ''))) {
                          setConfig((prev) => ({
                            ...prev,
                            fontFamily: newFont,
                            headline: fixBrokenBengaliText(prev.headline),
                            description: prev.description ? fixBrokenBengaliText(prev.description) : prev.description,
                          }));
                          setStatusMessage({
                            type: 'success',
                            text: 'ইউনিকোড ফন্ট নির্বাচন করায় লেখা স্বয়ংক্রিয়ভাবে মেরামত করা হয়েছে।',
                          });
                        } else {
                          setConfig((prev) => ({ ...prev, fontFamily: newFont }));
                        }
                      }}
                      className="w-full p-1.5 text-xs border border-neutral-300 rounded bg-white font-medium"
                    >
                      <optgroup label="ইউনিকোড ফন্টসমূহ (১০০% নির্ভুল ও প্রমিত)">
                        <option value="Hind Siliguri">হিন্দ শিলিগুড়ি (Hind Siliguri) - ডিফল্ট</option>
                        <option value="Noto Serif Bengali">নোটো সেরিফ (Noto Serif Bengali) - সম্পাদকীয়</option>
                        <option value="Noto Sans Bengali">নোটো সান্স (Noto Sans Bengali) - বোল্ড</option>
                        <option value="SolaimanLipi">সোলায়মানলিপি (SolaimanLipi) - ট্র্যাডিশনাল</option>
                        <option value="Kalpurush">কালপুরুষ (Kalpurush) - মার্জিত</option>
                        <option value="Anek Bangla">অনেক বাংলা (Anek Bangla) - পোস্টার</option>
                      </optgroup>
                      <optgroup label="সুতন্বী এমজে (Bijoy / ANSI Typeface)">
                        <option value="SutonnyMJ">সুতন্বী এমজে (SutonnyMJ / বিজয় কিবোর্ড)</option>
                      </optgroup>
                    </select>
                    <p className="text-[10px] text-neutral-500 mt-1">
                      {config.fontFamily === 'SutonnyMJ'
                        ? '⚠️ সুতন্বী এমজে পুরনো ANSI ফন্ট; এটি শুধু কম্পিউটারে SutonnyMJ ইনস্টল থাকলেই দৃশ্যমান হয়।'
                        : '✓ ইউনিকোড ফন্ট যেকোনো মোবাইল ও কম্পিউটারে শতভাগ নিখুঁত প্রদর্শিত হয়।'}
                    </p>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-neutral-600 mb-1 flex items-center justify-between">
                      <span>শিরোনামের সাইজ:</span>
                      <span className="font-mono">{config.headlineFontSize || 46}px</span>
                    </label>
                    <input
                      type="range"
                      min={32}
                      max={68}
                      value={config.headlineFontSize || 46}
                      onChange={(e) => setConfig((prev) => ({ ...prev, headlineFontSize: Number(e.target.value) }))}
                      className="w-full accent-[#E31E24]"
                    />
                  </div>
                </div>

                {/* Logo Position, Highlight Badge & Overlay Darkness */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <label className="block text-[11px] font-semibold text-neutral-600 mb-1">
                      লোগোর অবস্থান (Logo Position)
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setConfig((prev) => ({ ...prev, logoPosition: 'top-left' }))}
                        className={`py-1.5 px-2 rounded border text-center text-xs font-semibold cursor-pointer transition-colors ${
                          config.logoPosition !== 'top-right'
                            ? 'bg-[#E31E24] text-white border-[#E31E24] shadow-xs'
                            : 'bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-50'
                        }`}
                      >
                        বামে
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfig((prev) => ({ ...prev, logoPosition: 'top-right' }))}
                        className={`py-1.5 px-2 rounded border text-center text-xs font-semibold cursor-pointer transition-colors ${
                          config.logoPosition === 'top-right'
                            ? 'bg-[#E31E24] text-white border-[#E31E24] shadow-xs'
                            : 'bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-50'
                        }`}
                      >
                        ডানে
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="block text-[11px] font-semibold text-neutral-600">
                        লোগো স্টাইল ও প্লেট (Logo Style)
                      </label>
                      <span className="text-[10px] text-neutral-500 font-medium">৮টি স্টাইল</span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setConfig((prev) => ({ ...prev, logoBgStyle: 'clean', logoHighlight: true }))}
                        className={`py-1.5 px-1.5 rounded border text-center text-[10.5px] font-bold cursor-pointer transition-colors ${
                          config.logoBgStyle === 'clean' || !config.logoBgStyle
                            ? 'bg-neutral-900 text-white border-neutral-900 shadow-xs ring-1 ring-neutral-400'
                            : 'bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-50'
                        }`}
                        title="ক্লিন শ্যাডো (প্রাকৃতিক, আধুনিক ও মার্জিত ডিজিটাল নিউজ লুক)"
                      >
                        🌟 ক্লিন শ্যাডো
                      </button>

                      <button
                        type="button"
                        onClick={() => setConfig((prev) => ({ ...prev, logoBgStyle: 'dark', logoHighlight: true }))}
                        className={`py-1.5 px-1.5 rounded border text-center text-[10.5px] font-bold cursor-pointer transition-colors ${
                          config.logoBgStyle === 'dark'
                            ? 'bg-neutral-900 text-white border-neutral-800 shadow-xs ring-1 ring-neutral-400'
                            : 'bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-50'
                        }`}
                        title="ফ্রস্টেড ডার্ক গ্লাস প্লেট"
                      >
                        ⬛ ডার্ক গ্লাস
                      </button>

                      <button
                        type="button"
                        onClick={() => setConfig((prev) => ({ ...prev, logoBgStyle: 'navy', logoHighlight: true }))}
                        className={`py-1.5 px-1.5 rounded border text-center text-[10.5px] font-bold cursor-pointer transition-colors ${
                          config.logoBgStyle === 'navy'
                            ? 'bg-slate-900 text-white border-sky-500 shadow-xs ring-1 ring-sky-400'
                            : 'bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-50'
                        }`}
                        title="রয়্যাল নেভি ব্লু প্লেট (ইনভেস্টিগেটিভ ও জাতীয় সংবাদ)"
                      >
                        🔷 নেভি ব্লু
                      </button>

                      <button
                        type="button"
                        onClick={() => setConfig((prev) => ({ ...prev, logoBgStyle: 'white_glass', logoHighlight: true }))}
                        className={`py-1.5 px-1.5 rounded border text-center text-[10.5px] font-bold cursor-pointer transition-colors ${
                          config.logoBgStyle === 'white_glass'
                            ? 'bg-neutral-100 text-neutral-950 border-neutral-900 shadow-xs ring-1 ring-neutral-900 font-black'
                            : 'bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-50'
                        }`}
                        title="হোয়াইট ফ্রস্টেড গ্লাস (অন্ধকার বা রাতের ছবির জন্য সেরা)"
                      >
                        ⚪ হোয়াইট গ্লাস
                      </button>

                      <button
                        type="button"
                        onClick={() => setConfig((prev) => ({ ...prev, logoBgStyle: 'ribbon', logoHighlight: true }))}
                        className={`py-1.5 px-1.5 rounded border text-center text-[10.5px] font-bold cursor-pointer transition-colors ${
                          config.logoBgStyle === 'ribbon'
                            ? 'bg-neutral-900 text-white border-[#E31E24] shadow-xs ring-1 ring-[#E31E24]'
                            : 'bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-50'
                        }`}
                        title="স্লিম টিভি রিবন (টেলিভিশন নিউজ গ্রাফিক্স স্টাইল)"
                      >
                        🎗️ টিভি রিবন
                      </button>

                      <button
                        type="button"
                        onClick={() => setConfig((prev) => ({ ...prev, logoBgStyle: 'gold', logoHighlight: true }))}
                        className={`py-1.5 px-1.5 rounded border text-center text-[10.5px] font-bold cursor-pointer transition-colors ${
                          config.logoBgStyle === 'gold'
                            ? 'bg-amber-950 text-amber-200 border-amber-500 shadow-xs ring-1 ring-amber-400'
                            : 'bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-50'
                        }`}
                        title="গোল্ডেন অ্যাম্বার (অনুসন্ধানী প্রতিবেদন ও বিশেষ সংবাদ)"
                      >
                        🏆 গোল্ডেন স্কুপ
                      </button>

                      <button
                        type="button"
                        onClick={() => setConfig((prev) => ({ ...prev, logoBgStyle: 'red', logoHighlight: true }))}
                        className={`py-1.5 px-1.5 rounded border text-center text-[10.5px] font-bold cursor-pointer transition-colors ${
                          config.logoBgStyle === 'red'
                            ? 'bg-[#E31E24] text-white border-[#E31E24] shadow-xs'
                            : 'bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-50'
                        }`}
                        title="সত্যবার্তা লাল ব্যাকগ্রাউন্ড প্লেট"
                      >
                        🔴 লাল প্লেট
                      </button>

                      <button
                        type="button"
                        onClick={() => setConfig((prev) => ({ ...prev, logoBgStyle: 'transparent', logoHighlight: false }))}
                        className={`py-1.5 px-1.5 rounded border text-center text-[10.5px] font-bold cursor-pointer transition-colors ${
                          config.logoBgStyle === 'transparent'
                            ? 'bg-neutral-200 text-neutral-900 border-neutral-400 shadow-xs'
                            : 'bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-50'
                        }`}
                        title="সম্পূর্ণ স্বচ্ছ (সরাসরি ছবির ওপর)"
                      >
                        ◻️ সম্পূর্ণ স্বচ্ছ
                      </button>
                    </div>

                    {/* Logo Size options */}
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] font-semibold text-neutral-600">লোগোর আকার (Size):</span>
                      <div className="flex items-center gap-1">
                        {(
                          [
                            { id: 'compact', label: 'কমপ্যাক্ট' },
                            { id: 'normal', label: 'স্ট্যান্ডার্ড' },
                            { id: 'large', label: 'লার্জ' },
                          ] as const
                        ).map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => setConfig((prev) => ({ ...prev, logoSize: s.id }))}
                            className={`px-2 py-0.5 rounded text-[10.5px] font-semibold cursor-pointer transition-colors ${
                              (config.logoSize || 'normal') === s.id
                                ? 'bg-neutral-900 text-white shadow-xs'
                                : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                            }`}
                          >
                            {s.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-neutral-600 mb-1 flex items-center justify-between">
                      <span>ওভারলে ডার্কনেস:</span>
                      <span className="font-mono">{Math.round((config.bgOverlayDarkness || 0.65) * 100)}%</span>
                    </label>
                    <input
                      type="range"
                      min={0.2}
                      max={0.95}
                      step={0.05}
                      value={config.bgOverlayDarkness || 0.65}
                      onChange={(e) => setConfig((prev) => ({ ...prev, bgOverlayDarkness: Number(e.target.value) }))}
                      className="w-full accent-[#E31E24]"
                    />
                  </div>
                </div>

                {/* Accent Color Scheme */}
                <div className="text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-semibold text-neutral-600 flex items-center gap-1">
                      <Palette className="w-3.5 h-3.5 text-neutral-500" />
                      <span>কালার স্কিম (Accent Color):</span>
                    </label>
                    <span className="font-mono text-[11px] font-bold text-neutral-600 uppercase">
                      {config.accentColor || '#E31E24'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {[
                      { name: 'সত্যবার্তা লাল', hex: '#E31E24' },
                      { name: 'ডিপ ক্রাইমসন', hex: '#DC2626' },
                      { name: 'গোল্ডেন অ্যাম্বার', hex: '#F59E0B' },
                      { name: 'রয়্যাল ব্লু', hex: '#2563EB' },
                      { name: 'এমারেল্ড গ্রিন', hex: '#059669' },
                      { name: 'ভাইব্রেন্ট পার্পল', hex: '#9333EA' },
                      { name: 'ম্যাজেন্টা', hex: '#D946EF' },
                      { name: 'সাইবার সায়ান', hex: '#06B6D4' },
                      { name: 'ডার্ক স্লেট', hex: '#0F172A' },
                    ].map((col) => (
                      <button
                        key={col.hex}
                        type="button"
                        onClick={() => setConfig((prev) => ({ ...prev, accentColor: col.hex }))}
                        title={col.name}
                        className={`w-6 h-6 rounded-full border-2 transition-transform cursor-pointer ${
                          config.accentColor === col.hex ? 'scale-125 border-neutral-900 shadow-sm ring-2 ring-neutral-300' : 'border-white hover:scale-110'
                        }`}
                        style={{ backgroundColor: col.hex }}
                      />
                    ))}
                    <div className="flex items-center gap-1.5 ml-auto">
                      <input
                        type="color"
                        value={config.accentColor || '#E31E24'}
                        onChange={(e) => setConfig((prev) => ({ ...prev, accentColor: e.target.value }))}
                        className="w-7 h-7 p-0.5 rounded border border-neutral-300 cursor-pointer"
                        title="কাস্টম রঙ নির্বাচন করুন"
                      />
                    </div>
                  </div>
                </div>

                {/* Photo Zoom & Vertical Position */}
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block text-[11px] font-semibold text-neutral-600 mb-1 flex items-center justify-between">
                      <span>ছবি জুম (Zoom):</span>
                      <span className="font-mono">{(config.imageScale || 1).toFixed(2)}x</span>
                    </label>
                    <input
                      type="range"
                      min={0.8}
                      max={2.2}
                      step={0.05}
                      value={config.imageScale || 1}
                      onChange={(e) => setConfig((prev) => ({ ...prev, imageScale: Number(e.target.value) }))}
                      className="w-full accent-[#E31E24]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-neutral-600 mb-1 flex items-center justify-between">
                      <span>উল্লম্ব পজিশন (Y-Shift):</span>
                      <span className="font-mono">{config.imagePositionY || 0}px</span>
                    </label>
                    <input
                      type="range"
                      min={-80}
                      max={80}
                      value={config.imagePositionY || 0}
                      onChange={(e) => setConfig((prev) => ({ ...prev, imagePositionY: Number(e.target.value) }))}
                      className="w-full accent-[#E31E24]"
                    />
                  </div>
                </div>

                {/* Toggles */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1 text-[11px]">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.showLogo}
                      onChange={(e) => setConfig((prev) => ({ ...prev, showLogo: e.target.checked }))}
                      className="rounded accent-[#E31E24]"
                    />
                    <span>লোগো</span>
                  </label>

                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.showTagline !== false}
                      onChange={(e) => setConfig((prev) => ({ ...prev, showTagline: e.target.checked }))}
                      className="rounded accent-[#E31E24]"
                    />
                    <span>ট্যাগলাইন</span>
                  </label>

                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.showCategory}
                      onChange={(e) => setConfig((prev) => ({ ...prev, showCategory: e.target.checked }))}
                      className="rounded accent-[#E31E24]"
                    />
                    <span>ক্যাটাগরি</span>
                  </label>

                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.showDate}
                      onChange={(e) => setConfig((prev) => ({ ...prev, showDate: e.target.checked }))}
                      className="rounded accent-[#E31E24]"
                    />
                    <span>তারিখ</span>
                  </label>

                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.showFooter}
                      onChange={(e) => setConfig((prev) => ({ ...prev, showFooter: e.target.checked }))}
                      className="rounded accent-[#E31E24]"
                    />
                    <span>ফুটার লিংক</span>
                  </label>
                </div>

                {/* Anti-Fake QR Verification Card */}
                <div className="pt-2 border-t border-neutral-200">
                  <div className="bg-emerald-50/80 border border-emerald-200 rounded-lg p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-2 cursor-pointer font-bold text-xs text-emerald-950">
                        <input
                          type="checkbox"
                          checked={config.showQrVerification !== false}
                          onChange={(e) => setConfig((prev) => ({ ...prev, showQrVerification: e.target.checked }))}
                          className="rounded accent-emerald-600 w-4 h-4"
                        />
                        <ShieldCheck className="w-4 h-4 text-emerald-600" />
                        <span>ভুয়া ফটোকার্ড প্রতিরোধে QR কোড</span>
                      </label>
                      <span className="text-[10px] bg-emerald-200/80 text-emerald-800 font-bold px-1.5 py-0.5 rounded">
                        অফিসিয়াল
                      </span>
                    </div>

                    <p className="text-[11px] text-emerald-800 leading-tight">
                      কার্ডে একটি স্ক্যানযোগ্য ভেরিফিকেশন QR কোড যুক্ত হবে, যাতে পাঠকরা স্ক্যান করলেই আসল সত্যবার্তা২৪-এর সত্যতা নিশ্চিত করতে পারে।
                    </p>

                    {config.showQrVerification !== false && (
                      <div className="pt-1.5 flex items-center justify-between gap-2 border-t border-emerald-200/60 text-xs">
                        <div className="flex items-center gap-1.5">
                          <span className="text-neutral-600 text-[11px]">অবস্থান:</span>
                          <select
                            value={config.qrPosition || 'bottom-right'}
                            onChange={(e) => setConfig((prev) => ({ ...prev, qrPosition: e.target.value as 'bottom-right' | 'bottom-left' }))}
                            className="bg-white border border-neutral-300 rounded px-1.5 py-0.5 text-xs text-neutral-800"
                          >
                            <option value="bottom-right">ডান কোণে (প্রস্তাবিত)</option>
                            <option value="bottom-left">বাম কোণে</option>
                          </select>
                        </div>

                        <a
                          href={`#/verify?headline=${encodeURIComponent(config.headline)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:text-emerald-900 underline underline-offset-2"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>যাচাই পেজ টেস্ট</span>
                        </a>
                      </div>
                    )}
                  </div>
                </div>

                {/* Save Current Layout as Template Button */}
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={openSaveTemplateModal}
                    className="w-full bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-xs font-bold py-2.5 px-3 rounded-lg flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-2xs"
                  >
                    <BookmarkPlus className="w-4 h-4 text-amber-600" />
                    <span>বর্তমান ডিজাইন নতুন টেমপ্লেট হিসেবে সেভ করুন</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: LIVE INTERACTIVE PREVIEW & ACTIONS (7 Cols) */}
          <div className="lg:col-span-7 space-y-4">
            {/* Aspect Ratio / Size Selector Bar */}
            <div className="bg-white p-3 rounded-lg border border-neutral-200 flex flex-wrap items-center justify-between gap-3 text-xs shadow-2xs">
              <span className="font-bold text-neutral-700 flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-[#E31E24]" />
                <span>আকার / সাইজ নির্বাচন:</span>
              </span>

              <div className="flex items-center gap-1 bg-neutral-100 p-1 rounded-lg">
                <button
                  type="button"
                  onClick={() => {
                    setConfig((prev) => ({ ...prev, size: 'landscape' }));
                    setPreviewScale(0.42);
                  }}
                  className={`px-3 py-1 rounded font-semibold transition-all cursor-pointer ${
                    config.size === 'landscape'
                      ? 'bg-white text-[#E31E24] shadow-xs'
                      : 'text-neutral-600 hover:text-neutral-900'
                  }`}
                >
                  ল্যান্ডস্কেপ (1200×630)
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setConfig((prev) => ({ ...prev, size: 'square' }));
                    setPreviewScale(0.46);
                  }}
                  className={`px-3 py-1 rounded font-semibold transition-all cursor-pointer ${
                    config.size === 'square'
                      ? 'bg-white text-[#E31E24] shadow-xs'
                      : 'text-neutral-600 hover:text-neutral-900'
                  }`}
                >
                  বর্গাকার (1080×1080)
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setConfig((prev) => ({ ...prev, size: 'portrait' }));
                    setPreviewScale(0.38);
                  }}
                  className={`px-3 py-1 rounded font-semibold transition-all cursor-pointer ${
                    config.size === 'portrait'
                      ? 'bg-white text-[#E31E24] shadow-xs'
                      : 'text-neutral-600 hover:text-neutral-900'
                  }`}
                >
                  ভার্টিক্যাল (1080×1350)
                </button>
              </div>

              {/* Zoom Preview Scale Slider */}
              <div className="hidden sm:flex items-center gap-1 text-[11px] text-neutral-500">
                <ZoomIn className="w-3.5 h-3.5" />
                <input
                  type="range"
                  min={0.3}
                  max={0.7}
                  step={0.02}
                  value={previewScale}
                  onChange={(e) => setPreviewScale(Number(e.target.value))}
                  className="w-20 accent-[#E31E24]"
                  title="প্রিভিউ স্কেল অ্যাডজাস্ট করুন"
                />
              </div>
            </div>

            {/* Canvas Live Preview Container */}
            <div className="bg-neutral-800 p-4 sm:p-6 rounded-xl border border-neutral-700 flex items-center justify-center min-h-[520px] overflow-hidden shadow-inner relative">
              <div className="relative">
                <PhotocardCanvas
                  ref={canvasRef}
                  config={config}
                  previewScale={previewScale}
                />
              </div>

              {/* Watermark badge */}
              <div className="absolute bottom-3 right-3 bg-black/60 backdrop-blur-xs text-[10px] text-neutral-300 px-2 py-0.5 rounded font-mono border border-white/10">
                SHOTTOBARTA24 LIVE CANVAS
              </div>
            </div>

            {/* Action Buttons Bar */}
            <div className="bg-white p-4 rounded-xl border border-neutral-200 flex flex-col gap-3 shadow-xs">
              {/* Resolution Switcher Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-neutral-100">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs font-bold text-neutral-700 flex items-center gap-1">
                    <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    এক্সপোর্ট রেজোলিউশন:
                  </span>
                  <div className="inline-flex items-center bg-neutral-100 p-1 rounded-lg border border-neutral-200 gap-1">
                    <button
                      type="button"
                      onClick={() => setConfig((prev) => ({ ...prev, exportScale: 1 }))}
                      className={`px-2.5 py-1 text-xs font-bold rounded-md transition-all cursor-pointer ${
                        (config.exportScale || 2) === 1
                          ? 'bg-white text-neutral-900 shadow-xs border border-neutral-300'
                          : 'text-neutral-600 hover:text-neutral-900'
                      }`}
                      title="1080p Standard HD (সোশ্যাল মিডিয়া পোস্টের জন্য দ্রুত ও হালকা)"
                    >
                      ১x (১০৮০p HD)
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfig((prev) => ({ ...prev, exportScale: 2 }))}
                      className={`px-3 py-1 text-xs font-bold rounded-md transition-all cursor-pointer flex items-center gap-1.5 ${
                        (config.exportScale || 2) === 2
                          ? 'bg-[#E31E24] text-white shadow-xs'
                          : 'text-neutral-600 hover:text-neutral-900'
                      }`}
                      title="2160p Ultra HD 4K (ফেসবুক পেজ ও ক্রিস্টাল ক্লিয়ার ক্রপিংয়ের জন্য সেরা)"
                    >
                      <span>২x (৪K Ultra HD)</span>
                      <span className={`text-[10px] px-1 py-0.2 rounded font-black ${
                        (config.exportScale || 2) === 2
                          ? 'bg-yellow-400 text-neutral-950'
                          : 'bg-neutral-200 text-neutral-700'
                      }`}>
                        সেরা
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfig((prev) => ({ ...prev, exportScale: 3 }))}
                      className={`px-2.5 py-1 text-xs font-bold rounded-md transition-all cursor-pointer ${
                        config.exportScale === 3
                          ? 'bg-neutral-900 text-white shadow-xs'
                          : 'text-neutral-600 hover:text-neutral-900'
                      }`}
                      title="3240p Broadcast Grade (প্রিন্ট ও বড় ডিসপ্লের জন্য সর্বোচ্চ রেজোলিউশন)"
                    >
                      ৩x (ব্রডকাস্ট ৪K+)
                    </button>
                  </div>
                </div>

                <div className="text-[11px] text-neutral-500 font-mono">
                  আউটপুট সাইজ: <strong className="text-neutral-800">
                    {config.size === 'landscape'
                      ? `${1200 * (config.exportScale || 2)} × ${630 * (config.exportScale || 2)}`
                      : config.size === 'portrait'
                      ? `${1080 * (config.exportScale || 2)} × ${1350 * (config.exportScale || 2)}`
                      : `${1080 * (config.exportScale || 2)} × ${1080 * (config.exportScale || 2)}`}px
                  </strong>
                </div>
              </div>

              {/* Main Download and Action Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => handleDownload('png')}
                    disabled={isDownloading}
                    className="bg-[#E31E24] hover:bg-[#c9171c] text-white text-xs font-bold px-4 py-2.5 rounded-lg flex items-center gap-2 transition-all cursor-pointer shadow-xs disabled:opacity-50"
                    title="উচ্চ রেজোলিউশন ক্রিস্টাল ক্লিয়ার পিএনজি ডাউনলোড"
                  >
                    <Download className="w-4 h-4" />
                    <span>
                      ডাউনলোড PNG ({(config.exportScale || 2) === 3 ? '৪K+ ব্রডকাস্ট' : (config.exportScale || 2) === 2 ? '৪K Ultra HD' : '১০৮০p HD'})
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDownload('jpeg')}
                    disabled={isDownloading}
                    className="bg-neutral-800 hover:bg-neutral-700 text-white text-xs font-bold px-3.5 py-2.5 rounded-lg flex items-center gap-2 transition-all cursor-pointer shadow-xs disabled:opacity-50"
                    title="ওয়েব ও সোশ্যাল মিডিয়ার জন্য লাইটওয়েট জেপিজি"
                  >
                    <Download className="w-4 h-4" />
                    <span>ডাউনলোড JPG</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleSaveToLibrary}
                    className="bg-neutral-100 hover:bg-neutral-200 text-neutral-800 text-xs font-bold px-3.5 py-2.5 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer border border-neutral-300"
                  >
                    <Check className="w-4 h-4 text-emerald-600" />
                    <span>লাইব্রেরিতে সংরক্ষণ</span>
                  </button>
                </div>

                {/* Quick Social Links */}
                <div className="flex items-center gap-2">
                  <a
                    href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(typeof window !== 'undefined' ? window.location.origin : '')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs bg-blue-600 hover:bg-blue-700 text-white font-bold px-3 py-2 rounded-lg flex items-center gap-1.5 transition-colors"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>ফেসবুক</span>
                  </a>

                  <a
                    href={`https://api.whatsapp.com/send?text=${encodeURIComponent(`${config.headline} - বিস্তারিত ${typeof window !== 'undefined' ? window.location.origin : 'সত্যবার্তা২৪'}`)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-2 rounded-lg flex items-center gap-1.5 transition-colors"
                  >
                    <span>হোয়াটসঅ্যাপ</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 2: PHOTOCARD TEMPLATE LIBRARY */}
      {/* ========================================================= */}
      {activeTab === 'templates' && (
        <TemplateLibrary
          templates={templatesList}
          onApplyTemplate={(template, switchToEditor) => applyTemplate(template, switchToEditor)}
          onSaveTemplate={(newTemplate) => {
            StorageService.savePhotocardTemplate(newTemplate, currentUser);
            setTemplatesList(StorageService.getPhotocardTemplates());
          }}
          onDeleteTemplate={(id, name) => handleDeleteTemplate(id, name)}
          onResetTemplates={handleResetTemplates}
          categories={categories}
          currentConfig={config}
          currentUser={currentUser}
          isSaveModalOpen={isSaveTemplateModalOpen}
          onOpenSaveModal={() => setIsSaveTemplateModalOpen(true)}
          onCloseSaveModal={() => setIsSaveTemplateModalOpen(false)}
        />
      )}

      {/* ========================================================= */}
      {/* TAB 3: PHOTOCARD LIBRARY */}
      {/* ========================================================= */}
      {activeTab === 'library' && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-xl border border-neutral-200 flex items-center justify-between">
            <div>
              <h3 className="font-serif-bn font-bold text-lg text-neutral-900">
                সংরক্ষিত ফটো কার্ড আর্কাইভ ({photocardsList.length}টি)
              </h3>
              <p className="text-xs text-neutral-500">
                পূর্বে প্রস্তুতকৃত সমস্ত ফটো কার্ড দেখুন, পুনরায় ডাউনলোড করুন অথবা নতুন সংবাদের সাথে সংযুক্ত করুন।
              </p>
            </div>

            <button
              onClick={() => setActiveTab('editor')}
              className="bg-[#E31E24] hover:bg-[#c9171c] text-white text-xs font-bold px-3.5 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>নতুন ফটো কার্ড তৈরি করুন</span>
            </button>
          </div>

          {photocardsList.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {photocardsList.map((card) => (
                <div
                  key={card.id}
                  className="bg-white rounded-xl border border-neutral-200 overflow-hidden shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between"
                >
                  <div>
                    {/* Thumbnail preview */}
                    <div className="aspect-video bg-neutral-900 relative overflow-hidden group">
                      <img
                        src={card.previewDataUrl || card.config.imageUrl}
                        alt={card.headline}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute top-2 left-2 flex items-center gap-1.5">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded text-white shadow-xs ${
                            card.mode === 'fact_check' ? 'bg-red-700' : 'bg-neutral-900/90'
                          }`}
                        >
                          {card.mode === 'fact_check' ? 'তথ্য যাচাই' : card.categoryName}
                        </span>
                        <span className="text-[10px] bg-black/60 text-white font-mono px-1.5 py-0.5 rounded">
                          {card.size.toUpperCase()}
                        </span>
                      </div>
                    </div>

                    <div className="p-4 space-y-2">
                      <h4 className="font-serif-bn font-bold text-sm text-neutral-900 line-clamp-2 leading-snug">
                        {card.headline}
                      </h4>
                      <p className="text-[11px] text-neutral-500">
                        তৈরি হয়েছে: {new Date(card.createdAt).toLocaleDateString('bn-BD')}
                      </p>
                    </div>
                  </div>

                  <div className="p-3 bg-neutral-50 border-t border-neutral-100 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleLoadCard(card)}
                      className="text-xs text-neutral-700 hover:text-[#E31E24] font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>এডিটর খুলুন</span>
                    </button>

                    <div className="flex items-center gap-1.5">
                      <a
                        href={card.previewDataUrl || card.config.imageUrl}
                        download={`shottobarta24-photocard-${card.id}.png`}
                        className="p-1.5 text-neutral-600 hover:text-neutral-900 hover:bg-neutral-200 rounded cursor-pointer"
                        title="ডাউনলোড"
                      >
                        <Download className="w-4 h-4" />
                      </a>
                      <button
                        type="button"
                        onClick={() => handleDeleteCard(card.id)}
                        className="p-1.5 text-neutral-400 hover:text-red-600 hover:bg-red-50 rounded cursor-pointer"
                        title="মুছে ফেলুন"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white p-12 rounded-xl border border-dashed border-neutral-300 text-center space-y-3">
              <ImageIcon className="w-10 h-10 text-neutral-300 mx-auto" />
              <h4 className="font-bold text-neutral-700">কোনো ফটো কার্ড এখনো সংরক্ষিত হয়নি</h4>
              <p className="text-xs text-neutral-500 max-w-sm mx-auto">
                এডিটরে গিয়ে আপনার প্রথম ফটো কার্ড তৈরি করে "লাইব্রেরিতে সংরক্ষণ" বাটনে ক্লিক করুন।
              </p>
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 3: STUDIO SETTINGS */}
      {/* ========================================================= */}
      {activeTab === 'settings' && (
        <div className="max-w-2xl bg-white p-6 rounded-xl border border-neutral-200 shadow-xs space-y-5">
          <div className="border-b border-neutral-100 pb-3">
            <h3 className="font-serif-bn font-bold text-lg text-neutral-900">
              ফটো কার্ড স্টুডিও কনফিগারেশন ও ডিফল্ট সেটিংস
            </h3>
            <p className="text-xs text-neutral-500">
              স্বয়ংক্রিয় ফটো কার্ড জেনারেশন, ডিফল্ট ব্র্যান্ডিং ও রপ্তানি সাইজ নির্ধারণ করুন।
            </p>
          </div>

          <form onSubmit={handleSaveSettings} className="space-y-4 text-xs">
            {/* Auto Generate Toggle */}
            <div className="flex items-center justify-between p-3.5 bg-neutral-50 border border-neutral-200 rounded-lg">
              <div>
                <span className="font-bold text-neutral-800 block text-sm">
                  সংবাদ প্রকাশের সাথে সাথে স্বয়ংক্রিয় ফটো কার্ড তৈরি (Auto-Generate)
                </span>
                <span className="text-[11px] text-neutral-500">
                  চালু থাকলে নতুন সংবাদ পাবলিশ হওয়ার সাথে সাথেই উপযুক্ত এআই ফটো কার্ড স্বয়ংক্রিয়ভাবে তৈরি হয়ে যাবে।
                </span>
              </div>
              <input
                type="checkbox"
                checked={studioSettings.autoGenerateOnPublish}
                onChange={(e) =>
                  setStudioSettings((prev) => ({ ...prev, autoGenerateOnPublish: e.target.checked }))
                }
                className="w-5 h-5 accent-[#E31E24] cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-neutral-700 mb-1">
                  ডিফল্ট আকার (Default Size)
                </label>
                <select
                  value={studioSettings.defaultSize}
                  onChange={(e) =>
                    setStudioSettings((prev) => ({ ...prev, defaultSize: e.target.value as any }))
                  }
                  className="w-full p-2 border border-neutral-300 rounded bg-white text-xs"
                >
                  <option value="square">বর্গাকার / Square (1080×1080)</option>
                  <option value="landscape">ল্যান্ডস্কেপ / Landscape (1200×630)</option>
                  <option value="portrait">ভার্টিক্যাল / Portrait (1080×1350)</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-neutral-700 mb-1">
                  ডিফল্ট বাংলা ফন্ট
                </label>
                <select
                  value={studioSettings.defaultFont}
                  onChange={(e) =>
                    setStudioSettings((prev) => ({ ...prev, defaultFont: e.target.value as BengaliFontFamily }))
                  }
                  className="w-full p-2 border border-neutral-300 rounded bg-white text-xs"
                >
                  <optgroup label="ইউনিকোড ফন্টসমূহ (Unicode Fonts)">
                    <option value="Hind Siliguri">হিন্দ শিলিগুড়ি (Hind Siliguri)</option>
                    <option value="Noto Serif Bengali">নোটো সেরিফ (Noto Serif Bengali)</option>
                    <option value="Noto Sans Bengali">নোটো সান্স (Noto Sans Bengali)</option>
                    <option value="SolaimanLipi">সোলায়মানলিপি (SolaimanLipi)</option>
                    <option value="Kalpurush">কালপুরুষ (Kalpurush)</option>
                    <option value="Anek Bangla">অনেক বাংলা (Anek Bangla)</option>
                  </optgroup>
                  <optgroup label="সুতন্বী এমজে (Bijoy Keyboard)">
                    <option value="SutonnyMJ">সুতন্বী এমজে (SutonnyMJ / বিজয়)</option>
                  </optgroup>
                </select>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-neutral-700 mb-1">
                কার্ডের নিচে ফুটার টেক্সট
              </label>
              <input
                type="text"
                value={studioSettings.footerText}
                onChange={(e) =>
                  setStudioSettings((prev) => ({ ...prev, footerText: e.target.value }))
                }
                placeholder="যেমন: সত্যের পথে, মানুষের সাথে"
                className="w-full p-2.5 border border-neutral-300 rounded text-xs"
              />
            </div>

            <div>
              <label className="block font-semibold text-neutral-700 mb-1">
                ওয়েবসাইট ডোমেইন লিংক
              </label>
              <input
                type="text"
                value={studioSettings.domainUrl}
                onChange={(e) =>
                  setStudioSettings((prev) => ({ ...prev, domainUrl: e.target.value }))
                }
                className="w-full p-2.5 border border-neutral-300 rounded text-xs font-mono"
              />
            </div>

            <button
              type="submit"
              className="bg-[#E31E24] hover:bg-[#c9171c] text-white font-bold px-4 py-2.5 rounded-lg transition-colors cursor-pointer shadow-xs"
            >
              সেটিংস সংরক্ষণ করুন
            </button>
          </form>
        </div>
      )}

    </div>
  );
};
