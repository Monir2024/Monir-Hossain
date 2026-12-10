import React, { useState, useEffect, useRef } from 'react';
import { NewsArticle, Category, Reporter, UserAccount, MediaItem } from '../../types/news';
import { StorageService } from '../../services/storage';
import { createSlug } from '../../utils/bengaliDate';
import { ensureServerSessionReady, getAuthHeaders } from '../../utils/authSession';
import {
  Save,
  Clock,
  Image as ImageIcon,
  Eye,
  ArrowLeft,
  Sparkles,
  Search,
  Share2,
  Bold,
  Italic,
  Heading2,
  Heading3,
  Quote,
  List,
  ListOrdered,
  Link,
  Table,
  Wand2,
  Upload,
  Camera,
  FolderOpen,
  Trash2,
  RefreshCw,
  CheckCircle2,
  X,
} from 'lucide-react';
import { AiNewsWriterModal, AiGeneratedNewsData } from './AiNewsWriterModal';

interface NewsEditorProps {
  articleToEdit?: NewsArticle | null;
  initialData?: Partial<AiGeneratedNewsData> | null;
  categories: Category[];
  reporters: Reporter[];
  currentUser: UserAccount;
  onSave: (article: NewsArticle) => void;
  onCancel: () => void;
  onOpenPhotocardStudio?: (newsItem: Partial<NewsArticle>) => void;
}

