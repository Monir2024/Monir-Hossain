import React, { useState, useEffect } from 'react';
import { RefreshCw, ImageOff } from 'lucide-react';

interface OptimizedImageProps {
  src: string;
  alt: string;
  className?: string;
  containerClassName?: string;
  aspectRatio?: 'aspect-video' | 'aspect-square' | 'aspect-[4/3]' | 'aspect-[16/9]' | 'aspect-[1200/630]';
  priority?: boolean;
  sizes?: string;
  caption?: string;
  credit?: string;
  onClick?: () => void;
}

export const OptimizedImage: React.FC<OptimizedImageProps> = ({
  src,
  alt,
  className = '',
  containerClassName = '',
  aspectRatio = 'aspect-video',
  priority = false,
  sizes = '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw',
  caption,
  credit,
  onClick,
}) => {
  const [loadError, setLoadError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    setLoadError(false);
    setIsLoading(true);
  }, [src, retryKey]);

  // Generate WebP and AVIF variants if using Unsplash or standard CDN URLs
  const getOptimizedSrc = (baseSrc: string, format?: 'webp' | 'avif', width = 800): string => {
    if (!baseSrc) return '';
    if (baseSrc.startsWith('data:') || baseSrc.startsWith('blob:') || baseSrc.endsWith('.svg')) {
      return baseSrc;
    }
    if (baseSrc.includes('unsplash.com')) {
      const url = new URL(baseSrc);
      url.searchParams.set('w', width.toString());
      url.searchParams.set('fit', 'crop');
      url.searchParams.set('q', '80');
      if (format) {
        url.searchParams.set('fm', format);
      } else {
        url.searchParams.set('auto', 'format');
      }
      return url.toString();
    }
    return baseSrc;
  };

  const isUnsplash = src?.includes('unsplash.com');
  const webpSrc = isUnsplash ? getOptimizedSrc(src, 'webp', 800) : null;
  const avifSrc = isUnsplash ? getOptimizedSrc(src, 'avif', 800) : null;
  const standardSrc = isUnsplash ? getOptimizedSrc(src, undefined, 800) : src;

  const handleRetry = (e: React.MouseEvent) => {
    e.stopPropagation();
    setLoadError(false);
    setIsLoading(true);
    setRetryKey((prev) => prev + 1);
  };

  return (
    <div className={`relative overflow-hidden ${aspectRatio} bg-neutral-100 ${containerClassName}`} onClick={onClick}>
      {loadError ? (
        <div
          role="alert"
          aria-label="ছবি লোড ব্যর্থ হয়েছে"
          className="w-full h-full flex flex-col items-center justify-center p-3 text-center bg-neutral-100 border border-neutral-200 text-neutral-500"
        >
          <ImageOff className="w-6 h-6 text-neutral-400 mb-1.5" />
          <span className="text-[11px] font-medium text-neutral-600 mb-2">
            ধীরগতির ইন্টারনেটের কারণে ছবিটি লোড হতে পারেনি
          </span>
          <button
            type="button"
            onClick={handleRetry}
            className="flex items-center gap-1 bg-white hover:bg-neutral-50 text-neutral-800 text-[11px] font-bold px-2.5 py-1 rounded border border-neutral-300 shadow-2xs cursor-pointer transition-colors"
          >
            <RefreshCw className="w-3 h-3 text-[#E31E24]" />
            <span>পুনরায় চেষ্টা করুন</span>
          </button>
        </div>
      ) : (
        <picture>
          {avifSrc && <source type="image/avif" srcSet={avifSrc} sizes={sizes} />}
          {webpSrc && <source type="image/webp" srcSet={webpSrc} sizes={sizes} />}
          <img
            key={`${src}-${retryKey}`}
            src={standardSrc}
            alt={alt}
            loading={priority ? 'eager' : 'lazy'}
            // @ts-ignore
            fetchPriority={priority ? 'high' : 'auto'}
            decoding="async"
            onLoad={() => setIsLoading(false)}
            onError={() => {
              setIsLoading(false);
              setLoadError(true);
            }}
            className={`w-full h-full object-cover ${
              src?.startsWith('/photocards/') ? 'object-top' : ''
            } transition-opacity duration-300 ${
              isLoading ? 'opacity-0' : 'opacity-100'
            } ${className}`}
          />
        </picture>
      )}

      {/* Loading Skeleton */}
      {isLoading && !loadError && (
        <div
          className="absolute inset-0 bg-gradient-to-r from-neutral-200 via-neutral-100 to-neutral-200 animate-pulse"
          aria-hidden="true"
        />
      )}

      {/* Optional Caption Overlay or Credit */}
      {(caption || credit) && (
        <div className="sr-only">
          {caption} {credit ? `(ছবি: ${credit})` : ''}
        </div>
      )}
    </div>
  );
};
