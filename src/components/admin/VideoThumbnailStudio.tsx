import React, { useState, useRef, useEffect } from 'react';
import {
  Video,
  Download,
  Upload,
  Sparkles,
  LayoutTemplate,
  Layers,
  ZoomIn,
  Move,
  Type,
  Eye,
  Check,
  RefreshCw,
  Copy,
  PlusCircle,
  ExternalLink,
  Sliders,
  Palette,
  Clock,
  Radio,
  Image as ImageIcon,
  CheckCircle,
} from 'lucide-react';
import {
  NewsArticle,
  Category,
  UserAccount,
  BengaliFontFamily,
  VideoThumbnailConfig,
  VideoThumbnailLayout,
  VideoThumbnailTheme,
} from '../../types/news';
import { StorageService } from '../../services/storage';

interface VideoThumbnailStudioProps {
  categories: Category[];
  allNews: NewsArticle[];
  currentUser: UserAccount;
  onNavigateToNews?: (articleId?: string) => void;
}

// 5 Pre-built TV News Templates
interface VideoPresetTemplate {
  id: string;
  name: string;
  subtitle: string;
  badge: string;
  layout: VideoThumbnailLayout;
  theme: VideoThumbnailTheme;
  defaultHeadline: string;
  defaultKicker: string;
  defaultBadge: string;
  defaultDuration: string;
  borderColor: string;
  sampleImg1: string;
  sampleImg2: string;
  sampleImg3?: string;
}

const VIDEO_TEMPLATES: VideoPresetTemplate[] = [
  {
    id: 'jamuna_parliament_split',
    name: 'যমুনা/সময় স্প্লিট ফ্রেম (হুবহু ছবির মতো)',
    subtitle: 'দ্বৈত বক্তা ও সংসদ বিতর্ক স্টাইল (Dual Split Screen + Red Dividing Line)',
    badge: 'Popular',
    layout: 'split_dual',
    theme: 'jamuna_burgundy',
    defaultHeadline: 'সংসদে হাসনাতের লম্বা প্রশ্ন',
    defaultKicker: 'সংসদ অধিবেশন ও বিতর্ক',
    defaultBadge: 'বিশেষ প্রতিবেদন',
    defaultDuration: '০২:৫৭',
    borderColor: '#E31E24',
    sampleImg1: 'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?w=900&h=700&fit=crop',
    sampleImg2: 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=900&h=700&fit=crop',
  },
  {
    id: 'breaking_dual_flash',
    name: 'ব্রেকিং নিউজ স্প্লিট (Dual Flash Alert)',
    subtitle: 'জরুরি জাতীয় খবর ও ঘটনার তুলনামূলক বিশ্লেষণ',
    badge: 'Breaking',
    layout: 'split_dual',
    theme: 'breaking_flash',
    defaultHeadline: 'নির্বাচন ও সংস্কার নিয়ে মুখোমুখি দুই পক্ষ',
    defaultKicker: 'ব্রেকিং নিউজ ফ্লাশ',
    defaultBadge: '🔴 ব্রেকিং',
    defaultDuration: '০৪:১৫',
    borderColor: '#F59E0B',
    sampleImg1: 'https://images.unsplash.com/photo-1526304640581-d334cdbbf45e?w=900&h=700&fit=crop',
    sampleImg2: 'https://images.unsplash.com/photo-1474487548417-781cb71495f3?w=900&h=700&fit=crop',
  },
  {
    id: 'solo_speaker_talkshow',
    name: 'একক বক্তা ও টকশো ফোকাস (Solo Press)',
    subtitle: 'প্রেস কনফারেন্স, লাইভ বক্তব্য ও বিশেষ সাক্ষাৎকার',
    badge: 'Talk Show',
    layout: 'single_full',
    theme: 'somoy_navy',
    defaultHeadline: 'সরাসরি সংবাদ সম্মেলনে গুরুত্বপূর্ণ ঘোষণা',
    defaultKicker: 'বিশেষ সাক্ষাৎকার',
    defaultBadge: '🔴 সরাসরি',
    defaultDuration: '০৬:২০',
    borderColor: '#3B82F6',
    sampleImg1: 'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?w=1280&h=720&fit=crop',
    sampleImg2: '',
  },
  {
    id: 'triple_parliament_debate',
    name: '৩ ফ্রেম পলিটিক্যাল ডিবেট (Triple Clash)',
    subtitle: '৩ জন নেতা বা ঘটনার ত্রিমুখী উপস্থাপন (৩ ফ্রেম পাশাপাশি)',
    badge: 'Debate',
    layout: 'split_triple',
    theme: 'ekattor_red',
    defaultHeadline: 'ত্রিপক্ষীয় উত্তপ্ত আলোচনা ও যুক্তিতর্ক',
    defaultKicker: 'জাতীয় রাজনীতি',
    defaultBadge: 'গোলটেবিল',
    defaultDuration: '০৮:৪৫',
    borderColor: '#DC2626',
    sampleImg1: 'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?w=700&h=700&fit=crop',
    sampleImg2: 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=700&h=700&fit=crop',
    sampleImg3: 'https://images.unsplash.com/photo-1526304640581-d334cdbbf45e?w=700&h=700&fit=crop',
  },
  {
    id: 'investigative_cinematic',
    name: 'অনুসন্ধানী বিশেষ প্রতিবেদন (Investigative Crime)',
    subtitle: 'সত্যের পথে, মানুষের সাথে — বিশেষ অনুসন্ধান',
    badge: 'Exclusive',
    layout: 'single_full',
    theme: 'dark_cinematic',
    defaultHeadline: 'অর্থ পাচার ও দুর্নীতির নেপথ্যে কারা?',
    defaultKicker: 'অনুসন্ধানী প্রতিবেদন',
    defaultBadge: 'এক্সক্লুসিভ',
    defaultDuration: '০৫:০৫',
    borderColor: '#E31E24',
    sampleImg1: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1280&h=720&fit=crop',
    sampleImg2: '',
  },
];

