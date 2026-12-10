import React, { useState } from 'react';
import { MediaItem, UserAccount } from '../../types/news';
import { formatRelativeTime } from '../../utils/bengaliDate';
import { ensureServerSessionReady, getAuthHeaders } from '../../utils/authSession';
import { Image as ImageIcon, Upload, Copy, Check, Trash2, Plus } from 'lucide-react';

interface MediaLibraryProps {
  media: MediaItem[];
  currentUser: UserAccount;
  onUpload: (item: MediaItem) => void;
  onDelete: (id: string) => void;
}

export const MediaLibrary: React.FC<MediaLibraryProps> = ({
  media,
  currentUser,
  onUpload,
  onDelete,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [newUrl, setNewUrl] = useState('');
  const [newName, setNewName] = useState('');
  const [newCaption, setNewCaption] = useState('');
  const [isUploadingFile, setIsUploadingFile] = useState(false);
  const [uploadFeedback, setUploadFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const handleCopy = (item: MediaItem) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(item.url);
      setCopiedId(item.id);
      setTimeout(() => setCopiedId(null), 2500);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadFeedback(null);
    setIsUploadingFile(true);

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const base64Data = event.target?.result as string;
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

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'ছবি আপলোড ব্যর্থ হয়েছে।');
        }

        const newItem: MediaItem = {
          id: `med-${Date.now()}`,
          name: data.filename || file.name,
          url: data.url,
          size: `${(data.sizeBytes / 1024).toFixed(0)} KB`,
          mimeType: data.mimeType || file.type,
          uploadedAt: new Date().toISOString(),
          caption: file.name.replace(/\.[^/.]+$/, ''),
        };

        onUpload(newItem);
        setUploadFeedback({
          type: 'success',
          message: data.message || 'ছবি সফলভাবে ও নিরাপদে আপলোড হয়েছে (মেটাডাটা অপসারিত)!',
        });
        setTimeout(() => setUploadFeedback(null), 4000);
      } catch (err: any) {
        setUploadFeedback({
          type: 'error',
          message: err.message || 'ছবি আপলোডে সমস্যা হয়েছে।',
        });
      } finally {
        setIsUploadingFile(false);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleAddMedia = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUrl.trim() || !newName.trim()) {
      alert('ছবির নাম এবং ইউআরএল প্রদান করুন।');
      return;
    }

    const newItem: MediaItem = {
      id: `med-${Date.now()}`,
      name: newName.trim(),
      url: newUrl.trim(),
      size: '950 KB',
      mimeType: 'image/jpeg',
      uploadedAt: new Date().toISOString(),
      caption: newCaption.trim(),
    };

    onUpload(newItem);
    setNewUrl('');
    setNewName('');
    setNewCaption('');
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-lg border border-neutral-200">
        <div className="flex items-center gap-2 text-cyan-600">
          <ImageIcon className="w-5 h-5" />
          <h2 className="font-serif-bn text-xl md:text-2xl font-bold text-neutral-900">
            মিডিয়া লাইব্রেরি ও সম্পদ ব্যবস্থাপনা (Media Assets)
          </h2>
        </div>
        <p className="text-xs text-neutral-500 mt-1">
          সংবাদ ও ফিচারে ব্যবহারের জন্য ছবির লিংক সংরক্ষণ, প্রিভিউ ও দ্রুত কপি করুন।
        </p>
      </div>

      {/* Add Media Form & Secure File Upload */}
      <div className="bg-white p-5 rounded-lg border border-neutral-200 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 pb-3">
          <h3 className="font-bold text-xs uppercase tracking-wider text-neutral-700 flex items-center gap-1.5">
            <Upload className="w-4 h-4 text-[#E31E24]" />
            <span>নতুন ছবি আপলোড ও যোগ করুন (সর্বোচ্চ ৫ MB)</span>
          </h3>

          {/* Secure File Upload Input */}
          <label className="flex items-center gap-1.5 bg-[#E31E24] hover:bg-[#c9171c] text-white text-xs font-bold px-3 py-1.5 rounded shadow-xs cursor-pointer transition-colors">
            <Upload className="w-3.5 h-3.5" />
            <span>{isUploadingFile ? 'আপলোড ও প্রসেস হচ্ছে...' : 'ডিভাইস থেকে ছবি আপলোড করুন'}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif,image/gif,image/svg+xml"
              onChange={handleFileUpload}
              disabled={isUploadingFile}
              className="hidden"
            />
          </label>
        </div>

        {uploadFeedback && (
          <div
            className={`p-2.5 rounded text-xs font-medium ${
              uploadFeedback.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-red-50 text-red-800 border border-red-200'
            }`}
          >
            {uploadFeedback.message}
          </div>
        )}

        <form onSubmit={handleAddMedia} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            placeholder="ছবির ফাইলনেম (e.g. press-briefing.jpg)"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            required
            className="p-2 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
          />
          <input
            type="url"
            placeholder="অথবা ছবির সরাসরি লিংক (https://...)"
            value={newUrl}
            onChange={(e) => setNewUrl(e.target.value)}
            required
            className="p-2 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
          />
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="ক্যাপশন (ঐচ্ছিক)"
              value={newCaption}
              onChange={(e) => setNewCaption(e.target.value)}
              className="flex-1 p-2 text-xs border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-hidden"
            />
            <button
              type="submit"
              className="bg-neutral-800 hover:bg-neutral-900 text-white text-xs font-bold px-4 py-2 rounded shrink-0 transition-colors cursor-pointer"
            >
              যোগ করুন
            </button>
          </div>
        </form>
      </div>

      {/* Media Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {media.map((item) => (
          <div
            key={item.id}
            className="bg-white border border-neutral-200 rounded-lg overflow-hidden shadow-2xs flex flex-col justify-between"
          >
            <div className="aspect-video bg-neutral-100 overflow-hidden relative group">
              <img
                src={item.url}
                alt={item.name}
                className="w-full h-full object-cover"
                loading="lazy"
              />
              <button
                onClick={() => handleCopy(item)}
                className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5 text-white text-xs font-semibold cursor-pointer"
              >
                {copiedId === item.id ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span>ইউআরএল কপি হয়েছে!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>লিংক কপি করুন</span>
                  </>
                )}
              </button>
            </div>

            <div className="p-3">
              <h4 className="font-bold text-xs text-neutral-800 truncate mb-1" title={item.name}>
                {item.name}
              </h4>
              <p className="text-[10px] text-neutral-400 truncate mb-2">
                {item.caption || 'কোনো ক্যাপশন নেই'}
              </p>
              <div className="flex items-center justify-between pt-2 border-t border-neutral-100 text-[10px] text-neutral-400">
                <span>{item.size}</span>
                <button
                  onClick={() => {
                    if (confirm(`আপনি কি "${item.name}" মুছে ফেলতে চান?`)) {
                      onDelete(item.id);
                    }
                  }}
                  className="text-red-600 hover:text-red-800 p-1 cursor-pointer"
                  title="মুছে ফেলুন"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
