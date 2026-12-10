import { toBengaliNumber } from './bengaliDate';

export interface ReadableArticleInput {
  title?: string;
  shortDescription?: string;
  content?: string;
}

const DEFAULT_BENGALI_WPM = 180;

/**
 * Strip HTML tags & common entities from rich text content to extract plain words.
 */
const extractPlainText = (htmlOrText: string): string => {
  if (!htmlOrText) return '';
  return htmlOrText
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
};

/**
 * Count words across plain/HTML text (supports Bengali, English, and digits).
 */
export const countArticleWords = (
  input: ReadableArticleInput | string | null | undefined
): number => {
  if (!input) return 0;

  const combinedText =
    typeof input === 'string'
      ? extractPlainText(input)
      : [
          extractPlainText(input.title || ''),
          extractPlainText(input.shortDescription || ''),
          extractPlainText(input.content || ''),
        ]
          .filter(Boolean)
          .join(' ');

  if (!combinedText) return 0;

  const words = combinedText.split(/\s+/).filter((token) => token.length > 0);
  return words.length;
};

/**
 * Calculate estimated reading time in minutes (minimum 1 minute).
 */
export const calculateReadingTimeMinutes = (
  input: ReadableArticleInput | string | null | undefined,
  wordsPerMinute: number = DEFAULT_BENGALI_WPM
): number => {
  const wordCount = countArticleWords(input);
  if (wordCount <= 0) return 1;
  const safeWpm = wordsPerMinute > 0 ? wordsPerMinute : DEFAULT_BENGALI_WPM;
  return Math.max(1, Math.ceil(wordCount / safeWpm));
};

/**
 * Format estimated reading time in Bengali (e.g., "২ মিনিট পড়া").
 */
export const formatReadingTime = (
  input: ReadableArticleInput | string | null | undefined,
  wordsPerMinute: number = DEFAULT_BENGALI_WPM
): string => {
  const minutes = calculateReadingTimeMinutes(input, wordsPerMinute);
  return `${toBengaliNumber(minutes)} মিনিট পড়া`;
};