export const NewsEditor: React.FC<NewsEditorProps> = ({
  articleToEdit,
  initialData,
  categories,
  reporters,
  currentUser,
  onSave,
  onCancel,
  onOpenPhotocardStudio,
}) => {
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);

  // Form State
  const [title, setTitle] = useState(articleToEdit?.title || initialData?.title || '');
  const [slug, setSlug] = useState(articleToEdit?.slug || (initialData?.title ? createSlug(initialData.title) : ''));
  const [shortDescription, setShortDescription] = useState(
    articleToEdit?.shortDescription || initialData?.shortDescription || ''
  );
  const [content, setContent] = useState(articleToEdit?.content || initialData?.content || '');
  const [featuredImage, setFeaturedImage] = useState(
    articleToEdit?.featuredImage || ''
  );
  const [imageCaption, setImageCaption] = useState(articleToEdit?.imageCaption || '');
  const [imageCredit, setImageCredit] = useState(articleToEdit?.imageCredit || 'সত্যবার্তা২৪');

  // Device & Gallery Upload States
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [showUrlInput, setShowUrlInput] = useState(Boolean(articleToEdit?.featuredImage && !articleToEdit.featuredImage.startsWith('/uploads/')));
  const [isMediaPickerOpen, setIsMediaPickerOpen] = useState(false);
  const [mediaList, setMediaList] = useState<MediaItem[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      setMediaList(StorageService.getMedia());
    } catch {
      // ignore
    }
  }, []);

  const handleDeviceImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('অনুগ্রহ করে শুধুমাত্র ছবি ফাইল (JPG, PNG, WebP) নির্বাচন করুন।');
      return;
    }

    setIsUploading(true);
    setUploadProgress('ছবি লোড হচ্ছে...');

    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64Data = event.target?.result as string;
      // Instant visual preview so user sees it right away
      setFeaturedImage(base64Data);
      if (!imageCaption) {
        setImageCaption(file.name.replace(/\.[^/.]+$/, ''));
      }

      try {
        setUploadProgress('সার্ভারে সেভ হচ্ছে...');
        await ensureServerSessionReady();
        const res = await fetch('/api/upload', {
          method: 'POST',
          headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({
            filename: file.name,
            mimeType: file.type || 'image/jpeg',
            base64Data,
          }),
        });

        if (res.ok) {
          const data = await res.json();
          if (data.url) {
            setFeaturedImage(data.url);
            try {
              const savedItem: MediaItem = {
                id: `med-${Date.now()}`,
                name: file.name,
                url: data.url,
                size: `${((data.sizeBytes || file.size) / 1024).toFixed(0)} KB`,
                mimeType: file.type || 'image/jpeg',
                uploadedAt: new Date().toISOString(),
                caption: file.name.replace(/\.[^/.]+$/, ''),
              };
              StorageService.saveMedia(savedItem, currentUser);
              setMediaList((prev) => [savedItem, ...prev]);
            } catch (storageErr) {
              console.warn('Could not register to media storage:', storageErr);
            }
          }
        }
      } catch (err) {
        console.warn('Backend upload skipped, keeping local base64:', err);
      } finally {
        setIsUploading(false);
        setUploadProgress(null);
      }
    };

    reader.onerror = () => {
      alert('ছবিটি পড়তে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।');
      setIsUploading(false);
      setUploadProgress(null);
    };

    reader.readAsDataURL(file);
    e.target.value = '';
  };
  const [categoryId, setCategoryId] = useState(articleToEdit?.categoryId || categories[0]?.id || 'cat-1');
  const [subcategory, setSubcategory] = useState(articleToEdit?.subcategory || '');
  const [reporterId, setReporterId] = useState(articleToEdit?.reporterId || reporters[0]?.id || 'rep-1');
  const [tagsInput, setTagsInput] = useState(articleToEdit?.tags.join(', ') || '');
  const [isFeatured, setIsFeatured] = useState(articleToEdit?.isFeatured || false);
  const [isBreaking, setIsBreaking] = useState(articleToEdit?.isBreaking || false);
  const [isPopular, setIsPopular] = useState(articleToEdit?.isPopular || false);
  const [status, setStatus] = useState<'published' | 'draft' | 'scheduled'>(
    articleToEdit?.status || 'published'
  );
  const [publishDate, setPublishDate] = useState(
    articleToEdit?.publishDate ? new Date(articleToEdit.publishDate).toISOString().slice(0, 16) : new Date().toISOString().slice(0, 16)
  );

  // SEO Fields
  const [seoTitle, setSeoTitle] = useState(articleToEdit?.seoTitle || '');
  const [metaDescription, setMetaDescription] = useState(articleToEdit?.metaDescription || '');
  const [focusKeyword, setFocusKeyword] = useState(articleToEdit?.focusKeyword || '');
  const [socialImage, setSocialImage] = useState(articleToEdit?.socialImage || '');

  // Auto-generate slug and SEO if empty
  useEffect(() => {
    if (!articleToEdit && title) {
      setSlug(createSlug(title));
      if (!seoTitle) setSeoTitle(title);
    }
  }, [title, articleToEdit]);

  const handleApplyAiData = (data: AiGeneratedNewsData) => {
    if (data.title) setTitle(data.title);
    if (data.shortDescription) setShortDescription(data.shortDescription);
    if (data.content) setContent(data.content);
    if (data.tags && data.tags.length > 0) setTagsInput(data.tags.join(', '));
    if (data.seoTitle) setSeoTitle(data.seoTitle);
    if (data.metaDescription) setMetaDescription(data.metaDescription);
    if (data.categoryName) {
      const match = categories.find((c) => c.name.toLowerCase() === data.categoryName?.toLowerCase());
      if (match) setCategoryId(match.id);
    }
    if (data.title) setSlug(createSlug(data.title));
  };

  // Rich Text Editor Toolbar Helpers
  const insertFormatting = (tagStart: string, tagEnd: string) => {
    const textarea = document.getElementById('rich-content-area') as HTMLTextAreaElement;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = content.substring(start, end) || 'এখানে টেক্সট লিখুন';
    const newContent = content.substring(0, start) + tagStart + selectedText + tagEnd + content.substring(end);
    setContent(newContent);
  };

  const handleSave = (chosenStatus?: 'published' | 'draft' | 'scheduled') => {
    if (!title.trim()) {
      alert('অনুগ্রহ করে সংবাদের শিরোনাম লিখুন।');
      return;
    }

    const selectedReporter = reporters.find((r) => r.id === reporterId);
    const tagsArray = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    const savedArticle: NewsArticle = {
      id: articleToEdit?.id || `news-${Date.now()}`,
      title: title.trim(),
      slug: slug.trim() || createSlug(title),
      shortDescription: shortDescription.trim(),
      content: content.trim() || `<p>${shortDescription}</p>`,
      featuredImage: featuredImage.trim() || 'https://images.unsplash.com/photo-1585829365295-ab7cd400c167?w=1000&h=600&fit=crop',
      imageCaption: imageCaption.trim(),
      imageCredit: imageCredit.trim(),
      categoryId,
      subcategory: subcategory.trim(),
      reporterId,
      reporterName: selectedReporter?.name || currentUser.name,
      reporterDesignation: selectedReporter?.designation || 'প্রতিবেদক',
      tags: tagsArray,
      publishDate: new Date(publishDate).toISOString(),
      updatedDate: new Date().toISOString(),
      isFeatured,
      isBreaking,
      isPopular,
      status: chosenStatus || status,
      viewsCount: articleToEdit?.viewsCount || 0,
      seoTitle: seoTitle.trim() || title,
      metaDescription: metaDescription.trim() || shortDescription,
      focusKeyword: focusKeyword.trim(),
      socialImage: socialImage.trim() || featuredImage,
    };

    onSave(savedArticle);
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-4 rounded-lg border border-neutral-200">
        <div className="flex items-center gap-3">
          <button
            onClick={onCancel}
            className="p-1.5 text-neutral-500 hover:text-neutral-800 hover:bg-neutral-100 rounded cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="font-serif-bn text-xl font-bold text-neutral-900">
              {articleToEdit ? 'সংবাদ সম্পাদনা করুন' : 'নতুন সংবাদ লিখুন'}
            </h2>
            <p className="text-xs text-neutral-500">
              আধুনিক এডিটর দিয়ে আকর্ষণীয় সংবাদ ও এসইও মেটাডাটা প্রস্তুত করুন।
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleSave('draft')}
            className="px-3 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-semibold rounded transition-colors cursor-pointer"
          >
            ড্রাফট হিসেবে রাখুন
          </button>
          <button
            type="button"
            onClick={() => handleSave('published')}
            className="px-4 py-2 bg-[#E31E24] hover:bg-[#c9171c] text-white text-xs font-bold rounded flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>সংবাদ প্রকাশ করুন</span>
          </button>
        </div>
      </div>

      {/* Main Grid: Editor Body (8 cols) + Meta/SEO Panel (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Editor Main Content Area */}
        <div className="lg:col-span-8 space-y-5 bg-white p-6 rounded-lg border border-neutral-200">
          {/* AI Assistant Quick Trigger Banner */}
          <div className="bg-linear-to-r from-[#151515] via-neutral-900 to-[#E31E24]/90 text-white p-3.5 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#E31E24] text-white flex items-center justify-center shrink-0 shadow-xs">
                <Sparkles className="w-4 h-4 animate-pulse" />
              </div>
              <div>
                <h4 className="font-serif-bn font-bold text-sm leading-tight flex items-center gap-1.5">
                  <span>বাংলা এআই নিউজ রাইটার</span>
                  <span className="text-[10px] bg-red-600 px-1.5 py-0.2 rounded font-mono uppercase font-bold">
                    AI Writer
                  </span>
                </h4>
                <p className="text-[11px] text-neutral-300 mt-0.5">
                  শুধু বিষয়বস্তু বা মূল ঘটনাটি লিখুন—এআই মুহূর্তেই পূর্ণাঙ্গ প্রতিবেদন ও এসইও মেটাডাটা লিখে দেবে।
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {onOpenPhotocardStudio && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenPhotocardStudio({
                      id: articleToEdit?.id,
                      title: title || 'শিরোনাম যুক্ত করা হয়নি',
                      shortDescription: shortDescription || '',
                      featuredImage: featuredImage || 'https://images.unsplash.com/photo-1585829365295-ab7cd400c167?w=1200&q=80',
                      categoryId: categoryId || categories[0]?.id || 'national',
                    });
                  }}
                  className="bg-neutral-800 hover:bg-neutral-700 text-white font-bold text-xs px-3 py-2 rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer border border-neutral-700 shadow-xs"
                  title="এই সংবাদের শিরোনাম ও ছবি দিয়ে সরাসরি ফটো কার্ড তৈরি করুন"
                >
                  <ImageIcon className="w-3.5 h-3.5 text-[#E31E24]" />
                  <span>ফটো কার্ড বাই এআই</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsAiModalOpen(true)}
                className="bg-white hover:bg-neutral-100 text-[#151515] font-bold text-xs px-3.5 py-2 rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer shrink-0 shadow-xs"
              >
                <Wand2 className="w-3.5 h-3.5 text-[#E31E24]" />
                <span>এআই দিয়ে লিখুন</span>
              </button>
            </div>
          </div>

          {/* Title */}
          <div>
            <label className="block text-xs font-bold text-neutral-700 mb-1">
              সংবাদের শিরোনাম (Headline) *
            </label>
            <input
              type="text"
              placeholder="আকর্ষণীয় ও বস্তুনিষ্ঠ শিরোনাম লিখুন..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="w-full p-3 text-base md:text-lg font-serif-bn font-bold border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
            />
          </div>

          {/* Slug */}
          <div>
            <label className="block text-[11px] font-semibold text-neutral-500 mb-1">
              ইউআরএল স্লাগ (URL Slug): {typeof window !== 'undefined' ? `${window.location.host}/news/` : '/news/'}
            </label>
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              className="w-full p-2 text-xs font-mono bg-neutral-50 border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
            />
          </div>

          {/* Short description */}
          <div>
            <label className="block text-xs font-bold text-neutral-700 mb-1">
              সংক্ষিপ্ত বিবরণ / লিড প্যারাগ্রাফ (Lead Excerpt) *
            </label>
            <textarea
              rows={2}
              placeholder="সংবাদের মূল সারসংক্ষেপ লিখুন যা প্রথম পাতায় ও সোশ্যাল শেয়ারে দেখা যাবে..."
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              className="w-full p-2.5 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden leading-relaxed"
            />
          </div>

          {/* Rich Content Editor */}
          <div>
            <label className="block text-xs font-bold text-neutral-700 mb-1">
              পূর্ণাঙ্গ সংবাদ বিবরণী (Full Article Body - Rich Content) *
            </label>

            {/* Rich Editor Toolbar */}
            <div className="flex flex-wrap items-center gap-1 p-2 bg-neutral-100 border border-neutral-300 border-b-0 rounded-t text-neutral-700 text-xs">
              <button
                type="button"
                onClick={() => insertFormatting('<strong>', '</strong>')}
                className="p-1.5 hover:bg-white rounded transition-colors"
                title="বোল্ড (Bold)"
              >
                <Bold className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => insertFormatting('<em>', '</em>')}
                className="p-1.5 hover:bg-white rounded transition-colors"
                title="ইটালিক (Italic)"
              >
                <Italic className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => insertFormatting('<h2>', '</h2>')}
                className="p-1.5 hover:bg-white rounded transition-colors font-bold"
                title="উপ-শিরোনাম H2"
              >
                <Heading2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => insertFormatting('<h3>', '</h3>')}
                className="p-1.5 hover:bg-white rounded transition-colors font-bold"
                title="উপ-শিরোনাম H3"
              >
                <Heading3 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => insertFormatting('<blockquote>', '</blockquote>')}
                className="p-1.5 hover:bg-white rounded transition-colors"
                title="উদ্ধৃতি (Blockquote)"
              >
                <Quote className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => insertFormatting('<ul><li>', '</li></ul>')}
                className="p-1.5 hover:bg-white rounded transition-colors"
                title="বুলেট পয়েন্ট তালিকা"
              >
                <List className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => insertFormatting('<ol><li>', '</li></ol>')}
                className="p-1.5 hover:bg-white rounded transition-colors"
                title="সংখ্যাযুক্ত তালিকা"
              >
                <ListOrdered className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const url = prompt('লিংক ইউআরএল লিখুন (e.g. https://...):');
                  if (url) insertFormatting(`<a href="${url}" target="_blank">`, '</a>');
                }}
                className="p-1.5 hover:bg-white rounded transition-colors"
                title="লিংক যুক্ত করুন"
              >
                <Link className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const img = prompt('ছবির ইউআরএল দিন:');
                  if (img) setContent(content + `\n<img src="${img}" alt="News Image" class="rounded my-3 w-full" />\n`);
                }}
                className="p-1.5 hover:bg-white rounded transition-colors"
                title="ছবির ট্যাগ যোগ করুন"
              >
                <ImageIcon className="w-4 h-4" />
              </button>
            </div>

            <textarea
              id="rich-content-area"
              rows={12}
              placeholder="এখানে পূর্ণ সংবাদটি লিখুন বা পেস্ট করুন... HTML ফরম্যাটিং সমর্থিত।"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full p-3 text-sm font-serif-bn border border-neutral-300 rounded-b focus:border-[#E31E24] focus:outline-hidden leading-relaxed"
            />
          </div>

          {/* Featured Image Upload & Captions */}
          <div className="p-4 sm:p-5 bg-white border border-neutral-200 rounded-xl space-y-4 shadow-2xs">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h4 className="font-bold text-xs sm:text-sm text-neutral-900 uppercase tracking-wide flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-[#E31E24]" />
                <span>প্রধান ছবি ও আলোকচিত্রী (Featured Image & Caption)</span>
              </h4>

              <div className="flex items-center gap-2 text-xs">
                {/* Media Library Picker Trigger */}
                <button
                  type="button"
                  onClick={() => setIsMediaPickerOpen(true)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-neutral-700 hover:text-neutral-950 bg-neutral-100 hover:bg-neutral-200 rounded-md transition-colors font-medium cursor-pointer"
                  title="সত্যবার্তা২৪ মিডিয়া লাইব্রেরি থেকে ছবি বাছুন"
                >
                  <FolderOpen className="w-3.5 h-3.5 text-amber-600" />
                  <span className="hidden sm:inline">মিডিয়া লাইব্রেরি</span>
                </button>

                {/* URL Toggle Button */}
                <button
                  type="button"
                  onClick={() => setShowUrlInput(!showUrlInput)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-neutral-500 hover:text-neutral-800 border border-neutral-200 hover:border-neutral-300 rounded-md transition-colors text-[11px] cursor-pointer"
                >
                  <span>{showUrlInput ? 'লিংক ইনপুট লুকান' : 'ওয়েব লিংক (URL)'}</span>
                </button>
              </div>
            </div>

            {/* Hidden File Input for Mobile & Desktop Gallery */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleDeviceImageUpload}
              className="hidden"
            />

            {/* Image Uploader & Preview Box */}
            {!featuredImage ? (
              /* Empty State: Direct Mobile/Desktop Gallery Upload Box */
              <div
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-6 sm:p-8 text-center cursor-pointer transition-all duration-200 ${
                  isUploading
                    ? 'border-red-400 bg-red-50/50'
                    : 'border-neutral-300 hover:border-[#E31E24] hover:bg-red-50/20 bg-neutral-50/60'
                }`}
              >
                <div className="max-w-md mx-auto flex flex-col items-center space-y-3">
                  <div className="w-14 h-14 rounded-full bg-red-100 text-[#E31E24] flex items-center justify-center shadow-xs">
                    {isUploading ? (
                      <RefreshCw className="w-7 h-7 animate-spin" />
                    ) : (
                      <Upload className="w-7 h-7" />
                    )}
                  </div>

                  <div>
                    <h5 className="font-bold text-sm sm:text-base text-neutral-900">
                      {isUploading
                        ? uploadProgress || 'ছবি প্রসেস হচ্ছে...'
                        : 'মোবাইল বা কম্পিউটার গ্যালারি থেকে ছবি আপলোড করুন'}
                    </h5>
                    <p className="text-xs text-neutral-500 mt-1 leading-relaxed">
                      এখানে ট্যাপ করে সরাসরি আপনার ফোনের ফটো গ্যালারি বা পিসি ফাইল থেকে ছবি নির্বাচন করুন (JPG, PNG, WebP)
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={isUploading}
                    className="mt-2 inline-flex items-center gap-2 bg-[#E31E24] hover:bg-[#c9151b] text-white text-xs sm:text-sm font-bold px-4 py-2 rounded-lg shadow-sm transition-all cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    <span>গ্যালারি থেকে ছবি বাছুন</span>
                  </button>
                </div>
              </div>
            ) : (
              /* Filled State: Image Preview with Change & Delete Actions */
              <div className="space-y-3">
                <div className="relative aspect-16/9 max-w-xl rounded-xl overflow-hidden bg-neutral-900 border border-neutral-300 shadow-sm group">
                  <img
                    src={featuredImage}
                    alt="Featured Preview"
                    className="w-full h-full object-cover"
                  />

                  {/* Top Status Badge */}
                  <div className="absolute top-3 left-3 flex items-center gap-2 z-10">
                    <span className="inline-flex items-center gap-1 bg-black/75 backdrop-blur-md text-white text-[11px] font-bold px-2.5 py-1 rounded-md border border-white/20">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      প্রধান ছবি নির্বাচিত
                    </span>
                  </div>

                  {/* Bottom Action Bar */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent flex items-end justify-between p-4">
                    <div className="text-white text-xs truncate max-w-[65%]">
                      <span className="font-bold block truncate">{imageCaption || 'সংবাদ ছবি'}</span>
                      <span className="text-[11px] text-neutral-300">{imageCredit || 'সত্যবার্তা২৪'}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 bg-white hover:bg-neutral-100 text-neutral-900 font-bold text-xs px-3 py-1.5 rounded-lg shadow-md transition-all cursor-pointer"
                        title="গ্যালারি থেকে অন্য ছবি নির্বাচন করুন"
                      >
                        <RefreshCw className="w-3.5 h-3.5 text-[#E31E24]" />
                        <span>ছবি পরিবর্তন</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setFeaturedImage('');
                          setImageCaption('');
                        }}
                        className="inline-flex items-center gap-1 bg-red-600 hover:bg-red-700 text-white font-bold text-xs p-1.5 rounded-lg shadow-md transition-all cursor-pointer"
                        title="ছবি মুছে ফেলুন"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-neutral-500">
                  <span className="text-[11px]">ছবিটি সংবাদের মূল ব্যানার, হোমপেজ গ্রিড এবং সোশ্যাল কার্ডে ব্যবহৃত হবে।</span>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="text-[#E31E24] hover:underline font-bold text-xs cursor-pointer inline-flex items-center gap-1"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>অন্য ছবি দিন</span>
                  </button>
                </div>
              </div>
            )}

            {/* Optional URL Input (Shown only if toggled or needed) */}
            {showUrlInput && (
              <div className="p-3 bg-neutral-100/70 border border-neutral-200 rounded-lg space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-[11px] font-bold text-neutral-700">
                    ওয়েব ছবির সরাসরি লিংক (Image URL):
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowUrlInput(false)}
                    className="text-neutral-400 hover:text-neutral-700 text-xs cursor-pointer p-0.5"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <input
                  type="url"
                  placeholder="https://example.com/image.jpg"
                  value={featuredImage}
                  onChange={(e) => setFeaturedImage(e.target.value)}
                  className="w-full p-2 text-xs bg-white border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden font-mono text-neutral-800"
                />
                <p className="text-[10px] text-neutral-500">
                  যদি সরাসরি কোনো বাহ্যিক ইমেজ ইউআরএল ব্যবহার করতে চান তবে লিংকটি এখানে পেস্ট করতে পারেন।
                </p>
              </div>
            )}

            {/* Captions and Photo Credit */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                  ছবির ক্যাপশন (Caption)
                </label>
                <input
                  type="text"
                  placeholder="যেমন: উদ্বোধনী অনুষ্ঠানে অতিথিবৃন্দ..."
                  value={imageCaption}
                  onChange={(e) => setImageCaption(e.target.value)}
                  className="w-full p-2 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                  ছবির উৎস / ফটোগ্রাফার (Photo Credit)
                </label>
                <input
                  type="text"
                  placeholder="e.g. সত্যবার্তা২৪ / ফোকাস বাংলা / সংগৃহীত"
                  value={imageCredit}
                  onChange={(e) => setImageCredit(e.target.value)}
                  className="w-full p-2 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar Controls: Category, Reporter, Status, SEO Preview */}
        <div className="lg:col-span-4 space-y-5">
          {/* Publishing Controls */}
          <div className="bg-white p-5 rounded-lg border border-neutral-200 space-y-4">
            <h4 className="font-bold text-xs text-neutral-900 uppercase tracking-wide border-b border-neutral-100 pb-2">
              প্রকাশনা সেটিংস (Publishing Settings)
            </h4>

            {/* Category */}
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                বিভাগ (Category) *
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full p-2 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden bg-white"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.englishName})
                  </option>
                ))}
              </select>
            </div>

            {/* Subcategory */}
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                উপ-বিভাগ (Subcategory)
              </label>
              <input
                type="text"
                placeholder="e.g. নির্বাচন, ব্যাংকিং, ক্রিকেট"
                value={subcategory}
                onChange={(e) => setSubcategory(e.target.value)}
                className="w-full p-2 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
              />
            </div>

            {/* Reporter */}
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                প্রতিবেদক (Reporter) *
              </label>
              <select
                value={reporterId}
                onChange={(e) => setReporterId(e.target.value)}
                className="w-full p-2 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden bg-white"
              >
                {reporters.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} - {r.designation}
                  </option>
                ))}
              </select>
            </div>

            {/* Tags */}
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                ট্যাগসমূহ (Tags - কমা দিয়ে আলাদা করুন)
              </label>
              <input
                type="text"
                placeholder="রাজনীতি, নির্বাচন, বাংলাদেশ"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                className="w-full p-2 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
              />
            </div>

            {/* Publish Date/Time */}
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                প্রকাশের সময় (Publish Date & Time)
              </label>
              <input
                type="datetime-local"
                value={publishDate}
                onChange={(e) => setPublishDate(e.target.value)}
                className="w-full p-2 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
              />
            </div>

            {/* Status Selector */}
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                স্ট্যাটাস (Status)
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
                className="w-full p-2 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden bg-white"
              >
                <option value="published">সরাসরি প্রকাশিত (Published)</option>
                <option value="draft">ড্রাফট (Draft)</option>
                <option value="scheduled">শিডিউলড (Scheduled)</option>
              </select>
            </div>

            {/* Feature Toggles */}
            <div className="pt-2 border-t border-neutral-100 space-y-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="rounded text-[#E31E24] focus:ring-[#E31E24]"
                />
                <span className="text-xs font-medium text-neutral-800">
                  প্রথম পাতার প্রধান সংবাদ (Featured News)
                </span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isBreaking}
                  onChange={(e) => setIsBreaking(e.target.checked)}
                  className="rounded text-[#E31E24] focus:ring-[#E31E24]"
                />
                <span className="text-xs font-medium text-neutral-800">
                  ব্রেকিং নিউজ টিকারে দেখান (Breaking Ticker)
                </span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPopular}
                  onChange={(e) => setIsPopular(e.target.checked)}
                  className="rounded text-[#E31E24] focus:ring-[#E31E24]"
                />
                <span className="text-xs font-medium text-neutral-800">
                  সর্বাধিক পঠিত তালিকায় পিন করুন (Popular News)
                </span>
              </label>
            </div>
          </div>

          {/* Real-Time SEO & Social Previews */}
          <div className="bg-white p-5 rounded-lg border border-neutral-200 space-y-4">
            <h4 className="font-bold text-xs text-neutral-900 uppercase tracking-wide border-b border-neutral-100 pb-2 flex items-center gap-1.5">
              <Search className="w-3.5 h-3.5 text-[#E31E24]" />
              <span>এসইও ও সোশ্যাল শেয়ারিং প্রিভিউ</span>
            </h4>

            <div>
              <label className="block text-[11px] font-semibold text-neutral-600 mb-1">
                ফোকাস কীওয়ার্ড (Focus Keyword)
              </label>
              <input
                type="text"
                placeholder="e.g. জাতীয় নির্বাচন"
                value={focusKeyword}
                onChange={(e) => setFocusKeyword(e.target.value)}
                className="w-full p-2 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
              />
            </div>

            {/* Google Snippet Simulator */}
            <div className="p-3 bg-neutral-50 rounded border border-neutral-200">
              <span className="text-[10px] text-neutral-500 font-bold block mb-1">
                Google Search Results Preview:
              </span>
              <p className="text-xs text-[#1a0dab] font-medium truncate">
                {typeof window !== 'undefined' ? window.location.origin : ''}/news/{slug || 'sample-slug'}
              </p>
              <h5 className="text-sm font-semibold text-[#1a0dab] hover:underline cursor-pointer line-clamp-1">
                {seoTitle || title || 'শিরোনাম এখানে দেখাবে'} - সত্যবার্তা২৪
              </h5>
              <p className="text-[11px] text-[#4d5156] line-clamp-2 mt-0.5">
                {metaDescription || shortDescription || 'সংবাদের সংক্ষিপ্ত বিবরণ সার্চ ইঞ্জিন ফলাফলে এভাবে দেখা যাবে।'}
              </p>
            </div>

            {/* Facebook Share Simulator */}
            <div className="p-3 bg-neutral-50 rounded border border-neutral-200">
              <span className="text-[10px] text-neutral-500 font-bold block mb-1">
                Facebook Social Share Card Preview (1200x630):
              </span>
              <div className="border border-neutral-300 rounded overflow-hidden bg-white">
                <div className="aspect-1200/630 bg-neutral-200 overflow-hidden">
                  <img
                    src={socialImage || featuredImage}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-2">
                  <span className="text-[9px] text-neutral-400 uppercase font-mono block">
                    {typeof window !== 'undefined' ? window.location.host : 'SHOTTOBARTA24'}
                  </span>
                  <h6 className="text-xs font-bold text-neutral-900 line-clamp-1">
                    {title || 'সংবাদ শিরোনাম'}
                  </h6>
                  <p className="text-[10px] text-neutral-500 line-clamp-1 mt-0.5">
                    {shortDescription || 'সত্যের পথে, মানুষের সাথে'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bengali AI News Writer Modal */}
      <AiNewsWriterModal
        isOpen={isAiModalOpen}
        onClose={() => setIsAiModalOpen(false)}
        categories={categories}
        currentCategoryName={categories.find((c) => c.id === categoryId)?.name}
        onApplyToEditor={handleApplyAiData}
      />

      {/* Media Library Picker Modal */}
      {isMediaPickerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden animate-fadeIn">
            <div className="p-4 border-b border-neutral-200 flex items-center justify-between bg-neutral-50">
              <div className="flex items-center gap-2">
                <FolderOpen className="w-5 h-5 text-[#E31E24]" />
                <h3 className="font-bold text-sm text-neutral-900">
                  সত্যবার্তা২৪ মিডিয়া লাইব্রেরি থেকে ছবি বাছুন
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsMediaPickerOpen(false)}
                className="text-neutral-400 hover:text-neutral-700 p-1 text-base font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-4 overflow-y-auto flex-1">
              {mediaList.length === 0 ? (
                <div className="text-center py-12 text-neutral-400 text-xs">
                  কোনো সংরক্ষিত মিডিয়া ফাইল পাওয়া যায়নি।
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {mediaList.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setFeaturedImage(item.url);
                        if (!imageCaption && item.caption) {
                          setImageCaption(item.caption);
                        }
                        setIsMediaPickerOpen(false);
                      }}
                      className={`group relative aspect-16/9 rounded-lg overflow-hidden border-2 transition-all cursor-pointer text-left ${
                        featuredImage === item.url
                          ? 'border-[#E31E24] ring-2 ring-red-300'
                          : 'border-neutral-200 hover:border-neutral-400'
                      }`}
                    >
                      <img
                        src={item.url}
                        alt={item.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-black/75 p-1 text-[10px] text-white truncate">
                        {item.caption || item.name}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="p-3 bg-neutral-50 border-t border-neutral-200 flex justify-between items-center">
              <button
                type="button"
                onClick={() => {
                  setIsMediaPickerOpen(false);
                  fileInputRef.current?.click();
                }}
                className="inline-flex items-center gap-1.5 text-xs text-[#E31E24] font-bold hover:underline cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>নতুন ছবি আপলোড করুন</span>
              </button>

              <button
                type="button"
                onClick={() => setIsMediaPickerOpen(false)}
                className="px-4 py-1.5 text-xs font-bold text-neutral-700 bg-neutral-200 hover:bg-neutral-300 rounded-lg cursor-pointer"
              >
                বন্ধ করুন
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
