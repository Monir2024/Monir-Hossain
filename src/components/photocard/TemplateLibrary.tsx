import React, { useState } from 'react';
import {
  Bookmark,
  BookmarkPlus,
  Palette,
  LayoutTemplate,
  Tag,
  RotateCcw,
  Trash2,
  Edit3,
  Copy,
  Check,
  Search,
  Filter,
  Type,
  AlignLeft,
  AlignRight,
  ShieldAlert,
  Sparkles,
  Info,
  Sliders,
  CheckCircle2,
  X,
} from 'lucide-react';
import {
  Category,
  CustomPhotocardTemplate,
  PhotocardDesignConfig,
  PhotocardMode,
  PhotocardTemplate,
  BengaliFontFamily,
  UserAccount,
} from '../../types/news';
import { BENGALI_FONTS_CATALOG, convertUnicodeToBijoy, fixBrokenBengaliText } from '../../utils/bengaliConverter';

interface TemplateLibraryProps {
  templates: CustomPhotocardTemplate[];
  onApplyTemplate: (template: CustomPhotocardTemplate, switchToEditor?: boolean) => void;
  onSaveTemplate: (newTemplate: CustomPhotocardTemplate) => void;
  onDeleteTemplate: (templateId: string, templateName: string) => void;
  onResetTemplates: () => void;
  categories: Category[];
  currentConfig: PhotocardDesignConfig;
  currentUser: UserAccount;
  isSaveModalOpen?: boolean;
  onOpenSaveModal?: () => void;
  onCloseSaveModal?: () => void;
}

