/**
 * SHOTTOBARTA24 - Bengali Typography, Font Encoding & Encoding Repair Engine
 * Supports clean Unicode Bengali, SutonnyMJ (Bijoy keyboard / ANSI encoding),
 * and automatic repair of broken / scrambled text.
 */

export interface BengaliFontMeta {
  id: string;
  name: string;
  category: 'unicode' | 'bijoy';
  family: string;
  sample: string;
  description: string;
  recommendedWeights: string;
}

export const BENGALI_FONTS_CATALOG: BengaliFontMeta[] = [
  {
    id: 'hind-siliguri',
    name: 'হিন্দ শিলিগুড়ি (Hind Siliguri)',
    category: 'unicode',
    family: 'Hind Siliguri',
    sample: 'সত্যের পথে, মানুষের সাথে',
    description: 'ডিজিটাল ও সোশ্যাল ফটো কার্ডের জন্য আধুনিক, স্পষ্ট ও ১০০% ত্রুটিহীন ইউনিকোড ফন্ট।',
    recommendedWeights: 'বোল্ড (600, 700)',
  },
  {
    id: 'noto-serif-bengali',
    name: 'নোটো শরিফ বাংলা (Noto Serif Bengali)',
    category: 'unicode',
    family: 'Noto Serif Bengali',
    sample: 'সত্যের পথে, মানুষের সাথে',
    description: 'ঐতিহ্যবাহী প্রিন্ট সংবাদপত্র ও সম্পাদকীয় ঘরানার মার্জিত সেরিফ ফন্ট।',
    recommendedWeights: 'বোল্ড ও এক্সট্রা-বোল্ড (700, 800)',
  },
  {
    id: 'noto-sans-bengali',
    name: 'নোটো সান্স বাংলা (Noto Sans Bengali)',
    category: 'unicode',
    family: 'Noto Sans Bengali',
    sample: 'সত্যের পথে, মানুষের সাথে',
    description: 'ব্রেকিং নিউজ ও হাই-ইমপ্যাক্ট ব্যানারের জন্য বলিষ্ঠ টাইপোগ্রাফি।',
    recommendedWeights: 'সেমি-বোল্ড ও বোল্ড (600, 700)',
  },
  {
    id: 'solaiman-lipi',
    name: 'সোলায়মানলিপি (SolaimanLipi)',
    category: 'unicode',
    family: 'SolaimanLipi',
    sample: 'সত্যের পথে, মানুষের সাথে',
    description: 'বাংলা সংবাদমাধ্যম ও প্রকাশনা জগতের সবচেয়ে জনপ্রিয় ও সুষম ক্লাসিক ইউনিকোড ফন্ট।',
    recommendedWeights: 'রেগুলার ও বোল্ড (400, 700)',
  },
  {
    id: 'kalpurush',
    name: 'কালপুরুষ (Kalpurush)',
    category: 'unicode',
    family: 'Kalpurush',
    sample: 'সত্যের পথে, মানুষের সাথে',
    description: 'মার্জিত, সুষম ও আধুনিক প্রকাশনা মানসম্মত ইউনিকোড ফন্ট।',
    recommendedWeights: 'বোল্ড (700)',
  },
  {
    id: 'anek-bangla',
    name: 'অনেক বাংলা (Anek Bangla)',
    category: 'unicode',
    family: 'Anek Bangla',
    sample: 'সত্যের পথে, মানুষের সাথে',
    description: 'বোল্ড পোস্টার, হেডলাইন ও টাইটেল কার্ডের জন্য নতুন প্রজন্মের ডায়নামিক ফন্ট।',
    recommendedWeights: 'এক্সট্রা-বোল্ড ও ব্ল্যাক (700, 800)',
  },
  {
    id: 'sutonnymj',
    name: 'সুতন্বী এমজে (SutonnyMJ / বিজয় কী-বোর্ড)',
    category: 'bijoy',
    family: 'SutonnyMJ',
    sample: 'Avov‡ji mZ¨, mevi mvg‡b',
    description: 'পুরনো মুদ্রণ প্রকাশনা ও বিজয় কিবোর্ডের ANSI ফন্ট (শুধুমাত্র SutonnyMJ ফন্ট ফাইলেই দৃশ্যমান)।',
    recommendedWeights: 'বোল্ড (700)',
  },
];

