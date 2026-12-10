import React, { useState } from 'react';
import { Camera, Image as ImageIcon, X } from 'lucide-react';

interface PhotoItem {
  id: string;
  url: string;
  title: string;
  caption: string;
  photographer: string;
}

export const PhotoGallerySection: React.FC = () => {
  const [selectedPhoto, setSelectedPhoto] = useState<PhotoItem | null>(null);

  const photos: PhotoItem[] = [
    {
      id: 'p1',
      url: 'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?w=1200&h=800&fit=crop',
      title: 'গণতান্ত্রিক রূপরেখার নতুন অধ্যায়',
      caption: 'নির্বাচন কমিশন ভবনে জাতীয় নেতৃবৃন্দের বৈঠক শেষে অনুষ্ঠিত প্রেস ব্রিফিং।',
      photographer: 'সত্যবার্তা২৪ / ফোকাস বাংলা',
    },
    {
      id: 'p2',
      url: 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=1200&h=800&fit=crop',
      title: 'মিরপুরের জয়োল্লাস',
      caption: 'টি-টোয়েন্টি সিরিজের শেষ বলে জয়ের পর আনন্দ-উৎসবে মাতোয়ারা দর্শক ও ক্রিকেটাররা।',
      photographer: 'বিসিবি ফটো',
    },
    {
      id: 'p3',
      url: 'https://images.unsplash.com/photo-1474487548417-781cb71495f3?w=1200&h=800&fit=crop',
      title: 'রেলপথের আধুনিকায়ন',
      caption: 'পদ্মা ও যমুনায় হাই-স্পিড রেল সংযোগ সমীক্ষায় প্রস্তাবিত ট্রেনের দৃশ্য।',
      photographer: 'পিআইডি',
    },
    {
      id: 'p4',
      url: 'https://images.unsplash.com/photo-1547970810-dc1eac37d174?w=1200&h=800&fit=crop',
      title: 'সুন্দরবনের বাঘ ও ম্যানগ্রোভ জীবন',
      caption: 'ম্যানগ্রোভ অরণ্যের কটকা অভয়ারণ্যে রয়েল বেঙ্গল টাইগারের বিচরণ।',
      photographer: 'সত্যবার্তা২৪ অনুসন্ধান টিম',
    },
  ];

  return (
    <section className="mb-10 bg-white border border-neutral-200 rounded p-4 md:p-6 shadow-xs">
      {/* Header */}
      <div className="flex items-center justify-between border-b-2 border-neutral-200 pb-3 mb-5">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-[#E31E24] text-white rounded">
            <Camera className="w-4 h-4" />
          </div>
          <h2 className="font-serif-bn text-xl md:text-2xl font-bold text-[#151515]">
            ছবিঘর / চিত্র বিচিত্র
          </h2>
          <span className="text-xs text-neutral-400 font-mono hidden sm:inline">
            / Photo Essays
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {photos.map((item) => (
          <div
            key={item.id}
            onClick={() => setSelectedPhoto(item)}
            className="group cursor-pointer relative aspect-4/3 rounded overflow-hidden bg-neutral-900 shadow-xs"
          >
            <img
              src={item.url}
              alt={item.title}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 opacity-90"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent flex flex-col justify-end p-3.5">
              <span className="text-[10px] text-red-300 font-semibold uppercase flex items-center gap-1 mb-1">
                <ImageIcon className="w-3 h-3" />
                <span>{item.photographer}</span>
              </span>
              <h4 className="font-serif-bn text-sm font-bold text-white group-hover:text-red-300 transition-colors line-clamp-2">
                {item.title}
              </h4>
            </div>
          </div>
        ))}
      </div>

      {/* Lightbox Modal */}
      {selectedPhoto && (
        <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-neutral-950 border border-neutral-800 rounded-lg max-w-4xl w-full overflow-hidden flex flex-col">
            <div className="flex items-center justify-between p-3 border-b border-neutral-800">
              <span className="text-sm font-bold text-neutral-200">{selectedPhoto.title}</span>
              <button
                onClick={() => setSelectedPhoto(null)}
                className="text-neutral-400 hover:text-white p-1 rounded cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="max-h-[70vh] overflow-hidden flex items-center justify-center bg-black">
              <img
                src={selectedPhoto.url}
                alt={selectedPhoto.title}
                className="max-h-[70vh] w-auto object-contain"
              />
            </div>
            <div className="p-4 bg-neutral-900 text-white">
              <p className="text-sm text-neutral-200">{selectedPhoto.caption}</p>
              <p className="text-xs text-[#E31E24] mt-1 font-semibold">
                ছবি: {selectedPhoto.photographer}
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