export const TemplateLibrary: React.FC<TemplateLibraryProps> = ({
  templates,
  onApplyTemplate,
  onSaveTemplate,
  onDeleteTemplate,
  onResetTemplates,
  categories,
  currentConfig,
  currentUser,
  isSaveModalOpen: externalIsSaveModalOpen,
  onOpenSaveModal: externalOnOpenSaveModal,
  onCloseSaveModal: externalOnCloseSaveModal,
}) => {
  // Search & Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('all');
  const [selectedFontFilter, setSelectedFontFilter] = useState<'all' | 'unicode' | 'bijoy'>('all');

  // Internal modal state if not controlled externally
  const [internalModalOpen, setInternalModalOpen] = useState(false);
  const isModalOpen = externalIsSaveModalOpen !== undefined ? externalIsSaveModalOpen : internalModalOpen;
  const setModalOpen = (open: boolean) => {
    if (open) {
      if (externalOnOpenSaveModal) externalOnOpenSaveModal();
      else setInternalModalOpen(true);
    } else {
      if (externalOnCloseSaveModal) externalOnCloseSaveModal();
      else setInternalModalOpen(false);
    }
  };

  // Editing state
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(null);

  // Form State for creating/editing a template
  const [formData, setFormData] = useState<{
    name: string;
    category: string;
    description: string;
    template: PhotocardTemplate;
    mode: PhotocardMode;
    fontFamily: BengaliFontFamily;
    headlineFontSize: number;
    accentColor: string;
    bgOverlayDarkness: number;
    showLogo: boolean;
    logoPosition: 'top-left' | 'top-right';
    showCategory: boolean;
    showDate: boolean;
    showFooter: boolean;
  }>({
    name: '',
    category: categories[0]?.name || 'জাতীয়',
    description: '',
    template: currentConfig.template || 'editorial_classic',
    mode: currentConfig.mode || 'normal',
    fontFamily: currentConfig.fontFamily || 'Hind Siliguri',
    headlineFontSize: currentConfig.headlineFontSize || 48,
    accentColor: currentConfig.accentColor || '#E31E24',
    bgOverlayDarkness: currentConfig.bgOverlayDarkness || 0.65,
    showLogo: currentConfig.showLogo ?? true,
    logoPosition: currentConfig.logoPosition || 'top-left',
    showCategory: currentConfig.showCategory ?? true,
    showDate: currentConfig.showDate ?? true,
    showFooter: currentConfig.showFooter ?? true,
  });

  const [appliedTemplateId, setAppliedTemplateId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Preset Color Palettes
  const PRESET_COLORS = [
    { name: 'সত্যবার্তা লাল', hex: '#E31E24' },
    { name: 'ক্রিমসন ডার্ক', hex: '#DC2626' },
    { name: 'রয়্যাল ব্লু', hex: '#2563EB' },
    { name: 'এমারেল্ড গ্রিন', hex: '#059669' },
    { name: 'অ্যাম্বার গোল্ড', hex: '#F59E0B' },
    { name: 'ইন্ডিগো সেরিফ', hex: '#4F46E5' },
    { name: 'সাইবার সায়ান', hex: '#06B6D4' },
    { name: 'ভাইব্রেন্ট ম্যাজেন্টা', hex: '#D946EF' },
    { name: 'ডার্ক স্লেট', hex: '#0F172A' },
  ];

  // Open modal for saving current studio configuration
  const handleOpenCreateModal = () => {
    setEditingTemplateId(null);
    setFormData({
      name: `${currentConfig.categoryName || 'সংবাদ'} - ${
        currentConfig.fontFamily === 'SutonnyMJ' ? 'সুতন্বী এমজে' : currentConfig.fontFamily
      } লেআউট`,
      category: currentConfig.categoryName || categories[0]?.name || 'জাতীয়',
      description: `কাস্টম সংরক্ষিত টেমপ্লেট (${
        currentConfig.logoPosition === 'top-right' ? 'লোগো ডানে' : 'লোগো বামে'
      }, ফন্ট: ${currentConfig.fontFamily})`,
      template: currentConfig.template,
      mode: currentConfig.mode,
      fontFamily: currentConfig.fontFamily,
      headlineFontSize: currentConfig.headlineFontSize || 48,
      accentColor: currentConfig.accentColor || '#E31E24',
      bgOverlayDarkness: currentConfig.bgOverlayDarkness || 0.65,
      showLogo: currentConfig.showLogo,
      logoPosition: currentConfig.logoPosition || 'top-left',
      showCategory: currentConfig.showCategory,
      showDate: currentConfig.showDate,
      showFooter: currentConfig.showFooter,
    });
    setModalOpen(true);
  };

  // Open modal for editing an existing template
  const handleOpenEditModal = (template: CustomPhotocardTemplate) => {
    setEditingTemplateId(template.id);
    setFormData({
      name: template.name,
      category: template.category,
      description: template.description || '',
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
    });
    setModalOpen(true);
  };

  // Duplicate a template
  const handleDuplicateTemplate = (template: CustomPhotocardTemplate) => {
    const duplicated: CustomPhotocardTemplate = {
      ...template,
      id: `template-${Date.now()}`,
      name: `${template.name} (কপি)`,
      isDefault: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    onSaveTemplate(duplicated);
    setStatusMessage({
      type: 'success',
      text: `টেমপ্লেট ডুপ্লিকেট করা হয়েছে: "${duplicated.name}"`,
    });
    setTimeout(() => setStatusMessage(null), 3000);
  };

  // Save or Update Template Submit
  const handleSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setStatusMessage({ type: 'error', text: 'অনুগ্রহ করে টেমপ্লেটের নাম প্রদান করুন।' });
      return;
    }

    const templateToSave: CustomPhotocardTemplate = {
      id: editingTemplateId || `template-custom-${Date.now()}`,
      name: formData.name.trim(),
      category: formData.category || 'জাতীয়',
      description: formData.description.trim(),
      template: formData.template,
      mode: formData.mode,
      fontFamily: formData.fontFamily,
      headlineFontSize: Number(formData.headlineFontSize) || 48,
      accentColor: formData.accentColor || '#E31E24',
      bgOverlayDarkness: Number(formData.bgOverlayDarkness) || 0.65,
      showLogo: formData.showLogo,
      logoPosition: formData.logoPosition,
      showCategory: formData.showCategory,
      showDate: formData.showDate,
      showFooter: formData.showFooter,
      isDefault: false,
      createdAt: editingTemplateId
        ? templates.find((t) => t.id === editingTemplateId)?.createdAt || new Date().toISOString()
        : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    onSaveTemplate(templateToSave);
    setModalOpen(false);
    setStatusMessage({
      type: 'success',
      text: `টেমপ্লেট "${templateToSave.name}" সফলভাবে সংরক্ষিত হয়েছে।`,
    });
    setTimeout(() => setStatusMessage(null), 3500);
  };

  // Apply template action
  const handleApply = (template: CustomPhotocardTemplate, switchToEditor = false) => {
    onApplyTemplate(template, switchToEditor);
    setAppliedTemplateId(template.id);
    setStatusMessage({
      type: 'success',
      text: `"${template.name}" টেমপ্লেট স্টুডিওতে প্রয়োগ করা হয়েছে।`,
    });
    setTimeout(() => {
      setAppliedTemplateId(null);
      setStatusMessage(null);
    }, 3000);
  };

  // Filter templates
  const filteredTemplates = templates.filter((template) => {
    // Search filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = template.name.toLowerCase().includes(q);
      const matchCat = template.category.toLowerCase().includes(q);
      const matchFont = template.fontFamily.toLowerCase().includes(q);
      const matchDesc = (template.description || '').toLowerCase().includes(q);
      if (!matchName && !matchCat && !matchFont && !matchDesc) return false;
    }

    // Category filter
    if (selectedCategoryFilter !== 'all' && template.category !== selectedCategoryFilter) {
      return false;
    }

    // Font type filter
    if (selectedFontFilter === 'bijoy' && template.fontFamily !== 'SutonnyMJ') {
      return false;
    }
    if (selectedFontFilter === 'unicode' && template.fontFamily === 'SutonnyMJ') {
      return false;
    }

    return true;
  });

  const categoriesList = Array.from(new Set(templates.map((t) => t.category)));

  return (
    <div className="space-y-6">
      {/* Top Banner and Actions */}
      <div className="bg-white p-5 rounded-2xl border border-neutral-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h3 className="font-serif-bn font-bold text-xl text-neutral-900 flex items-center gap-2">
              <LayoutTemplate className="w-5 h-5 text-[#E31E24]" />
              <span>টেমপ্লেট লাইব্রেরি ও প্রিসেট আর্কিটেকচার</span>
            </h3>
            <span className="bg-neutral-100 text-neutral-700 text-xs font-bold px-2.5 py-0.5 rounded-full border border-neutral-300">
              মোট: {templates.length}টি
            </span>
          </div>
          <p className="text-xs text-neutral-500 max-w-2xl leading-relaxed">
            বিভিন্ন সংবাদের জন্য ফন্ট স্টাইল (ইউনিকোড ও সুতন্বী এমজে), লোগো পজিশন (বামে/ডানে) এবং কালার প্যালেট প্রিসেট হিসেবে সংরক্ষণ করুন এবং এক ক্লিকে ফটো কার্ডে প্রয়োগ করুন।
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onResetTemplates}
            className="bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-semibold px-3 py-2 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer border border-neutral-300"
            title="অফিশিয়াল ডিফল্ট টেমপ্লেট পুনরুদ্ধার করুন"
          >
            <RotateCcw className="w-3.5 h-3.5 text-neutral-500" />
            <span>ডিফল্ট রিসেট</span>
          </button>

          <button
            type="button"
            onClick={handleOpenCreateModal}
            className="bg-[#E31E24] hover:bg-[#c9171c] text-white text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer shadow-sm hover:shadow transition-all"
          >
            <BookmarkPlus className="w-4 h-4" />
            <span>নতুন টেমপ্লেট সেভ করুন</span>
          </button>
        </div>
      </div>

      {/* Status Message Notification */}
      {statusMessage && (
        <div
          className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 text-xs font-semibold animate-fadeIn ${
            statusMessage.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-red-50 text-red-800 border-red-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {statusMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <ShieldAlert className="w-4 h-4 text-red-600 shrink-0" />
            )}
            <span>{statusMessage.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="text-neutral-400 hover:text-neutral-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-neutral-200 space-y-3">
        <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
          {/* Search Box */}
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="টেমপ্লেটের নাম বা ফন্ট দিয়ে খুঁজুন..."
              className="w-full bg-neutral-50 border border-neutral-300 rounded-lg pl-9 pr-3 py-1.5 text-xs text-neutral-800 placeholder-neutral-400 focus:outline-none focus:ring-1 focus:ring-[#E31E24]"
            />
          </div>

          {/* Font Type Toggle */}
          <div className="flex items-center gap-1 bg-neutral-100 p-1 rounded-lg border border-neutral-200 text-xs w-full sm:w-auto">
            <span className="text-neutral-500 font-semibold px-2 flex items-center gap-1 text-[11px]">
              <Type className="w-3.5 h-3.5" />
              <span>ফন্ট টাইপ:</span>
            </span>

            <button
              type="button"
              onClick={() => setSelectedFontFilter('all')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition-all ${
                selectedFontFilter === 'all'
                  ? 'bg-white text-neutral-900 shadow-xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              সব ফন্ট
            </button>

            <button
              type="button"
              onClick={() => setSelectedFontFilter('unicode')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition-all ${
                selectedFontFilter === 'unicode'
                  ? 'bg-white text-neutral-900 shadow-xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              ইউনিকোড ফন্টসমূহ
            </button>

            <button
              type="button"
              onClick={() => setSelectedFontFilter('bijoy')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition-all ${
                selectedFontFilter === 'bijoy'
                  ? 'bg-white text-[#E31E24] font-bold shadow-xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              সুতন্বী এমজে (Bijoy)
            </button>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs pt-1 border-t border-neutral-100">
          <span className="text-neutral-500 font-semibold px-1 shrink-0 flex items-center gap-1 text-[11px]">
            <Tag className="w-3 h-3" />
            <span>ক্যাটাগরি:</span>
          </span>

          <button
            type="button"
            onClick={() => setSelectedCategoryFilter('all')}
            className={`px-3 py-1 rounded-full font-bold cursor-pointer transition-all shrink-0 text-xs ${
              selectedCategoryFilter === 'all'
                ? 'bg-[#E31E24] text-white shadow-xs'
                : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
            }`}
          >
            সব ({templates.length})
          </button>

          {categoriesList.map((cat) => {
            const count = templates.filter((t) => t.category === cat).length;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategoryFilter(cat)}
                className={`px-3 py-1 rounded-full text-xs font-medium cursor-pointer transition-all shrink-0 ${
                  selectedCategoryFilter === cat
                    ? 'bg-[#E31E24] text-white font-bold shadow-xs'
                    : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Templates Grid */}
      {filteredTemplates.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-dashed border-neutral-300 text-center space-y-3">
          <LayoutTemplate className="w-12 h-12 text-neutral-300 mx-auto" />
          <h4 className="font-bold text-neutral-700">কোনো টেমপ্লেট খুঁজে পাওয়া যায়নি</h4>
          <p className="text-xs text-neutral-500 max-w-sm mx-auto">
            আপনার অনুসন্ধান বা ফিল্টার পরিবর্তন করুন, অথবা বর্তমান ফটো কার্ড স্টুডিওর সেটিংস দিয়ে একটি নতুন টেমপ্লেট সেভ করুন।
          </p>
          <button
            type="button"
            onClick={handleOpenCreateModal}
            className="bg-[#E31E24] hover:bg-[#c9171c] text-white text-xs font-bold px-4 py-2 rounded-xl inline-flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
          >
            <BookmarkPlus className="w-4 h-4" />
            <span>নতুন টেমপ্লেট তৈরি করুন</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filteredTemplates.map((template) => {
            const isFC = template.mode === 'fact_check' || template.template === 'fact_check_standard';
            const isSutonny = template.fontFamily === 'SutonnyMJ';

            // Sample headline representation
            const headlinePreview = isSutonny
              ? 'm‡Z¨i c‡_, gvby‡li mv‡_'
              : fixBrokenBengaliText(template.name);

            return (
              <div
                key={template.id}
                className={`bg-white rounded-2xl border overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col justify-between group ${
                  appliedTemplateId === template.id
                    ? 'border-emerald-500 ring-2 ring-emerald-200'
                    : 'border-neutral-200'
                }`}
              >
                <div>
                  {/* Visual Photocard Mockup */}
                  <div
                    className="relative p-4 h-44 flex flex-col justify-between overflow-hidden bg-neutral-900"
                    style={{
                      background: isFC
                        ? 'linear-gradient(135deg, #0F172A 0%, #7F1D1D 60%, #0F172A 100%)'
                        : template.template === 'dbc_quote_circle'
                        ? 'linear-gradient(135deg, #6A0508 0%, #300002 100%)'
                        : template.template === 'kalbela_white_quote'
                        ? '#FFFFFF'
                        : template.template === 'modern_card_speech'
                        ? 'linear-gradient(135deg, #065F46 0%, #022C22 100%)'
                        : template.template === 'modern_split'
                        ? 'linear-gradient(180deg, #1E293B 55%, #0F172A 55%)'
                        : `linear-gradient(180deg, rgba(20,20,20,${
                            template.bgOverlayDarkness * 0.7
                          }) 0%, rgba(10,10,10,${template.bgOverlayDarkness}) 100%), #1c1917`,
                    }}
                  >
                    {/* Header: Logo and Category badge */}
                    <div
                      className={`flex items-center justify-between gap-2 z-10 ${
                        template.logoPosition === 'top-right' ? 'flex-row-reverse' : 'flex-row'
                      }`}
                    >
                      {template.showLogo ? (
                        <div className="flex items-center gap-1 text-[10px] font-bold text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
                          <span className="font-serif-bn font-black text-white tracking-tight">সত্যবার্তা</span>
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-sans font-black bg-[#E31E24] text-white shadow-xs border border-white/25">
                            ২৪
                          </span>
                        </div>
                      ) : (
                        <span />
                      )}

                      {template.showCategory && (
                        <span
                          className="text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider text-white shadow-xs"
                          style={{ backgroundColor: isFC ? '#0F172A' : template.accentColor }}
                        >
                          {template.category}
                        </span>
                      )}
                    </div>

                    {/* Fact Check Seal Stamp in Mini Mockup (Diagonal Ribbon Style) */}
                    {isFC && (
                      <div className="absolute right-3 top-10 w-14 h-14 rounded-full border border-white/90 bg-gradient-to-br from-red-700 via-red-900 to-black flex items-center justify-center shadow-lg relative overflow-hidden z-10">
                        <div className="absolute inset-1 rounded-full border border-dashed border-white/60 pointer-events-none" />
                        <div className="w-[125%] py-0.5 bg-[#E31E24] border-y border-white transform -rotate-[22deg] flex items-center justify-center shadow-md">
                          <span className="text-[6.5px] font-black text-slate-950 uppercase tracking-widest">FACT CHECK</span>
                        </div>
                      </div>
                    )}

                    {/* Mini Headline */}
                    <div className="z-10 space-y-1">
                      <div className="flex items-start gap-1.5">
                        <span
                          className="w-1 self-stretch rounded-xs shrink-0"
                          style={{ backgroundColor: template.accentColor }}
                        />
                        <p
                          className="text-white font-bold text-xs line-clamp-2 leading-tight drop-shadow-xs"
                          style={{
                            fontFamily: template.fontFamily,
                          }}
                        >
                          {headlinePreview}
                        </p>
                      </div>

                      {template.showFooter && (
                        <div className="flex items-center justify-between text-[9px] text-neutral-400 pt-1 border-t border-white/10">
                          <span>SHOTTOBARTA24</span>
                          <span className="font-mono">{template.headlineFontSize}px</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Template Details Body */}
                  <div className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="font-bold text-sm text-neutral-900 group-hover:text-[#E31E24] transition-colors">
                          {template.name}
                        </h4>
                        {template.description && (
                          <p className="text-[11px] text-neutral-500 line-clamp-2 mt-0.5">
                            {template.description}
                          </p>
                        )}
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded shrink-0 ${
                          template.isDefault
                            ? 'bg-neutral-100 text-neutral-600 border border-neutral-200'
                            : 'bg-amber-50 text-amber-800 border border-amber-200'
                        }`}
                      >
                        {template.isDefault ? 'অফিশিয়াল' : 'কাস্টম'}
                      </span>
                    </div>

                    {/* Specs Tag Grid */}
                    <div className="space-y-1.5 text-[11px] bg-neutral-50 p-2.5 rounded-xl border border-neutral-200 text-neutral-700">
                      {/* Font Spec */}
                      <div className="flex items-center justify-between">
                        <span className="text-neutral-500 flex items-center gap-1">
                          <Type className="w-3 h-3" />
                          <span>ফন্ট:</span>
                        </span>
                        <span
                          className={`font-semibold ${
                            isSutonny ? 'text-red-700 font-bold' : 'text-neutral-900'
                          }`}
                        >
                          {isSutonny ? 'সুতন্বী এমজে (Bijoy)' : template.fontFamily}
                        </span>
                      </div>

                      {/* Color Palette Spec */}
                      <div className="flex items-center justify-between">
                        <span className="text-neutral-500 flex items-center gap-1">
                          <Palette className="w-3 h-3" />
                          <span>কালার স্কিম:</span>
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-black/20"
                            style={{ backgroundColor: template.accentColor }}
                          />
                          <span className="font-mono text-[10px] font-bold uppercase text-neutral-700">
                            {template.accentColor}
                          </span>
                        </div>
                      </div>

                      {/* Logo Position Spec */}
                      <div className="flex items-center justify-between">
                        <span className="text-neutral-500 flex items-center gap-1">
                          {template.logoPosition === 'top-right' ? (
                            <AlignRight className="w-3 h-3" />
                          ) : (
                            <AlignLeft className="w-3 h-3" />
                          )}
                          <span>লোগো পজিশন:</span>
                        </span>
                        <span className="font-semibold text-neutral-900">
                          {template.logoPosition === 'top-right' ? 'উপরে ডানে (Top-Right)' : 'উপরে বামে (Top-Left)'}
                        </span>
                      </div>

                      {/* Layout Template Spec */}
                      <div className="flex items-center justify-between">
                        <span className="text-neutral-500 flex items-center gap-1">
                          <LayoutTemplate className="w-3 h-3" />
                          <span>লেআউট:</span>
                        </span>
                        <span className="font-semibold text-neutral-900">
                          {template.template === 'editorial_classic'
                            ? 'এডিটোরিয়াল ক্লাসিক'
                            : template.template === 'breaking_banner'
                            ? 'ব্রেকিং ব্যানার'
                            : template.template === 'modern_split'
                            ? 'মডার্ন স্প্লিট'
                            : 'ফ্যাক্ট চেক সিল'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card Actions Footer */}
                <div className="p-4 pt-0 space-y-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleApply(template, true)}
                      className={`flex-1 text-xs font-bold py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer shadow-xs transition-all ${
                        appliedTemplateId === template.id
                          ? 'bg-emerald-600 text-white'
                          : 'bg-[#E31E24] hover:bg-[#c9171c] text-white'
                      }`}
                    >
                      {appliedTemplateId === template.id ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>প্রয়োগ সম্পন্ন!</span>
                        </>
                      ) : (
                        <>
                          <Bookmark className="w-3.5 h-3.5" />
                          <span>স্টুডিওতে প্রয়োগ করুন</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDuplicateTemplate(template)}
                      className="p-2 text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 rounded-xl cursor-pointer border border-neutral-200 transition-colors"
                      title="টেমপ্লেট ডুপ্লিকেট করুন"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>

                    {!template.isDefault && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleOpenEditModal(template)}
                          className="p-2 text-neutral-500 hover:text-blue-600 hover:bg-blue-50 rounded-xl cursor-pointer border border-neutral-200 transition-colors"
                          title="সম্পাদনা করুন"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`আপনি কি নিশ্চিত যে "${template.name}" টেমপ্লেটটি মুছে ফেলতে চান?`)) {
                              onDeleteTemplate(template.id, template.name);
                            }
                          }}
                          className="p-2 text-neutral-400 hover:text-red-600 hover:bg-red-50 rounded-xl cursor-pointer border border-neutral-200 transition-colors"
                          title="টেমপ্লেট মুছে ফেলুন"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ========================================================= */}
      {/* SAVE / EDIT TEMPLATE MODAL */}
      {/* ========================================================= */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full border border-neutral-200 shadow-2xl overflow-hidden my-8 max-h-[90vh] flex flex-col animate-scaleUp">
            {/* Modal Header */}
            <div className="p-4 border-b border-neutral-200 flex items-center justify-between bg-neutral-50">
              <div className="flex items-center gap-2">
                <BookmarkPlus className="w-5 h-5 text-[#E31E24]" />
                <div>
                  <h3 className="font-bold text-neutral-900 text-sm sm:text-base">
                    {editingTemplateId ? 'টেমপ্লেট কনফিগারেশন সম্পাদনা' : 'নতুন ফটো কার্ড টেমপ্লেট সংরক্ষণ'}
                  </h3>
                  <p className="text-[11px] text-neutral-500">
                    লোগোর স্থান, বাংলা ফন্ট এবং কালার স্কিম সেভ করে রাখুন।
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-neutral-400 hover:text-neutral-700 hover:bg-neutral-200 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveSubmit} className="p-6 space-y-5 overflow-y-auto flex-1 text-xs">
              {/* Template Name & Category */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-neutral-700">
                    টেমপ্লেটের নাম <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="যেমন: জাতীয় বিশেষ বুলেটিন - লাল"
                    className="w-full bg-neutral-50 border border-neutral-300 rounded-lg p-2.5 text-xs text-neutral-800 focus:outline-none focus:ring-1 focus:ring-[#E31E24]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-neutral-700">সংবাদ ক্যাটাগরি</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full bg-neutral-50 border border-neutral-300 rounded-lg p-2.5 text-xs text-neutral-800 focus:outline-none focus:ring-1 focus:ring-[#E31E24]"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                    <option value="তথ্য যাচাই">তথ্য যাচাই (Fact Check)</option>
                    <option value="সারাদেশ">সারাদেশ</option>
                  </select>
                </div>
              </div>

              {/* Description */}
              <div className="space-y-1">
                <label className="font-bold text-neutral-700">বর্ণনা / নির্দেশিকা (ঐচ্ছিক)</label>
                <input
                  type="text"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="কোন ধরনের সংবাদে এই টেমপ্লেট ব্যবহার করা হবে তা উল্লেখ করুন..."
                  className="w-full bg-neutral-50 border border-neutral-300 rounded-lg p-2.5 text-xs text-neutral-800 focus:outline-none focus:ring-1 focus:ring-[#E31E24]"
                />
              </div>

              {/* FONT SELECTION (SutonnyMJ & Unicode Fonts) */}
              <div className="p-4 bg-neutral-50 rounded-xl border border-neutral-200 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-neutral-900 flex items-center gap-1.5">
                    <Type className="w-4 h-4 text-[#E31E24]" />
                    <span>বাংলা ফন্ট নির্বাচন (Unicode & SutonnyMJ)</span>
                  </label>
                  <span className="text-[10px] text-neutral-500 font-medium">
                    {formData.fontFamily === 'SutonnyMJ' ? 'সুতন্বী এমজে (বিজয় কী-বোর্ড)' : 'ইউনিকোড স্ট্যান্ডার্ড'}
                  </span>
                </div>

                {/* Font Choices Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {BENGALI_FONTS_CATALOG.map((font) => {
                    const isSelected = formData.fontFamily === font.family;
                    return (
                      <div
                        key={font.id}
                        onClick={() => setFormData({ ...formData, fontFamily: font.family as BengaliFontFamily })}
                        className={`p-3 rounded-xl border cursor-pointer transition-all flex flex-col justify-between ${
                          isSelected
                            ? 'border-[#E31E24] bg-red-50/50 shadow-xs ring-1 ring-[#E31E24]'
                            : 'border-neutral-200 bg-white hover:border-neutral-300'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-1">
                          <div>
                            <span className="font-bold text-xs text-neutral-900 block">
                              {font.name}
                            </span>
                            <span className="text-[10px] text-neutral-500 leading-tight block mt-0.5">
                              {font.description}
                            </span>
                          </div>
                          <span
                            className={`text-[9px] font-bold px-1.5 py-0.5 rounded uppercase shrink-0 ${
                              font.category === 'bijoy'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-blue-100 text-blue-800'
                            }`}
                          >
                            {font.category === 'bijoy' ? 'Bijoy/ANSI' : 'Unicode'}
                          </span>
                        </div>

                        {/* Font Live Sample */}
                        <div className="mt-2 pt-2 border-t border-neutral-100 flex items-center justify-between">
                          <span
                            className="text-xs font-bold text-neutral-800"
                            style={{ fontFamily: font.family }}
                          >
                            {font.sample}
                          </span>
                          {isSelected && <Check className="w-3.5 h-3.5 text-[#E31E24]" />}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* LOGO POSITIONING & COLOR PALETTE */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Logo Position */}
                <div className="p-4 bg-neutral-50 rounded-xl border border-neutral-200 space-y-2">
                  <label className="font-bold text-neutral-900 flex items-center gap-1.5">
                    <AlignLeft className="w-4 h-4 text-[#E31E24]" />
                    <span>লোগো পজিশনিং</span>
                  </label>
                  <p className="text-[10px] text-neutral-500">
                    ফটো কার্ডের উপরে সত্যবার্তা২৪ লোগো কোথায় বসবে তা নির্ধারণ করুন।
                  </p>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, logoPosition: 'top-left' })}
                      className={`p-2.5 rounded-lg border font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                        formData.logoPosition === 'top-left'
                          ? 'border-[#E31E24] bg-white text-[#E31E24] shadow-xs ring-1 ring-[#E31E24]'
                          : 'border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-100'
                      }`}
                    >
                      <AlignLeft className="w-3.5 h-3.5" />
                      <span>উপরে বামে (Top-Left)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, logoPosition: 'top-right' })}
                      className={`p-2.5 rounded-lg border font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                        formData.logoPosition === 'top-right'
                          ? 'border-[#E31E24] bg-white text-[#E31E24] shadow-xs ring-1 ring-[#E31E24]'
                          : 'border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-100'
                      }`}
                    >
                      <AlignRight className="w-3.5 h-3.5" />
                      <span>উপরে ডানে (Top-Right)</span>
                    </button>
                  </div>
                </div>

                {/* Color Palette */}
                <div className="p-4 bg-neutral-50 rounded-xl border border-neutral-200 space-y-2">
                  <label className="font-bold text-neutral-900 flex items-center gap-1.5">
                    <Palette className="w-4 h-4 text-[#E31E24]" />
                    <span>কালার প্যালেট ও অ্যাকসেন্ট রঙ</span>
                  </label>
                  <p className="text-[10px] text-neutral-500">
                    ক্যাটাগরি ব্যাজ, হেডলাইন বার ও বর্ডারের জন্য রঙ চয়ন করুন।
                  </p>

                  {/* Preset Color Swatches */}
                  <div className="flex flex-wrap gap-2 pt-1">
                    {PRESET_COLORS.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        onClick={() => setFormData({ ...formData, accentColor: c.hex })}
                        className={`w-7 h-7 rounded-full border cursor-pointer transition-transform flex items-center justify-center ${
                          formData.accentColor === c.hex
                            ? 'scale-110 ring-2 ring-neutral-900 border-white'
                            : 'hover:scale-105 border-black/10'
                        }`}
                        style={{ backgroundColor: c.hex }}
                        title={`${c.name} (${c.hex})`}
                      >
                        {formData.accentColor === c.hex && (
                          <Check className="w-3 h-3 text-white drop-shadow-xs" />
                        )}
                      </button>
                    ))}

                    <div className="flex items-center gap-1.5 ml-auto">
                      <input
                        type="color"
                        value={formData.accentColor}
                        onChange={(e) => setFormData({ ...formData, accentColor: e.target.value })}
                        className="w-7 h-7 rounded-lg border border-neutral-300 p-0.5 cursor-pointer"
                      />
                      <span className="font-mono text-[10px] uppercase font-bold text-neutral-700">
                        {formData.accentColor}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Layout and Mode Selection */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-neutral-700">লেআউট স্টাইল</label>
                  <select
                    value={formData.template}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        template: e.target.value as PhotocardTemplate,
                      })
                    }
                    className="w-full bg-neutral-50 border border-neutral-300 rounded-lg p-2.5 text-xs text-neutral-800 focus:outline-none focus:ring-1 focus:ring-[#E31E24]"
                  >
                    <optgroup label="টিভি নিউজ স্টাইল (TV News Templates)">
                      <option value="ekattor_tv_bold">একাত্তর টিভি স্পেশাল (রেড প্যানেল ও টু-টোন হেডলাইন)</option>
                      <option value="kalbela_tv_portrait">কালবেলা ও সময় পোর্ট্রেট (টপ ক্যাপসুল ও গোল্ডেন শিরোনাম)</option>
                      <option value="jamuna_tv_card">যমুনা টিভি স্টাইল (ডিপ ব্লু ও রেড স্ল্যাব)</option>
                      <option value="somoy_tv_gradient">সময় টিভি গ্রেডিয়েন্ট (ক্রিমসন ফেড ও স্ল্যাব)</option>
                      <option value="channel24_glass_card">চ্যানেল ২৪ গ্লাস কার্ড (মডার্ন ব্লার ও রাউন্ড ব্যাজ)</option>
                    </optgroup>
                    <optgroup label="সাধারণ ও ফ্যাক্ট চেক স্টাইল">
                      <option value="editorial_classic">এডিটোরিয়াল ক্লাসিক (ফুল ইমেজ ও অ্যাকসেন্ট বার)</option>
                      <option value="breaking_banner">ব্রেকিং ব্যানার (হাই-ইমপ্যাক্ট টপ বাটন)</option>
                      <option value="modern_split">মডার্ন স্প্লিট (দ্বৈত প্যানেল ডিজাইন)</option>
                      <option value="fact_check_standard">ফ্যাক্ট চেক স্ট্যান্ডার্ড (ভেরিফিকেশন সিল)</option>
                    </optgroup>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-neutral-700">ফটো কার্ড মোড</label>
                  <select
                    value={formData.mode}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        mode: e.target.value as PhotocardMode,
                      })
                    }
                    className="w-full bg-neutral-50 border border-neutral-300 rounded-lg p-2.5 text-xs text-neutral-800 focus:outline-none focus:ring-1 focus:ring-[#E31E24]"
                  >
                    <option value="normal">সাধারণ সংবাদ (Normal News)</option>
                    <option value="fact_check">তথ্য যাচাই (Fact Check Mode)</option>
                  </select>
                </div>
              </div>

              {/* Sliders: Font size & Overlay Darkness */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div className="space-y-1.5">
                  <div className="flex justify-between">
                    <label className="font-bold text-neutral-700">হেডলাইন ফন্ট সাইজ</label>
                    <span className="font-mono font-bold text-neutral-900">{formData.headlineFontSize}px</span>
                  </div>
                  <input
                    type="range"
                    min="36"
                    max="64"
                    step="2"
                    value={formData.headlineFontSize}
                    onChange={(e) => setFormData({ ...formData, headlineFontSize: Number(e.target.value) })}
                    className="w-full accent-[#E31E24] cursor-pointer"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between">
                    <label className="font-bold text-neutral-700">ব্যাকগ্রাউন্ড ওভারলে ডার্কনেস</label>
                    <span className="font-mono font-bold text-neutral-900">
                      {Math.round(formData.bgOverlayDarkness * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0.3"
                    max="0.9"
                    step="0.05"
                    value={formData.bgOverlayDarkness}
                    onChange={(e) => setFormData({ ...formData, bgOverlayDarkness: Number(e.target.value) })}
                    className="w-full accent-[#E31E24] cursor-pointer"
                  />
                </div>
              </div>

              {/* Elements Visibility Toggles */}
              <div className="flex flex-wrap gap-4 pt-2 border-t border-neutral-200">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.showLogo}
                    onChange={(e) => setFormData({ ...formData, showLogo: e.target.checked })}
                    className="rounded text-[#E31E24] focus:ring-[#E31E24]"
                  />
                  <span className="font-semibold text-neutral-700">লোগো দেখান</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.showCategory}
                    onChange={(e) => setFormData({ ...formData, showCategory: e.target.checked })}
                    className="rounded text-[#E31E24] focus:ring-[#E31E24]"
                  />
                  <span className="font-semibold text-neutral-700">ক্যাটাগরি ব্যাজ দেখান</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.showDate}
                    onChange={(e) => setFormData({ ...formData, showDate: e.target.checked })}
                    className="rounded text-[#E31E24] focus:ring-[#E31E24]"
                  />
                  <span className="font-semibold text-neutral-700">তারিখ দেখান</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.showFooter}
                    onChange={(e) => setFormData({ ...formData, showFooter: e.target.checked })}
                    className="rounded text-[#E31E24] focus:ring-[#E31E24]"
                  />
                  <span className="font-semibold text-neutral-700">ফুটার ডোমেইন দেখান</span>
                </label>
              </div>

              {/* Modal Actions */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-neutral-200">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-neutral-600 hover:bg-neutral-100 font-semibold cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#E31E24] hover:bg-[#c9171c] text-white font-bold cursor-pointer shadow-sm hover:shadow transition-all flex items-center gap-1.5"
                >
                  <Bookmark className="w-4 h-4" />
                  <span>{editingTemplateId ? 'পরিবর্তন সংরক্ষণ করুন' : 'টেমপ্লেট সেভ করুন'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
