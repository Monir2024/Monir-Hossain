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
  // Bengali months start mid-Gregorian-month (BD revised calendar):
  // Boishakh Apr 14, Jyoishtho May 15, Asharh Jun 15, Srabon Jul 16,
  // Bhadro Aug 16, Ashwin Sep 16, Kartik Oct 17, Agrahayan Nov 16,
  // Poush Dec 16, Magh Jan 15, Falgun Feb 14, Choitro Mar 15.
  const monthStarts: Array<[number, number, number]> = [
    [0, 15, 9], [1, 14, 10], [2, 15, 11], [3, 14, 0],
    [4, 15, 1], [5, 15, 2], [6, 16, 3], [7, 16, 4],
    [8, 16, 5], [9, 17, 6], [10, 16, 7], [11, 16, 8],
  ];
  const gm = date.getMonth();
  const gd = date.getDate();
  let startMonth = gm;
  let startDay = monthStarts[gm][1];
  let banglaMonthIdx = monthStarts[gm][2];
  if (gd < startDay) {
    startMonth = (gm + 11) % 12;
    startDay = monthStarts[startMonth][1];
    banglaMonthIdx = monthStarts[startMonth][2];
  }
  const startDate = new Date(date.getFullYear(), startMonth, startDay);
  if (startDate.getTime() > date.getTime()) {
    startDate.setFullYear(date.getFullYear() - 1);
  }
  const banglaDayNum =
    Math.floor(
      (new Date(date.getFullYear(), gm, gd).getTime() - startDate.getTime()) / 86400000
    ) + 1;
  const banglaMonth = bengaliCalendarMonths[banglaMonthIdx];
  const banglaDay = toBengaliNumber(banglaDayNum);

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
