import React, { useState } from 'react';
import {
  Sparkles,
  Wand2,
  FileText,
  CheckCircle,
  Copy,
  Check,
  Send,
  Loader2,
  RefreshCw,
  BookOpen,
  ArrowRight,
  Zap,
  AlignLeft,
  Heading,
  ListCheck,
  AlertCircle,
} from 'lucide-react';
import { Category } from '../../types/news';
import { AiGeneratedNewsData } from './AiNewsWriterModal';
import { ensureServerSessionReady, getAuthHeaders } from '../../utils/authSession';

interface AiNewsroomProps {
  categories: Category[];
  onOpenNewsEditorWithData: (data: Partial<AiGeneratedNewsData>) => void;
}

export const AiNewsroom: React.FC<AiNewsroomProps> = ({
  categories,
  onOpenNewsEditorWithData,
}) => {
  const [activeTab, setActiveTab] = useState<'writer' | 'polisher' | 'headlines' | 'breaking'>('writer');

  // Writer state
  const [topic, setTopic] = useState('');
  const [tone, setTone] = useState<'standard' | 'investigative' | 'breaking' | 'editorial' | 'feature' | 'analytical'>('standard');
  const [length, setLength] = useState<'short' | 'medium' | 'long'>('medium');
  const [categoryName, setCategoryName] = useState(categories[0]?.name || 'জাতীয়');
  const [keywords, setKeywords] = useState('');
  const [isWriterLoading, setIsWriterLoading] = useState(false);
  const [writerError, setWriterError] = useState<string | null>(null);
  const [generatedArticle, setGeneratedArticle] = useState<AiGeneratedNewsData | null>(null);

  // Tools state (polish / headlines / breaking)
  const [rawText, setRawText] = useState('');
  const [toolResult, setToolResult] = useState<string | null>(null);
  const [isToolLoading, setIsToolLoading] = useState(false);
  const [toolError, setToolError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleGenerateArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;

    setIsWriterLoading(true);
    setWriterError(null);

    try {
      await ensureServerSessionReady();
      const res = await fetch('/api/ai/generate-news', {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          topic: topic.trim(),
          tone,
          length,
          categoryName,
          keywords: keywords.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'সংবাদ জেনারেট করতে সমস্যা হয়েছে।');
      }

      setGeneratedArticle(data.data);
    } catch (err: any) {
      setWriterError(err.message || 'সার্ভার সমস্যা');
    } finally {
      setIsWriterLoading(false);
    }
  };

  const handleRunTool = async (action: 'proofread' | 'headlines' | 'breaking' | 'summarize') => {
    if (!rawText.trim()) {
      setToolError('অনুগ্রহ করে টেক্সট বা ঘটনাটি লিখুন।');
      return;
    }

    setIsToolLoading(true);
    setToolError(null);

    try {
      await ensureServerSessionReady();
      const res = await fetch('/api/ai/polish-text', {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          text: rawText.trim(),
          action,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'টেক্সট প্রক্রিয়াকরণে সমস্যা হয়েছে।');
      }

      setToolResult(data.result);
    } catch (err: any) {
      setToolError(err.message || 'সার্ভার সমস্যা');
    } finally {
      setIsToolLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-linear-to-r from-[#0B2C6B] via-[#0F1E42] to-[#E31E24] text-white p-6 rounded-xl shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-blue-200 mb-1">
            <Sparkles className="w-5 h-5 text-amber-400 animate-pulse" />
            <span className="text-xs font-mono font-bold tracking-widest uppercase">
              SHOTTOBARTA24 AI DIGITAL NEWSROOM
            </span>
          </div>
          <h2 className="font-serif-bn text-2xl md:text-3xl font-black">
            বাংলা এআই নিউজরুম ও সংবাদ সহকারী
          </h2>
          <p className="text-xs text-blue-100 mt-1 max-w-2xl leading-relaxed">
            যেকোনো বিষয়বস্তু, প্রেস রিলিজ বা কাঁচা তথ্য দিন—সত্যবার্তা২৪ এআই মুহূর্তেই শীর্ষ সংবাদপত্রের স্ট্যান্ডার্ডে আকর্ষণীয় শিরোনাম, ভূমিকা, বিস্তারিত প্রতিবেদন ও এসইও মেটাডাটা প্রস্তুত করে দেবে।
          </p>
        </div>

        <div className="bg-black/30 border border-white/10 p-3 rounded-lg text-xs shrink-0 flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
          <span>Gemini 3.8 Flash এআই মডেল সক্রিয়</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-neutral-200 overflow-x-auto pb-1 text-xs">
        <button
          onClick={() => setActiveTab('writer')}
          className={`flex items-center gap-2 px-4 py-2.5 font-bold rounded-t-lg transition-colors cursor-pointer border-b-2 ${
            activeTab === 'writer'
              ? 'border-[#E31E24] text-[#E31E24] bg-white shadow-xs'
              : 'border-transparent text-neutral-600 hover:text-neutral-900'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>বিষয়বস্তু থেকে পূর্ণাঙ্গ সংবাদ</span>
        </button>

        <button
          onClick={() => {
            setActiveTab('polisher');
            setToolResult(null);
          }}
          className={`flex items-center gap-2 px-4 py-2.5 font-bold rounded-t-lg transition-colors cursor-pointer border-b-2 ${
            activeTab === 'polisher'
              ? 'border-[#E31E24] text-[#E31E24] bg-white shadow-xs'
              : 'border-transparent text-neutral-600 hover:text-neutral-900'
          }`}
        >
          <Wand2 className="w-4 h-4" />
          <span>প্রুফরিড ও ভাষা পরিশোধন</span>
        </button>

        <button
          onClick={() => {
            setActiveTab('headlines');
            setToolResult(null);
          }}
          className={`flex items-center gap-2 px-4 py-2.5 font-bold rounded-t-lg transition-colors cursor-pointer border-b-2 ${
            activeTab === 'headlines'
              ? 'border-[#E31E24] text-[#E31E24] bg-white shadow-xs'
              : 'border-transparent text-neutral-600 hover:text-neutral-900'
          }`}
        >
          <Heading className="w-4 h-4" />
          <span>শিরোনাম জেনারেটর (৫টি রূপ)</span>
        </button>

        <button
          onClick={() => {
            setActiveTab('breaking');
            setToolResult(null);
          }}
          className={`flex items-center gap-2 px-4 py-2.5 font-bold rounded-t-lg transition-colors cursor-pointer border-b-2 ${
            activeTab === 'breaking'
              ? 'border-[#E31E24] text-[#E31E24] bg-white shadow-xs'
              : 'border-transparent text-neutral-600 hover:text-neutral-900'
          }`}
        >
          <Zap className="w-4 h-4 text-[#E31E24]" />
          <span>ব্রেকিং নিউজ ফ্লাশ ও সামারি</span>
        </button>
      </div>

      {/* TAB 1: FULL NEWS WRITER */}
      {activeTab === 'writer' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Form */}
          <div className="lg:col-span-5 bg-white p-5 rounded-lg border border-neutral-200 space-y-4">
            <h3 className="font-serif-bn font-bold text-base text-neutral-900 flex items-center gap-2 border-b border-neutral-100 pb-2">
              <Sparkles className="w-4 h-4 text-[#E31E24]" />
              <span>সংবাদের ইনপুট ও নির্দেশনা</span>
            </h3>

            {writerError && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg">
                {writerError}
              </div>
            )}

            <form onSubmit={handleGenerateArticle} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1">
                  সংবাদের বিষয়বস্তু বা সারসংক্ষেপ *
                </label>
                <textarea
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  rows={4}
                  required
                  placeholder="যেমন: বঙ্গোপসাগরে সৃষ্ট গভীর নিম্নচাপটি শক্তিশালী ঘূর্ণিঝড়ে রূপ নিতে পারে। উপকূলীয় ১৯ জেলায় ৩ নম্বর সতর্কসংকেত জারি করেছে আবহাওয়া অধিদপ্তর..."
                  className="w-full p-2.5 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    ক্যাটাগরি
                  </label>
                  <select
                    value={categoryName}
                    onChange={(e) => setCategoryName(e.target.value)}
                    className="w-full p-2 text-xs border border-neutral-300 rounded bg-white"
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
                    প্রতিবেদনের ধরণ
                  </label>
                  <select
                    value={tone}
                    onChange={(e) => setTone(e.target.value as any)}
                    className="w-full p-2 text-xs border border-neutral-300 rounded bg-white"
                  >
                    <option value="standard">বস্তুনিষ্ঠ সংবাদ</option>
                    <option value="breaking">ব্রেকিং নিউজ</option>
                    <option value="investigative">অনুসন্ধানী</option>
                    <option value="editorial">মতামত/কলাম</option>
                    <option value="feature">ফিচার</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  দৈর্ঘ্য
                </label>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  {(['short', 'medium', 'long'] as const).map((l) => (
                    <button
                      key={l}
                      type="button"
                      onClick={() => setLength(l)}
                      className={`py-1.5 px-2 rounded border text-center font-medium cursor-pointer transition-colors ${
                        length === l
                          ? 'bg-red-50 border-[#E31E24] text-[#E31E24] font-bold'
                          : 'bg-neutral-50 border-neutral-200 text-neutral-600 hover:bg-neutral-100'
                      }`}
                    >
                      {l === 'short' && 'সংক্ষিপ্ত'}
                      {l === 'medium' && 'মাঝারি'}
                      {l === 'long' && 'বিস্তারিত'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  কী-ওয়ার্ড / নির্দিষ্ট তথ্য (স্থান, তারিখ, নাম)
                </label>
                <input
                  type="text"
                  value={keywords}
                  onChange={(e) => setKeywords(e.target.value)}
                  placeholder="যেমন: চট্টগ্রাম বন্দর, আবহাওয়া অফিস, জরুরি নিয়ন্ত্রণ কক্ষ"
                  className="w-full p-2 text-xs border border-neutral-300 rounded"
                />
              </div>

              <button
                type="submit"
                disabled={isWriterLoading || !topic.trim()}
                className="w-full flex items-center justify-center gap-2 bg-[#E31E24] hover:bg-[#c9171c] text-white text-xs font-bold py-2.5 rounded shadow-sm transition-all cursor-pointer disabled:opacity-50"
              >
                {isWriterLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>এআই দিয়ে সংবাদ তৈরি হচ্ছে...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>পূর্ণাঙ্গ প্রতিবেদন তৈরি করুন</span>
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Result Output Area */}
          <div className="lg:col-span-7 space-y-4">
            {generatedArticle ? (
              <div className="bg-white p-6 rounded-lg border border-neutral-200 space-y-4 shadow-sm animate-fadeIn">
                <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
                  <span className="text-xs font-bold text-emerald-700 flex items-center gap-1.5">
                    <CheckCircle className="w-4 h-4 text-emerald-600" />
                    <span>প্রতিবেদন প্রস্তুত</span>
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleCopy(`${generatedArticle.title}\n\n${generatedArticle.shortDescription}\n\n${generatedArticle.content}`, 'writer')}
                      className="text-xs bg-neutral-100 hover:bg-neutral-200 text-neutral-700 px-3 py-1.5 rounded flex items-center gap-1 cursor-pointer"
                    >
                      {copiedKey === 'writer' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedKey === 'writer' ? 'কপি হয়েছে' : 'কপি করুন'}</span>
                    </button>

                    <button
                      onClick={() => onOpenNewsEditorWithData(generatedArticle)}
                      className="text-xs bg-[#E31E24] hover:bg-[#c9171c] text-white font-bold px-3.5 py-1.5 rounded flex items-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                      <span>এডিটরে নিয়ে যান ও প্রকাশ করুন</span>
                    </button>
                  </div>
                </div>

                {/* Headline */}
                <div>
                  <span className="text-[10px] font-bold text-[#E31E24] uppercase tracking-wider">শিরোনাম:</span>
                  <h3 className="font-serif-bn text-xl font-bold text-neutral-900 leading-snug mt-0.5">
                    {generatedArticle.title}
                  </h3>
                </div>

                {/* Lead */}
                <div className="bg-neutral-50 p-3 rounded border-l-4 border-[#E31E24] text-xs text-neutral-700 italic">
                  {generatedArticle.shortDescription}
                </div>

                {/* Content */}
                <div className="text-xs text-neutral-800 leading-relaxed font-serif-bn whitespace-pre-line border-t border-neutral-100 pt-3">
                  {generatedArticle.content}
                </div>

                {/* Tags */}
                {generatedArticle.tags && generatedArticle.tags.length > 0 && (
                  <div className="pt-3 border-t border-neutral-100 flex items-center gap-1.5 flex-wrap text-xs">
                    <span className="font-bold text-neutral-500 text-[11px]">ট্যাগ:</span>
                    {generatedArticle.tags.map((t, idx) => (
                      <span key={idx} className="bg-red-50 text-[#E31E24] px-2 py-0.5 rounded text-[10px] font-medium border border-red-100">
                        #{t}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-white p-12 rounded-lg border border-dashed border-neutral-300 text-center space-y-3">
                <div className="w-12 h-12 bg-red-50 text-[#E31E24] rounded-full flex items-center justify-center mx-auto">
                  <Sparkles className="w-6 h-6" />
                </div>
                <h4 className="font-serif-bn font-bold text-neutral-800">কোনো প্রতিবেদন এখনো তৈরি করা হয়নি</h4>
                <p className="text-xs text-neutral-500 max-w-sm mx-auto">
                  বাম পাশের ফর্মে আপনার কাঙ্ক্ষিত সংবাদের বিষয়বস্তু লিখুন এবং "পূর্ণাঙ্গ প্রতিবেদন তৈরি করুন" বাটনে ক্লিক করুন।
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2, 3, 4: FAST EDITORIAL TOOLS */}
      {activeTab !== 'writer' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bg-white p-5 rounded-lg border border-neutral-200 space-y-4">
            <h3 className="font-serif-bn font-bold text-base text-neutral-900 flex items-center gap-2 border-b border-neutral-100 pb-2">
              <Wand2 className="w-4 h-4 text-[#E31E24]" />
              <span>
                {activeTab === 'polisher' && 'কাঁচা ড্রাফট বা টেক্সট লিখুন (প্রুফরিড)'}
                {activeTab === 'headlines' && 'সংবাদের বিষয়বস্তু বা মূল অংশ দিন'}
                {activeTab === 'breaking' && 'ঘটনার বিবরণ দিন (ব্রেকিং তৈরিতে)'}
              </span>
            </h3>

            {toolError && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg">
                {toolError}
              </div>
            )}

            <div className="space-y-3">
              <textarea
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                rows={8}
                placeholder="এখানে বাংলা টেক্সট বা খসড়া সংবাদ পেস্ট করুন..."
                className="w-full p-3 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
              />

              <div className="flex items-center gap-2">
                {activeTab === 'polisher' && (
                  <button
                    onClick={() => handleRunTool('proofread')}
                    disabled={isToolLoading || !rawText.trim()}
                    className="flex-1 bg-[#E31E24] hover:bg-[#c9171c] text-white text-xs font-bold py-2.5 rounded flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {isToolLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
                    <span>ব্যাকরণ ও ভাষা পরিশোধন করুন</span>
                  </button>
                )}

                {activeTab === 'headlines' && (
                  <button
                    onClick={() => handleRunTool('headlines')}
                    disabled={isToolLoading || !rawText.trim()}
                    className="flex-1 bg-[#E31E24] hover:bg-[#c9171c] text-white text-xs font-bold py-2.5 rounded flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {isToolLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Heading className="w-4 h-4" />}
                    <span>৫টি আকর্ষণীয় শিরোনাম তৈরি করুন</span>
                  </button>
                )}

                {activeTab === 'breaking' && (
                  <button
                    onClick={() => handleRunTool('breaking')}
                    disabled={isToolLoading || !rawText.trim()}
                    className="flex-1 bg-[#E31E24] hover:bg-[#c9171c] text-white text-xs font-bold py-2.5 rounded flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {isToolLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
                    <span>জরুরি ব্রেকিং স্ক্রল তৈরি করুন</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 bg-white p-5 rounded-lg border border-neutral-200 space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-100 pb-2">
              <h3 className="font-serif-bn font-bold text-base text-neutral-900">
                এআই ফলাফল
              </h3>
              {toolResult && (
                <button
                  onClick={() => handleCopy(toolResult, 'tool')}
                  className="text-xs bg-neutral-100 hover:bg-neutral-200 text-neutral-700 px-3 py-1 rounded flex items-center gap-1 cursor-pointer"
                >
                  {copiedKey === 'tool' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedKey === 'tool' ? 'কপি হয়েছে' : 'কপি করুন'}</span>
                </button>
              )}
            </div>

            {toolResult ? (
              <div className="bg-neutral-50 p-4 rounded-lg border border-neutral-200 text-xs text-neutral-800 leading-relaxed whitespace-pre-line font-serif-bn">
                {toolResult}
              </div>
            ) : (
              <div className="p-12 text-center text-neutral-400 text-xs">
                বামে টেক্সট দিয়ে প্রসেস বাটনে ক্লিক করলে এখানে এআই ফলাফল দেখতে পাবেন।
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