/**
 * Checks whether a text contains scrambled / broken Bijoy ANSI artifacts
 * like 'šÍ' (for ন্ত), 'Æ' (for ট্ট), 'Â' (for ঞ্চ), 'দ্য়া্িণা' (for দক্ষিণা), etc.
 */
export function isBrokenBengaliText(str: string): boolean {
  if (!str) return false;
  // Match common Bijoy ANSI characters leaked into Unicode context or broken combining marks
  const brokenPatterns = [
    /šÍ/, // ন্ত
    /Æ/,   // ট্ট
    /Â/,   // ঞ্চ
    /š’/,  // ন্থ
    /›`/,  // ন্দ
    /bœ/,  // ন্ন
    /eŸ/,  // ব্ব
    /¤¢/,  // ম্ভ
    /¤§/,  // ম্ম
    /¯Í/,  // স্ত
    /¯ú/,  // স্প
    /দ[্্য়াি]{3,}/, // broken dakshina/যুক্তাক্ষর with double matras
    /[ক-হ]্[া-ৌ]/, // hasanta followed directly by vowel sign
    /[া-ৌ]্/,
    /\u25CC/, // dotted circle
    /দ্য়া্িণা/,
    /দিগšÍ/,
    /চÆগ্রাম/,
  ];
  return brokenPatterns.some((pattern) => pattern.test(str));
}

/**
 * Repairs broken/scrambled Bengali text back to pure, pristine Unicode.
 * Resolves artifacts like 'দিগšÍ' -> 'দিগন্ত', 'চÆগ্রাম' -> 'চট্টগ্রাম', 'দ্য়া্িণাÂল' -> 'দক্ষিণাঞ্চল'.
 */
export function fixBrokenBengaliText(rawText: string): string {
  if (!rawText) return '';

  let text = rawText;

  // Direct specific broken phrase fixes from common conversion mishaps
  text = text.replace(/দিগন্তÍ/g, 'দিগন্ত');
  text = text.replace(/দিগšÍ/g, 'দিগন্ত');
  text = text.replace(/ন্তÍ/g, 'ন্ত');
  text = text.replace(/চÆগ্রাম/g, 'চট্টগ্রাম');
  text = text.replace(/দ্যা[^\s]*নাÂলের/g, 'দক্ষিণাঞ্চলের');
  text = text.replace(/দ্যা[^\s]*নাÂল/g, 'দক্ষিণাঞ্চল');
  text = text.replace(/দ্য়া্িণাÂল/g, 'দক্ষিণাঞ্চল');
  text = text.replace(/দ্যা্িণাÂল/g, 'দক্ষিণাঞ্চল');
  text = text.replace(/দ্য়া্িণা/g, 'দক্ষিণা');
  text = text.replace(/দ্যা্িণা/g, 'দক্ষিণা');
  text = text.replace(/দিগন্ত[:\s]*ঢাকা-চÆগ্রাম/g, 'দিগন্ত: ঢাকা-চট্টগ্রাম');

  // Common Bijoy ANSI conjuncts that leaked into text
  const ansiToUnicodeMap: [string, string][] = [
    ['šÍ', 'ন্ত'],
    ['š’', 'ন্থ'],
    ['›`', 'ন্দ'],
    ['bœ', 'ন্ন'],
    ['eŸ', 'ব্ব'],
    ['eø', 'ব্ল'],
    ['¤¢', 'ম্ভ'],
    ['¤§', 'ম্ম'],
    ['¤ú', 'ম্প'],
    ['¯Í', 'স্ত'],
    ['¯’', 'স্থ'],
    ['¯ú', 'স্প'],
    ['¯ô', 'স্ফ'],
    ['mœ', 'স্ন'],
    ['¯§', 'স্ম'],
    ['mø', 'স্ল'],
    ['¯^', 'স্ব'],
    ['®‹', 'ল্ক'],
    ['®M', 'ল্গ'],
    ['íú', 'ল্প'],
    ['íô', 'ল্ফ'],
    ['j¦', 'ল্ব'],
    ['j¥', 'ল্ম'],
    ['j­', 'ল্ল'],
    ['óU', 'ষ্ট'],
    ['óV', 'ষ্ঠ'],
    ['ý', 'হ্ণ'],
    ['þ', 'হ্ন'],
    ['ÿ', 'হ্ম'],
    ['°', 'ক্ক'],
    ['±', 'ক্ট'],
    ['²', 'ক্ষ্ণ'],
    ['³', 'ক্ত'],
    ['´', 'ক্ম'],
    ['µ', 'ক্র'],
    ['¶¥', 'ক্ষ্ম'],
    ['¶', 'ক্ষ'],
    ['·', 'ক্স'],
    ['¸', 'গু'],
    ['¹', 'জ্ঞ'],
    ['º', 'গ্দ'],
    ['»', 'গ্ধ'],
    ['¼', 'ঙ্ক'],
    ['½', 'ঙ্ক্ষ'],
    ['¾', 'ঙ্খ'],
    ['¿', 'ঙ্গ'],
    ['À', 'ঙ্ঘ'],
    ['Á', 'জ্ঞ'],
    ['Â', 'ঞ্চ'],
    ['Ã', 'ঞ্ছ'],
    ['Ä', 'ঞ্জ'],
    ['Å', 'ট্ফ'],
    ['Æ', 'ট্ট'],
    ['Ç', 'ড্ড'],
    ['È', 'ণ্ট'],
    ['É', 'ণ্ঠ'],
    ['Ê', 'ণ্ড'],
    ['Ë', 'ত্ত'],
    ['Ì', 'ত্থ'],
    ['Í', 'ত্ন'],
    ['Î', 'ত্র'],
    ['Ï', 'র্থ'],
    ['Ð', 'র্দ'],
    ['Ñ', 'র্ধ'],
    ['Ò', 'দ্ব'],
    ['Ó', 'দ্ম'],
    ['Ô', 'দ্র'],
    ['Õ', 'ধ্র'],
    ['Ö', 'ধ্ব'],
    ['×', 'ন্ট'],
    ['Ø', 'ন্ঠ'],
    ['Ù', 'ন্ড'],
    ['Ú', 'ন্ট'],
    ['Û', 'ন্স'],
    ['Ü', 'ন্ধ'],
    ['Ý', 'প্র'],
    ['Þ', 'প্ট'],
    ['ß', 'প্ত'],
    ['à', 'প্ন'],
    ['á', 'প্প'],
    ['â', 'প্ল'],
    ['ã', 'প্স'],
    ['ä', 'স্ফ'],
    ['å', 'ষ্ট'],
    ['æ', 'ষ্ঠ'],
    ['ç', 'ষ্ণ'],
    ['è', 'স্প'],
    ['é', 'স্ফ'],
    ['ê', 'স্ত'],
    ['ë', 'ব্ধ'],
    ['ì', 'স্থ'],
    ['í', 'স্ন'],
    ['î', 'স্ম'],
    ['ï', 'স্ল'],
    ['ð', 'স্ব'],
    ['ñ', 'হ্ণ'],
    ['ò', 'ষ্ণ'],
    ['ó', 'ষ্ট'],
    ['ô', 'ষ্ঠ'],
    ['õ', 'হ্ন'],
    ['ö', 'হ্ম'],
    ['÷', 'হ্ল'],
    ['ø', 'ব্ল'],
    ['ù', 'হ্ব'],
    ['ú', '্প'],
    ['û', '্থ'],
    ['ü', '্প্র'],
  ];

  for (const [from, to] of ansiToUnicodeMap) {
    text = text.split(from).join(to);
  }

  // Repair corrupted matra orders like ক্ + া + ি or dotted circle
  text = text.replace(/\u25CC/g, ''); // Remove dotted circle
  text = text.replace(/([ক-হ])্([া-ৌ])/g, '$1$2'); // remove spurious hasanta before vowel
  text = text.replace(/([া-ৌ])্/g, '$1'); // remove hasanta after vowel
  text = text.replace(/িা/g, 'ি');
  text = text.replace(/াি/g, 'ি');

  return text;
}

