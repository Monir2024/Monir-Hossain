import React from 'react';
import { NewsArticle } from '../../types/news';
import { BookOpen, Video } from 'lucide-react';
import { formatReadingTime } from '../../utils/readingTime';

interface VideoSectionProps {
  articles: NewsArticle[];
  onSelectArticle: (article: NewsArticle) => void;
}

export const VideoSection: React.FC<VideoSectionProps> = ({
  articles,
  onSelectArticle,
}) => {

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
          <h2 className="font-serif-bn text-xl md:text-2xl font-bold">বিশেষ প্রতিবেদন</h2>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Lead Video Item */}
        <div className="lg:col-span-7 flex flex-col">
          <div
            onClick={() => onSelectArticle(leadVideo)}
            className="group cursor-pointer relative aspect-16/9 rounded overflow-hidden bg-neutral-900 shadow-lg mb-3"
          >
            <img
              src={leadVideo.featuredImage}
              alt={leadVideo.title}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 opacity-90"
              loading="lazy"
            />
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
              onClick={() => onSelectArticle(video)}
              className="group cursor-pointer flex gap-3.5 items-start bg-neutral-900/60 p-2.5 rounded border border-neutral-800/80 hover:border-neutral-700 transition-colors"
            >
              <div className="relative w-32 aspect-video rounded overflow-hidden bg-neutral-800 shrink-0">
                <img
                  src={video.featuredImage}
                  alt={video.title}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 opacity-80"
                  loading="lazy"
                />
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

    </section>
  );
};