export const VideoThumbnailStudio: React.FC<VideoThumbnailStudioProps> = ({
  categories,
  allNews,
  currentUser,
  onNavigateToNews,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef1 = useRef<HTMLInputElement>(null);
  const fileInputRef2 = useRef<HTMLInputElement>(null);
  const fileInputRef3 = useRef<HTMLInputElement>(null);

  // Active Template
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('jamuna_parliament_split');

  // Main Configuration State
  const [config, setConfig] = useState<VideoThumbnailConfig>({
    headline: 'সংসদে হাসনাতের লম্বা প্রশ্ন',
    subHeadline: '',
    kickerText: 'সংসদ অধিবেশন ও বিতর্ক',
    badgeText: 'বিশেষ প্রতিবেদন',
    duration: '০২:৫৭',
    layout: 'split_dual',
    theme: 'jamuna_burgundy',
    fontFamily: 'Hind Siliguri',
    headlineFontSize: 46,
    textColor: '#FFFFFF',
    // Frame 1
    image1Url: 'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?w=900&h=700&fit=crop',
    image1Scale: 1.0,
    image1PosX: 0,
    image1PosY: 0,
    image1Label: 'হাসনাত আব্দুল্লাহ',
    // Frame 2
    image2Url: 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=900&h=700&fit=crop',
    image2Scale: 1.0,
    image2PosX: 0,
    image2PosY: 0,
    image2Label: 'সংসদ অধিবেশন',
    // Frame 3
    image3Url: 'https://images.unsplash.com/photo-1526304640581-d334cdbbf45e?w=700&h=700&fit=crop',
    image3Scale: 1.0,
    image3PosX: 0,
    image3PosY: 0,
    image3Label: '',
    // Design Elements
    showLogoWatermark: true,
    logoPosition: 'left-frame',
    showDurationBadge: true,
    showLivePulse: true,
    borderColor: '#E31E24',
    borderWidth: 3,
    lowerThirdHeight: 120,
    overlayGradientDarkness: 0.85,
  });

  const [activeFrameTab, setActiveFrameTab] = useState<'frame1' | 'frame2' | 'frame3'>('frame1');
  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccessMsg, setExportSuccessMsg] = useState<string | null>(null);

  // Apply a template preset
  const handleApplyTemplate = (tmpl: VideoPresetTemplate) => {
    setSelectedTemplateId(tmpl.id);
    setConfig((prev) => ({
      ...prev,
      layout: tmpl.layout,
      theme: tmpl.theme,
      headline: tmpl.defaultHeadline,
      kickerText: tmpl.defaultKicker,
      badgeText: tmpl.defaultBadge,
      duration: tmpl.defaultDuration,
      borderColor: tmpl.borderColor,
      image1Url: tmpl.sampleImg1 || prev.image1Url,
      image2Url: tmpl.sampleImg2 || prev.image2Url,
      image3Url: tmpl.sampleImg3 || prev.image3Url,
    }));
  };

  // Canvas Drawing Logic (1920x1080 resolution)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let isCancelled = false;

    const render = async () => {
      const W = 1920;
      const H = 1080;
      canvas.width = W;
      canvas.height = H;

      // 1. Fill base dark background
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, W, H);

      // Load images helper
      const loadImg = (url: string): Promise<HTMLImageElement | null> => {
        return new Promise((resolve) => {
          if (!url) return resolve(null);
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => resolve(img);
          img.onerror = () => resolve(null);
          img.src = url;
        });
      };

      const [img1, img2, img3, logoImg] = await Promise.all([
        loadImg(config.image1Url),
        config.layout !== 'single_full' ? loadImg(config.image2Url) : Promise.resolve(null),
        config.layout === 'split_triple' ? loadImg(config.image3Url) : Promise.resolve(null),
        Promise.resolve(null),
      ]);

      if (isCancelled) return;

      // Draw helper for cropped frame
      const drawCroppedImage = (
        img: HTMLImageElement | null,
        targetX: number,
        targetY: number,
        targetW: number,
        targetH: number,
        scale: number,
        posX: number,
        posY: number
      ) => {
        ctx.save();
        ctx.beginPath();
        ctx.rect(targetX, targetY, targetW, targetH);
        ctx.clip();

        if (img) {
          const imgAspect = img.naturalWidth / img.naturalHeight;
          const targetAspect = targetW / targetH;
          let drawW = targetW;
          let drawH = targetH;

          if (imgAspect > targetAspect) {
            drawH = targetH * scale;
            drawW = drawH * imgAspect;
          } else {
            drawW = targetW * scale;
            drawH = drawW / imgAspect;
          }

          const offsetX = targetX + (targetW - drawW) / 2 + (posX / 100) * targetW;
          const offsetY = targetY + (targetH - drawH) / 2 + (posY / 100) * targetH;

          ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
        } else {
          // Placeholder
          ctx.fillStyle = '#1E293B';
          ctx.fillRect(targetX, targetY, targetW, targetH);
          ctx.fillStyle = '#64748B';
          ctx.font = '32px Hind Siliguri, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('ছবি নির্বাচন করুন', targetX + targetW / 2, targetY + targetH / 2);
        }

        ctx.restore();
      };

      // 2. Render Frames based on layout
      const lowerHeight = config.lowerThirdHeight * 2.2; // Scale for 1080p
      const videoAreaH = H - lowerHeight + 25; // Slight overlap for smooth blending

      if (config.layout === 'single_full') {
        // Single Full Screen 16:9
        drawCroppedImage(
          img1,
          0,
          0,
          W,
          videoAreaH,
          config.image1Scale,
          config.image1PosX,
          config.image1PosY
        );
      } else if (config.layout === 'split_dual') {
        // Split Screen (50:50) - Exact Jamuna/Somoy style from user's image!
        const halfW = W / 2;
        const dividerW = config.borderWidth * 2;

        // Frame 1 (Left)
        drawCroppedImage(
          img1,
          0,
          0,
          halfW,
          videoAreaH,
          config.image1Scale,
          config.image1PosX,
          config.image1PosY
        );

        // Frame 2 (Right)
        drawCroppedImage(
          img2,
          halfW,
          0,
          halfW,
          videoAreaH,
          config.image2Scale,
          config.image2PosX,
          config.image2PosY
        );

        // Vertical Dividing Line
        ctx.fillStyle = config.borderColor;
        ctx.fillRect(halfW - dividerW / 2, 0, dividerW, videoAreaH);
      } else if (config.layout === 'split_triple') {
        // Triple Frame (33:33:33)
        const thirdW = W / 3;
        const dividerW = config.borderWidth * 2;

        drawCroppedImage(img1, 0, 0, thirdW, videoAreaH, config.image1Scale, config.image1PosX, config.image1PosY);
        drawCroppedImage(img2, thirdW, 0, thirdW, videoAreaH, config.image2Scale, config.image2PosX, config.image2PosY);
        drawCroppedImage(img3, thirdW * 2, 0, thirdW, videoAreaH, config.image3Scale, config.image3PosX, config.image3PosY);

        // 2 Dividers
        ctx.fillStyle = config.borderColor;
        ctx.fillRect(thirdW - dividerW / 2, 0, dividerW, videoAreaH);
        ctx.fillRect(thirdW * 2 - dividerW / 2, 0, dividerW, videoAreaH);
      } else if (config.layout === 'pip_corner') {
        // Main + PiP Corner
        drawCroppedImage(img1, 0, 0, W, videoAreaH, config.image1Scale, config.image1PosX, config.image1PosY);

        const pipW = 540;
        const pipH = 360;
        const pipX = W - pipW - 60;
        const pipY = 60;

        // PiP Border & Shadow
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.7)';
        ctx.shadowBlur = 20;
        ctx.fillStyle = config.borderColor;
        ctx.fillRect(pipX - 6, pipY - 6, pipW + 12, pipH + 12);
        ctx.restore();

        drawCroppedImage(img2, pipX, pipY, pipW, pipH, config.image2Scale, config.image2PosX, config.image2PosY);
      }

      // 3. Lower Third Banner (হুবহু ছবির মতো ডীপ বার্গান্ডি/রেড গ্রেডিয়েন্ট স্ট্রিপ)
      const lowerY = H - lowerHeight;

      // Theme Gradient definitions
      const gradient = ctx.createLinearGradient(0, lowerY, W, H);
      if (config.theme === 'jamuna_burgundy') {
        // Exact burgundy-red style as Jamuna/Somoy in screenshot
        gradient.addColorStop(0, '#061633'); // Subtle navy blue tone on left
        gradient.addColorStop(0.25, '#7B0000'); // Deep burgundy
        gradient.addColorStop(0.65, '#990000'); // Rich crimson
        gradient.addColorStop(1, '#550000'); // Dark maroon
      } else if (config.theme === 'somoy_navy') {
        gradient.addColorStop(0, '#020617');
        gradient.addColorStop(0.4, '#0F172A');
        gradient.addColorStop(1, '#1E3A8A');
      } else if (config.theme === 'ekattor_red') {
        gradient.addColorStop(0, '#B91C1C');
        gradient.addColorStop(0.5, '#E31E24');
        gradient.addColorStop(1, '#7F1D1D');
      } else if (config.theme === 'breaking_flash') {
        gradient.addColorStop(0, '#B45309');
        gradient.addColorStop(0.4, '#DC2626');
        gradient.addColorStop(1, '#7F1D1D');
      } else if (config.theme === 'ch71_gold') {
        gradient.addColorStop(0, '#1C1917');
        gradient.addColorStop(0.5, '#78350F');
        gradient.addColorStop(1, '#D97706');
      } else {
        // dark_cinematic
        gradient.addColorStop(0, '#090D16');
        gradient.addColorStop(0.5, '#131B2E');
        gradient.addColorStop(1, '#05070B');
      }

      // Draw Lower Third Rect
      ctx.fillStyle = gradient;
      ctx.fillRect(0, lowerY, W, lowerHeight);

      // Top Highlight Line on Lower Third
      ctx.fillStyle = config.borderColor;
      ctx.fillRect(0, lowerY - 3, W, 4);

      // 4. Logo Watermark Badge (সত্যবার্তা২৪)
      if (config.showLogoWatermark) {
        const badgeH = 58;
        const logoX = 50;
        const logoY = lowerY - badgeH - 24;

        ctx.font = 'bold 24px Hind Siliguri, sans-serif';
        const brandTextW = ctx.measureText('সত্যবার্তা').width;
        const badge24W = 42;
        const pulseSpace = config.showLivePulse ? 34 : 16;
        const badgeW = Math.max(210, Math.round(14 + brandTextW + 10 + badge24W + pulseSpace));

        // Badge pill background
        ctx.fillStyle = 'rgba(11, 44, 107, 0.88)';
        ctx.beginPath();
        ctx.roundRect(logoX, logoY, badgeW, badgeH, 6);
        ctx.fill();

        // Border around logo badge
        ctx.strokeStyle = '#E31E24';
        ctx.lineWidth = 2;
        ctx.stroke();

        if (logoImg) {
          const lAspect = logoImg.naturalWidth / logoImg.naturalHeight;
          const lW = (badgeH - 14) * lAspect;
          ctx.drawImage(logoImg, logoX + 10, logoY + 7, Math.min(lW, 120), badgeH - 14);
        } else {
          // Vector + crisp typography watermark
          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 24px Hind Siliguri, sans-serif';
          ctx.textAlign = 'left';
          ctx.fillText('সত্যবার্তা', logoX + 14, logoY + 38);

          const numX = logoX + 14 + brandTextW + 10;
          ctx.fillStyle = '#E31E24';
          ctx.beginPath();
          ctx.roundRect(numX, logoY + 12, badge24W, 34, 4);
          ctx.fill();

          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 22px Hind Siliguri, sans-serif';
          ctx.fillText('২৪', numX + 8, logoY + 37);
        }

        // Live indicator pulse dot next to logo
        if (config.showLivePulse) {
          ctx.fillStyle = '#22C55E';
          ctx.beginPath();
          ctx.arc(logoX + badgeW - 18, logoY + badgeH / 2, 7, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 5. Headline Text Rendering
      const textX = W / 2;
      const textY = lowerY + lowerHeight / 2 + 14;

      // Kicker / Topic Top Small Tag
      if (config.kickerText) {
        ctx.font = `600 24px ${config.fontFamily}, sans-serif`;
        ctx.fillStyle = '#FBBF24'; // Golden amber kicker
        ctx.textAlign = 'center';
        ctx.fillText(config.kickerText, textX, lowerY + 44);
      }

      // Main Headline (White, bold, high-impact)
      const fontSize = config.headlineFontSize * 1.5; // Scale to 1080p
      ctx.font = `bold ${fontSize}px ${config.fontFamily}, sans-serif`;
      ctx.textAlign = 'center';

      // Drop shadow for crisp readability
      ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 4;

      ctx.fillStyle = config.textColor || '#FFFFFF';
      const headlineDrawY = config.kickerText ? lowerY + lowerHeight / 2 + 32 : textY;
      ctx.fillText(config.headline, textX, headlineDrawY);

      // Reset shadow
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;

      // 6. Duration / Badge on Bottom-Right (যেমন ছবিতে 2:57 থাকে)
      if (config.showDurationBadge && config.duration) {
        const durBadgeW = 120;
        const durBadgeH = 46;
        const durX = W - durBadgeW - 50;
        const durY = H - durBadgeH - 35;

        // Pill container
        ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
        ctx.beginPath();
        ctx.roundRect(durX, durY, durBadgeW, durBadgeH, 8);
        ctx.fill();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 22px Courier New, monospace, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(config.duration, durX + durBadgeW / 2, durY + 31);
      }

      // 7. Flash Tag on Top-Left (if badgeText is set)
      if (config.badgeText) {
        const tagX = 50;
        const tagY = 40;
        const tagH = 48;
        const tagText = config.badgeText;
        ctx.font = `bold 22px ${config.fontFamily}, sans-serif`;
        const textMetrics = ctx.measureText(tagText);
        const tagW = textMetrics.width + 36;

        ctx.fillStyle = '#E31E24';
        ctx.beginPath();
        ctx.roundRect(tagX, tagY, tagW, tagH, 6);
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.fillText(tagText, tagX + tagW / 2, tagY + 33);
      }
    };

    render();

    return () => {
      isCancelled = true;
    };
  }, [config]);

  // Handle local image file upload from mobile or desktop
  const handleUploadImage = (e: React.ChangeEvent<HTMLInputElement>, frameIndex: 1 | 2 | 3) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      if (frameIndex === 1) {
        setConfig((prev) => ({ ...prev, image1Url: dataUrl }));
      } else if (frameIndex === 2) {
        setConfig((prev) => ({ ...prev, image2Url: dataUrl }));
      } else {
        setConfig((prev) => ({ ...prev, image3Url: dataUrl }));
      }
    };
    reader.readAsDataURL(file);
  };

  // Download high-resolution PNG (1920x1080 Full HD 16:9)
  const handleDownloadImage = (format: 'png' | 'jpeg') => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    setIsExporting(true);
    setTimeout(() => {
      try {
        const mime = format === 'jpeg' ? 'image/jpeg' : 'image/png';
        const quality = format === 'jpeg' ? 0.95 : undefined;
        const dataUrl = canvas.toDataURL(mime, quality);

        const a = document.createElement('a');
        a.href = dataUrl;
        const cleanName = config.headline.slice(0, 30).replace(/[^a-zA-Z0-9\u0980-\u09FF]/g, '_');
        a.download = `SHOTTOBARTA24_VideoThumb_${cleanName}.${format === 'jpeg' ? 'jpg' : 'png'}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);

        setExportSuccessMsg('আল্ট্রা এইচডি ভিডিও থাম্বনেইল সফলভাবে ডাউনলোড হয়েছে!');
        setTimeout(() => setExportSuccessMsg(null), 4000);
      } catch (err) {
        alert('ছবি এক্সপোর্ট করতে সমস্যা হয়েছে।');
      } finally {
        setIsExporting(false);
      }
    }, 150);
  };

  // Publish as Video News directly onto portal
  const handlePublishAsVideoNews = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    try {
      const thumbDataUrl = canvas.toDataURL('image/jpeg', 0.9);
      const newArticle: NewsArticle = {
        id: `video-news-${Date.now()}`,
        title: config.headline,
        slug: `video-${Date.now()}`,
        shortDescription: config.kickerText
          ? `${config.kickerText}: ${config.headline}`
          : `সত্যবার্তা২৪ ভিডিও সংবাদ: ${config.headline}`,
        content: `
          <p><strong>সত্যবার্তা২৪ অনলাইন ডেস্ক:</strong> ${config.headline}</p>
          <p>সংসদ অধিবেশন ও জাতীয় রাজনীতির সর্বশেষ বিশেষ ভিডিও প্রতিবেদন। বিস্তারিত আলোচনা ও গুরুত্বপূর্ণ মুহূর্তগুলো তুলে ধরা হয়েছে এই বিশেষ ভিডিও প্রতিবেদনে।</p>
        `,
        featuredImage: thumbDataUrl,
        imageCaption: config.headline,
        categoryId: categories[0]?.id || '1',
        reporterId: currentUser.id,
        reporterName: currentUser.name || 'অনলাইন ডেস্ক',
        tags: ['ভিডিও', 'টকশো', 'সংসদ', 'ব্রেকিং'],
        publishDate: new Date().toISOString(),
        updatedDate: new Date().toISOString(),
        isFeatured: false,
        isBreaking: false,
        isPopular: true,
        status: 'published',
        viewsCount: 1,
      };

      StorageService.saveNews(newArticle, currentUser);
      setExportSuccessMsg('ওয়েবসাইটে "ভিডিও নিউজ" হিসেবে সফলভাবে প্রকাশ করা হয়েছে!');
      setTimeout(() => setExportSuccessMsg(null), 4000);
    } catch (err) {
      alert('ভিডিও নিউজ প্রকাশ করতে সমস্যা হয়েছে।');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-lg border border-neutral-200 shadow-2xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[#E31E24]">
            <Video className="w-5 h-5" />
            <h1 className="font-serif-bn text-2xl md:text-3xl font-black text-neutral-900">
              টিভি ভিডিও নিউজ থাম্বনেইল স্টুডিও
            </h1>
            <span className="text-[10px] uppercase font-bold bg-red-100 text-red-700 px-2 py-0.5 rounded">
              TV Style 16:9
            </span>
          </div>
          <p className="text-xs text-neutral-500 mt-1">
            যমুনা টিভি ও সময় টিভির মতো দ্বৈত স্প্লিট স্ক্রিন, বার্গান্ডি লোয়ার-থার্ড ও ব্রেকিং নিউজ থাম্বনেইল তৈরি করুন।
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => handleDownloadImage('png')}
            disabled={isExporting}
            className="flex items-center gap-1.5 bg-[#E31E24] hover:bg-[#c9171c] text-white text-xs font-bold px-4 py-2.5 rounded-lg shadow-sm transition-all cursor-pointer disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>{isExporting ? 'তৈরি হচ্ছে...' : 'HD থাম্বনেইল ডাউনলোড'}</span>
          </button>
          <button
            onClick={handlePublishAsVideoNews}
            className="flex items-center gap-1.5 bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-semibold px-4 py-2.5 rounded-lg shadow-sm transition-all cursor-pointer"
          >
            <PlusCircle className="w-4 h-4 text-emerald-400" />
            <span>ভিডিও নিউজ হিসেবে প্রকাশ</span>
          </button>
        </div>
      </div>

      {/* Success Notification */}
      {exportSuccessMsg && (
        <div className="bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs px-4 py-3 rounded-lg flex items-center justify-between animate-fadeIn">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-semibold">{exportSuccessMsg}</span>
          </div>
          <button onClick={() => setExportSuccessMsg(null)} className="text-emerald-700 hover:text-emerald-950">
            ✕
          </button>
        </div>
      )}

      {/* 5 Ready Preset Templates Row */}
      <div className="bg-white p-5 rounded-lg border border-neutral-200 shadow-2xs space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-serif-bn font-bold text-base text-neutral-900 flex items-center gap-1.5">
            <LayoutTemplate className="w-4 h-4 text-[#E31E24]" />
            <span>টিভি নিউজ টেমপ্লেট গ্যালারি (৫টি প্রস্তুত স্টাইল)</span>
          </h3>
          <span className="text-[11px] text-neutral-400">যে কোনো টেমপ্লেটে ক্লিক করে তাৎক্ষণিক লোড করুন</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {VIDEO_TEMPLATES.map((tmpl) => {
            const isSelected = selectedTemplateId === tmpl.id;
            return (
              <div
                key={tmpl.id}
                onClick={() => handleApplyTemplate(tmpl)}
                className={`p-3 rounded-xl border-2 transition-all cursor-pointer text-left relative flex flex-col justify-between ${
                  isSelected
                    ? 'border-[#E31E24] bg-red-50/40 shadow-xs'
                    : 'border-neutral-200 hover:border-neutral-300 bg-white'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-neutral-900 text-white">
                      {tmpl.badge}
                    </span>
                    {isSelected && <Check className="w-4 h-4 text-[#E31E24]" />}
                  </div>
                  <h4 className="font-serif-bn font-bold text-xs text-neutral-900 line-clamp-1">{tmpl.name}</h4>
                  <p className="text-[10px] text-neutral-500 mt-0.5 line-clamp-2 leading-relaxed">
                    {tmpl.subtitle}
                  </p>
                </div>
                <div className="mt-2 pt-2 border-t border-neutral-100 flex items-center justify-between text-[10px] text-neutral-400 font-mono">
                  <span>১৬:৯</span>
                  <span className="capitalize">{tmpl.layout.replace('_', ' ')}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Studio Grid: Left Canvas Preview, Right Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: 16:9 Canvas Preview Card */}
        <div className="lg:col-span-7 bg-white p-5 rounded-lg border border-neutral-200 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-[#E31E24]" />
              <h3 className="font-serif-bn font-bold text-base text-neutral-900">
                লাইভ ১৬:৯ প্রিভিউ (আল্ট্রা এইচডি ১৯২০×১০৮০)
              </h3>
            </div>
            <span className="text-xs text-neutral-400 font-mono">16:9 TV Standard</span>
          </div>

          {/* Canvas Wrapper */}
          <div className="w-full aspect-16/9 bg-neutral-950 rounded-xl overflow-hidden shadow-md border border-neutral-800 relative">
            <canvas ref={canvasRef} className="w-full h-full object-contain block" />
          </div>

          {/* Quick Preview Tips */}
          <div className="bg-neutral-50 border border-neutral-200 p-3 rounded-lg text-xs text-neutral-600 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="font-bold text-neutral-800">💡 টিপস:</span>
              <span>ডানপাশের কন্ট্রোল থেকে উভয় ছবির জুম, পজিশন ও হেডলাইন পরিবর্তন করতে পারেন।</span>
            </div>
            <button
              onClick={() => {
                setConfig((prev) => ({
                  ...prev,
                  image1Scale: 1,
                  image1PosX: 0,
                  image1PosY: 0,
                  image2Scale: 1,
                  image2PosX: 0,
                  image2PosY: 0,
                }));
              }}
              className="text-[11px] text-[#E31E24] hover:underline font-semibold flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              <span>পজিশন রিসেট</span>
            </button>
          </div>
        </div>

        {/* Right: Controls & Editors */}
        <div className="lg:col-span-5 space-y-5">
          {/* Frame Image Selectors */}
          <div className="bg-white p-5 rounded-lg border border-neutral-200 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-100 pb-2">
              <h3 className="font-serif-bn font-bold text-sm text-neutral-900 flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4 text-[#E31E24]" />
                <span>ফ্রেমের ছবি যুক্ত ও অ্যাডজাস্টমেন্ট</span>
              </h3>
              {/* Tab Selector */}
              <div className="flex items-center gap-1 bg-neutral-100 p-0.5 rounded text-xs">
                <button
                  onClick={() => setActiveFrameTab('frame1')}
                  className={`px-2 py-1 rounded font-semibold cursor-pointer ${
                    activeFrameTab === 'frame1' ? 'bg-white text-neutral-900 shadow-2xs' : 'text-neutral-500'
                  }`}
                >
                  বাম ফ্রেম
                </button>
                {config.layout !== 'single_full' && (
                  <button
                    onClick={() => setActiveFrameTab('frame2')}
                    className={`px-2 py-1 rounded font-semibold cursor-pointer ${
                      activeFrameTab === 'frame2' ? 'bg-white text-neutral-900 shadow-2xs' : 'text-neutral-500'
                    }`}
                  >
                    ডান ফ্রেম
                  </button>
                )}
                {config.layout === 'split_triple' && (
                  <button
                    onClick={() => setActiveFrameTab('frame3')}
                    className={`px-2 py-1 rounded font-semibold cursor-pointer ${
                      activeFrameTab === 'frame3' ? 'bg-white text-neutral-900 shadow-2xs' : 'text-neutral-500'
                    }`}
                  >
                    মাঝের ফ্রেম
                  </button>
                )}
              </div>
            </div>

            {/* Active Frame Controls */}
            {activeFrameTab === 'frame1' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-neutral-800">ফ্রেম ১ (বামপাশের ছবি)</span>
                  <label className="inline-flex items-center gap-1 text-xs text-[#E31E24] font-semibold cursor-pointer hover:underline">
                    <Upload className="w-3.5 h-3.5" />
                    <span>গ্যালারি থেকে আপলোড</span>
                    <input
                      ref={fileInputRef1}
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleUploadImage(e, 1)}
                      className="hidden"
                    />
                  </label>
                </div>

                <div>
                  <label className="text-[11px] text-neutral-500 block mb-1">ছবির লিংক (Image URL)</label>
                  <input
                    type="text"
                    value={config.image1Url}
                    onChange={(e) => setConfig((prev) => ({ ...prev, image1Url: e.target.value }))}
                    className="w-full text-xs p-2 border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-none"
                    placeholder="https://..."
                  />
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <label className="text-[10px] text-neutral-500 block">জুম ({config.image1Scale.toFixed(1)}x)</label>
                    <input
                      type="range"
                      min="0.8"
                      max="2.5"
                      step="0.05"
                      value={config.image1Scale}
                      onChange={(e) => setConfig((prev) => ({ ...prev, image1Scale: parseFloat(e.target.value) }))}
                      className="w-full accent-[#E31E24]"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-neutral-500 block">পজিশন X ({config.image1PosX}%)</label>
                    <input
                      type="range"
                      min="-50"
                      max="50"
                      value={config.image1PosX}
                      onChange={(e) => setConfig((prev) => ({ ...prev, image1PosX: parseInt(e.target.value) }))}
                      className="w-full accent-[#E31E24]"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-neutral-500 block">পজিশন Y ({config.image1PosY}%)</label>
                    <input
                      type="range"
                      min="-50"
                      max="50"
                      value={config.image1PosY}
                      onChange={(e) => setConfig((prev) => ({ ...prev, image1PosY: parseInt(e.target.value) }))}
                      className="w-full accent-[#E31E24]"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeFrameTab === 'frame2' && config.layout !== 'single_full' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-neutral-800">ফ্রেম ২ (ডানপাশের ছবি)</span>
                  <label className="inline-flex items-center gap-1 text-xs text-[#E31E24] font-semibold cursor-pointer hover:underline">
                    <Upload className="w-3.5 h-3.5" />
                    <span>গ্যালারি থেকে আপলোড</span>
                    <input
                      ref={fileInputRef2}
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleUploadImage(e, 2)}
                      className="hidden"
                    />
                  </label>
                </div>

                <div>
                  <label className="text-[11px] text-neutral-500 block mb-1">ছবির লিংক (Image URL)</label>
                  <input
                    type="text"
                    value={config.image2Url}
                    onChange={(e) => setConfig((prev) => ({ ...prev, image2Url: e.target.value }))}
                    className="w-full text-xs p-2 border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-none"
                    placeholder="https://..."
                  />
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <label className="text-[10px] text-neutral-500 block">জুম ({config.image2Scale.toFixed(1)}x)</label>
                    <input
                      type="range"
                      min="0.8"
                      max="2.5"
                      step="0.05"
                      value={config.image2Scale}
                      onChange={(e) => setConfig((prev) => ({ ...prev, image2Scale: parseFloat(e.target.value) }))}
                      className="w-full accent-[#E31E24]"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-neutral-500 block">পজিশন X ({config.image2PosX}%)</label>
                    <input
                      type="range"
                      min="-50"
                      max="50"
                      value={config.image2PosX}
                      onChange={(e) => setConfig((prev) => ({ ...prev, image2PosX: parseInt(e.target.value) }))}
                      className="w-full accent-[#E31E24]"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-neutral-500 block">পজিশন Y ({config.image2PosY}%)</label>
                    <input
                      type="range"
                      min="-50"
                      max="50"
                      value={config.image2PosY}
                      onChange={(e) => setConfig((prev) => ({ ...prev, image2PosY: parseInt(e.target.value) }))}
                      className="w-full accent-[#E31E24]"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeFrameTab === 'frame3' && config.layout === 'split_triple' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-neutral-800">ফ্রেম ৩ (মাঝের ছবি)</span>
                  <label className="inline-flex items-center gap-1 text-xs text-[#E31E24] font-semibold cursor-pointer hover:underline">
                    <Upload className="w-3.5 h-3.5" />
                    <span>গ্যালারি থেকে আপলোড</span>
                    <input
                      ref={fileInputRef3}
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleUploadImage(e, 3)}
                      className="hidden"
                    />
                  </label>
                </div>

                <div>
                  <label className="text-[11px] text-neutral-500 block mb-1">ছবির লিংক (Image URL)</label>
                  <input
                    type="text"
                    value={config.image3Url}
                    onChange={(e) => setConfig((prev) => ({ ...prev, image3Url: e.target.value }))}
                    className="w-full text-xs p-2 border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-none"
                    placeholder="https://..."
                  />
                </div>
              </div>
            )}
          </div>

          {/* Headline & Typography Settings */}
          <div className="bg-white p-5 rounded-lg border border-neutral-200 shadow-2xs space-y-4">
            <h3 className="font-serif-bn font-bold text-sm text-neutral-900 flex items-center gap-1.5 border-b border-neutral-100 pb-2">
              <Type className="w-4 h-4 text-[#E31E24]" />
              <span>শিরোনাম ও বাংলা ফন্ট সেটিংস</span>
            </h3>

            {/* Headline Input */}
            <div>
              <label className="text-xs font-bold text-neutral-800 block mb-1">মূল ভিডিও শিরোনাম (Headline)</label>
              <textarea
                rows={2}
                value={config.headline}
                onChange={(e) => setConfig((prev) => ({ ...prev, headline: e.target.value }))}
                className="w-full text-xs p-2.5 border border-neutral-300 rounded-lg focus:border-[#E31E24] focus:outline-none font-serif-bn font-bold text-neutral-900"
                placeholder="যেমন: সংসদে হাসনাতের লম্বা প্রশ্ন"
              />
            </div>

            {/* Sub-headline / Kicker */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] text-neutral-600 block mb-1">কিকার / ক্যাটাগরি ট্যাগ</label>
                <input
                  type="text"
                  value={config.kickerText || ''}
                  onChange={(e) => setConfig((prev) => ({ ...prev, kickerText: e.target.value }))}
                  className="w-full text-xs p-2 border border-neutral-300 rounded focus:border-[#E31E24] focus:outline-none"
                  placeholder="যেমন: সংসদ অধিবেশন"
                />
              </div>

              <div>
                <label className="text-[11px] text-neutral-600 block mb-1">টাইমস্ট্যাম্প ব্যাজ</label>
                <input
                  type="text"
                  value={config.duration}
                  onChange={(e) => setConfig((prev) => ({ ...prev, duration: e.target.value }))}
                  className="w-full text-xs p-2 border border-neutral-300 rounded font-mono focus:border-[#E31E24] focus:outline-none"
                  placeholder="যেমন: ০২:৫৭"
                />
              </div>
            </div>

            {/* Font Family & Size */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="text-[11px] text-neutral-600 block mb-1">বাংলা ফন্ট</label>
                <select
                  value={config.fontFamily}
                  onChange={(e) => setConfig((prev) => ({ ...prev, fontFamily: e.target.value as BengaliFontFamily }))}
                  className="w-full text-xs p-2 border border-neutral-300 rounded bg-white focus:border-[#E31E24] focus:outline-none"
                >
                  <option value="Hind Siliguri">হিন্দ শিলিগুড়ি (Hind Siliguri)</option>
                  <option value="SolaimanLipi">সোলায়মান লিপি (SolaimanLipi)</option>
                  <option value="Anek Bangla">অনেক বাংলা (Anek Bangla)</option>
                  <option value="Noto Serif Bengali">নোটো সেরিফ (Noto Serif)</option>
                  <option value="Kalpurush">কালপুরুষ (Kalpurush)</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] text-neutral-600 block mb-1">ফন্ট সাইজ ({config.headlineFontSize}px)</label>
                <input
                  type="range"
                  min="28"
                  max="64"
                  value={config.headlineFontSize}
                  onChange={(e) => setConfig((prev) => ({ ...prev, headlineFontSize: parseInt(e.target.value) }))}
                  className="w-full accent-[#E31E24] mt-2"
                />
              </div>
            </div>
          </div>

          {/* Lower Third & Styling Options */}
          <div className="bg-white p-5 rounded-lg border border-neutral-200 shadow-2xs space-y-4">
            <h3 className="font-serif-bn font-bold text-sm text-neutral-900 flex items-center gap-1.5 border-b border-neutral-100 pb-2">
              <Palette className="w-4 h-4 text-[#E31E24]" />
              <span>লোয়ার-থার্ড কালার ও স্টাইল</span>
            </h3>

            {/* Theme Picker */}
            <div>
              <label className="text-[11px] text-neutral-600 block mb-1.5">লোয়ার-থার্ড থিম কালার</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'jamuna_burgundy', label: 'যমুনা বার্গান্ডি', bg: 'bg-[#7B0000]' },
                  { id: 'somoy_navy', label: 'সময় নেভি ব্লু', bg: 'bg-[#0F172A]' },
                  { id: 'ekattor_red', label: 'একাত্তর রেড', bg: 'bg-[#B91C1C]' },
                  { id: 'breaking_flash', label: 'ব্রেকিং ফ্লাশ', bg: 'bg-[#DC2626]' },
                  { id: 'ch71_gold', label: 'গোল্ডেন প্রাইম', bg: 'bg-[#78350F]' },
                  { id: 'dark_cinematic', label: 'ডার্ক সিনেমাটিক', bg: 'bg-[#18181B]' },
                ].map((th) => (
                  <button
                    key={th.id}
                    onClick={() => setConfig((prev) => ({ ...prev, theme: th.id as VideoThumbnailTheme }))}
                    className={`p-2 rounded border text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                      config.theme === th.id
                        ? 'border-[#E31E24] bg-red-50 text-red-900'
                        : 'border-neutral-200 text-neutral-700 bg-white'
                    }`}
                  >
                    <span className={`w-3.5 h-3.5 rounded-full ${th.bg} shrink-0`} />
                    <span className="text-[11px] truncate">{th.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Dividing Line Color */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="text-[11px] text-neutral-600 block mb-1">ফ্রেম ডিভাইডার বর্ডার</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={config.borderColor}
                    onChange={(e) => setConfig((prev) => ({ ...prev, borderColor: e.target.value }))}
                    className="w-8 h-8 rounded border border-neutral-300 p-0.5 cursor-pointer"
                  />
                  <span className="font-mono text-neutral-600">{config.borderColor}</span>
                </div>
              </div>

              <div>
                <label className="text-[11px] text-neutral-600 block mb-1">বর্ডার লাইন পুরুত্ব ({config.borderWidth}px)</label>
                <input
                  type="range"
                  min="1"
                  max="6"
                  value={config.borderWidth}
                  onChange={(e) => setConfig((prev) => ({ ...prev, borderWidth: parseInt(e.target.value) }))}
                  className="w-full accent-[#E31E24] mt-2"
                />
              </div>
            </div>

            {/* Checkboxes */}
            <div className="pt-2 border-t border-neutral-100 space-y-2 text-xs">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.showLogoWatermark}
                  onChange={(e) => setConfig((prev) => ({ ...prev, showLogoWatermark: e.target.checked }))}
                  className="rounded text-[#E31E24] focus:ring-[#E31E24]"
                />
                <span className="font-semibold text-neutral-800">সত্যবার্তা২৪ চ্যানেলের ওয়াটারমার্ক লোগো দেখান</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.showDurationBadge}
                  onChange={(e) => setConfig((prev) => ({ ...prev, showDurationBadge: e.target.checked }))}
                  className="rounded text-[#E31E24] focus:ring-[#E31E24]"
                />
                <span className="font-semibold text-neutral-800">টাইমস্ট্যাম্প ব্যাজ দেখান (যেমন: ০২:৫৭)</span>
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