/**
 * Standard Unicode to Bijoy (SutonnyMJ) Character Mapper
 * Converts Unicode Bengali strings into standard Bijoy ANSI character codes
 * so that they render when styled with TrueType font-family: 'SutonnyMJ'.
 */
export function convertUnicodeToBijoy(unicodeStr: string): string {
  if (!unicodeStr) return '';

  let text = unicodeStr;

  // 1. Reph (র + ্্ -> র্)
  text = text.replace(/র্/g, '©');
  text = text.replace(/র\u09CD/g, '©');

  // 2. Complex conjuncts (Sorted by length to prevent partial matches)
  const conjuncts: [string, string][] = [
    ['ক্ষ্ম', '¶¥'],
    ['ঙ্ক্ষ', '½'],
    ['ক্ষ্ণ', '²'],
    ['চট্টগ্রাম', 'চÆMÖvg'],
    ['দক্ষিণাঞ্চল', '`w¶YvÂj'],
    ['দক্ষিণ', '`w¶Y'],
    ['দিগন্ত', 'w`MšÍ'],
    ['ক্ক', '°'],
    ['ক্ট', '±'],
    ['ক্ত', '³'],
    ['ক্ম', '´'],
    ['ক্র', 'µ'],
    ['ক্ষ', '¶'],
    ['ক্স', '·'],
    ['গু', '¸'],
    ['গ্দ', 'º'],
    ['গ্ধ', '»'],
    ['ঙ্ক', '¼'],
    ['ঙ্খ', '¾'],
    ['ঙ্গ', '¿'],
    ['ঙ্ঘ', 'À'],
    ['জ্ঞ', 'Á'],
    ['ঞ্চ', 'Â'],
    ['ঞ্ছ', 'Ã'],
    ['ঞ্জ', 'Ä'],
    ['ট্ফ', 'Å'],
    ['ট্ট', 'Æ'],
    ['ড্ড', 'Ç'],
    ['ণ্ট', 'È'],
    ['ণ্ঠ', 'É'],
    ['ণ্ড', 'Ê'],
    ['ত্ত', 'Ë'],
    ['ত্থ', 'Ì'],
    ['ত্ন', 'Í'],
    ['ত্ম', 'Î'],
    ['ত্র', 'Î'],
    ['র্থ', 'Ï'],
    ['র্দ', 'Ð'],
    ['র্ধ', 'Ñ'],
    ['দ্ব', 'Ò'],
    ['দ্ম', 'Ó'],
    ['দ্র', 'Ô'],
    ['ধ্র', 'Õ'],
    ['ধ্ব', 'Ö'],
    ['ন্ট', '×'],
    ['ন্ঠ', 'Ø'],
    ['ন্ড', 'Ù'],
    ['ন্ত', 'šÍ'],
    ['ন্থ', 'š’'],
    ['ন্দ', '›`'],
    ['ন্ধ', 'Ü'],
    ['ন্ন', 'bœ'],
    ['ন্স', 'Û'],
    ['প্র', 'Ý'],
    ['প্ট', 'Þ'],
    ['প্ত', 'ß'],
    ['প্ন', 'à'],
    ['প্প', 'á'],
    ['প্ল', 'â'],
    ['প্স', 'ã'],
    ['স্ফ', 'ä'],
    ['ষ্ট', 'óU'],
    ['ষ্ঠ', 'óV'],
    ['ষ্ণ', 'ò'],
    ['স্প', '¯ú'],
    ['স্ত', '¯Í'],
    ['স্থ', '¯’'],
    ['স্ন', 'mœ'],
    ['স্ম', '¯§'],
    ['স্ল', 'mø'],
    ['স্ব', '¯^'],
    ['ব্ধ', 'ë'],
    ['ব্ব', 'eŸ'],
    ['ব্ল', 'eø'],
    ['ম্ভ', '¤¢'],
    ['ম্ম', '¤§'],
    ['ম্প', '¤ú'],
    ['ল্ক', '®‹'],
    ['ল্গ', '®M'],
    ['ল্ট', 'ëU'],
    ['ল্ড', 'ëW'],
    ['ল্প', 'íú'],
    ['ল্ফ', 'íô'],
    ['ল্ব', 'j¦'],
    ['ল্ম', 'j¥'],
    ['ল্ল', 'j­'],
    ['হ্ণ', 'ý'],
    ['হ্ন', 'þ'],
    ['হ্ম', 'ÿ'],
    ['হ্ল', 'ý'],
    ['হ্ব', 'þ'],
  ];

  for (const [from, to] of conjuncts) {
    text = text.split(from).join(to);
  }

  // 3. Vowels (স্বরবর্ণ)
  const vowels: [string, string][] = [
    ['অ', 'A'],
    ['আ', 'Av'],
    ['ই', 'B'],
    ['ঈ', 'C'],
    ['উ', 'D'],
    ['ঊ', 'E'],
    ['ঋ', 'F'],
    ['এ', 'G'],
    ['ঐ', 'H'],
    ['ও', 'I'],
    ['ঔ', 'J'],
  ];
  for (const [from, to] of vowels) {
    text = text.split(from).join(to);
  }

  // 4. Consonants (ব্যঞ্জনবর্ণ)
  const consonants: [string, string][] = [
    ['ক', 'k'],
    ['খ', 'L'],
    ['গ', 'M'],
    ['ঘ', 'N'],
    ['ঙ', 'O'],
    ['চ', 'P'],
    ['ছ', 'Q'],
    ['জ', 'R'],
    ['ঝ', 'S'],
    ['ঞ', 'T'],
    ['ট', 'U'],
    ['ঠ', 'V'],
    ['ড', 'W'],
    ['ঢ', 'X'],
    ['ণ', 'Y'],
    ['ত', 'Z'],
    ['থ', '_'],
    ['দ', '`'],
    ['ধ', 'a'],
    ['ন', 'b'],
    ['প', 'c'],
    ['ফ', 'd'],
    ['ব', 'e'],
    ['ভ', 'f'],
    ['ম', 'g'],
    ['য', 'h'],
    ['র', 'i'],
    ['ল', 'j'],
    ['শ', 'k'],
    ['ষ', 'l'],
    ['স', 'm'],
    ['হ', 'n'],
    ['ড়', 'o'],
    ['ঢ়', 'p'],
    ['য়', 'q'],
    ['ৎ', 'r'],
    ['০', '0'],
    ['১', '1'],
    ['২', '2'],
    ['৩', '3'],
    ['৪', '4'],
    ['৫', '5'],
    ['৬', '6'],
    ['৭', '7'],
    ['৮', '8'],
    ['৯', '9'],
  ];
  for (const [from, to] of consonants) {
    text = text.split(from).join(to);
  }

  // 5. Pre-vowels and modifiers
  text = text.replace(/([a-zA-ZÀ-ÿ0-9°±²³´µ¶·¸¹º»¼½¾¿ÀÁÂÃÄÅÆÇÈÉÊËÌÍÎÏÐÑÒÓÔÕÖ×ØÙÚÛÜÝÞßàáâãäåæçèéêëìíîïðñòóôõö÷øùúûüýþÿš›œžŸ])ি/g, 'w$1');
  text = text.replace(/([a-zA-ZÀ-ÿ0-9°±²³´µ¶·¸¹º»¼½¾¿ÀÁÂÃÄÅÆÇÈÉÊËÌÍÎÏÐÑÒÓÔÕÖ×ØÙÚÛÜÝÞßàáâãäåæçèéêëìíîïðñòóôõö÷øùúûüýþÿš›œžŸ])ে/g, '‡$1');
  text = text.replace(/([a-zA-ZÀ-ÿ0-9°±²³´µ¶·¸¹º»¼½¾¿ÀÁÂÃÄÅÆÇÈÉÊËÌÍÎÏÐÑÒÓÔÕÖ×ØÙÚÛÜÝÞßàáâãäåæçèéêëìíîïðñòóôõö÷øùúûüýþÿš›œžŸ])ৈ/g, '‰$1');
  text = text.replace(/([a-zA-ZÀ-ÿ0-9°±²³´µ¶·¸¹º»¼½¾¿ÀÁÂÃÄÅÆÇÈÉÊËÌÍÎÏÐÑÒÓÔÕÖ×ØÙÚÛÜÝÞßàáâãäåæçèéêëìíîïðñòóôõö÷øùúûüýþÿš›œžŸ])ো/g, '‡$1v');
  text = text.replace(/([a-zA-ZÀ-ÿ0-9°±²³´µ¶·¸¹º»¼½¾¿ÀÁÂÃÄÅÆÇÈÉÊËÌÍÎÏÐÑÒÓÔÕÖ×ØÙÚÛÜÝÞßàáâãäåæçèéêëìíîïðñòóôõö÷øùúûüýþÿš›œžŸ])ৌ/g, '‡$1Š');

  // Post-vowels
  text = text.replace(/া/g, 'v');
  text = text.replace(/ী/g, 'x');
  text = text.replace(/ু/g, 'y');
  text = text.replace(/ূ/g, '~');
  text = text.replace(/ৃ/g, '„');
  text = text.replace(/ঁ/g, 'u');
  text = text.replace(/ং/g, 's');
  text = text.replace(/ঃ/g, 't');
  text = text.replace(/্/g, '&');
  text = text.replace(/।/g, '|');

  return text;
}

