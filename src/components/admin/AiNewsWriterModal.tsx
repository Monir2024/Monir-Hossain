import React, { useState } from 'react';
import {
  Sparkles,
  X,
  FileText,
  Send,
  Loader2,
  CheckCircle,
  Copy,
  Check,
  RefreshCw,
  BookOpen,
  ArrowRight,
  Layers,
  Sliders,
  AlertCircle,
} from 'lucide-react';
import { Category } from '../../types/news';
import { ensureServerSessionReady, getAuthHeaders } from '../../utils/authSession';

export interface AiGeneratedNewsData {
  title: string;
  shortDescription: string;
  content: string;
  tags: string[];
  seoTitle?: string;
  metaDescription?: string;
  suggestedImagePrompt?: string;
  categoryName?: string;
}

interface AiNewsWriterModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: Category[];
  currentCategoryName?: string;
  onApplyToEditor: (data: AiGeneratedNewsData) => void;
}

export const AiNewsWriterModal: React.FC<AiNewsWriterModalProps> = ({
  isOpen,
  onClose,
  categories,
  currentCategoryName,
  onApplyToEditor,
}) => {
  const [topic, setTopic] = useState('');
  const [tone, setTone] = useState<'standard' | 'investigative' | 'breaking' | 'editorial' | 'feature' | 'analytical'>('standard');
  const [length, setLength] = useState<'short' | 'medium' | 'long'>('medium');
  const [selectedCategory, setSelectedCategory] = useState(currentCategoryName || categories[0]?.name || 'জাতীয়');
  const [keywords, setKeywords] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [generatedData, setGeneratedData] = useState<AiGeneratedNewsData | null>(null);
  const [isCopied, setIsCopied] = useState(false);

  if (!isOpen) return null;

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) {
      setErrorMsg('অনুগ্রহ করে সংবাদের মূল বিষয়বস্তু বা ঘটনা লিখুন।');
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);

    try {
      await ensureServerSessionReady();
      const response = await fetch('/api/ai/generate-news', {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          topic: topic.trim(),
          tone,
          length,
          categoryName: selectedCategory,
          keywords: keywords.trim(),
        }),
      });

      const json = await response.json();
      if (!response.ok || !json.success) {
        throw new Error(json.error || 'এআই সংবাদ তৈরিতে সমস্যা হয়েছে।');
      }

      setGeneratedData(json.data);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'নেটওয়ার্ক বা সার্ভারে সমস্যা দেখা দিয়েছে।');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyText = () => {
    if (!generatedData) return;
    const fullText = `${generatedData.title}\n\n${generatedData.shortDescription}\n\n${generatedData.content}\n\nট্যাগ: ${generatedData.tags?.join(', ')}`;
    navigator.clipboard.writeText(fullText);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleApply = () => {
    if (generatedData) {
      onApplyToEditor({
        ...generatedData,
        categoryName: selectedCategory,
      });
      onClose();
    }
  };

  const presetTopics = [
    'বাংলাদেশ রেলওয়ের আধুনিকায়ন ও নতুন দ্রুতগতির ট্রেন সেবা চালু',
    'রমজান উপলক্ষে নিত্যপণ্যের দাম নিয়ন্ত্রণে সরকারের বিশেষ মনিটরিং ও টিসিবির কার্যক্রম',
    'বঙ্গোপসাগরে গভীর নিম্নচাপ: উপকূলীয় জেলায় সতর্কতা জারি',
    'আইসিসি চ্যাম্পিয়ন্স ট্রফিতে বাংলাদেশের রোমাঞ্চকর জয়',
    'কৃত্রিম বুদ্ধিমত্তা ব্যবহারে বাংলাদেশের তরুণ ফ্রিল্যান্সারদের অভাবনীয় সাফল্য',
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-xs animate-fadeIn overflow-y-auto">
      <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl border border-neutral-200 overflow-hidden my-8 max-h-[92vh] flex flex-col">
        {/* Top Header */}
        <div className="bg-linear-to-r from-[#0B2C6B] via-[#0F1E42] to-[#E31E24]/95 text-white p-5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#E31E24] text-white flex items-center justify-center shadow-md">
              <Sparkles className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-serif-bn text-xl font-bold">
                  সত্যবার্তা২৪ বাংলা এআই সহকারী
                </h3>
                <span className="text-[10px] bg-red-600/80 uppercase font-mono px-2 py-0.5 rounded font-bold">
                  AI Newsroom
                </span>
              </div>
              <p className="text-xs text-neutral-300 mt-0.5">
                শুধুমাত্র বিষয়বস্তু বা তথ্য দিন—মুহূর্তেই তৈরি হবে পেশাদার পূর্ণাঙ্গ বাংলা সংবাদ প্রতিবেদন।
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-neutral-400 hover:text-white p-1.5 rounded-full hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {errorMsg && (
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleGenerate} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-neutral-800 mb-1.5 flex items-center justify-between">
                <span>সংবাদের বিষয়বস্তু বা মূল ঘটনা (Topic / Core Event) *</span>
                <span className="text-[11px] text-neutral-400 font-normal">বাংলা বা ইংরেজিতে লিখতে পারেন</span>
              </label>
              <textarea
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                rows={3}
                required
                placeholder="যেমন: লক্ষ্মীপুরে নতুন মেঘনা সেতু নির্মাণের চূড়ান্ত নকশা অনুমোদন পেয়েছে। এর ফলে ঢাকা-চট্টগ্রাম ও দক্ষিণাঞ্চলের যোগাযোগে বৈপ্লবিক পরিবর্তন আসবে..."
                className="w-full p-3 text-xs border border-neutral-300 rounded-lg focus:border-[#E31E24] focus:ring-1 focus:ring-[#E31E24] focus:outline-hidden"
              />

              {/* Quick Presets */}
              <div className="mt-2 flex items-center gap-1.5 flex-wrap">
                <span className="text-[10px] text-neutral-400 font-semibold">আইডিয়া:</span>
                {presetTopics.slice(0, 3).map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setTopic(item)}
                    className="text-[10px] bg-neutral-100 hover:bg-neutral-200 text-neutral-700 px-2 py-0.5 rounded cursor-pointer transition-colors truncate max-w-[200px]"
                    title={item}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            {/* Controls Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  প্রতিবেদনের ধরণ (Tone)
                </label>
                <select
                  value={tone}
                  onChange={(e) => setTone(e.target.value as any)}
                  className="w-full p-2 text-xs border border-neutral-300 rounded-lg focus:border-[#E31E24] bg-white"
                >
                  <option value="standard">বস্তুনিষ্ঠ ও সাধারণ সংবাদ</option>
                  <option value="breaking">ব্রেকিং নিউজ ফ্লাশ (জরুরি)</option>
                  <option value="investigative">অনুসন্ধানী প্রতিবেদন</option>
                  <option value="editorial">সম্পাদকীয় ও বিশ্লেষণ</option>
                  <option value="feature">ফিচারধর্মী ও আকর্ষণীয়</option>
                  <option value="analytical">পরিসংখ্যান ও চুলচেরা বিশ্লেষণ</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  ক্যাটাগরি
                </label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full p-2 text-xs border border-neutral-300 rounded-lg focus:border-[#E31E24] bg-white"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  দৈর্ঘ্য / পরিধি
                </label>
                <select
                  value={length}
                  onChange={(e) => setLength(e.target.value as any)}
                  className="w-full p-2 text-xs border border-neutral-300 rounded-lg focus:border-[#E31E24] bg-white"
                >
                  <option value="short">সংক্ষিপ্ত (২৫০-৩৫০ শব্দ)</option>
                  <option value="medium">মাঝারি পূর্ণাঙ্গ (৫০০-৭০০ শব্দ)</option>
                  <option value="long">বিস্তারিত ও দীর্ঘ (৮০০-১২০০ শব্দ)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                বিশেষ তথ্য, উদ্ধৃতি বা স্থান (ঐচ্ছিক কী-ওয়ার্ড)
              </label>
              <input
                type="text"
                value={keywords}
                onChange={(e) => setKeywords(e.target.value)}
                placeholder="যেমন: সড়ক ও সেতুমন্ত্রী, সকাল ১০টা, জাতীয় সংসদ, বিশ্বব্যাংকের অর্থায়ন"
                className="w-full p-2 text-xs border border-neutral-300 rounded-lg focus:border-[#E31E24] focus:outline-hidden"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading || !topic.trim()}
              className="w-full flex items-center justify-center gap-2 bg-[#E31E24] hover:bg-[#c9171c] text-white text-xs font-bold py-2.5 rounded-lg shadow-md transition-all cursor-pointer disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>সত্যবার্তা২৪ এআই প্রতিবেদনটি প্রস্তুত করছে...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>বাংলা এআই দিয়ে পূর্ণাঙ্গ প্রতিবেদন লিখুন</span>
                </>
              )}
            </button>
          </form>

          {/* Result Display */}
          {generatedData && (
            <div className="pt-4 border-t border-neutral-200 space-y-4 animate-fadeIn">
              <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 p-3 rounded-lg text-emerald-900">
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-emerald-600" />
                  <span className="text-xs font-bold">
                    প্রতিবেদন সফলভাবে তৈরি হয়েছে! নিচে পর্যালোচনা করুন:
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyText}
                    className="flex items-center gap-1 bg-white hover:bg-neutral-100 border border-emerald-300 text-emerald-800 text-[11px] px-2.5 py-1 rounded font-semibold cursor-pointer transition-colors"
                  >
                    {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{isCopied ? 'কপি হয়েছে!' : 'সব কপি করুন'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleApply}
                    className="flex items-center gap-1.5 bg-[#E31E24] hover:bg-[#c9171c] text-white text-xs px-3.5 py-1.5 rounded font-bold cursor-pointer transition-colors shadow-xs"
                  >
                    <ArrowRight className="w-4 h-4" />
                    <span>এক ক্লিকে এডিটরে বসান</span>
                  </button>
                </div>
              </div>

              {/* Title & Lead */}
              <div className="bg-neutral-50 p-4 rounded-lg border border-neutral-200 space-y-2">
                <span className="text-[10px] uppercase font-bold text-[#E31E24] tracking-wider block">
                  প্রস্তাবিত শিরোনাম:
                </span>
                <h4 className="font-serif-bn text-xl font-bold text-neutral-900 leading-snug">
                  {generatedData.title}
                </h4>
                <div className="pt-2 border-t border-neutral-200">
                  <span className="text-[10px] uppercase font-bold text-neutral-500 tracking-wider block mb-0.5">
                    ইন্ট্রো / ভূমিকা:
                  </span>
                  <p className="text-xs text-neutral-700 italic leading-relaxed">
                    {generatedData.shortDescription}
                  </p>
                </div>
              </div>

              {/* Content Body */}
              <div className="bg-white p-4 rounded-lg border border-neutral-200 space-y-2">
                <span className="text-[10px] uppercase font-bold text-neutral-500 tracking-wider block">
                  মূল বিস্তারিত সংবাদ:
                </span>
                <div className="text-xs text-neutral-800 leading-relaxed whitespace-pre-line font-serif-bn">
                  {generatedData.content}
                </div>
              </div>

              {/* Tags & Meta */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-neutral-50 p-3 rounded-lg border border-neutral-200">
                <div>
                  <span className="font-bold text-neutral-600 block mb-1 text-[11px]">প্রস্তাবিত ট্যাগসমূহ:</span>
                  <div className="flex flex-wrap gap-1">
                    {generatedData.tags?.map((t, i) => (
                      <span key={i} className="bg-white border border-neutral-300 text-neutral-700 px-2 py-0.5 rounded text-[10px]">
                        #{t}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="font-bold text-neutral-600 block mb-1 text-[11px]">এসইও মেটা বিবরণী:</span>
                  <p className="text-[11px] text-neutral-500 line-clamp-2">
                    {generatedData.metaDescription || generatedData.shortDescription}
                  </p>
                </div>
              </div>

              {/* Image Idea */}
              {generatedData.suggestedImagePrompt && (
                <div className="bg-amber-50 border border-amber-200 p-2.5 rounded-lg text-xs text-amber-800">
                  <span className="font-bold">📸 প্রস্তাবিত ছবির আইডিয়া: </span>
                  <span>{generatedData.suggestedImagePrompt}</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
