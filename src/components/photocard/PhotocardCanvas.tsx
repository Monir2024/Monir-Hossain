import React, { forwardRef, useImperativeHandle, useRef, useState, useEffect } from 'react';
import {
  PhotocardDesignConfig,
  PhotocardSize,
  PhotocardTemplate,
} from '../../types/news';
import { fixBrokenBengaliText } from '../../utils/bengaliConverter';
import { generateVerificationUrl, generateQrDataUrl } from '../../utils/qrCodeHelper';

export interface PhotocardCanvasRef {
  exportImage: (format?: 'png' | 'jpeg', quality?: number, resolutionScale?: number) => Promise<string>;
  downloadImage: (filename?: string, format?: 'png' | 'jpeg', resolutionScale?: number) => Promise<void>;
  getElement: () => HTMLDivElement | null;
}

interface PhotocardCanvasProps {
  config: PhotocardDesignConfig;
  className?: string;
  previewScale?: number; // e.g. 0.4 for thumbnail, 0.6 for editor preview
}

// Helper: Draw Rounded Rectangle on Canvas
const roundRect = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
};

export const PhotocardCanvas = forwardRef<PhotocardCanvasRef, PhotocardCanvasProps>(
  ({ config, className = '', previewScale = 1 }, ref) => {
    const containerRef = useRef<HTMLDivElement>(null);

    // Dimension map in pixels
    const dimensions: Record<PhotocardSize, { width: number; height: number; aspect: string }> = {
      landscape: { width: 1200, height: 630, aspect: '1200/630' },
      square: { width: 1080, height: 1080, aspect: '1/1' },
      portrait: { width: 1080, height: 1350, aspect: '1080/1350' },
    };

    const targetSize = dimensions[config.size] || dimensions.square;

    // High-resolution image export using Canvas rendering
    const loadQrImage = async (cfg: PhotocardDesignConfig): Promise<HTMLImageElement | null> => {
      if (cfg.showQrVerification === false) return null;
      try {
        const url = generateVerificationUrl({
          headline: cfg.headline,
          speakerName: cfg.speakerName,
          sourceUrl: cfg.qrVerificationUrl,
        });
        const qrData = await generateQrDataUrl(url, 220);
        return new Promise((res) => {
          const img = new Image();
          img.onload = () => res(img);
          img.onerror = () => res(null);
          img.src = qrData;
        });
      } catch (err) {
        console.error('Error generating QR image:', err);
        return null;
      }
    };

    useImperativeHandle(ref, () => ({
      getElement: () => containerRef.current,

      exportImage: async (
        format: 'png' | 'jpeg' = 'png',
        quality: number = 0.95,
        resolutionScale?: number
      ): Promise<string> => {
        const qrImg = await loadQrImage(config);
        return new Promise((resolve, reject) => {
          try {
            const resScale = resolutionScale || config.exportScale || 1;
            const canvas = document.createElement('canvas');
            canvas.width = Math.round(targetSize.width * resScale);
            canvas.height = Math.round(targetSize.height * resScale);
            const ctx = canvas.getContext('2d');
            if (!ctx) throw new Error('Could not get canvas context');

            if (resScale !== 1) {
              ctx.scale(resScale, resScale);
            }

            const isQuote = config.mode === 'quote';
            const imageUrlToLoad = isQuote
              ? (config.speakerPhotoUrl || config.imageUrl)
              : config.imageUrl;

            if (isQuote) {
              const speakerImg = new Image();
              if (imageUrlToLoad.startsWith('http://') || imageUrlToLoad.startsWith('https://')) {
                speakerImg.crossOrigin = 'anonymous';
              }
              speakerImg.onload = () => {
                drawQuoteCard(ctx, canvas, speakerImg, qrImg, format, quality, resolve);
              };
              speakerImg.onerror = () => {
                drawQuoteCard(ctx, canvas, null, qrImg, format, quality, resolve);
              };
              speakerImg.src = imageUrlToLoad;
              return;
            }

            // 1. Draw Background for normal / fact_check modes
            const bgImg = new Image();
            if (config.imageUrl.startsWith('http://') || config.imageUrl.startsWith('https://')) {
              bgImg.crossOrigin = 'anonymous';
            }
            bgImg.onload = () => {
              // Draw image with scale and offset
              const scale = config.imageScale || 1;
              const imgW = targetSize.width * scale;
              const imgH = (targetSize.width / (bgImg.width / bgImg.height)) * scale;
              
              const posX = ((targetSize.width - imgW) / 2) + ((config.imagePositionX || 0) * (targetSize.width / 200));
              const posY = ((targetSize.height - imgH) / 2) + ((config.imagePositionY || 0) * (targetSize.height / 200));

              ctx.drawImage(bgImg, posX, posY, imgW, imgH);

              // Draw Overlay Gradients
              drawOverlaysAndText(ctx, canvas, qrImg, format, quality, resolve);
            };

            bgImg.onerror = () => {
              // Fallback background color
              ctx.fillStyle = '#151515';
              ctx.fillRect(0, 0, targetSize.width, targetSize.height);
              drawOverlaysAndText(ctx, canvas, qrImg, format, quality, resolve);
            };

            bgImg.src = config.imageUrl;
          } catch (err) {
            reject(err);
          }
        });
      },

      downloadImage: async (
        filename?: string,
        format: 'png' | 'jpeg' = 'png',
        resolutionScale?: number
      ) => {
        const ext = format === 'jpeg' ? 'jpg' : 'png';
        const resScale = resolutionScale || config.exportScale || 1;
        const resLabel = resScale === 3 ? '-Broadcast-4K' : resScale === 2 ? '-UltraHD-4K' : '-HD';
        const defaultName = `shottobarta24-photocard${resLabel}-${Date.now()}.${ext}`;

        const dataUrl = await (ref as any).current?.exportImage(format, 0.95, resScale);
        if (!dataUrl) return;

        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = filename || defaultName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      },
    }));

    // Helper: Draw overlays, branding, and typography directly on Canvas for pixel-perfect export
    const drawOverlaysAndText = (
      ctx: CanvasRenderingContext2D,
      canvas: HTMLCanvasElement,
      qrImg: HTMLImageElement | null,
      format: 'png' | 'jpeg',
      quality: number,
      resolve: (url: string) => void
    ) => {
      const W = targetSize.width;
      const H = targetSize.height;
      const isFactCheck = config.mode === 'fact_check';
      const isSplit = config.template === 'modern_split';
      const isBreaking = config.template === 'breaking_banner';
      const isEkattor = config.template === 'ekattor_tv_bold';
      const isKalbela = config.template === 'kalbela_tv_portrait';
      const isJamuna = config.template === 'jamuna_tv_card';
      const isSomoy = config.template === 'somoy_tv_gradient';
      const isChannel24 = config.template === 'channel24_glass_card';

      const isSutonny = config.fontFamily === 'SutonnyMJ';
      const cleanHeadline = isSutonny ? config.headline : fixBrokenBengaliText(config.headline);
      const cleanDescription = config.description
        ? (isSutonny ? config.description : fixBrokenBengaliText(config.description))
        : '';

      // 1. Dark Gradient / Overlay
      if (isFactCheck) {
        // Rumor-Scanner style deep red atmospheric vignette
        const grad = ctx.createRadialGradient(W * 0.72, H * 0.42, 60, W / 2, H / 2, W * 0.75);
        grad.addColorStop(0, 'rgba(153, 27, 27, 0.75)');
        grad.addColorStop(0.45, 'rgba(88, 10, 15, 0.85)');
        grad.addColorStop(1, 'rgba(20, 2, 5, 0.96)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);
      } else if (isSplit) {
        // Bottom solid panel
        const splitH = H * 0.42;
        ctx.fillStyle = '#151515';
        ctx.fillRect(0, H - splitH, W, splitH);

        // Red divider bar
        ctx.fillStyle = '#E31E24';
        ctx.fillRect(0, H - splitH - 8, W, 8);
      } else if (isEkattor) {
        // ৭১ টিভি স্পেশাল: নিচের ৪২% গাঢ় লাল প্যানেল ও ওয়ার্ল্ডম্যাপ ব্যাকড্রপ
        const splitH = H * 0.42;
        const panelY = H - splitH;

        const redGrad = ctx.createLinearGradient(0, panelY, 0, H);
        redGrad.addColorStop(0, '#880006');
        redGrad.addColorStop(0.35, '#560004');
        redGrad.addColorStop(1, '#1A0002');
        ctx.fillStyle = redGrad;
        ctx.fillRect(0, panelY, W, splitH);

        // Subtle globe / news grid lines watermark
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
        ctx.lineWidth = 1.5;
        for (let r = 80; r <= 360; r += 45) {
          ctx.beginPath();
          ctx.arc(W / 2, panelY + splitH / 2, r, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(0, panelY + splitH / 2);
        ctx.lineTo(W, panelY + splitH / 2);
        ctx.stroke();
        ctx.restore();

        // Horizontal glowing golden-red dividing line
        const lineGrad = ctx.createLinearGradient(0, 0, W, 0);
        lineGrad.addColorStop(0, '#E31E24');
        lineGrad.addColorStop(0.5, '#FFD700');
        lineGrad.addColorStop(1, '#E31E24');
        ctx.fillStyle = lineGrad;
        ctx.fillRect(0, panelY - 4, W, 8);
      } else if (isKalbela) {
        // কালবেলা ও সময় পোর্ট্রেট: স্মুথ ডিপ বার্গান্ডি ফেদার গ্রেডিয়েন্ট
        const grad = ctx.createLinearGradient(0, H * 0.48, 0, H);
        grad.addColorStop(0, 'rgba(40, 0, 5, 0)');
        grad.addColorStop(0.35, 'rgba(65, 0, 8, 0.82)');
        grad.addColorStop(0.70, 'rgba(48, 0, 6, 0.96)');
        grad.addColorStop(1, 'rgba(22, 0, 3, 0.99)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, H * 0.48, W, H * 0.52);
      } else if (isJamuna) {
        // যমুনা টিভি কার্ড: ডার্ক রেড ব্যান্ড ও ডিপ ব্যাকগ্রাউন্ড
        const splitH = H * 0.38;
        const panelY = H - splitH;
        const grad = ctx.createLinearGradient(0, panelY, 0, H);
        grad.addColorStop(0, '#5A0005');
        grad.addColorStop(1, '#150002');
        ctx.fillStyle = grad;
        ctx.fillRect(0, panelY, W, splitH);

        ctx.fillStyle = '#E31E24';
        ctx.fillRect(0, panelY - 6, W, 6);
      } else if (isSomoy) {
        // সময় টিভি সিগনেচার ডায়াগনাল গ্রেডিয়েন্ট
        const grad = ctx.createLinearGradient(0, H * 0.45, W, H);
        grad.addColorStop(0, 'rgba(180, 0, 10, 0.15)');
        grad.addColorStop(0.40, 'rgba(120, 0, 8, 0.88)');
        grad.addColorStop(0.80, 'rgba(40, 0, 4, 0.97)');
        grad.addColorStop(1, 'rgba(10, 0, 2, 0.99)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);
      } else if (isChannel24) {
        // চ্যানেল ২৪ গ্লাস লোয়ার কার্ড
        const darkness = config.bgOverlayDarkness || 0.65;
        const grad = ctx.createLinearGradient(0, 0, 0, H);
        grad.addColorStop(0, `rgba(0, 0, 0, ${darkness * 0.3})`);
        grad.addColorStop(0.6, `rgba(0, 0, 0, ${darkness * 0.7})`);
        grad.addColorStop(1, `rgba(5, 10, 25, ${Math.min(darkness * 1.1, 0.98)})`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);
      } else {
        // Editorial Classic deep bottom gradient
        const darkness = config.bgOverlayDarkness || 0.65;
        const grad = ctx.createLinearGradient(0, 0, 0, H);
        grad.addColorStop(0, `rgba(0, 0, 0, ${darkness * 0.4})`);
        grad.addColorStop(0.45, `rgba(0, 0, 0, ${darkness * 0.65})`);
        grad.addColorStop(0.75, `rgba(0, 0, 0, ${darkness * 0.92})`);
        grad.addColorStop(1, `rgba(10, 10, 10, ${Math.min(darkness * 1.1, 0.98)})`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);
      }

      // Top Header Cinematic Vignette (skip on Ekattor to match clean top TV look)
      if (!isEkattor) {
        const topVignette = ctx.createLinearGradient(0, 0, 0, 240);
        topVignette.addColorStop(0, 'rgba(0, 0, 0, 0.82)');
        topVignette.addColorStop(0.55, 'rgba(0, 0, 0, 0.40)');
        topVignette.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = topVignette;
        ctx.fillRect(0, 0, W, 240);
      }

      // 2. Top Header & Branding (Custom TV badges for Ekattor and Kalbela)
      if (isEkattor) {
        // ৭১ টিভি স্পেশাল: সেন্ট্রাল চ্যানেল ব্যাজ (ডিভাইডার লাইনের ঠিক উপরে)
        const panelY = H * 0.58;
        const badgeW = 248;
        const badgeH = 74;
        const badgeX = (W - badgeW) / 2;
        const badgeY = panelY - badgeH / 2;

        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.75)';
        ctx.shadowBlur = 18;
        ctx.shadowOffsetY = 4;

        const bGrad = ctx.createLinearGradient(badgeX, badgeY, badgeX, badgeY + badgeH);
        bGrad.addColorStop(0, '#E31E24');
        bGrad.addColorStop(1, '#990000');
        ctx.fillStyle = bGrad;
        roundRect(ctx, badgeX, badgeY, badgeW, badgeH, 10);
        ctx.fill();

        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.shadowColor = 'transparent';

        // "সত্যবার্তা" + "HD" গোল্ডেন পিল
        ctx.font = `900 22px '${config.fontFamily}', 'Noto Serif Bengali', sans-serif`;
        const brandW = ctx.measureText('সত্যবার্তা').width;
        const hdW = 44;
        const gap = 10;
        const rowStartX = badgeX + (badgeW - (brandW + gap + hdW)) / 2;

        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'left';
        ctx.fillText('সত্যবার্তা', rowStartX, badgeY + 34);

        const hdX = rowStartX + brandW + gap;
        const hdY = badgeY + 14;
        ctx.fillStyle = '#FFD700';
        roundRect(ctx, hdX, hdY, hdW, 22, 6);
        ctx.fill();
        ctx.fillStyle = '#0F172A';
        ctx.font = "900 13px 'Plus Jakarta Sans', sans-serif";
        ctx.textAlign = 'center';
        ctx.fillText('HD', hdX + hdW / 2, hdY + 16);

        // Subtext: SHOTTOBARTA24
        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.font = "700 12.5px 'Plus Jakarta Sans', sans-serif";
        ctx.textAlign = 'center';
        ctx.fillText('SHOTTOBARTA24', badgeX + badgeW / 2, badgeY + 60);

        ctx.restore();
      } else if (isKalbela) {
        // কালবেলা ও সময় স্টাইল: টপ-লেফট ভাসমান ডেট পিল এবং সেন্টার সার্কুলার ব্যাজ
        // A. টপ-লেফট ডেট পিল
        ctx.save();
        const dateText = config.datePillText || config.dateText || '১০ নভেম্বর, ২০২৬';
        ctx.font = `700 20px '${config.fontFamily}', sans-serif`;
        const textW = ctx.measureText(dateText).width;
        const pillW = textW + 36;
        const pillH = 44;
        const pillX = 60;
        const pillY = 55;

        ctx.shadowColor = 'rgba(0, 0, 0, 0.25)';
        ctx.shadowBlur = 12;
        ctx.shadowOffsetY = 4;
        ctx.fillStyle = '#FFFFFF';
        roundRect(ctx, pillX, pillY, pillW, pillH, 22);
        ctx.fill();

        ctx.shadowColor = 'transparent';
        ctx.fillStyle = '#0F172A';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(dateText, pillX + pillW / 2, pillY + pillH / 2);
        ctx.restore();

        // B. সেন্টার সার্কুলার এমব্লেম ব্যাজ
        const circRadius = 52;
        const circX = W / 2;
        const circY = H * 0.63;

        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
        ctx.shadowBlur = 18;
        ctx.shadowOffsetY = 5;

        ctx.beginPath();
        ctx.arc(circX, circY, circRadius, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();

        ctx.lineWidth = 3.5;
        ctx.strokeStyle = '#DC2626';
        ctx.stroke();

        ctx.shadowColor = 'transparent';

        ctx.beginPath();
        ctx.arc(circX, circY, circRadius - 8, 0, Math.PI * 2);
        const innerGrad = ctx.createLinearGradient(circX - 40, circY - 40, circX + 40, circY + 40);
        innerGrad.addColorStop(0, '#E31E24');
        innerGrad.addColorStop(1, '#990000');
        ctx.fillStyle = innerGrad;
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = "900 32px 'Plus Jakarta Sans', sans-serif";
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('২৪', circX, circY);

        ctx.restore();
      }

      const isLogoRight = config.logoPosition === 'top-right';
      const bgStyle = config.logoBgStyle || 'clean';
      const isClean = bgStyle === 'clean' || bgStyle === 'transparent';
      const isRedPlate = bgStyle === 'red';
      const isDarkPlate = bgStyle === 'dark';
      const isNavyPlate = bgStyle === 'navy';
      const isWhiteGlass = bgStyle === 'white_glass';
      const isRibbonPlate = bgStyle === 'ribbon';
      const isGoldPlate = bgStyle === 'gold';
      const hasPlate = !isClean && config.logoHighlight !== false;
      const showTagline = config.showTagline !== false;
      const logoScale = config.logoSize === 'compact' ? 0.82 : config.logoSize === 'large' ? 1.18 : 1.0;

      if (config.showLogo && !isEkattor && !isKalbela) {
        const titleFontSize = Math.round(52 * logoScale);
        ctx.font = `900 ${titleFontSize}px '${config.fontFamily}', 'Noto Serif Bengali', serif`;
        const textWidth = ctx.measureText('সত্যবার্তা').width;
        const badgeWidth = Math.round(72 * logoScale);
        const badgeHeight = Math.round(50 * logoScale);
        const totalLogoWidth = textWidth + Math.round(14 * logoScale) + badgeWidth;
        const logoY = 70;
        const logoX = isLogoRight ? W - 70 - totalLogoWidth : 70 + (hasPlate ? 14 : 0);

        // Highlight Container Plate behind News Portal Name (if selected)
        if (hasPlate) {
          const padX = Math.round(20 * logoScale);
          const padY = Math.round(14 * logoScale);
          const plateW = totalLogoWidth + padX * 2 + 8;
          const plateH = showTagline ? Math.round(102 * logoScale) : Math.round(72 * logoScale);
          const plateX = isLogoRight ? W - 70 - plateW : 70 - padX + 4;
          const plateY = logoY - padY;

          ctx.save();
          if (isRedPlate) {
            // Signature Shottobarta Red Gradient Plate
            const redGrad = ctx.createLinearGradient(plateX, plateY, plateX + plateW, plateY + plateH);
            redGrad.addColorStop(0, '#E31E24');
            redGrad.addColorStop(1, '#B91C1C');
            ctx.fillStyle = redGrad;
            ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
            ctx.shadowBlur = 20;
            ctx.shadowOffsetY = 6;
            roundRect(ctx, plateX, plateY, plateW, plateH, 16);
            ctx.fill();

            // Crisp White Glass Border
            ctx.lineWidth = 2;
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
            ctx.stroke();

            // White accent stripe
            ctx.fillStyle = '#FFFFFF';
            if (!isLogoRight) {
              roundRect(ctx, plateX, plateY + 14, 5, plateH - 28, 3);
              ctx.fill();
            } else {
              roundRect(ctx, plateX + plateW - 5, plateY + 14, 5, plateH - 28, 3);
              ctx.fill();
            }
          } else if (isNavyPlate) {
            // Royal Navy Blue Plate
            const navyGrad = ctx.createLinearGradient(plateX, plateY, plateX + plateW, plateY + plateH);
            navyGrad.addColorStop(0, '#0F172A');
            navyGrad.addColorStop(1, '#0B132B');
            ctx.fillStyle = navyGrad;
            ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
            ctx.shadowBlur = 20;
            ctx.shadowOffsetY = 6;
            roundRect(ctx, plateX, plateY, plateW, plateH, 16);
            ctx.fill();

            ctx.lineWidth = 1.5;
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
            ctx.stroke();

            // Sky blue accent stripe
            ctx.fillStyle = '#38BDF8';
            if (!isLogoRight) {
              roundRect(ctx, plateX, plateY + 14, 5, plateH - 28, 3);
              ctx.fill();
            } else {
              roundRect(ctx, plateX + plateW - 5, plateY + 14, 5, plateH - 28, 3);
              ctx.fill();
            }
          } else if (isWhiteGlass) {
            // Frosted White Glass Plate (Striking on dark photos)
            ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
            ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
            ctx.shadowBlur = 20;
            ctx.shadowOffsetY = 6;
            roundRect(ctx, plateX, plateY, plateW, plateH, 16);
            ctx.fill();

            ctx.lineWidth = 1.5;
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
            ctx.stroke();

            // Red accent stripe
            ctx.fillStyle = '#E31E24';
            if (!isLogoRight) {
              roundRect(ctx, plateX, plateY + 14, 5, plateH - 28, 3);
              ctx.fill();
            } else {
              roundRect(ctx, plateX + plateW - 5, plateY + 14, 5, plateH - 28, 3);
              ctx.fill();
            }
          } else if (isRibbonPlate) {
            // Dark glass with Top Crimson TV Ribbon
            ctx.fillStyle = 'rgba(10, 12, 18, 0.85)';
            ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
            ctx.shadowBlur = 20;
            ctx.shadowOffsetY = 6;
            roundRect(ctx, plateX, plateY, plateW, plateH, 14);
            ctx.fill();

            ctx.lineWidth = 1.5;
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
            ctx.stroke();

            // Top ribbon
            ctx.fillStyle = '#E31E24';
            roundRect(ctx, plateX, plateY, plateW, 6, 3);
            ctx.fill();
          } else if (isGoldPlate) {
            // Luxury Golden Amber Plate (Investigative Scoops / Awards)
            ctx.fillStyle = 'rgba(15, 17, 23, 0.90)';
            ctx.shadowColor = 'rgba(245, 158, 11, 0.3)';
            ctx.shadowBlur = 20;
            ctx.shadowOffsetY = 6;
            roundRect(ctx, plateX, plateY, plateW, plateH, 16);
            ctx.fill();

            ctx.lineWidth = 1.5;
            ctx.strokeStyle = 'rgba(245, 158, 11, 0.5)';
            ctx.stroke();

            // Amber accent stripe
            ctx.fillStyle = '#F59E0B';
            if (!isLogoRight) {
              roundRect(ctx, plateX, plateY + 14, 5, plateH - 28, 3);
              ctx.fill();
            } else {
              roundRect(ctx, plateX + plateW - 5, plateY + 14, 5, plateH - 28, 3);
              ctx.fill();
            }
          } else {
            // Standard Dark Glass Plate
            ctx.fillStyle = 'rgba(10, 10, 15, 0.82)';
            ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
            ctx.shadowBlur = 20;
            ctx.shadowOffsetY = 6;
            roundRect(ctx, plateX, plateY, plateW, plateH, 16);
            ctx.fill();

            // Border
            ctx.lineWidth = 1.5;
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
            ctx.stroke();

            // Brand Accent Stripe
            ctx.fillStyle = config.accentColor || '#E31E24';
            if (!isLogoRight) {
              roundRect(ctx, plateX, plateY + 14, 5, plateH - 28, 3);
              ctx.fill();
            } else {
              roundRect(ctx, plateX + plateW - 5, plateY + 14, 5, plateH - 28, 3);
              ctx.fill();
            }
          }
          ctx.restore();
        }

        // 'সত্যবার্তা' Portal Name
        ctx.save();
        if (isWhiteGlass) {
          ctx.fillStyle = '#0F172A';
        } else {
          ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
          ctx.shadowBlur = 12;
          ctx.shadowOffsetX = 0;
          ctx.shadowOffsetY = 3;
          ctx.fillStyle = '#FFFFFF';
        }
        ctx.font = `900 ${titleFontSize}px '${config.fontFamily}', 'Noto Serif Bengali', serif`;
        ctx.fillText('সত্যবার্তা', logoX, logoY + Math.round(45 * logoScale));
        ctx.restore();

        // '২৪' badge
        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
        ctx.shadowBlur = 10;
        ctx.shadowOffsetY = 3;
        const badgeX = logoX + textWidth + Math.round(14 * logoScale);
        const badgeY = logoY + Math.round(2 * logoScale);

        if (isRedPlate && hasPlate) {
          // On Red Background Plate: White box with bold red text
          ctx.fillStyle = '#FFFFFF';
          roundRect(ctx, badgeX, badgeY, badgeWidth, badgeHeight, 10);
          ctx.fill();

          ctx.font = `900 ${Math.round(36 * logoScale)}px 'Plus Jakarta Sans', sans-serif`;
          ctx.fillStyle = '#E31E24';
          ctx.fillText('২৪', badgeX + Math.round(12 * logoScale), badgeY + Math.round(37 * logoScale));
        } else if (isGoldPlate) {
          // Golden Amber Badge
          const goldGrad = ctx.createLinearGradient(badgeX, badgeY, badgeX + badgeWidth, badgeY + badgeHeight);
          goldGrad.addColorStop(0, '#F59E0B');
          goldGrad.addColorStop(1, '#D97706');
          ctx.fillStyle = goldGrad;
          roundRect(ctx, badgeX, badgeY, badgeWidth, badgeHeight, 10);
          ctx.fill();

          ctx.lineWidth = 1.5;
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
          ctx.stroke();

          ctx.font = `900 ${Math.round(36 * logoScale)}px 'Plus Jakarta Sans', sans-serif`;
          ctx.fillStyle = '#FFFFFF';
          ctx.fillText('২৪', badgeX + Math.round(12 * logoScale), badgeY + Math.round(37 * logoScale));
        } else {
          // Signature Crimson Box with White Text
          const badgeGrad = ctx.createLinearGradient(badgeX, badgeY, badgeX + badgeWidth, badgeY + badgeHeight);
          badgeGrad.addColorStop(0, '#E31E24');
          badgeGrad.addColorStop(1, '#C81E23');
          ctx.fillStyle = badgeGrad;
          roundRect(ctx, badgeX, badgeY, badgeWidth, badgeHeight, 10);
          ctx.fill();

          ctx.lineWidth = 1.5;
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
          ctx.stroke();

          ctx.font = `900 ${Math.round(36 * logoScale)}px 'Plus Jakarta Sans', sans-serif`;
          ctx.fillStyle = '#FFFFFF';
          ctx.fillText('২৪', badgeX + Math.round(12 * logoScale), badgeY + Math.round(37 * logoScale));
        }
        ctx.restore();

        // Tagline under logo (if enabled)
        if (showTagline) {
          ctx.save();
          if (isWhiteGlass) {
            ctx.fillStyle = '#334155';
          } else {
            ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
            ctx.shadowBlur = 8;
            ctx.shadowOffsetY = 2;
            ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
          }
          const tagFontSize = Math.round(20 * logoScale);
          ctx.font = `700 ${tagFontSize}px '${config.fontFamily}', sans-serif`;
          const tagText = 'সত্যের পথে, মানুষের সাথে';
          const tagX = isLogoRight ? logoX + totalLogoWidth - ctx.measureText(tagText).width : logoX;
          ctx.fillText(tagText, tagX, logoY + Math.round(82 * logoScale));
          ctx.restore();
        }
      }

      // Category & Date
      const topBadgeY = 70;
      if (config.showCategory && config.categoryName && !isEkattor && !isKalbela) {
        const catText = config.categoryName.toUpperCase();
        ctx.font = `700 24px '${config.fontFamily}', sans-serif`;
        const catW = ctx.measureText(catText).width + 36;
        const catX = isLogoRight ? 70 : W - 70 - catW;

        ctx.fillStyle = isFactCheck ? '#0F172A' : (config.accentColor || '#E31E24');
        roundRect(ctx, catX, topBadgeY, catW, 46, 6);
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(catText, catX + 18, topBadgeY + 32);

        if (config.showDate && config.dateText) {
          ctx.font = `500 20px '${config.fontFamily}', sans-serif`;
          ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
          const dateW = ctx.measureText(config.dateText).width;
          const dateX = isLogoRight ? 70 : W - 70 - dateW;
          ctx.fillText(config.dateText, dateX, topBadgeY + 76);
        }
      }

      // 3. Fact Check Stamp (Exact Rumor-Scanner Style from User's Reference Picture)
      if (isFactCheck) {
        const stampX = W - 230;
        const stampY = isSplit ? H - 420 : H * 0.42;
        const stampRadius = 145; // Substantial, bold, authoritative stamp

        ctx.save();
        ctx.translate(stampX, stampY);

        // --- Layer A: Circular Rubber Stamp Seal (Background Watermark Effect) ---
        // Circular soft dark-red backdrop
        ctx.beginPath();
        ctx.arc(0, 0, stampRadius, 0, Math.PI * 2);
        const circleBackGrad = ctx.createRadialGradient(0, 0, 20, 0, 0, stampRadius);
        circleBackGrad.addColorStop(0, 'rgba(80, 5, 8, 0.4)');
        circleBackGrad.addColorStop(0.85, 'rgba(50, 2, 4, 0.7)');
        circleBackGrad.addColorStop(1, 'rgba(30, 0, 0, 0.85)');
        ctx.fillStyle = circleBackGrad;
        ctx.fill();

        // Outer dark/crimson ring (Double ring rubber stamp)
        ctx.beginPath();
        ctx.arc(0, 0, stampRadius, 0, Math.PI * 2);
        ctx.lineWidth = 5;
        ctx.strokeStyle = '#4A0507'; // Deep dark rubber stamp color
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(0, 0, stampRadius - 8, 0, Math.PI * 2);
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = 'rgba(180, 20, 25, 0.75)';
        ctx.stroke();

        // Inner dashed ring
        ctx.beginPath();
        ctx.arc(0, 0, stampRadius - 22, 0, Math.PI * 2);
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 6]);
        ctx.strokeStyle = 'rgba(220, 38, 38, 0.65)';
        ctx.stroke();
        ctx.setLineDash([]);

        // Innermost circle
        ctx.beginPath();
        ctx.arc(0, 0, stampRadius - 32, 0, Math.PI * 2);
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#4A0507';
        ctx.stroke();

        // Circular Arch Text at Top of Stamp: "SHOTTOBARTA24"
        ctx.save();
        const archRadius = stampRadius - 16;
        const topText = 'SHOTTOBARTA24';
        const startAngle = -Math.PI / 2 - 0.72;
        const stepAngle = 1.44 / (topText.length - 1);
        ctx.font = "900 17px 'Plus Jakarta Sans', Arial, sans-serif";
        ctx.fillStyle = '#DC2626';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (let i = 0; i < topText.length; i++) {
          const charAngle = startAngle + i * stepAngle;
          ctx.save();
          ctx.rotate(charAngle);
          ctx.translate(0, -archRadius);
          ctx.fillText(topText[i], 0, 0);
          ctx.restore();
        }
        ctx.restore();

        // Center Monogram inside circle (Stylized "২৪")
        ctx.save();
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(180, 25, 30, 0.45)';
        ctx.font = "900 48px 'Plus Jakarta Sans', sans-serif";
        ctx.fillText('২৪', 0, -5);
        ctx.restore();

        // Circular Arch Text at Bottom: "তথ্য যাচাই • VERIFIED"
        ctx.save();
        const bottomText = 'তথ্য যাচাই • VERIFIED';
        const bStartAngle = Math.PI / 2 - 0.7;
        const bStepAngle = 1.4 / (bottomText.length - 1);
        ctx.font = `800 16px '${config.fontFamily}', sans-serif`;
        ctx.fillStyle = '#DC2626';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (let i = 0; i < bottomText.length; i++) {
          const charAngle = bStartAngle + i * bStepAngle;
          ctx.save();
          ctx.rotate(charAngle);
          ctx.translate(0, archRadius);
          ctx.fillText(bottomText[i], 0, 0);
          ctx.restore();
        }
        ctx.restore();

        // --- Layer B: The Iconic Angled Diagonal Red Ribbon Banner (Exact Reference!) ---
        // Tilted upwards to the right at -24 degrees
        ctx.rotate(-24 * Math.PI / 180);

        const ribbonW = 390; // Stretches across the circle
        const ribbonH = 68;  // Bold height
        const ribbonX = -ribbonW / 2 - 15;
        const ribbonY = -ribbonH / 2 + 5;

        // Shadow behind the diagonal banner
        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
        ctx.shadowBlur = 24;
        ctx.shadowOffsetY = 8;

        // Vibrant Red Ribbon Gradient (Rumor Scanner Crimson)
        const ribGrad = ctx.createLinearGradient(ribbonX, ribbonY, ribbonX + ribbonW, ribbonY + ribbonH);
        ribGrad.addColorStop(0, '#B91C1C');
        ribGrad.addColorStop(0.3, '#DC2626');
        ribGrad.addColorStop(0.7, '#EF4444');
        ribGrad.addColorStop(1, '#991B1B');
        ctx.fillStyle = ribGrad;

        // Fishtail notched ribbon shape (Left tail has inward chevron cut `<`)
        ctx.beginPath();
        ctx.moveTo(ribbonX + 22, ribbonY); // Top left start
        ctx.lineTo(ribbonX + ribbonW, ribbonY); // Top right
        ctx.lineTo(ribbonX + ribbonW, ribbonY + ribbonH); // Bottom right
        ctx.lineTo(ribbonX + 22, ribbonY + ribbonH); // Bottom left
        ctx.lineTo(ribbonX, ribbonY + ribbonH / 2); // Inward chevron notch point `<`
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Top and bottom border lines on the ribbon
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.beginPath();
        ctx.moveTo(ribbonX + 22, ribbonY);
        ctx.lineTo(ribbonX + ribbonW, ribbonY);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(0, 0, 0, 0.4)';
        ctx.beginPath();
        ctx.moveTo(ribbonX + 22, ribbonY + ribbonH);
        ctx.lineTo(ribbonX + ribbonW, ribbonY + ribbonH);
        ctx.stroke();

        // Stamped Text: "FACT CHECK" in Bold Condensed Heavy Black Letters!
        ctx.save();
        ctx.font = "900 44px 'Plus Jakarta Sans', Impact, 'Arial Black', sans-serif";
        ctx.fillStyle = '#0F0F12'; // Solid heavy black stamped typography
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = 'rgba(255, 255, 255, 0.35)';
        ctx.shadowBlur = 3;
        ctx.shadowOffsetY = 1;
        ctx.fillText('FACT CHECK', ribbonX + ribbonW / 2 + 10, ribbonY + ribbonH / 2);
        ctx.restore();
        ctx.textAlign = 'left';

        // Verdict Banner
        if (config.factCheckVerdict) {
          const verdict = config.factCheckVerdict;
          const isFalse = verdict.includes('মিথ্যা') || verdict.includes('ভুয়া');
          const isMisleading = verdict.includes('বিভ্রান্তিকর') || verdict.includes('অসম্পূর্ণ');
          const badgeBg = isFalse ? '#DC2626' : isMisleading ? '#D97706' : '#059669';

          const vBoxY = H - 380;
          ctx.fillStyle = badgeBg;
          roundRect(ctx, 70, vBoxY, 260, 54, 8);
          ctx.fill();

          ctx.fillStyle = '#FFFFFF';
          ctx.font = `900 28px '${config.fontFamily}', sans-serif`;
          ctx.fillText(`দাবি: ${verdict}`, 90, vBoxY + 38);
        }
      }

      // 4. Breaking Banner Ribbon (If Breaking template)
      if (isBreaking) {
        const bY = isSplit ? H * 0.52 : H - 420;
        ctx.fillStyle = '#E31E24';
        ctx.fillRect(70, bY, 200, 48);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = `900 26px '${config.fontFamily}', sans-serif`;
        ctx.fillText('⚡ ব্রেকিং নিউজ', 85, bY + 34);
      }

      if (isEkattor) {
        // ৭১ টিভি স্পেশাল: সেন্ট্রাল হেডলাইন (সাদা ও উজ্জ্বল হলুদ দুই রঙের)
        ctx.save();
        ctx.textAlign = 'center';
        const ekattorFontSize = config.headlineFontSize || 50;
        ctx.font = `900 ${ekattorFontSize}px '${config.fontFamily}', 'Noto Serif Bengali', Georgia, serif`;
        const ekattorLineHeight = ekattorFontSize * 1.30;
        const headlineLines = wrapText(ctx, cleanHeadline, W - 140);
        const startY = H * 0.69 + (headlineLines.length === 1 ? 25 : 0);

        headlineLines.slice(0, 3).forEach((line, i) => {
          // Line 1 is pure white, Line 2 is golden yellow (as in Ekattor TV photo!)
          if (i === 1 || (headlineLines.length === 1 && config.highlightWords && line.includes(config.highlightWords))) {
            ctx.fillStyle = config.headlineHighlightColor || '#FFE600';
          } else if (i === 0) {
            ctx.fillStyle = '#FFFFFF';
          } else {
            ctx.fillStyle = config.headlineHighlightColor || '#FFE600';
          }
          ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
          ctx.shadowBlur = 12;
          ctx.shadowOffsetY = 3;
          ctx.fillText(line, W / 2, startY + (i * ekattorLineHeight));
        });

        // Speaker Title below headline (e.g. "অর্থমন্ত্রী আমীর খসরু মাহমুদ চৌধুরী")
        const speakerText = config.speakerTitle || config.speakerName;
        if (speakerText) {
          const subY = startY + (Math.min(headlineLines.length, 3) * ekattorLineHeight) + 24;
          ctx.font = `600 24px '${config.fontFamily}', sans-serif`;
          ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
          ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
          ctx.shadowBlur = 6;
          ctx.fillText(speakerText, W / 2, subY);
        }
        ctx.restore();

        // Footer Bar (71 TV Style)
        const footerH = 54;
        const footerY = H - footerH;

        ctx.fillStyle = '#180002';
        ctx.fillRect(0, footerY, W, footerH);

        ctx.fillStyle = 'rgba(227, 30, 36, 0.4)';
        ctx.fillRect(0, footerY, W, 1.5);

        ctx.font = `600 17px '${config.fontFamily}', sans-serif`;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.textBaseline = 'middle';
        const midY = footerY + footerH / 2;

        const dateStr = (config.datePillText || config.dateText || '৩ অক্টোবর ২০২৬') + ' •';
        ctx.textAlign = 'left';
        ctx.fillText(dateStr, 40, midY);

        ctx.textAlign = 'center';
        ctx.fillText('সত্যবার্তা২৪  •  SHOTTOBARTA24  •  সত্যের পথে, মানুষের সাথে', W / 2, midY);

        const creditStr = config.imageCreditText || '• ছবি: একাত্তর';
        ctx.textAlign = 'right';
        ctx.fillText(creditStr, W - 40, midY);
        ctx.textAlign = 'left';
      } else if (isKalbela) {
        // কালবেলা ও সময় স্টাইল: সেন্ট্রাল ভাইব্রেন্ট গোল্ডেন-ইয়েলো হেডলাইন
        ctx.save();
        ctx.textAlign = 'center';
        const kalbelaFontSize = config.headlineFontSize || 48;
        ctx.font = `900 ${kalbelaFontSize}px '${config.fontFamily}', 'Noto Serif Bengali', Georgia, serif`;
        const kalbelaLineHeight = kalbelaFontSize * 1.32;
        const headlineLines = wrapText(ctx, cleanHeadline, W - 140);
        const startY = H * 0.74 + (headlineLines.length === 1 ? 20 : 0);

        headlineLines.slice(0, 3).forEach((line, i) => {
          ctx.fillStyle = config.headlineHighlightColor || '#FFD700';
          ctx.shadowColor = 'rgba(0, 0, 0, 0.95)';
          ctx.shadowBlur = 14;
          ctx.shadowOffsetY = 4;
          ctx.fillText(line, W / 2, startY + (i * kalbelaLineHeight));
        });

        const speakerText = config.speakerTitle || config.speakerName;
        if (speakerText) {
          const subY = startY + (Math.min(headlineLines.length, 3) * kalbelaLineHeight) + 20;
          ctx.font = `600 22px '${config.fontFamily}', sans-serif`;
          ctx.fillStyle = '#FFFFFF';
          ctx.shadowBlur = 6;
          ctx.fillText(speakerText, W / 2, subY);
        }
        ctx.restore();

        // Footer Bar (Kalbela Style: "বিস্তারিত কমেন্টে >>>" & domain)
        const footerH = 54;
        const footerY = H - footerH;

        ctx.fillStyle = '#140002';
        ctx.fillRect(0, footerY, W, footerH);

        ctx.textBaseline = 'middle';
        const midY = footerY + footerH / 2;

        ctx.textAlign = 'left';
        ctx.font = `800 20px '${config.fontFamily}', sans-serif`;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(config.commentCalloutText || 'বিস্তারিত কমেন্টে >>>', 50, midY);

        ctx.textAlign = 'right';
        ctx.font = `700 18px 'Plus Jakarta Sans', sans-serif`;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.fillText('সত্যবার্তা২৪ • SHOTTOBARTA24', W - 50, midY);
        ctx.textAlign = 'left';
      } else {
        // Standard Headline Typography
        const baseFontSize = config.headlineFontSize || (config.size === 'landscape' ? 44 : 52);
        ctx.font = `900 ${baseFontSize}px '${config.fontFamily}', 'Noto Serif Bengali', Georgia, serif`;
        ctx.fillStyle = config.textColor || '#FFFFFF';

        const maxHeadlineWidth = W - 140;
        const headlineY = isSplit ? H * 0.65 : isFactCheck ? H - 290 : H - 260;
        
        const headlineLines = wrapText(ctx, cleanHeadline, maxHeadlineWidth);
        const lineHeight = baseFontSize * 1.35;

        headlineLines.slice(0, 3).forEach((line, i) => {
          // Red accent indicator for first line
          if (i === 0 && !isFactCheck) {
            ctx.fillStyle = config.accentColor || '#E31E24';
            ctx.fillRect(70, headlineY - baseFontSize + (i * lineHeight) + 6, 8, baseFontSize);
          }
          ctx.fillStyle = config.textColor || '#FFFFFF';
          ctx.fillText(line, 90, headlineY + (i * lineHeight));
        });

        // Subtitle / Description (If present)
        if (cleanDescription) {
          const descY = headlineY + (headlineLines.length * lineHeight) + 12;
          ctx.font = `500 24px '${config.fontFamily}', sans-serif`;
          ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
          const descLines = wrapText(ctx, cleanDescription, maxHeadlineWidth - 40);
          if (descLines[0]) {
            ctx.fillText(descLines[0], 90, descY);
          }
        }

        // Footer Bar
        if (config.showFooter) {
          const footerY = H - 60;
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(70, footerY - 20);
          ctx.lineTo(W - 70, footerY - 20);
          ctx.stroke();

          ctx.font = `700 20px 'Plus Jakarta Sans', '${config.fontFamily}', sans-serif`;
          ctx.fillStyle = '#FFFFFF';
          ctx.fillText('SHOTTOBARTA24', 70, footerY + 8);

          const customFooter = config.footerText || 'সত্যের পথে, মানুষের সাথে';
          ctx.font = `500 19px '${config.fontFamily}', sans-serif`;
          ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
          const customW = ctx.measureText(customFooter).width;
          ctx.fillText(customFooter, W - 70 - customW, footerY + 8);
        }
      }

      // 8. Anti-Fake Verification QR Badge
      if (config.showQrVerification !== false && qrImg) {
        const qrBoxW = 206;
        const qrBoxH = 84;
        const isLeft = config.qrPosition === 'bottom-left';
        const qrMargin = 70;
        const qrX = isLeft ? qrMargin : W - qrMargin - qrBoxW;
        const qrY = config.showFooter ? H - 60 - qrBoxH - 16 : H - qrMargin - qrBoxH;

        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
        ctx.shadowBlur = 14;
        ctx.shadowOffsetY = 4;

        ctx.fillStyle = 'rgba(255, 255, 255, 0.98)';
        roundRect(ctx, qrX, qrY, qrBoxW, qrBoxH, 12);
        ctx.fill();

        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = 'rgba(227, 30, 36, 0.35)';
        ctx.lineWidth = 1.5;
        roundRect(ctx, qrX, qrY, qrBoxW, qrBoxH, 12);
        ctx.stroke();

        const qrSize = 68;
        ctx.drawImage(qrImg, qrX + 8, qrY + 8, qrSize, qrSize);

        const tX = qrX + qrSize + 14;
        ctx.fillStyle = '#E31E24';
        ctx.font = "900 12.5px 'Hind Siliguri', 'Plus Jakarta Sans', sans-serif";
        ctx.fillText('সত্যবার্তা২৪', tX, qrY + 24);

        ctx.fillStyle = '#0F172A';
        ctx.font = "800 15px 'Noto Serif Bengali', 'Hind Siliguri', sans-serif";
        ctx.fillText('সত্যতা যাচাই', tX, qrY + 44);

        ctx.fillStyle = '#DCFCE7';
        roundRect(ctx, tX, qrY + 54, 98, 20, 5);
        ctx.fill();

        ctx.fillStyle = '#15803D';
        ctx.font = "800 10.5px 'Hind Siliguri', sans-serif";
        ctx.fillText('✓ অফিসিয়াল কার্ড', tX + 8, qrY + 68);

        ctx.restore();
      }

      // Finalize
      const dataUrl = canvas.toDataURL(format === 'jpeg' ? 'image/jpeg' : 'image/png', quality);
      resolve(dataUrl);
    };

    // Helper: Wrap text into lines
    const wrapText = (ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] => {
      // Split by manual newlines first if user broke lines
      const paragraphs = text.split('\n');
      const lines: string[] = [];

      for (const p of paragraphs) {
        const words = p.split(' ');
        let currentLine = '';

        for (let n = 0; n < words.length; n++) {
          const testLine = currentLine + (currentLine ? ' ' : '') + words[n];
          const metrics = ctx.measureText(testLine);
          if (metrics.width > maxWidth && n > 0) {
            lines.push(currentLine);
            currentLine = words[n];
          } else {
            currentLine = testLine;
          }
        }
        if (currentLine) {
          lines.push(currentLine);
        }
      }
      return lines;
    };

    // Reusable QR badge for quote cards
    const drawQuoteQrCode = (ctx: CanvasRenderingContext2D, qrImg: HTMLImageElement, x: number, y: number) => {
      const qrBoxW = 206;
      const qrBoxH = 84;
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.25)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 4;
      ctx.fillStyle = '#FFFFFF';
      roundRect(ctx, x, y, qrBoxW, qrBoxH, 12);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = 'rgba(227, 30, 36, 0.3)';
      ctx.lineWidth = 1.5;
      roundRect(ctx, x, y, qrBoxW, qrBoxH, 12);
      ctx.stroke();

      const qrSize = 68;
      ctx.drawImage(qrImg, x + 8, y + 8, qrSize, qrSize);
      const tX = x + qrSize + 14;
      ctx.fillStyle = '#E31E24';
      ctx.font = "900 12.5px 'Hind Siliguri', 'Plus Jakarta Sans', sans-serif";
      ctx.fillText('সত্যবার্তা২৪', tX, y + 24);
      ctx.fillStyle = '#0F172A';
      ctx.font = "800 15px 'Noto Serif Bengali', 'Hind Siliguri', sans-serif";
      ctx.fillText('সত্যতা যাচাই', tX, y + 44);
      ctx.fillStyle = '#DCFCE7';
      roundRect(ctx, tX, y + 54, 98, 20, 5);
      ctx.fill();
      ctx.fillStyle = '#15803D';
      ctx.font = "800 10.5px 'Hind Siliguri', sans-serif";
      ctx.fillText('✓ অফিসিয়াল কার্ড', tX + 8, y + 68);
      ctx.restore();
    };

    // -------------------------------------------------------------
    // DBC 24/7 NEWS QUOTE CARD (Canvas 2D Export)
    // -------------------------------------------------------------
    const drawDbcQuoteCard = (
      ctx: CanvasRenderingContext2D,
      canvas: HTMLCanvasElement,
      speakerImg: HTMLImageElement | null,
      qrImg: HTMLImageElement | null,
      format: 'png' | 'jpeg',
      quality: number,
      resolve: (url: string) => void
    ) => {
      const W = canvas.width;
      const H = canvas.height;

      // 1. Rich Dark Red / Crimson Maroon Background
      const bgGrad = ctx.createLinearGradient(0, 0, W, H);
      bgGrad.addColorStop(0, '#6A0508');
      bgGrad.addColorStop(0.45, '#450204');
      bgGrad.addColorStop(1, '#200002');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // 2. Subtle halftone dot matrix on left side
      ctx.save();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.055)';
      const dotSpacing = 28;
      for (let x = 40; x < W * 0.65; x += dotSpacing) {
        for (let y = 40; y < H - 80; y += dotSpacing) {
          ctx.beginPath();
          ctx.arc(x, y, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      // 3. Top-Left SHOTTOBARTA24 Broadcast Header
      ctx.save();
      const logoX = 70;
      const logoY = 65;
      ctx.font = "900 42px 'Plus Jakarta Sans', sans-serif";
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('SHOTTOBARTA', logoX, logoY + 44);

      const badgeX = logoX;
      const badgeY = logoY + 54;
      ctx.fillStyle = '#E31E24';
      roundRect(ctx, badgeX, badgeY, 140, 26, 4);
      ctx.fill();
      ctx.font = "900 13px 'Plus Jakarta Sans', sans-serif";
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('24/7 NEWS', badgeX + 16, badgeY + 18);
      ctx.restore();

      // 4. Circular Speaker Badge on Right with White Border & Speech Pointer Arrow
      const circleRadius = Math.round(W * 0.22);
      const circleX = Math.round(W * 0.76);
      const circleY = Math.round(H * 0.45);

      // Draw Speech Pointer Triangle pointing left from circle
      ctx.save();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(circleX - circleRadius - 55, circleY + 55);
      ctx.lineTo(circleX - circleRadius + 20, circleY + 15);
      ctx.lineTo(circleX - circleRadius + 35, circleY + 105);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Circular Speaker Photo
      if (speakerImg && speakerImg.width > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(circleX, circleY, circleRadius, 0, Math.PI * 2);
        ctx.clip();

        const userScale = config.imageScale || 1.0;
        const imgAspect = speakerImg.width / speakerImg.height;
        let sW = circleRadius * 2 * userScale;
        let sH = sW / imgAspect;
        if (sH < circleRadius * 2 * userScale) {
          sH = circleRadius * 2 * userScale;
          sW = sH * imgAspect;
        }
        const unitScale = W / 1080;
        const offX = (config.imagePositionX || 0) * unitScale;
        const offY = (config.imagePositionY || 0) * unitScale;

        ctx.drawImage(
          speakerImg,
          circleX - sW / 2 + offX,
          circleY - sH / 2 + offY,
          sW,
          sH
        );
        ctx.restore();
      }

      // Thick White Circular Border around Speaker
      ctx.save();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 10;
      ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
      ctx.shadowBlur = 24;
      ctx.beginPath();
      ctx.arc(circleX, circleY, circleRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // 5. Statement / Quote Typography on Left
      const isSutonny = config.fontFamily === 'SutonnyMJ';
      const cleanStatement = isSutonny ? config.headline : fixBrokenBengaliText(config.headline);
      const quoteFontSize = config.headlineFontSize || (config.size === 'landscape' ? 42 : 46);
      const maxQuoteWidth = Math.round(W * 0.49);
      const startQuoteY = 220;
      const quoteLineHeight = quoteFontSize * 1.42;

      drawHighlightedText(
        ctx,
        cleanStatement,
        config.highlightWords || '',
        70,
        startQuoteY,
        maxQuoteWidth,
        quoteLineHeight,
        quoteFontSize,
        config.fontFamily,
        '#FFFFFF',
        '#FDE047'
      );

      // 6. Bottom-Left: Speaker Name & Designation
      const speakerName = config.speakerName || 'হাসনাত আব্দুল্লাহ';
      const speakerTitle = config.speakerTitle || 'সংসদ সদস্য';

      ctx.save();
      ctx.font = `900 42px '${config.fontFamily}', 'Noto Serif Bengali', serif`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(speakerName, 70, H - 150);

      ctx.font = `700 24px '${config.fontFamily}', sans-serif`;
      ctx.fillStyle = '#E2E8F0';
      ctx.fillText(speakerTitle, 70, H - 105);
      ctx.restore();

      // 7. Bottom-Right: Date & Website Link
      ctx.save();
      const dateText = config.dateText || '১০ নভেম্বর ২০২৬ | মঙ্গলবার';
      const webText = 'সত্যবার্তা২৪ • SHOTTOBARTA24';
      ctx.textAlign = 'right';

      ctx.font = `700 21px '${config.fontFamily}', sans-serif`;
      ctx.fillStyle = '#CBD5E1';
      ctx.fillText(dateText, W - 70, H - 95);

      ctx.font = "800 22px 'Plus Jakarta Sans', sans-serif";
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(webText, W - 70, H - 60);
      ctx.restore();

      if (config.showQrVerification !== false && qrImg) {
        drawQuoteQrCode(ctx, qrImg, 70, H - 250);
      }

      const dataUrl = canvas.toDataURL(format === 'jpeg' ? 'image/jpeg' : 'image/png', quality);
      resolve(dataUrl);
    };

    // -------------------------------------------------------------
    // KALBELA PREMIUM WHITE QUOTE CARD (Canvas 2D Export)
    // -------------------------------------------------------------
    const drawKalbelaWhiteQuoteCard = (
      ctx: CanvasRenderingContext2D,
      canvas: HTMLCanvasElement,
      speakerImg: HTMLImageElement | null,
      qrImg: HTMLImageElement | null,
      format: 'png' | 'jpeg',
      quality: number,
      resolve: (url: string) => void
    ) => {
      const W = canvas.width;
      const H = canvas.height;

      // 1. Clean White Canvas
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, W, H);

      // 2. Top-Left Giant Red Quotation Mark
      ctx.save();
      ctx.font = "900 110px 'Plus Jakarta Sans', serif";
      ctx.fillStyle = '#E31E24';
      ctx.fillText('“', 65, 140);
      ctx.restore();

      // 3. Top-Right SHOTTOBARTA24 / Kalbela Style Logo
      ctx.save();
      ctx.font = `900 36px '${config.fontFamily}', 'Noto Serif Bengali', serif`;
      const unW = ctx.measureText('সত্যবার্তা').width;
      const logoX = W - 70 - (unW + 12 + 32);
      const logoY = 60;
      ctx.fillStyle = '#0F172A';
      ctx.fillText('সত্যবার্তা', logoX, logoY + 36);

      const emblemX = logoX + unW + 12;
      const emblemY = logoY + 16;
      ctx.fillStyle = '#E31E24';
      ctx.beginPath();
      ctx.arc(emblemX + 16, emblemY + 16, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = "900 14px 'Plus Jakarta Sans', sans-serif";
      ctx.fillText('২৪', emblemX + 8, emblemY + 21);
      ctx.restore();

      // 4. Center Statement / Quote with Red Word Highlights
      const isSutonny = config.fontFamily === 'SutonnyMJ';
      const cleanStatement = isSutonny ? config.headline : fixBrokenBengaliText(config.headline);
      const quoteFontSize = config.headlineFontSize || (config.size === 'landscape' ? 42 : 46);
      const startQuoteY = 205;
      const quoteLineHeight = quoteFontSize * 1.45;
      const maxQuoteWidth = W - 140;

      drawHighlightedText(
        ctx,
        cleanStatement,
        config.highlightWords || '',
        70,
        startQuoteY,
        maxQuoteWidth,
        quoteLineHeight,
        quoteFontSize,
        config.fontFamily,
        '#0F172A',
        '#E31E24'
      );

      // 5. Dynamic Curved Red & Black Ribbon Waves along Bottom Right
      ctx.save();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.moveTo(W * 0.35, H);
      ctx.quadraticCurveTo(W * 0.55, H * 0.82, W, H * 0.88);
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#E31E24';
      ctx.beginPath();
      ctx.moveTo(W * 0.38, H);
      ctx.quadraticCurveTo(W * 0.60, H * 0.80, W, H * 0.84);
      ctx.lineTo(W, H * 0.94);
      ctx.quadraticCurveTo(W * 0.65, H * 0.90, W * 0.42, H);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // 6. Speaker Bust Cutout rising in bottom-right
      if (speakerImg && speakerImg.width > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, W, H);
        ctx.clip();

        const userScale = config.imageScale || 1.0;
        const imgAspect = speakerImg.width / speakerImg.height;
        let drawH = H * 0.52 * userScale;
        let drawW = drawH * imgAspect;
        if (drawW > W * 0.50 * userScale) {
          drawW = W * 0.50 * userScale;
          drawH = drawW / imgAspect;
        }

        const unitScale = W / 1080;
        const offX = (config.imagePositionX || 0) * unitScale;
        const offY = (config.imagePositionY || 0) * unitScale;

        const posX = W * 0.72 - (drawW / 2) + offX;
        const posY = H - drawH + offY;

        ctx.shadowColor = 'rgba(15, 23, 42, 0.22)';
        ctx.shadowBlur = Math.round(24 * unitScale);
        ctx.drawImage(speakerImg, posX, posY, drawW, drawH);
        ctx.restore();
      }

      // 7. Bottom-Left: Speaker Name in Bold Red & Designation
      const speakerName = config.speakerName || 'মো. আমিনুল ইসলাম';
      const speakerTitle = config.speakerTitle || 'চিফ প্রসিকিউটর';
      const quoteSource = config.quoteSource || 'আন্তর্জাতিক অপরাধ ট্রাইব্যুনাল';

      ctx.save();
      ctx.font = `900 44px '${config.fontFamily}', 'Noto Serif Bengali', serif`;
      ctx.fillStyle = '#E31E24';
      ctx.fillText(speakerName, 70, H - 200);

      ctx.font = `700 23px '${config.fontFamily}', sans-serif`;
      ctx.fillStyle = '#0F172A';
      ctx.fillText(speakerTitle, 70, H - 155);

      if (quoteSource) {
        ctx.font = `600 20px '${config.fontFamily}', sans-serif`;
        ctx.fillStyle = '#475569';
        ctx.fillText(quoteSource, 70, H - 120);
      }

      const dateText = config.dateText || '১০ নভেম্বর ২০২৬';
      ctx.fillStyle = '#0F172A';
      roundRect(ctx, 70, H - 75, 175, 34, 6);
      ctx.fill();
      ctx.font = `700 16px '${config.fontFamily}', sans-serif`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(dateText, 86, H - 52);
      ctx.restore();

      if (config.showQrVerification !== false && qrImg) {
        drawQuoteQrCode(ctx, qrImg, 70, H - 290);
      }

      const dataUrl = canvas.toDataURL(format === 'jpeg' ? 'image/jpeg' : 'image/png', quality);
      resolve(dataUrl);
    };

    // -------------------------------------------------------------
    // MODERN FLOATING CARD QUOTE (Canvas 2D Export)
    // -------------------------------------------------------------
    const drawModernCardQuote = (
      ctx: CanvasRenderingContext2D,
      canvas: HTMLCanvasElement,
      speakerImg: HTMLImageElement | null,
      qrImg: HTMLImageElement | null,
      format: 'png' | 'jpeg',
      quality: number,
      resolve: (url: string) => void
    ) => {
      const W = canvas.width;
      const H = canvas.height;

      // 1. Sleek Dark Studio Outer Background
      const outerGrad = ctx.createLinearGradient(0, 0, 0, H);
      outerGrad.addColorStop(0, '#1E293B');
      outerGrad.addColorStop(1, '#0F172A');
      ctx.fillStyle = outerGrad;
      ctx.fillRect(0, 0, W, H);

      // Top Centered Branding
      ctx.save();
      ctx.font = `800 22px '${config.fontFamily}', sans-serif`;
      ctx.fillStyle = '#94A3B8';
      ctx.textAlign = 'center';
      ctx.fillText('সত্যবার্তা২৪ / SHOTTOBARTA24', W / 2, 55);

      ctx.font = "900 180px 'Plus Jakarta Sans', serif";
      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.textAlign = 'right';
      ctx.fillText('”', W - 60, 200);
      ctx.restore();

      // 2. Floating Rounded Card Box
      const cardX = 70;
      const cardY = 90;
      const cardW = W - 140;
      const cardH = H - 180;
      const cardRadius = 32;

      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
      ctx.shadowBlur = 35;
      ctx.shadowOffsetY = 15;

      const cardGrad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + cardH);
      cardGrad.addColorStop(0, '#065F46');
      cardGrad.addColorStop(0.5, '#047857');
      cardGrad.addColorStop(1, '#022C22');
      ctx.fillStyle = cardGrad;
      roundRect(ctx, cardX, cardY, cardW, cardH, cardRadius);
      ctx.fill();

      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.lineWidth = 1.5;
      roundRect(ctx, cardX, cardY, cardW, cardH, cardRadius);
      ctx.stroke();

      ctx.font = "900 80px 'Plus Jakarta Sans', serif";
      ctx.fillStyle = '#FBBF24';
      ctx.fillText('“', cardX + 45, cardY + 90);
      ctx.restore();

      // 3. Statement / Quote Text inside Card
      const isSutonny = config.fontFamily === 'SutonnyMJ';
      const cleanStatement = isSutonny ? config.headline : fixBrokenBengaliText(config.headline);
      const quoteFontSize = config.headlineFontSize || (config.size === 'landscape' ? 42 : 46);
      const startQuoteY = cardY + 160;
      const quoteLineHeight = quoteFontSize * 1.42;
      const maxQuoteWidth = cardW - 90;

      drawHighlightedText(
        ctx,
        cleanStatement,
        config.highlightWords || '',
        cardX + 45,
        startQuoteY,
        maxQuoteWidth,
        quoteLineHeight,
        quoteFontSize,
        config.fontFamily,
        '#FFFFFF',
        '#FDE047'
      );

      // 4. Golden Divider Line & Speaker Attribution
      const speakerName = config.speakerName || 'বক্তার নাম';
      const speakerTitle = config.speakerTitle || '';

      const dividerY = cardY + cardH - 160;
      ctx.save();
      ctx.fillStyle = '#FBBF24';
      ctx.fillRect(cardX + 45, dividerY, 180, 4);

      ctx.font = `900 36px '${config.fontFamily}', 'Noto Serif Bengali', serif`;
      ctx.fillStyle = '#FDE047';
      ctx.fillText(`— ${speakerName}`, cardX + 45, dividerY + 50);

      if (speakerTitle) {
        ctx.font = `700 20px '${config.fontFamily}', sans-serif`;
        ctx.fillStyle = '#A7F3D0';
        ctx.fillText(speakerTitle, cardX + 50, dividerY + 85);
      }
      ctx.restore();

      // 5. Overlapping Speaker Cutout on Bottom-Right Corner
      if (speakerImg && speakerImg.width > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, W, H);
        ctx.clip();

        const userScale = config.imageScale || 1.0;
        const imgAspect = speakerImg.width / speakerImg.height;
        let drawH = H * 0.54 * userScale;
        let drawW = drawH * imgAspect;
        if (drawW > W * 0.55 * userScale) {
          drawW = W * 0.55 * userScale;
          drawH = drawW / imgAspect;
        }

        const unitScale = W / 1080;
        const offX = (config.imagePositionX || 0) * unitScale;
        const offY = (config.imagePositionY || 0) * unitScale;

        const posX = W * 0.74 - (drawW / 2) + offX;
        const posY = H - drawH + offY;

        ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
        ctx.shadowBlur = Math.round(28 * unitScale);
        ctx.drawImage(speakerImg, posX, posY, drawW, drawH);
        ctx.restore();
      }

      if (config.showQrVerification !== false && qrImg) {
        drawQuoteQrCode(ctx, qrImg, cardX + 45, dividerY - 100);
      }

      const dataUrl = canvas.toDataURL(format === 'jpeg' ? 'image/jpeg' : 'image/png', quality);
      resolve(dataUrl);
    };

    // Helper: Draw Quote / Statement Photocard on Canvas
    const drawQuoteCard = (
      ctx: CanvasRenderingContext2D,
      canvas: HTMLCanvasElement,
      speakerImg: HTMLImageElement | null,
      qrImg: HTMLImageElement | null,
      format: 'png' | 'jpeg',
      quality: number,
      resolve: (url: string) => void
    ) => {
      const W = canvas.width;
      const H = canvas.height;

      // Dispatch to specific quote templates
      if (config.template === 'dbc_quote_circle') {
        drawDbcQuoteCard(ctx, canvas, speakerImg, qrImg, format, quality, resolve);
        return;
      }
      if (config.template === 'kalbela_white_quote') {
        drawKalbelaWhiteQuoteCard(ctx, canvas, speakerImg, qrImg, format, quality, resolve);
        return;
      }
      if (config.template === 'modern_card_speech') {
        drawModernCardQuote(ctx, canvas, speakerImg, qrImg, format, quality, resolve);
        return;
      }

      // 1. Light editorial studio background
      const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
      bgGrad.addColorStop(0, '#FFFFFF');
      bgGrad.addColorStop(0.55, '#FAFBFD');
      bgGrad.addColorStop(1, '#F1F5F9');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // Top Vibrant Red Accent Stripe
      const topRedGrad = ctx.createLinearGradient(0, 0, W, 0);
      topRedGrad.addColorStop(0, '#E31E24');
      topRedGrad.addColorStop(0.5, '#EF4444');
      topRedGrad.addColorStop(1, '#B91C1C');
      ctx.fillStyle = topRedGrad;
      ctx.fillRect(0, 0, W, 8);

      // 2. Right Vertical Watermark
      ctx.save();
      ctx.translate(W - 24, H / 2);
      ctx.rotate(Math.PI / 2);
      ctx.font = "700 20px 'Plus Jakarta Sans', sans-serif";
      ctx.fillStyle = 'rgba(227, 30, 36, 0.22)';
      ctx.textAlign = 'center';
      ctx.letterSpacing = '3px';
      ctx.fillText('SHOTTOBARTA24', 0, 0);
      ctx.restore();

      // 3. Lower Right Speaker Area with Warm Amber-Sunset-Red Radial Halo Glow
      const haloX = W * 0.74;
      const haloY = H * 0.70;
      const haloRadius = W * 0.34;

      ctx.save();
      const haloGrad = ctx.createRadialGradient(haloX, haloY, 20, haloX, haloY, haloRadius);
      haloGrad.addColorStop(0, 'rgba(254, 240, 138, 0.95)'); // Bright golden sun core
      haloGrad.addColorStop(0.28, 'rgba(245, 158, 11, 0.85)'); // Warm amber gold
      haloGrad.addColorStop(0.58, 'rgba(234, 88, 12, 0.52)'); // Sunset fiery orange
      haloGrad.addColorStop(0.80, 'rgba(227, 30, 36, 0.26)'); // Editorial crimson red rim
      haloGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = haloGrad;
      ctx.beginPath();
      ctx.arc(haloX, haloY, haloRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Draw Speaker Photo
      if (speakerImg && speakerImg.width > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, W, H);
        ctx.clip();

        const userScale = config.imageScale || 1.0;
        const imgAspect = speakerImg.width / speakerImg.height;

        // Target portrait height: ~64% of canvas height for natural bust framing
        let drawH = H * 0.64 * userScale;
        let drawW = drawH * imgAspect;

        // If portrait is very wide, limit maximum width so it stays on the right side
        if (drawW > W * 0.68 * userScale) {
          drawW = W * 0.68 * userScale;
          drawH = drawW / imgAspect;
        }

        // Direct pixel offsets scaled to canvas coordinate system
        const unitScale = W / 1080;
        const offsetX = (config.imagePositionX || 0) * unitScale;
        const offsetY = (config.imagePositionY || 0) * unitScale;

        // Perfectly center horizontally on the warm halo, anchor torso to bottom edge
        const posX = haloX - (drawW / 2) + offsetX;
        const posY = H - drawH + offsetY;

        // Soft drop shadow under the speaker cutout
        ctx.shadowColor = 'rgba(15, 23, 42, 0.20)';
        ctx.shadowBlur = Math.round(28 * unitScale);
        ctx.shadowOffsetY = Math.round(12 * unitScale);
        ctx.drawImage(speakerImg, posX, posY, drawW, drawH);

        ctx.restore();
      }

      // 4. Top Header: Logo on Left
      const logoScale = config.logoSize === 'compact' ? 0.82 : config.logoSize === 'large' ? 1.18 : 1.0;
      const titleFontSize = Math.round(50 * logoScale);
      ctx.font = `900 ${titleFontSize}px '${config.fontFamily}', 'Noto Serif Bengali', serif`;
      const textWidth = ctx.measureText('সত্যবার্তা').width;
      const badgeWidth = Math.round(72 * logoScale);
      const badgeHeight = Math.round(48 * logoScale);
      const logoX = 70;
      const logoY = 65;

      // 'সত্যবার্তা'
      ctx.fillStyle = '#0B2C6B';
      ctx.fillText('সত্যবার্তা', logoX, logoY + Math.round(44 * logoScale));

      // '২৪' badge with vibrant crimson red gradient
      const badgeX = logoX + textWidth + Math.round(14 * logoScale);
      const badgeY = logoY + Math.round(4 * logoScale);
      const badgeGrad = ctx.createLinearGradient(badgeX, badgeY, badgeX + badgeWidth, badgeY + badgeHeight);
      badgeGrad.addColorStop(0, '#E31E24');
      badgeGrad.addColorStop(1, '#B91C1C');
      ctx.fillStyle = badgeGrad;
      roundRect(ctx, badgeX, badgeY, badgeWidth, badgeHeight, 10);
      ctx.fill();

      ctx.font = `900 ${Math.round(34 * logoScale)}px 'Plus Jakarta Sans', sans-serif`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('২৪', badgeX + Math.round(13 * logoScale), badgeY + Math.round(35 * logoScale));

      // Tagline
      if (config.showTagline !== false) {
        ctx.font = `700 ${Math.round(18 * logoScale)}px '${config.fontFamily}', sans-serif`;
        ctx.fillStyle = '#64748B';
        ctx.fillText('সত্যের পথে, মানুষের সাথে', logoX, logoY + Math.round(78 * logoScale));
      }

      // Top Header: Date & Source on Right with vibrant red coordination
      const topBadgeY = 70;
      const dateText = config.dateText || '০২ নভেম্বর, ২০২৬';
      const sourceText = config.quoteSource || 'সূত্র: ফেসবুক পোস্ট';

      ctx.font = `800 24px '${config.fontFamily}', sans-serif`;
      const dateW = ctx.measureText(dateText).width;
      const rightX = W - 70;

      // Vertical crimson red bar indicator
      ctx.fillStyle = '#E31E24';
      ctx.fillRect(rightX - dateW - 16, topBadgeY, 6, 26);

      // Date Text
      ctx.fillStyle = '#0F172A';
      ctx.fillText(dateText, rightX - dateW, topBadgeY + 22);

      // Source Text below Date in crimson badge style
      ctx.font = `700 18px '${config.fontFamily}', sans-serif`;
      ctx.fillStyle = '#E31E24';
      const sourceW = ctx.measureText(sourceText).width;
      ctx.fillText(sourceText, rightX - sourceW, topBadgeY + 56);

      // 5. 1st Field: Statement / Quote Typography
      const isSutonny = config.fontFamily === 'SutonnyMJ';
      const rawStatement = config.headline;
      const cleanStatement = isSutonny ? rawStatement : fixBrokenBengaliText(rawStatement);

      const quoteFontSize = config.headlineFontSize || (config.size === 'landscape' ? 42 : 48);
      const maxQuoteWidth = W - 140;
      const startQuoteY = 230;
      const quoteLineHeight = quoteFontSize * 1.38;

      drawHighlightedText(
        ctx,
        cleanStatement,
        config.highlightWords || '',
        70,
        startQuoteY,
        maxQuoteWidth,
        quoteLineHeight,
        quoteFontSize,
        config.fontFamily
      );

      // 6. 3rd Field: Lower Left Divider, Speaker Name & Designation (Shifted HIGHER UP)
      const barY = H - 335;
      const barW = 340;

      // Dual-tone bar: crimson red tip + bold black bar
      ctx.fillStyle = '#E31E24';
      ctx.fillRect(70, barY, 26, 7);
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(96, barY, barW - 26, 7);

      const speakerName = config.speakerName || 'মাসুম আহমেদ';
      ctx.font = `900 40px '${config.fontFamily}', 'Noto Serif Bengali', serif`;
      ctx.fillStyle = '#0F172A';
      ctx.fillText(speakerName, 70, barY + 54);

      // Crimson bullet before designation
      ctx.fillStyle = '#E31E24';
      ctx.beginPath();
      ctx.arc(76, barY + 93, 4.5, 0, Math.PI * 2);
      ctx.fill();

      const speakerTitle = config.speakerTitle || 'অনলাইন অ্যাক্টিভিস্ট';
      ctx.font = `700 23px '${config.fontFamily}', sans-serif`;
      ctx.fillStyle = '#475569';
      ctx.fillText(speakerTitle, 90, barY + 100);

      // 7. Bottom Dark Banner with Crimson Red Trim & Shield Emblem (Exact Match to User Reference Photo 2)
      if (config.showFooter) {
        const bannerH = 76;
        const bannerY = H - bannerH;

        // Full-width Crimson Red Top Trim on Bottom Banner
        const trimGrad = ctx.createLinearGradient(0, 0, W, 0);
        trimGrad.addColorStop(0, '#E31E24');
        trimGrad.addColorStop(0.5, '#EF4444');
        trimGrad.addColorStop(1, '#991B1B');
        ctx.fillStyle = trimGrad;
        ctx.fillRect(0, bannerY - 5, W, 5);

        // Rich Dark Banner
        const bannerGrad = ctx.createLinearGradient(0, bannerY, 0, H);
        bannerGrad.addColorStop(0, '#1C1917');
        bannerGrad.addColorStop(1, '#0C0A09');
        ctx.fillStyle = bannerGrad;
        ctx.fillRect(0, bannerY, W, bannerH);

        // Decorative Shield / Crest on Bottom Left
        const shieldW = 90;
        const shieldH = 100;
        const shieldX = 140;
        const shieldY = bannerY - 34;

        ctx.save();
        // Outer shield border in Royal Blue
        ctx.fillStyle = '#1E3A8A';
        ctx.beginPath();
        ctx.moveTo(shieldX, shieldY);
        ctx.lineTo(shieldX + shieldW, shieldY);
        ctx.lineTo(shieldX + shieldW, shieldY + shieldH * 0.65);
        ctx.lineTo(shieldX + shieldW / 2, shieldY + shieldH);
        ctx.lineTo(shieldX, shieldY + shieldH * 0.65);
        ctx.closePath();
        ctx.fill();

        // Inner Golden Accent
        const goldInset = 3;
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.moveTo(shieldX + goldInset, shieldY + goldInset);
        ctx.lineTo(shieldX + shieldW - goldInset, shieldY + goldInset);
        ctx.lineTo(shieldX + shieldW - goldInset, shieldY + shieldH * 0.65 - goldInset * 0.5);
        ctx.lineTo(shieldX + shieldW / 2, shieldY + shieldH - goldInset);
        ctx.lineTo(shieldX + goldInset, shieldY + shieldH * 0.65 - goldInset * 0.5);
        ctx.closePath();
        ctx.fill();

        // Core Red Shield Field
        const redInset = 6;
        const redShieldGrad = ctx.createLinearGradient(shieldX, shieldY, shieldX, shieldY + shieldH);
        redShieldGrad.addColorStop(0, '#E31E24');
        redShieldGrad.addColorStop(1, '#991B1B');
        ctx.fillStyle = redShieldGrad;
        ctx.beginPath();
        ctx.moveTo(shieldX + redInset, shieldY + redInset);
        ctx.lineTo(shieldX + shieldW - redInset, shieldY + redInset);
        ctx.lineTo(shieldX + shieldW - redInset, shieldY + shieldH * 0.65 - redInset * 0.5);
        ctx.lineTo(shieldX + shieldW / 2, shieldY + shieldH - redInset);
        ctx.lineTo(shieldX + redInset, shieldY + shieldH * 0.65 - redInset * 0.5);
        ctx.closePath();
        ctx.fill();

        // Golden Star & Emblem Calligraphy
        ctx.fillStyle = '#FDE047';
        ctx.font = '900 24px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('★', shieldX + shieldW / 2, shieldY + 34);
        ctx.font = '700 13px "Noto Serif Bengali", sans-serif';
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText('সত্যবার্তা', shieldX + shieldW / 2, shieldY + 66);
        ctx.restore();

        // White & Red Footer Branding Text
        ctx.save();
        ctx.font = "800 22px 'Plus Jakarta Sans', sans-serif";
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.fillText('SHOTTOBARTA24 • সত্যবার্তা২৪', W / 2 + 50, bannerY + 48);
        ctx.restore();
      }

      // 8. Anti-Fake Verification QR Badge for Quote card
      if (config.showQrVerification !== false && qrImg) {
        const qrBoxW = 206;
        const qrBoxH = 84;
        const isLeft = config.qrPosition === 'bottom-left';
        // In quote card, left has speaker info; placing it at bottom-left or bottom-right above banner
        const qrX = isLeft ? 70 : W - 70 - qrBoxW;
        const qrY = H - 76 - qrBoxH - 16;

        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.25)';
        ctx.shadowBlur = 12;
        ctx.shadowOffsetY = 4;

        ctx.fillStyle = '#FFFFFF';
        roundRect(ctx, qrX, qrY, qrBoxW, qrBoxH, 12);
        ctx.fill();

        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = 'rgba(227, 30, 36, 0.3)';
        ctx.lineWidth = 1.5;
        roundRect(ctx, qrX, qrY, qrBoxW, qrBoxH, 12);
        ctx.stroke();

        const qrSize = 68;
        ctx.drawImage(qrImg, qrX + 8, qrY + 8, qrSize, qrSize);

        const tX = qrX + qrSize + 14;
        ctx.fillStyle = '#E31E24';
        ctx.font = "900 12.5px 'Hind Siliguri', 'Plus Jakarta Sans', sans-serif";
        ctx.fillText('সত্যবার্তা২৪', tX, qrY + 24);

        ctx.fillStyle = '#0F172A';
        ctx.font = "800 15px 'Noto Serif Bengali', 'Hind Siliguri', sans-serif";
        ctx.fillText('সত্যতা যাচাই', tX, qrY + 44);

        ctx.fillStyle = '#DCFCE7';
        roundRect(ctx, tX, qrY + 54, 98, 20, 5);
        ctx.fill();

        ctx.fillStyle = '#15803D';
        ctx.font = "800 10.5px 'Hind Siliguri', sans-serif";
        ctx.fillText('✓ অফিসিয়াল কার্ড', tX + 8, qrY + 68);

        ctx.restore();
      }

      const dataUrl = canvas.toDataURL(format === 'jpeg' ? 'image/jpeg' : 'image/png', quality);
      resolve(dataUrl);
    };

    // Helper: Draw Highlighted Text with Custom Accent Words
    const drawHighlightedText = (
      ctx: CanvasRenderingContext2D,
      fullText: string,
      highlightQuery: string,
      startX: number,
      startY: number,
      maxWidth: number,
      lineHeight: number,
      fontSize: number,
      fontFamily: string,
      defaultColor: string = '#0F172A',
      highlightColor: string = '#E31E24'
    ) => {
      const cleanHighlightQuery = highlightQuery.trim().toLowerCase();
      const paragraphs = fullText.split('\n');
      let curY = startY;

      for (const paragraph of paragraphs) {
        const rawTokens: { text: string; isHighlight: boolean }[] = [];
        const parts = paragraph.split(/(\*\*[^*]+\*\*)/g);

        for (const part of parts) {
          if (!part) continue;
          if (part.startsWith('**') && part.endsWith('**')) {
            const inner = part.slice(2, -2);
            inner.split(/\s+/).forEach((w) => {
              if (w) rawTokens.push({ text: w, isHighlight: true });
            });
          } else {
            part.split(/\s+/).forEach((w) => {
              if (!w) return;
              const cleanWord = w.replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, '').toLowerCase();
              const matchesQuery =
                cleanHighlightQuery &&
                cleanWord &&
                cleanHighlightQuery.includes(cleanWord);
              rawTokens.push({ text: w, isHighlight: Boolean(matchesQuery) });
            });
          }
        }

        let lineTokens: { text: string; isHighlight: boolean; width: number }[] = [];
        let currentLineWidth = 0;

        for (let i = 0; i < rawTokens.length; i++) {
          const tok = rawTokens[i];
          ctx.font = `900 ${fontSize}px '${fontFamily}', 'Noto Serif Bengali', serif`;
          const tokW = ctx.measureText(tok.text + ' ').width;

          if (currentLineWidth + tokW > maxWidth && lineTokens.length > 0) {
            let drawX = startX;
            for (const lt of lineTokens) {
              ctx.fillStyle = lt.isHighlight ? highlightColor : defaultColor;
              ctx.fillText(lt.text, drawX, curY);
              drawX += lt.width;
            }
            curY += lineHeight;
            lineTokens = [{ ...tok, width: tokW }];
            currentLineWidth = tokW;
          } else {
            lineTokens.push({ ...tok, width: tokW });
            currentLineWidth += tokW;
          }
        }

        if (lineTokens.length > 0) {
          let drawX = startX;
          for (const lt of lineTokens) {
            ctx.fillStyle = lt.isHighlight ? highlightColor : defaultColor;
            ctx.fillText(lt.text, drawX, curY);
            drawX += lt.width;
          }
          curY += lineHeight;
        }
      }
    };

    // Helper: Render Highlighted Bengali in HTML preview
    const renderHighlightedBengali = (
      text: string,
      highlightQuery?: string,
      highlightClass: string = 'text-[#E31E24]',
      defaultClass: string = 'text-slate-900'
    ) => {
      const cleanQuery = (highlightQuery || '').trim().toLowerCase();
      const parts = text.split(/(\*\*[^*]+\*\*)/g);
      return parts.map((part, pIdx) => {
        if (!part) return null;
        if (part.startsWith('**') && part.endsWith('**')) {
          return (
            <span key={pIdx} className={highlightClass}>
              {part.slice(2, -2)}
            </span>
          );
        }
        const words = part.split(' ');
        return (
          <span key={pIdx}>
            {words.map((word, wIdx) => {
              const cleanWord = word.replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, '').toLowerCase();
              const isHighlighted =
                cleanQuery && cleanWord && cleanQuery.includes(cleanWord);
              return (
                <React.Fragment key={wIdx}>
                  <span className={isHighlighted ? highlightClass : defaultClass}>
                    {word}
                  </span>
                  {wIdx < words.length - 1 ? ' ' : ''}
                </React.Fragment>
              );
            })}
          </span>
        );
      });
    };

    // HTML / CSS live interactive preview
    const [qrDataUrl, setQrDataUrl] = useState<string>('');

    useEffect(() => {
      let isMounted = true;
      if (config.showQrVerification !== false) {
        const vUrl = generateVerificationUrl({
          headline: config.headline,
          speakerName: config.speakerName,
          sourceUrl: config.qrVerificationUrl,
        });
        generateQrDataUrl(vUrl, 180)
          .then((data) => {
            if (isMounted) setQrDataUrl(data);
          })
          .catch(() => {});
      } else {
        setQrDataUrl('');
      }
      return () => {
        isMounted = false;
      };
    }, [config.headline, config.speakerName, config.qrVerificationUrl, config.showQrVerification]);

    const isQuote = config.mode === 'quote';
    const isFactCheck = config.mode === 'fact_check';
    const isSplit = config.template === 'modern_split';
    const isBreaking = config.template === 'breaking_banner';
    const isEkattor = config.template === 'ekattor_tv_bold';
    const isKalbela = config.template === 'kalbela_tv_portrait';
    const isJamuna = config.template === 'jamuna_tv_card';
    const isSomoy = config.template === 'somoy_tv_gradient';
    const isChannel24 = config.template === 'channel24_glass_card';
    const isSutonnyPreview = config.fontFamily === 'SutonnyMJ';
    const displayHeadline = isSutonnyPreview ? config.headline : fixBrokenBengaliText(config.headline);
    const displayDescription = config.description ? (isSutonnyPreview ? config.description : fixBrokenBengaliText(config.description)) : '';
    const speakerPhoto = config.speakerPhotoUrl || config.imageUrl;

    if (isQuote) {
      // 1. DBC 24/7 NEWS STYLE (Circular Speaker & Speech Bubble Pointer on Dark Red)
      if (config.template === 'dbc_quote_circle') {
        return (
          <div className={`flex items-center justify-center select-none overflow-hidden ${className}`}>
            <div
              ref={containerRef}
              style={{
                width: `${targetSize.width}px`,
                height: `${targetSize.height}px`,
                transform: `scale(${previewScale})`,
                transformOrigin: 'top center',
                fontFamily: `'${config.fontFamily}', 'Noto Serif Bengali', 'Hind Siliguri', sans-serif`,
              }}
              className="relative shrink-0 bg-gradient-to-br from-[#6A0508] via-[#450204] to-[#200002] shadow-2xl overflow-hidden text-white flex flex-col justify-between p-14 border border-red-950"
            >
              {/* Dot Matrix Pattern Overlay */}
              <div
                className="absolute inset-0 pointer-events-none opacity-15"
                style={{
                  backgroundImage: 'radial-gradient(circle, #ffffff 1.5px, transparent 1.5px)',
                  backgroundSize: '28px 28px',
                }}
              />

              {/* Top Header: DBC 24/7 Style Logo */}
              <div className="flex items-start justify-between z-20">
                <div className="flex flex-col items-start">
                  <span className="font-sans font-black text-4xl text-white tracking-wide">
                    SHOTTOBARTA
                  </span>
                  <div className="mt-1 bg-[#E31E24] px-3.5 py-1 rounded-sm text-white font-sans font-black text-[11px] tracking-widest uppercase">
                    24/7 NEWS
                  </div>
                </div>

                {/* Right Date */}
                <div className="flex flex-col items-end text-slate-300 text-sm font-semibold font-serif-bn">
                  <span>{config.dateText || '১০ নভেম্বর ২০২৬ | মঙ্গলবার'}</span>
                  <span className="text-white font-bold text-xs font-sans tracking-wide mt-0.5">সত্যবার্তা২৪ • SHOTTOBARTA24</span>
                </div>
              </div>

              {/* Mid Body: Statement on Left + Circular Speaker on Right */}
              <div className="flex items-center justify-between z-20 my-auto gap-8">
                {/* Statement on Left */}
                <div className="max-w-[52%]">
                  <h2
                    style={{
                      fontSize: `${config.headlineFontSize || (config.size === 'landscape' ? 42 : 46)}px`,
                      lineHeight: '1.42',
                    }}
                    className="font-serif-bn font-black tracking-tight whitespace-pre-line text-white drop-shadow-md"
                  >
                    {renderHighlightedBengali(displayHeadline, config.highlightWords, 'text-[#FDE047]', 'text-white')}
                  </h2>
                </div>

                {/* Circular Speaker Cutout with White Border & Speech Pointer */}
                <div className="relative shrink-0">
                  {/* Speech Bubble Pointer Arrow pointing into the quote */}
                  <div className="absolute -left-10 top-1/2 -translate-y-1/2 w-0 h-0 border-t-[22px] border-t-transparent border-b-[22px] border-b-transparent border-r-[44px] border-r-white z-30 drop-shadow-md" />

                  {/* Circular Speaker Frame */}
                  <div className="w-[440px] h-[440px] rounded-full border-[10px] border-white shadow-2xl overflow-hidden bg-neutral-900 relative z-20">
                    {speakerPhoto ? (
                      <img
                        src={speakerPhoto}
                        alt={config.speakerName || 'বক্তা'}
                        style={{
                          transform: `scale(${config.imageScale || 1}) translate(${config.imagePositionX || 0}px, ${config.imagePositionY || 0}px)`,
                        }}
                        className="w-full h-full object-cover object-top"
                        onError={(e) => {
                          const imgEl = e.currentTarget;
                          if (config.speakerOriginalPhotoUrl && imgEl.src !== config.speakerOriginalPhotoUrl) {
                            imgEl.src = config.speakerOriginalPhotoUrl;
                          }
                        }}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400 font-bold">
                        বক্তার ছবি
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Bottom Row: Speaker Name & Designation on Left */}
              <div className="z-20 flex items-end justify-between pt-4 border-t border-red-500/20">
                <div className="flex flex-col items-start">
                  <h3 className="font-serif-bn font-black text-4xl text-white tracking-tight">
                    {config.speakerName || 'হাসনাত আব্দুল্লাহ'}
                  </h3>
                  <p className="font-sans font-bold text-2xl text-slate-200 mt-1">
                    {config.speakerTitle || 'সংসদ সদস্য'}
                  </p>
                </div>

                {/* Anti-Fake Verification QR Badge */}
                {config.showQrVerification !== false && qrDataUrl && (
                  <div className="flex items-center gap-2 p-2 bg-white/95 text-slate-900 rounded-lg shadow-xl backdrop-blur-xs">
                    <img src={qrDataUrl} alt="QR" className="w-12 h-12 rounded bg-white p-0.5 shrink-0" />
                    <div className="text-left text-[11px] leading-tight">
                      <span className="font-black text-[#E31E24] block">সত্যবার্তা২৪</span>
                      <span className="font-bold text-slate-800">অফিসিয়াল কার্ড</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      }

      // 2. KALBELA PREMIUM WHITE QUOTE STYLE (Clean White, Red Quote Mark & Curved Ribbons)
      if (config.template === 'kalbela_white_quote') {
        return (
          <div className={`flex items-center justify-center select-none overflow-hidden ${className}`}>
            <div
              ref={containerRef}
              style={{
                width: `${targetSize.width}px`,
                height: `${targetSize.height}px`,
                transform: `scale(${previewScale})`,
                transformOrigin: 'top center',
                fontFamily: `'${config.fontFamily}', 'Noto Serif Bengali', 'Hind Siliguri', sans-serif`,
              }}
              className="relative shrink-0 bg-white shadow-2xl overflow-hidden text-slate-900 flex flex-col justify-between p-14 border border-slate-200"
            >
              {/* Dynamic Curved Red & Black Ribbon Waves along Bottom Right */}
              <svg viewBox="0 0 500 220" className="absolute right-0 bottom-0 w-[640px] h-[280px] pointer-events-none z-10">
                <path d="M 0,220 Q 200,80 500,120 L 500,220 Z" fill="#0F172A" />
                <path d="M 40,220 Q 240,60 500,90 L 500,170 Q 300,130 110,220 Z" fill="#E31E24" />
              </svg>

              {/* Speaker Bust Cutout rising from bottom-right over the waves */}
              <div className="absolute right-6 bottom-0 w-[500px] h-[580px] flex items-end justify-center pointer-events-none z-20 overflow-hidden">
                {speakerPhoto ? (
                  <img
                    src={speakerPhoto}
                    alt={config.speakerName || 'বক্তা'}
                    style={{
                      transform: `scale(${config.imageScale || 1}) translate(${config.imagePositionX || 0}px, ${config.imagePositionY || 0}px)`,
                    }}
                    className="max-h-[560px] max-w-[480px] w-auto h-auto object-contain filter drop-shadow-[0_20px_28px_rgba(15,23,42,0.25)]"
                    onError={(e) => {
                      const imgEl = e.currentTarget;
                      if (config.speakerOriginalPhotoUrl && imgEl.src !== config.speakerOriginalPhotoUrl) {
                        imgEl.src = config.speakerOriginalPhotoUrl;
                      }
                    }}
                  />
                ) : (
                  <div className="w-64 h-80 rounded-t-full bg-slate-200 flex items-center justify-center text-slate-400 font-bold mb-6">
                    বক্তার ছবি
                  </div>
                )}
              </div>

              {/* Top Header: Red Quote Mark Left, Kalbela Style Logo Right */}
              <div className="flex items-start justify-between z-20">
                <div className="text-[#E31E24] text-8xl font-black font-serif leading-none select-none">
                  “
                </div>

                <div className="flex items-center gap-2">
                  <span className="font-serif-bn font-black text-4xl text-slate-900 tracking-tight">
                    সত্যবার্তা
                  </span>
                  <div className="w-8 h-8 rounded-full bg-[#E31E24] flex items-center justify-center text-white font-black text-xs">
                    ২৪
                  </div>
                </div>
              </div>

              {/* Center Statement with Red Highlighted Words */}
              <div className="z-20 max-w-[94%] mt-2 mb-auto">
                <h2
                  style={{
                    fontSize: `${config.headlineFontSize || (config.size === 'landscape' ? 42 : 46)}px`,
                    lineHeight: '1.45',
                  }}
                  className="font-serif-bn font-black tracking-tight whitespace-pre-line text-slate-900"
                >
                  {renderHighlightedBengali(displayHeadline, config.highlightWords, 'text-[#E31E24]', 'text-slate-900')}
                </h2>
              </div>

              {/* Bottom Left: Speaker Info & Date Pill */}
              <div className="z-20 flex flex-col items-start mb-4 max-w-[55%]">
                <h3 className="font-serif-bn font-black text-4xl text-[#E31E24] tracking-tight">
                  {config.speakerName || 'মো. আমিনুল ইসলাম'}
                </h3>
                <p className="font-sans font-bold text-xl text-slate-900 mt-1">
                  {config.speakerTitle || 'চিফ প্রসিকিউটর'}
                </p>
                {config.quoteSource && (
                  <p className="font-sans font-semibold text-base text-slate-600 mt-0.5">
                    {config.quoteSource}
                  </p>
                )}

                {/* Date Pill Tab */}
                <div className="mt-4 bg-slate-950 text-white font-sans font-bold text-sm px-4 py-1.5 rounded-md shadow-xs">
                  {config.dateText || '১০ নভেম্বর ২০২৬'}
                </div>
              </div>

              {/* Anti-Fake Verification QR Badge */}
              {config.showQrVerification !== false && qrDataUrl && (
                <div className="absolute bottom-6 right-6 z-30 flex items-center gap-2 p-2 bg-white/95 text-slate-900 rounded-lg shadow-xl border border-slate-200">
                  <img src={qrDataUrl} alt="QR" className="w-12 h-12 rounded bg-white p-0.5 shrink-0" />
                  <div className="text-left text-[11px] leading-tight">
                    <span className="font-black text-[#E31E24] block">সত্যবার্তা২৪</span>
                    <span className="font-bold text-slate-800">অফিসিয়াল কার্ড</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      }

      // 3. MODERN FLOATING CARD STYLE (Green Rounded Card with Golden Accents & Overlap)
      if (config.template === 'modern_card_speech') {
        return (
          <div className={`flex items-center justify-center select-none overflow-hidden ${className}`}>
            <div
              ref={containerRef}
              style={{
                width: `${targetSize.width}px`,
                height: `${targetSize.height}px`,
                transform: `scale(${previewScale})`,
                transformOrigin: 'top center',
                fontFamily: `'${config.fontFamily}', 'Noto Serif Bengali', 'Hind Siliguri', sans-serif`,
              }}
              className="relative shrink-0 bg-gradient-to-b from-slate-900 via-slate-950 to-black shadow-2xl overflow-hidden text-white flex flex-col justify-between p-10 border border-slate-800"
            >
              {/* Top Centered Brand Header */}
              <div className="text-center z-20">
                <span className="font-sans font-black text-sm tracking-widest uppercase text-slate-400">
                  সত্যবার্তা২৪ / SHOTTOBARTA24
                </span>
              </div>

              {/* Giant Faint Watermark Quote in Top Right */}
              <div className="absolute right-8 top-12 text-white/5 font-serif text-9xl font-black pointer-events-none select-none">
                ”
              </div>

              {/* Floating Green Container Box */}
              <div className="relative z-20 my-auto bg-gradient-to-br from-[#065F46] via-[#047857] to-[#022C22] rounded-[36px] shadow-2xl border border-white/20 p-12 text-white overflow-hidden">
                {/* Golden Quotation Mark */}
                <div className="text-amber-400 font-serif text-7xl font-black leading-none mb-3">
                  “
                </div>

                {/* Statement inside Card with Golden Yellow Highlight */}
                <div className="max-w-[85%]">
                  <h2
                    style={{
                      fontSize: `${config.headlineFontSize || (config.size === 'landscape' ? 42 : 46)}px`,
                      lineHeight: '1.42',
                    }}
                    className="font-serif-bn font-black tracking-tight whitespace-pre-line text-white"
                  >
                    {renderHighlightedBengali(displayHeadline, config.highlightWords, 'text-yellow-300 font-black', 'text-white')}
                  </h2>
                </div>

                {/* Golden Divider Line */}
                <div className="w-44 h-1 bg-amber-400 rounded-full my-6" />

                {/* Speaker Attribution */}
                <div>
                  <h3 className="font-serif-bn font-black text-3xl text-amber-300 tracking-tight">
                    — {config.speakerName || 'বক্তার নাম'}
                  </h3>
                  {config.speakerTitle && (
                    <p className="font-sans font-bold text-lg text-emerald-200 mt-0.5">
                      {config.speakerTitle}
                    </p>
                  )}
                </div>
              </div>

              {/* Overlapping Speaker Cutout on Bottom-Right */}
              <div className="absolute right-4 bottom-4 w-[480px] h-[560px] flex items-end justify-center pointer-events-none z-30 overflow-hidden">
                {speakerPhoto ? (
                  <img
                    src={speakerPhoto}
                    alt={config.speakerName || 'বক্তা'}
                    style={{
                      transform: `scale(${config.imageScale || 1}) translate(${config.imagePositionX || 0}px, ${config.imagePositionY || 0}px)`,
                    }}
                    className="max-h-[540px] max-w-[460px] w-auto h-auto object-contain filter drop-shadow-[0_25px_35px_rgba(0,0,0,0.65)]"
                    onError={(e) => {
                      const imgEl = e.currentTarget;
                      if (config.speakerOriginalPhotoUrl && imgEl.src !== config.speakerOriginalPhotoUrl) {
                        imgEl.src = config.speakerOriginalPhotoUrl;
                      }
                    }}
                  />
                ) : (
                  <div className="w-64 h-80 rounded-t-full bg-slate-800/80 border-2 border-emerald-500/30 flex items-center justify-center text-slate-400 font-bold mb-4">
                    বক্তার ছবি
                  </div>
                )}
              </div>

              {/* Anti-Fake Verification QR Badge */}
              {config.showQrVerification !== false && qrDataUrl && (
                <div className="relative z-30 flex items-center gap-2 p-2 bg-slate-900/90 text-white rounded-lg border border-slate-700 w-fit">
                  <img src={qrDataUrl} alt="QR" className="w-10 h-10 rounded bg-white p-0.5 shrink-0" />
                  <div className="text-left text-[10px] leading-tight pr-1">
                    <span className="font-black text-[#E31E24] block">সত্যবার্তা২৪</span>
                    <span className="font-bold text-slate-300">ভেরিফাইড কার্ড</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      }

      // 4. ORIGINAL SPOTLIGHT QUOTE (Sunset Halo & Bottom Dark Banner)
      return (
        <div className={`flex items-center justify-center select-none overflow-hidden ${className}`}>
          <div
            ref={containerRef}
            style={{
              width: `${targetSize.width}px`,
              height: `${targetSize.height}px`,
              transform: `scale(${previewScale})`,
              transformOrigin: 'top center',
              fontFamily: `'${config.fontFamily}', 'Noto Serif Bengali', 'Hind Siliguri', sans-serif`,
            }}
            className="relative shrink-0 bg-gradient-to-b from-white via-slate-50 to-slate-100 shadow-2xl overflow-hidden text-slate-900 flex flex-col justify-between p-14 border border-slate-200"
          >
            {/* Top Crimson Red Accent Bar */}
            <div className="absolute top-0 left-0 w-full h-2.5 bg-gradient-to-r from-[#0B2C6B] via-[#E31E24] to-[#B91C1C] z-30" />

            {/* Right Vertical Watermark with subtle red tint */}
            <div className="absolute right-3 top-1/2 -translate-y-1/2 rotate-90 origin-right text-red-500/20 font-sans text-xl font-bold tracking-widest pointer-events-none select-none uppercase">
              SHOTTOBARTA24
            </div>

            {/* Warm Sunset-Red Halo Glow behind speaker */}
            <div
              className="absolute right-4 bottom-4 w-[520px] h-[520px] rounded-full pointer-events-none"
              style={{
                background:
                  'radial-gradient(circle, rgba(254, 240, 138, 0.95) 0%, rgba(245, 158, 11, 0.82) 28%, rgba(234, 88, 12, 0.52) 58%, rgba(227, 30, 36, 0.25) 80%, transparent 100%)',
              }}
            />

            {/* Speaker Photo in Bottom Right */}
            <div className="absolute right-0 bottom-0 w-[560px] h-[680px] flex items-end justify-center pointer-events-none z-10 overflow-hidden">
              {speakerPhoto ? (
                <div className="w-full h-full flex items-end justify-center">
                  <img
                    src={speakerPhoto}
                    alt={config.speakerName || 'বক্তা'}
                    style={{
                      transform: `scale(${config.imageScale || 1}) translate(${config.imagePositionX || 0}px, ${config.imagePositionY || 0}px)`,
                    }}
                    className="max-h-[640px] max-w-[540px] w-auto h-auto object-contain filter drop-shadow-[0_18px_32px_rgba(15,23,42,0.22)] transition-transform duration-200"
                    onError={(e) => {
                      const imgEl = e.currentTarget;
                      if (config.speakerOriginalPhotoUrl && imgEl.src !== config.speakerOriginalPhotoUrl) {
                        imgEl.src = config.speakerOriginalPhotoUrl;
                      }
                    }}
                  />
                </div>
              ) : (
                <div className="w-72 h-96 rounded-t-full bg-slate-200/80 border-4 border-slate-300 flex items-center justify-center text-slate-400 font-bold mb-10">
                  বক্তার ছবি যুক্ত করুন
                </div>
              )}
            </div>

            {/* Top Header: Branding Left, Date & Source Right */}
            <div className="flex items-start justify-between z-20">
              {/* Left Logo */}
              <div className="flex flex-col items-start">
                <div className="flex items-center gap-3">
                  <span className="font-serif-bn font-black text-5xl text-[#0B2C6B] tracking-tight">
                    সত্যবার্তা
                  </span>
                  <span className="font-sans font-black text-2xl px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#E31E24] to-[#B91C1C] text-white shadow-md">
                    ২৪
                  </span>
                </div>
                {config.showTagline !== false && (
                  <span className="text-sm font-bold text-slate-500 mt-1">
                    সত্যের পথে, মানুষের সাথে
                  </span>
                )}
              </div>

              {/* Right Date & Source (Exact User Reference Layout) */}
              <div className="flex flex-col items-end">
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-6 bg-[#E31E24] rounded-xs inline-block" />
                  <span className="font-bold text-slate-900 text-xl font-serif-bn">
                    {config.dateText || '০২ নভেম্বর, ২০২৬'}
                  </span>
                </div>
                <span className="text-sm font-bold text-[#E31E24] mt-1">
                  {config.quoteSource || 'সূত্র: ফেসবুক পোস্ট'}
                </span>
              </div>
            </div>

            {/* Upper / Mid: 1st Field - Statement Text */}
            <div className="z-20 max-w-[92%] mt-6 mb-auto">
              <h2
                style={{
                  fontSize: `${config.headlineFontSize || (config.size === 'landscape' ? 44 : 50)}px`,
                  lineHeight: '1.38',
                }}
                className="font-serif-bn font-black tracking-tight whitespace-pre-line"
              >
                {renderHighlightedBengali(displayHeadline, config.highlightWords)}
              </h2>
            </div>

            {/* Bottom Left: 3rd Field - Divider, Speaker Name & Designation */}
            <div className="z-20 flex flex-col items-start mb-24 max-w-[55%]">
              <div className="w-80 h-2 bg-slate-950 rounded-full mb-3.5 shadow-xs flex items-center overflow-hidden">
                <span className="w-6 h-full bg-[#E31E24] inline-block" />
              </div>
              <h3 className="font-serif-bn font-black text-4xl text-slate-950 tracking-tight">
                {config.speakerName || 'মাসুম আহমেদ'}
              </h3>
              <div className="flex items-center gap-2 mt-1">
                <span className="w-2.5 h-2.5 rounded-full bg-[#E31E24]" />
                <p className="font-sans font-bold text-xl text-slate-700">
                  {config.speakerTitle || 'অনলাইন অ্যাক্টিভিস্ট'}
                </p>
              </div>
            </div>

            {/* Bottom Dark Banner & Shield Emblem with Crimson Red Top Trim */}
            {config.showFooter && (
              <div className="absolute left-0 bottom-0 w-full h-[76px] bg-[#18181B] z-20 flex items-center justify-center border-t-4 border-[#E31E24]">
                <div className="absolute left-[140px] -top-[34px] w-[90px] h-[100px] drop-shadow-md">
                  <svg viewBox="0 0 90 100" className="w-full h-full">
                    <polygon points="0,0 90,0 90,65 45,100 0,65" fill="#1E3A8A" />
                    <polygon points="3,3 87,3 87,63 45,96 3,63" fill="#F59E0B" />
                    <polygon points="6,6 84,6 84,61 45,92 6,61" fill="#DC2626" />
                    <text x="45" y="34" fill="#FDE047" fontSize="24" fontWeight="900" textAnchor="middle">★</text>
                    <text x="45" y="66" fill="#FFFFFF" fontSize="13" fontWeight="700" fontFamily="Noto Serif Bengali, serif" textAnchor="middle">সত্যবার্তা</text>
                  </svg>
                </div>

                <span className="text-white font-sans font-extrabold text-[22px] tracking-wide ml-20 flex items-center gap-1">
                  <span>SHOTTOBARTA</span>
                  <span className="text-[#E31E24]">24</span>
                </span>
              </div>
            )}

            {/* Anti-Fake Verification QR Badge */}
            {config.showQrVerification !== false && qrDataUrl && (
              <div
                className={`absolute z-25 flex items-center gap-2.5 p-2 bg-white/98 text-slate-900 rounded-xl shadow-2xl border border-red-500/30 backdrop-blur-md transition-all ${
                  config.qrPosition === 'bottom-left' ? 'bottom-24 left-14' : 'bottom-24 right-14'
                }`}
              >
                <img
                  src={qrDataUrl}
                  alt="ফটোকার্ড সত্যতা যাচাই QR কোড"
                  className="w-16 h-16 rounded-md bg-white p-0.5 border border-neutral-200 shrink-0"
                />
                <div className="flex flex-col text-left pr-2 select-none">
                  <span className="text-[11px] font-black tracking-tight text-[#E31E24]">
                    সত্যবার্তা২৪
                  </span>
                  <span className="text-xs font-black text-slate-900 leading-tight">
                    সত্যতা যাচাই
                  </span>
                  <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-md">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                    অফিসিয়াল কার্ড
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      );
    }

    return (
      <div className={`flex items-center justify-center select-none overflow-hidden ${className}`}>
        <div
          ref={containerRef}
          style={{
            width: `${targetSize.width}px`,
            height: `${targetSize.height}px`,
            transform: `scale(${previewScale})`,
            transformOrigin: 'top center',
            fontFamily: `'${config.fontFamily}', 'Noto Serif Bengali', 'Hind Siliguri', sans-serif`,
          }}
          className="relative shrink-0 bg-neutral-900 shadow-2xl overflow-hidden text-white"
        >
          {/* Background Image Layer */}
          <div
            className="absolute inset-0 bg-cover bg-center transition-transform duration-200"
            style={{
              backgroundImage: `url(${config.imageUrl})`,
              transform: `scale(${config.imageScale || 1}) translate(${config.imagePositionX || 0}px, ${config.imagePositionY || 0}px)`,
              height: isSplit || isEkattor ? '58%' : '100%',
            }}
          />

          {/* Overlays */}
          {isFactCheck ? (
            <div className="absolute inset-0 bg-radial from-red-900/60 via-red-950/80 to-slate-950/95 pointer-events-none" />
          ) : isSplit ? (
            <div className="absolute bottom-0 inset-x-0 h-[42%] bg-[#151515] border-t-8 border-[#E31E24]" />
          ) : isEkattor ? (
            <>
              {/* Lower 42% Panel */}
              <div className="absolute bottom-0 inset-x-0 h-[42%] bg-gradient-to-b from-[#880006] via-[#560004] to-[#1A0002] flex flex-col justify-between overflow-hidden">
                {/* Globe lines watermark */}
                <svg className="absolute inset-0 w-full h-full opacity-10 pointer-events-none" viewBox="0 0 1000 600">
                  <circle cx="500" cy="300" r="140" fill="none" stroke="#FFFFFF" strokeWidth="2" />
                  <circle cx="500" cy="300" r="260" fill="none" stroke="#FFFFFF" strokeWidth="2" />
                  <circle cx="500" cy="300" r="380" fill="none" stroke="#FFFFFF" strokeWidth="2" />
                  <line x1="0" y1="300" x2="1000" y2="300" stroke="#FFFFFF" strokeWidth="2" />
                </svg>
              </div>

              {/* Glowing divider line across at 58% */}
              <div className="absolute top-[58%] inset-x-0 h-1.5 bg-gradient-to-r from-[#E31E24] via-[#FFD700] to-[#E31E24] -translate-y-1/2 z-10 shadow-lg" />

              {/* Centered Rectangular Channel Badge */}
              <div className="absolute top-[58%] left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 w-[248px] h-[74px] bg-gradient-to-b from-[#E31E24] to-[#990000] border-2 border-white rounded-xl shadow-2xl flex flex-col items-center justify-center select-none">
                <div className="flex items-center gap-2">
                  <span className="font-serif-bn font-black text-2xl text-white">সত্যবার্তা</span>
                  <span className="bg-[#FFD700] text-slate-900 font-sans font-black text-xs px-2 py-0.5 rounded-md">HD</span>
                </div>
                <span className="font-sans text-xs text-white/90 font-bold tracking-wider mt-0.5">SHOTTOBARTA24</span>
              </div>
            </>
          ) : isKalbela ? (
            <>
              {/* Smooth deep burgundy gradient */}
              <div className="absolute inset-0 bg-gradient-to-t from-[#140002] via-[#480005]/95 via-35% to-transparent pointer-events-none" />

              {/* Top-left date capsule pill */}
              <div className="absolute top-12 left-14 z-20 bg-white text-slate-900 font-bold px-6 py-2 rounded-full shadow-xl text-lg flex items-center select-none">
                {config.datePillText || config.dateText || '১০ নভেম্বর, ২০২৬'}
              </div>

              {/* Center circular emblem badge */}
              <div className="absolute top-[63%] left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 w-24 h-24 rounded-full bg-white border-4 border-[#DC2626] shadow-2xl flex items-center justify-center select-none">
                <div className="w-[72px] h-[72px] rounded-full bg-gradient-to-br from-[#E31E24] to-[#990000] flex items-center justify-center text-white font-sans font-black text-3xl shadow-inner">
                  ২৪
                </div>
              </div>
            </>
          ) : isJamuna ? (
            <>
              <div className="absolute bottom-0 inset-x-0 h-[38%] bg-gradient-to-b from-[#5A0005] to-[#150002] border-t-6 border-[#E31E24]" />
              <div className="absolute top-12 left-14 z-20 flex items-center bg-black/60 rounded-lg overflow-hidden border border-white/20 select-none">
                <span className="bg-[#E31E24] text-white font-serif-bn font-black text-xl px-3 py-1">সত্যবার্তা</span>
                <span className="text-white font-sans font-black text-lg px-2.5 py-1">২৪</span>
              </div>
            </>
          ) : isSomoy ? (
            <>
              <div className="absolute inset-0 bg-gradient-to-br from-transparent via-[#800006]/85 to-[#0A0002] pointer-events-none" />
              <div className="absolute top-12 right-14 z-20 flex items-center gap-2 bg-[#E31E24] text-white px-4 py-1.5 rounded-lg shadow-lg font-bold text-sm">
                <span>✓ ভেরিফাইড সংবাদ</span>
              </div>
            </>
          ) : isChannel24 ? (
            <div className="absolute inset-0 bg-gradient-to-t from-[#050A19] via-[#0F172A]/75 to-transparent pointer-events-none" />
          ) : (
            <div
              className="absolute inset-0 bg-linear-to-t from-black/95 via-black/60 to-black/25 pointer-events-none"
              style={{
                opacity: (config.bgOverlayDarkness || 0.65) / 0.65,
              }}
            />
          )}

          {/* Top Header Cinematic Vignette (skip on Ekattor) */}
          {!isEkattor && (
            <div className="absolute top-0 inset-x-0 h-64 bg-gradient-to-b from-black/85 via-black/40 to-transparent pointer-events-none z-5" />
          )}

          {/* Top Bar: Brand Logo & Category Badge (Hidden for Ekattor and Kalbela) */}
          {!isEkattor && !isKalbela && (
            <div
              className={`absolute top-12 inset-x-14 flex items-start justify-between z-10 ${
                config.logoPosition === 'top-right' ? 'flex-row-reverse' : 'flex-row'
              }`}
            >
              {config.showLogo && (() => {
              const bgStyle = config.logoBgStyle || 'clean';
              const isClean = bgStyle === 'clean' || bgStyle === 'transparent';
              const isRedPlate = bgStyle === 'red';
              const isDarkPlate = bgStyle === 'dark';
              const isNavyPlate = bgStyle === 'navy';
              const isWhiteGlass = bgStyle === 'white_glass';
              const isRibbonPlate = bgStyle === 'ribbon';
              const isGoldPlate = bgStyle === 'gold';
              const hasPlate = !isClean && config.logoHighlight !== false;
              const showTagline = config.showTagline !== false;
              const size = config.logoSize || 'normal';

              const titleSizeClass = size === 'compact' ? 'text-4xl' : size === 'large' ? 'text-6xl' : 'text-5xl';
              const badgeSizeClass = size === 'compact' ? 'text-xl px-2.5 py-1' : size === 'large' ? 'text-3xl px-4 py-2' : 'text-2xl px-3.5 py-1.5';
              const taglineSizeClass = size === 'compact' ? 'text-xs' : size === 'large' ? 'text-base' : 'text-sm';

              return (
                <div
                  className={`flex flex-col transition-all ${
                    config.logoPosition === 'top-right' ? 'items-end' : 'items-start'
                  } ${
                    hasPlate && isRedPlate
                      ? 'bg-gradient-to-r from-[#E31E24] via-[#D91B21] to-[#B91C1C] px-5 py-3 rounded-2xl border-2 border-white/40 shadow-2xl ring-2 ring-black/40 border-l-4 border-l-white'
                      : hasPlate && isNavyPlate
                      ? 'bg-slate-950/90 backdrop-blur-md px-5 py-3 rounded-2xl border border-sky-400/40 shadow-2xl ring-1 ring-black/50 border-l-4 border-l-sky-400'
                      : hasPlate && isWhiteGlass
                      ? 'bg-white/92 backdrop-blur-md px-5 py-3 rounded-2xl border border-white shadow-2xl ring-1 ring-black/10 border-l-4 border-l-[#E31E24]'
                      : hasPlate && isRibbonPlate
                      ? 'bg-neutral-950/85 backdrop-blur-md px-5 py-3 rounded-2xl border border-white/20 shadow-2xl ring-1 ring-black/50 border-t-4 border-t-[#E31E24]'
                      : hasPlate && isGoldPlate
                      ? 'bg-neutral-950/90 backdrop-blur-md px-5 py-3 rounded-2xl border border-amber-500/50 shadow-2xl ring-1 ring-black/50 border-l-4 border-l-amber-500'
                      : hasPlate && isDarkPlate
                      ? 'bg-neutral-950/85 backdrop-blur-md px-5 py-3 rounded-2xl border border-white/25 shadow-2xl ring-1 ring-black/50 border-l-4 border-l-[#E31E24]'
                      : ''
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`font-serif-bn font-black ${titleSizeClass} tracking-tight ${
                        isWhiteGlass ? 'text-slate-900' : 'text-white drop-shadow-[0_4px_10px_rgba(0,0,0,0.9)]'
                      }`}
                    >
                      সত্যবার্তা
                    </span>
                    <span
                      style={{
                        backgroundColor:
                          hasPlate && isRedPlate
                            ? '#FFFFFF'
                            : isGoldPlate
                            ? '#F59E0B'
                            : config.accentColor || '#E31E24',
                        color: hasPlate && isRedPlate ? '#E31E24' : '#FFFFFF',
                      }}
                      className={`font-sans font-black ${badgeSizeClass} rounded-xl shadow-xl border border-white/25`}
                    >
                      ২৪
                    </span>
                  </div>
                  {showTagline && (
                    <span
                      className={`${taglineSizeClass} font-bold mt-1 tracking-wide ${
                        isWhiteGlass
                          ? 'text-slate-700'
                          : 'text-white/95 drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]'
                      }`}
                    >
                      সত্যের পথে, মানুষের সাথে
                    </span>
                  )}
                </div>
              );
            })()}

            <div className={`flex flex-col gap-1.5 ${config.logoPosition === 'top-right' ? 'items-start' : 'items-end'}`}>
              {config.showCategory && config.categoryName && (
                <div
                  style={{
                    backgroundColor: isFactCheck ? '#0F172A' : (config.accentColor || '#E31E24'),
                  }}
                  className="text-base font-bold px-4 py-1.5 rounded uppercase tracking-wider shadow-md text-white border border-white/10"
                >
                  {config.categoryName}
                </div>
              )}
              {config.showDate && config.dateText && (
                <span className="text-xs font-semibold text-white/80 drop-shadow-xs">
                  {config.dateText}
                </span>
              )}
            </div>
          </div>
          )}

          {/* Fact Check Stamp (Exact Rumor-Scanner Style from User's Reference Picture) */}
          {isFactCheck && (
            <div className="absolute right-4 top-[26%] z-25 pointer-events-none select-none flex items-center justify-center">
              <div className="relative w-80 h-80 flex items-center justify-center">
                {/* 1. Circular Rubber Stamp Seal Watermark */}
                <svg className="absolute inset-0 w-full h-full" viewBox="0 0 280 280">
                  <defs>
                    <path
                      id="stamp-top-arc"
                      d="M 32,140 A 108,108 0 0,1 248,140"
                      fill="none"
                    />
                    <path
                      id="stamp-bottom-arc"
                      d="M 248,140 A 108,108 0 0,1 32,140"
                      fill="none"
                    />
                    <radialGradient id="stamp-bg-grad" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="#5B0508" stopOpacity="0.45" />
                      <stop offset="75%" stopColor="#3A0204" stopOpacity="0.8" />
                      <stop offset="100%" stopColor="#1C0002" stopOpacity="0.95" />
                    </radialGradient>
                  </defs>

                  {/* Stamp Circular Background */}
                  <circle cx="140" cy="140" r="126" fill="url(#stamp-bg-grad)" />

                  {/* Concentric Stamp Rings */}
                  <circle cx="140" cy="140" r="126" fill="none" stroke="#4A0507" strokeWidth="5" />
                  <circle cx="140" cy="140" r="118" fill="none" stroke="#DC2626" strokeWidth="2" strokeOpacity="0.75" />
                  <circle cx="140" cy="140" r="104" fill="none" stroke="#DC2626" strokeWidth="2" strokeDasharray="8 6" strokeOpacity="0.7" />
                  <circle cx="140" cy="140" r="92" fill="none" stroke="#4A0507" strokeWidth="3" />

                  {/* Arced Text Top: SHOTTOBARTA24 */}
                  <text fill="#DC2626" fontSize="13.5" fontWeight="900" letterSpacing="0.14em">
                    <textPath href="#stamp-top-arc" startOffset="50%" textAnchor="middle">
                      SHOTTOBARTA24
                    </textPath>
                  </text>

                  {/* Center Monogram */}
                  <text x="140" y="125" fill="#DC2626" fillOpacity="0.45" fontSize="42" fontWeight="900" textAnchor="middle">
                    ২৪
                  </text>

                  {/* Arced Text Bottom: তথ্য যাচাই • VERIFIED */}
                  <text fill="#DC2626" fontSize="12" fontWeight="800" letterSpacing="0.12em">
                    <textPath href="#stamp-bottom-arc" startOffset="50%" textAnchor="middle">
                      তথ্য যাচাই • VERIFIED
                    </textPath>
                  </text>
                </svg>

                {/* 2. Diagonal Red Ribbon Banner cutting across circle at -24deg (Exact user reference!) */}
                <div
                  className="absolute z-20 transform -rotate-[24deg] flex items-center justify-center filter drop-shadow-[0_14px_28px_rgba(0,0,0,0.9)]"
                  style={{ width: '380px' }}
                >
                  <div className="relative w-full py-3 bg-gradient-to-r from-red-800 via-[#DC2626] to-red-900 border-t border-white/40 border-b border-black/40 flex items-center justify-center shadow-2xl">
                    {/* Left Inward Chevron Notch cut `<` */}
                    <div
                      className="absolute left-0 top-0 bottom-0 w-6 bg-transparent"
                      style={{
                        clipPath: 'polygon(0 0, 100% 0, 100% 100%, 0 100%, 80% 50%)',
                      }}
                    />
                    {/* Stamped Text: FACT CHECK */}
                    <span className="font-sans font-black text-4xl tracking-[0.16em] text-neutral-950 uppercase select-none drop-shadow-[0_1px_1px_rgba(255,255,255,0.4)]">
                      FACT CHECK
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Bottom News Body Container */}
          {isEkattor ? (
            <div className="absolute bottom-0 inset-x-0 z-20 flex flex-col justify-between h-[42%] pt-14 pb-0">
              <div className="px-14 flex flex-col items-center justify-center text-center my-auto space-y-3">
                {/* Two-Tone Headline */}
                <h2
                  style={{
                    fontSize: `${config.headlineFontSize || (config.size === 'landscape' ? 44 : 52)}px`,
                    lineHeight: '1.28',
                  }}
                  className="font-serif-bn font-black tracking-tight drop-shadow-[0_4px_14px_rgba(0,0,0,0.9)] max-w-4xl"
                >
                  {displayHeadline.split('\n').map((line, idx) => (
                    <span
                      key={idx}
                      className="block"
                      style={{
                        color:
                          idx === 1 || (displayHeadline.split('\n').length === 1 && config.highlightWords && line.includes(config.highlightWords))
                            ? config.headlineHighlightColor || '#FFE600'
                            : idx === 0
                            ? '#FFFFFF'
                            : config.headlineHighlightColor || '#FFE600',
                      }}
                    >
                      {line}
                    </span>
                  ))}
                </h2>

                {/* Speaker Designation / Title */}
                {(config.speakerTitle || config.speakerName) && (
                  <p className="text-xl md:text-2xl text-white/95 font-semibold font-serif-bn drop-shadow-md">
                    {config.speakerTitle || config.speakerName}
                  </p>
                )}
              </div>

              {/* 71 TV Style Footer Bar */}
              <div className="bg-[#180002] border-t border-red-500/30 py-3.5 px-10 flex items-center justify-between text-base select-none">
                <span className="font-semibold text-white/90">
                  {(config.datePillText || config.dateText || '৩ অক্টোবর ২০২৬') + ' •'}
                </span>
                <span className="font-medium text-white/85 tracking-wide text-sm hidden md:inline">
                  সত্যবার্তা২৪ &nbsp;•&nbsp; SHOTTOBARTA24 &nbsp;•&nbsp; সত্যের পথে, মানুষের সাথে
                </span>
                <span className="font-medium text-white/80 text-sm">
                  {config.imageCreditText || '• ছবি: একাত্তর'}
                </span>
              </div>
            </div>
          ) : isKalbela ? (
            <div className="absolute bottom-0 inset-x-0 z-20 flex flex-col justify-between h-[36%] pt-10 pb-0">
              <div className="px-14 flex flex-col items-center justify-center text-center my-auto space-y-2">
                {/* Golden Yellow Headline */}
                <h2
                  style={{
                    fontSize: `${config.headlineFontSize || 48}px`,
                    color: config.headlineHighlightColor || '#FFD700',
                    lineHeight: '1.3',
                  }}
                  className="font-serif-bn font-black tracking-tight drop-shadow-[0_4px_16px_rgba(0,0,0,0.95)] max-w-4xl"
                >
                  {displayHeadline}
                </h2>

                {(config.speakerTitle || config.speakerName) && (
                  <p className="text-lg md:text-xl text-white font-medium font-serif-bn drop-shadow-md">
                    {config.speakerTitle || config.speakerName}
                  </p>
                )}
              </div>

              {/* Kalbela Style Footer: "বিস্তারিত কমেন্টে >>>" & domain */}
              <div className="bg-[#140002] py-3.5 px-10 flex items-center justify-between text-base select-none border-t border-red-900/40">
                <span className="font-black text-white text-lg tracking-wide flex items-center gap-1">
                  {config.commentCalloutText || 'বিস্তারিত কমেন্টে >>>'}
                </span>
                <span className="font-bold text-white/90 font-sans">
                  সত্যবার্তা২৪ • SHOTTOBARTA24
                </span>
              </div>
            </div>
          ) : (
            <div className="absolute bottom-10 inset-x-14 z-20 flex flex-col space-y-4">
              {/* Fact Check Verdict Banner */}
              {isFactCheck && config.factCheckVerdict && (
                <div className="inline-flex self-start">
                  <span
                    className={`text-xl font-black px-4 py-1.5 rounded-md shadow-lg ${
                      config.factCheckVerdict.includes('মিথ্যা') || config.factCheckVerdict.includes('ভুয়া')
                        ? 'bg-red-600 text-white'
                        : config.factCheckVerdict.includes('বিভ্রান্তিকর')
                        ? 'bg-amber-600 text-white'
                        : 'bg-emerald-600 text-white'
                    }`}
                  >
                    দাবি: {config.factCheckVerdict}
                  </span>
                </div>
              )}

              {/* Breaking Ribbon */}
              {isBreaking && (
                <div className="inline-flex self-start">
                  <span className="bg-[#E31E24] text-white text-lg font-black px-4 py-1 rounded shadow-md">
                    ⚡ ব্রেকিং নিউজ
                  </span>
                </div>
              )}

              {/* Headline with Red Accent */}
              <div className="flex items-start gap-3">
                {!isFactCheck && (
                  <span
                    className="w-2 rounded-xs shrink-0 self-stretch"
                    style={{ backgroundColor: config.accentColor || '#E31E24' }}
                  />
                )}
                <h2
                  style={{
                    fontSize: `${config.headlineFontSize || (config.size === 'landscape' ? 44 : 50)}px`,
                    color: config.textColor || '#FFFFFF',
                    lineHeight: '1.3',
                  }}
                  className="font-serif-bn font-black tracking-tight drop-shadow-md whitespace-pre-line"
                >
                  {displayHeadline}
                </h2>
              </div>

              {/* Description / Punchline */}
              {displayDescription && (
                <p className="text-xl text-white/90 font-medium pl-5 line-clamp-2 leading-relaxed drop-shadow-xs">
                  {displayDescription}
                </p>
              )}

              {/* Footer Divider & Website info */}
              {config.showFooter && (
                <div className="pt-3 border-t border-white/20 flex items-center justify-between text-base">
                  <span className="font-bold font-sans text-white tracking-wide">
                    SHOTTOBARTA24
                  </span>
                  <span className="text-white/80 font-medium">
                    {config.footerText || 'সত্যের পথে, মানুষের সাথে'}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Anti-Fake Verification QR Badge */}
          {config.showQrVerification !== false && qrDataUrl && (
            <div
              className={`absolute z-25 flex items-center gap-2.5 p-2 bg-white/98 text-slate-900 rounded-xl shadow-2xl border border-red-500/30 backdrop-blur-md transition-all ${
                config.qrPosition === 'bottom-left'
                  ? config.showFooter
                    ? 'bottom-24 left-14'
                    : 'bottom-12 left-14'
                  : config.showFooter
                  ? 'bottom-24 right-14'
                  : 'bottom-12 right-14'
              }`}
            >
              <img
                src={qrDataUrl}
                alt="ফটোকার্ড সত্যতা যাচাই QR কোড"
                className="w-16 h-16 rounded-md bg-white p-0.5 border border-neutral-200 shrink-0"
              />
              <div className="flex flex-col text-left pr-2 select-none">
                <span className="text-[11px] font-black tracking-tight text-[#E31E24]">
                  সত্যবার্তা২৪
                </span>
                <span className="text-xs font-black text-slate-900 leading-tight">
                  সত্যতা যাচাই
                </span>
                <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-md">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                  অফিসিয়াল কার্ড
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }
);
