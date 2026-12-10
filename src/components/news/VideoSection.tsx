import React, { useState } from 'react';
import { NewsArticle } from '../../types/news';
import { BookOpen, Play, Video, X } from 'lucide-react';
import { formatReadingTime } from '../../utils/readingTime';

interface VideoSectionProps {
  articles: NewsArticle[];
  onSelectArticle: (article: NewsArticle) => void;
}

export const VideoSection: React.FC<VideoSectionProps> = ({
  articles,
  onSelectArticle,
}) => {
  const [playingVideo, setPlayingVideo] = useState<NewsArticle | null>(null);

  if (articles.length === 0) return null;

  const leadVideo = articles[0];
  const sideVideos = articles.slice(1, 4);

  return (
    <section className="mb-10 bg-[#121212] text-white rounded p-4 md:p-6 border-t-4 border-[#E31E24]">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-neutral-800 pb-3 mb-5">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-[#E31E24] text-white rounded">
            <Video className="w-4 h-4" />
          </div>
          <h2 className="font-serif-bn text-xl md:text-2xl font-bold">ভিডিও নিউজ ও বিশেষ প্রতিবেদন</h2>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Lead Video Item */}
        <div className="lg:col-span-7 flex flex-col">
          <div
            onClick={() => setPlayingVideo(leadVideo)}
            className="group cursor-pointer relative aspect-16/9 rounded overflow-hidden bg-neutral-900 shadow-lg mb-3"
          >
            <img
              src={leadVideo.featuredImage}
              alt={leadVideo.title}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 opacity-90"
              loading="lazy"
            />
            {/* Play Button Overlay */}
            <div className="absolute inset-0 bg-black/40 flex items-center justify-center group-hover:bg-black/25 transition-all">
              <div className="w-14 h-14 md:w-16 md:h-16 rounded-full bg-[#E31E24] text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                <Play className="w-7 h-7 fill-white translate-x-0.5" />
              </div>
            </div>
            <div className="absolute bottom-3 left-3 bg-black/70 px-2 py-0.5 rounded text-[11px] font-mono">
              ০৪:২৫ মিনিট
            </div>
          </div>

          <h3
            onClick={() => onSelectArticle(leadVideo)}
            className="font-serif-bn text-lg md:text-xl font-bold text-white hover:text-[#E31E24] transition-colors leading-snug cursor-pointer mb-2"
          >
            {leadVideo.title}
          </h3>
          <p className="text-xs text-neutral-400 line-clamp-2 mb-2">
            {leadVideo.shortDescription}
          </p>
          <div className="text-[11px] text-neutral-400 flex items-center gap-1.5">
            <BookOpen className="w-3 h-3 text-[#E31E24]" />
            <span>{formatReadingTime(leadVideo)}</span>
          </div>
        </div>

        {/* Side Videos */}
        <div className="lg:col-span-5 flex flex-col justify-between space-y-4">
          {sideVideos.map((video) => (
            <div
              key={video.id}
              onClick={() => setPlayingVideo(video)}
              className="group cursor-pointer flex gap-3.5 items-start bg-neutral-900/60 p-2.5 rounded border border-neutral-800/80 hover:border-neutral-700 transition-colors"
            >
              <div className="relative w-32 aspect-video rounded overflow-hidden bg-neutral-800 shrink-0">
                <img
                  src={video.featuredImage}
                  alt={video.title}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 opacity-80"
                  loading="lazy"
                />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-8 h-8 rounded-full bg-[#E31E24] flex items-center justify-center shadow-md">
                    <Play className="w-4 h-4 fill-white translate-x-0.5" />
                  </div>
                </div>
              </div>

              <div className="flex-1">
                <h4 className="font-serif-bn text-sm font-bold text-neutral-200 group-hover:text-[#E31E24] transition-colors leading-snug line-clamp-2">
                  {video.title}
                </h4>
                <div className="text-[10px] text-neutral-400 mt-1 flex flex-wrap items-center gap-1.5">
                  <span>সত্যবার্তা২৪ ভিডিও ডেস্ক</span>
                  <span aria-hidden="true" className="text-neutral-600">·</span>
                  <span className="flex items-center gap-1 text-neutral-300">
                    <BookOpen className="w-2.5 h-2.5 text-[#E31E24]" />
                    <span>{formatReadingTime(video)}</span>
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Video Modal Player */}
      {playingVideo && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-neutral-900 border border-neutral-700 rounded-lg max-w-3xl w-full overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between p-3 border-b border-neutral-800">
              <span className="font-bold text-sm text-neutral-200 truncate pr-2">
                {playingVideo.title}
              </span>
              <button
                onClick={() => setPlayingVideo(null)}
                className="text-neutral-400 hover:text-white p-1 rounded cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="aspect-16/9 bg-black relative flex items-center justify-center">
              <iframe
                className="w-full h-full"
                src="https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1"
                title={playingVideo.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              ></iframe>
            </div>

            <div className="p-4 bg-neutral-900 flex justify-between items-center">
              <p className="text-xs text-neutral-300 line-clamp-2">{playingVideo.shortDescription}</p>
              <button
                onClick={() => {
                  const target = playingVideo;
                  setPlayingVideo(null);
                  onSelectArticle(target);
                }}
                className="ml-4 shrink-0 bg-[#E31E24] hover:bg-[#c4151b] text-white text-xs px-3 py-1.5 rounded font-semibold cursor-pointer"
              >
                পূর্ণ সংবাদ পড়ুন
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