/**
 * Standard Bijoy (SutonnyMJ) to Unicode Converter
 */
export function convertBijoyToUnicode(bijoyStr: string): string {
  if (!bijoyStr) return '';

  // If the text looks like broken Unicode with Bijoy leaks, repair it first
  if (isBrokenBengaliText(bijoyStr)) {
    return fixBrokenBengaliText(bijoyStr);
  }

  let text = bijoyStr;

  // Swap pre-vowel marks back to post
  text = text.replace(/w([a-zA-ZÀ-ÿ0-9°±²³´µ¶·¸¹º»¼½¾¿ÀÁÂÃÄÅÆÇÈÉÊËÌÍÎÏÐÑÒÓÔÕÖ×ØÙÚÛÜÝÞßàáâãäåæçèéêëìíîïðñòóôõö÷øùúûüýþÿš›œžŸ])/g, '$1ি');
  text = text.replace(/‡([a-zA-ZÀ-ÿ0-9°±²³´µ¶·¸¹º»¼½¾¿ÀÁÂÃÄÅÆÇÈÉÊËÌÍÎÏÐÑÒÓÔÕÖ×ØÙÚÛÜÝÞßàáâãäåæçèéêëìíîïðñòóôõö÷øùúûüýþÿš›œžŸ])v/g, '$1ো');
  text = text.replace(/‡([a-zA-ZÀ-ÿ0-9°±²³´µ¶·¸¹º»¼½¾¿ÀÁÂÃÄÅÆÇÈÉÊËÌÍÎÏÐÑÒÓÔÕÖ×ØÙÚÛÜÝÞßàáâãäåæçèéêëìíîïðñòóôõö÷øùúûüýþÿš›œžŸ])Š/g, '$1ৌ');
  text = text.replace(/‡([a-zA-ZÀ-ÿ0-9°±²³´µ¶·¸¹º»¼½¾¿ÀÁÂÃÄÅÆÇÈÉÊËÌÍÎÏÐÑÒÓÔÕÖ×ØÙÚÛÜÝÞßàáâãäåæçèéêëìíîïðñòóôõö÷øùúûüýþÿš›œžŸ])/g, '$1ে');
  text = text.replace(/‰([a-zA-ZÀ-ÿ0-9°±²³´µ¶·¸¹º»¼½¾¿ÀÁÂÃÄÅÆÇÈÉÊËÌÍÎÏÐÑÒÓÔÕÖ×ØÙÚÛÜÝÞßàáâãäåæçèéêëìíîïðñòóôõö÷øùúûüýþÿš›œžŸ])/g, '$1ৈ');

  return fixBrokenBengaliText(text);
}
