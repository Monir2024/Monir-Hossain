/**
 * Bengali Date & Number Utilities for SHOTTOBARTA24
 */

export const toBengaliNumber = (num: number | string): string => {
  const bengaliDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return num
    .toString()
    .replace(/[0-9]/g, (match) => bengaliDigits[parseInt(match, 10)]);
};

export const bengaliDays = [
  'রবিবার',
  'সোমবার',
  'মঙ্গলবার',
  'বুধবার',
  'বৃহস্পতিবার',
  'শুক্রবার',
  'শনিবার',
];

export const bengaliMonthsGregorian = [
  'জানুয়ারি',
  'ফেব্রুয়ারি',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টেম্বর',
  'অক্টোবর',
  'নভেম্বর',
  'ডিসেম্বর',
];

export const bengaliCalendarMonths = [
  'বৈশাখ',
  'জ্যৈষ্ঠ',
  'আষাঢ়',
  'শ্রাবণ',
  'ভাদ্র',
  'আশ্বিন',
  'কার্তিক',
  'অগ্রহায়ণ',
  'পৌষ',
  'মাঘ',
  'ফাল্গুন',
  'চৈত্র',
];

/**
 * Returns formatted Bengali Gregorian Date string
 * Example: বৃহস্পতিবার, ৩০ অক্টোবর ২০২৬
 */
export const getFormattedCurrentDate = (date: Date = new Date()): {
  dayName: string;
  banglaDate: string;
  banglaTime: string;
  fullDateString: string;
  englishDateString: string;
} => {
  const dayName = bengaliDays[date.getDay()];
  const day = toBengaliNumber(date.getDate());
  const month = bengaliMonthsGregorian[date.getMonth()];
  const year = toBengaliNumber(date.getFullYear());

  let hours = date.getHours();
  const minutes = toBengaliNumber(date.getMinutes().toString().padStart(2, '0'));
  let period = 'সকাল';
  if (hours >= 12 && hours < 15) period = 'দুপুর';
  else if (hours >= 15 && hours < 18) period = 'বিকাল';
  else if (hours >= 18 && hours < 20) period = 'সন্ধ্যা';
  else if (hours >= 20 || hours < 6) period = 'রাত';
  else period = 'সকাল';

  const displayHours = hours % 12 || 12;
  const banglaTime = `${period} ${toBengaliNumber(displayHours)}:${minutes}`;

  // Bengali Solar Year calculation (Approx Bangabda 1433)
  // Bengali year starts around April 14
  const currentYear = date.getFullYear();
  const banglaYear = toBengaliNumber(date.getMonth() < 3 || (date.getMonth() === 3 && date.getDate() < 14) ? currentYear - 594 : currentYear - 593);
  const banglaMonth = bengaliCalendarMonths[Math.floor((date.getMonth() + 9) % 12)];
  const banglaDay = toBengaliNumber(Math.max(1, (date.getDate() + 15) % 30));

  const banglaSolarDate = `${banglaDay} ${banglaMonth} ${banglaYear} বঙ্গাব্দ`;

  return {
    dayName,
    banglaDate: `${dayName}, ${day} ${month} ${year}`,
    banglaTime,
    fullDateString: `${dayName}, ${day} ${month} ${year} | ${banglaSolarDate}`,
    englishDateString: date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }),
  };
};

/**
 * Format timestamp into relative Bengali time (e.g., ৫ মিনিট আগে)
 */
export const formatRelativeTime = (isoString: string): string => {
  try {
    const published = new Date(isoString).getTime();
    const now = Date.now();
    const diffSec = Math.floor((now - published) / 1000);

    if (diffSec < 60) return 'এইমাত্র';
    if (diffSec < 3600) return `${toBengaliNumber(Math.floor(diffSec / 60))} মিনিট আগে`;
    if (diffSec < 86400) return `${toBengaliNumber(Math.floor(diffSec / 3600))} ঘণ্টা আগে`;
    if (diffSec < 2592000) return `${toBengaliNumber(Math.floor(diffSec / 86400))} দিন আগে`;
    
    // Fallback to formatted date
    const d = new Date(isoString);
    return `${toBengaliNumber(d.getDate())} ${bengaliMonthsGregorian[d.getMonth()]}, ${toBengaliNumber(d.getFullYear())}`;
  } catch {
    return 'পূর্বে প্রকাশিত';
  }
};

/**
 * Generate URL-friendly slug from title
 */
export const createSlug = (title: string): string => {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^\w\u0980-\u09FF\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
};
