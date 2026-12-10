import QRCode from 'qrcode';

export interface QrVerificationParams {
  newsId?: string;
  slug?: string;
  headline?: string;
  category?: string;
  speakerName?: string;
  sourceUrl?: string;
  customUrl?: string;
  timestamp?: number;
}

/**
 * Generate an authentic verification URL for the photocard.
 * When scanned, this loads the verified article certificate on SHOTTOBARTA24.
 */
export const generateVerificationUrl = (params: QrVerificationParams): string => {
  const targetCustomUrl = params.customUrl || params.sourceUrl;
  if (targetCustomUrl && targetCustomUrl.trim().length > 0) {
    return targetCustomUrl.trim();
  }

  const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
  
  if (params.slug) {
    return `${baseUrl}/#/verify?slug=${encodeURIComponent(params.slug)}`;
  }
  if (params.newsId) {
    return `${baseUrl}/#/verify?id=${encodeURIComponent(params.newsId)}`;
  }
  
  const query = new URLSearchParams({
    title: params.headline || 'সত্যবার্তা২৪ অফিসিয়াল ফটোকার্ড',
    cat: params.category || 'সংবাদ',
    v: 'verified',
    src: 'photocard_qr',
  });
  return `${baseUrl}/#/verify?${query.toString()}`;
};

// In-memory cache for fast responsive redraws
const qrCache = new Map<string, string>();

/**
 * Generate a crisp base64 Data URL for embedding in Canvas and HTML DOM.
 */
export const generateQrDataUrl = async (text: string, size: number = 220): Promise<string> => {
  const cacheKey = `${text}_${size}`;
  if (qrCache.has(cacheKey)) {
    return qrCache.get(cacheKey)!;
  }

  try {
    const url = await QRCode.toDataURL(text, {
      width: size,
      margin: 1,
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
      errorCorrectionLevel: 'M',
    });
    qrCache.set(cacheKey, url);
    return url;
  } catch (err) {
    console.error('Failed to generate verification QR code:', err);
    return '';
  }
};
