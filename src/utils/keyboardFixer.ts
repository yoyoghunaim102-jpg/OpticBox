// Physical PC-101/102 keyboard layout mapper supporting 12 languages,
// multi-character ligatures (Arabic لا / لآ / لأ / لإ), and Korean 2-Beolsik Hangul Jamo composition.

export interface KeyboardLayout {
  id: string;
  name: string;
  nativeName: string;
  rtl?: boolean;
  // Maps physical US-QWERTY key char -> output string on this layout
  map: Record<string, string>;
}

// Reference physical US QWERTY key order (unshifted + shifted)
const US_KEYS =
  "`1234567890-=qwertyuiop[]\\asdfghjkl;'zxcvbnm,./" +
  '~!@#$%^&*()_+QWERTYUIOP{}|ASDFGHJKL:"ZXCVBNM<>?';

function buildMapFromSequence(chars: string[], overrides?: Record<string, string>): Record<string, string> {
  const m: Record<string, string> = {};
  for (let i = 0; i < US_KEYS.length && i < chars.length; i++) {
    m[US_KEYS[i]] = chars[i];
  }
  if (overrides) {
    Object.assign(m, overrides);
  }
  return m;
}

// Arabic 101 Standard PC Layout (e.g. h=ا, e=ث, y=غ -> "hey" typed in Arabic is "اثغ")
const ARABIC_101_MAP: Record<string, string> = {
  '`': 'ذ', '1': '1', '2': '2', '3': '3', '4': '4', '5': '5', '6': '6', '7': '7', '8': '8', '9': '9', '0': '0', '-': '-', '=': '=',
  q: 'ض', w: 'ص', e: 'ث', r: 'ق', t: 'ف', y: 'غ', u: 'ع', i: 'ه', o: 'خ', p: 'ح', '[': 'ج', ']': 'د', '\\': '\\',
  a: 'ش', s: 'س', d: 'ي', f: 'ب', g: 'ل', h: 'ا', j: 'ت', k: 'ن', l: 'م', ';': 'ك', "'": 'ط',
  z: 'ئ', x: 'ء', c: 'ؤ', v: 'ر', b: 'لا', n: 'ى', m: 'ة', ',': 'و', '.': 'ز', '/': 'ظ',
  '~': 'ّ', '!': '!', '@': '@', '#': '#', '$': '$', '%': '%', '^': '^', '&': '&', '*': '*', '(': ')', ')': '(', '_': '_', '+': '+',
  Q: 'َ', W: 'ً', E: 'ُ', R: 'ٌ', T: 'لإ', Y: 'إ', U: '‘', I: '÷', O: '×', P: '؛', '{': '<', '}': '>', '|': '|',
  A: 'ِ', S: 'ٍ', D: ']', F: '[', G: 'لأ', H: 'أ', J: 'ـ', K: '،', L: '/', ':': ':', '"': '"',
  Z: '~', X: 'ْ', C: '}', V: '{', B: 'لآ', N: 'آ', M: '’', '<': ',', '>': '.', '?': '؟',
};

// Russian JCUKEN
const RUSSIAN_CHARS = [
  ...'ё1234567890-=йцукенгшщзхъ\\фывапролджэячсмитьбю.',
  ...'Ё!"№;%:?*()_+ЙЦУКЕНГШЩЗХЪ/ФЫВАПРОЛДЖЭЯЧСМИТЬБЮ,',
];

// Ukrainian Standard
const UKRAINIAN_CHARS = [
  ..."'1234567890-=йцукенгшщзхї\\фівапролджєячсмитьбю.",
  ...'₴!"№;%:?*()_+ЙЦУКЕНГШЩЗХЇ/ФІВАПРОЛДЖЄЯЧСМИТЬБЮ,',
];

// Hebrew Standard SI-1452 (h=י, e=ק, y=ט -> "hey" typed in Hebrew is "יקט")
const HEBREW_CHARS = [
  ...";1234567890-=/'קראטוןםפ][\\שדגכעיחלךף,זסבהנמצתץ.",
  ...'~!@#$%^&*()_+QWERTYUIOP{}|ASDFGHJKL:"ZXCVBNM<>?',
];

// Persian / Farsi ISIRI 9147
const PERSIAN_MAP: Record<string, string> = {
  '`': 'پ', '1': '۱', '2': '۲', '3': '۳', '4': '۴', '5': '۵', '6': '۶', '7': '۷', '8': '۸', '9': '۹', '0': '۰', '-': '-', '=': '=',
  q: 'ض', w: 'ص', e: 'ث', r: 'ق', t: 'ف', y: 'غ', u: 'ع', i: 'ه', o: 'خ', p: 'ح', '[': 'ج', ']': 'چ', '\\': 'پ',
  a: 'ش', s: 'س', d: 'ی', f: 'ب', g: 'ل', h: 'ا', j: 'ت', k: 'ن', l: 'م', ';': 'ک', "'": 'گ',
  z: 'ظ', x: 'ط', c: 'ز', v: 'ر', b: 'ذ', n: 'د', m: 'ئ', ',': 'و', '.': '.', '/': '/',
  Q: 'ْ', W: 'ٌ', E: 'ٍ', R: 'ً', T: 'ُ', Y: 'ِ', U: 'َ', I: 'ّ', O: ']', P: '[', '{': '}', '}': '{',
  A: 'ؤ', S: 'ئ', D: 'ي', F: 'إ', G: 'أ', H: 'آ', J: 'ة', K: '«', L: '»', ':': ':', '"': '؛',
  Z: 'ك', X: 'ٓ', C: 'ژ', V: 'ٰ', B: '‌', N: 'ٔ', M: 'ء', '<': '<', '>': '>', '?': '؟',
};

// Greek Standard
const GREEK_CHARS = [
  ...'`1234567890-=;ςερτυθιοπ[]\\ασδφγηξκλ΄\'ζχψωβνμ,./',
  ...'~!@#$%^&*()_+:΅ΕΡΤΥΘΙΟΠ{}|ΑΣΔΦΓΗΞΚΛ¨"ΖΧΨΩΒΝΜ<>?',
];

// Korean 2-Beolsik Jamo keys
const KOREAN_MAP: Record<string, string> = {
  q: 'ㅂ', w: 'ㅈ', e: 'ㄷ', r: 'ㄱ', t: 'ㅅ', y: 'ㅛ', u: 'ㅕ', i: 'ㅑ', o: 'ㅐ', p: 'ㅔ',
  a: 'ㅁ', s: 'ㄴ', d: 'ㅇ', f: 'ㄹ', g: 'ㅎ', h: 'ㅗ', j: 'ㅓ', k: 'ㅏ', l: 'ㅣ',
  z: 'ㅋ', x: 'ㅌ', c: 'ㅊ', v: 'ㅍ', b: 'ㅠ', n: 'ㅜ', m: 'ㅡ',
  Q: 'ㅃ', W: 'ㅉ', E: 'ㄸ', R: 'ㄲ', T: 'ㅆ', O: 'ㅒ', P: 'ㅖ',
  Y: 'ㅛ', U: 'ㅕ', I: 'ㅑ', A: 'ㅁ', S: 'ㄴ', D: 'ㅇ', F: 'ㄹ', G: 'ㅎ', H: 'ㅗ', J: 'ㅓ', K: 'ㅏ', L: 'ㅣ',
  Z: 'ㅋ', X: 'ㅌ', C: 'ㅊ', V: 'ㅍ', B: 'ㅠ', N: 'ㅜ', M: 'ㅡ',
};

// French AZERTY
const FRENCH_CHARS = [
  ...'²&é"\'(-è_çà)=azertyuiop^$*qsdfghjklmùwxcvbn,;:!',
  ...'~1234567890°+AZERTYUIOP¨£µQSDFGHJKLM%WXCVBN?./§',
];

// German QWERTZ
const GERMAN_CHARS = [
  ...'^1234567890ß´qwertzuiopü+#asdfghjklöäyxcvbnm,.-',
  ...'°!"§$%&/()=?`QWERTZUIOPÜ*\'ASDFGHJKLÖÄYXCVBNM;:_',
];

// Spanish ES
const SPANISH_CHARS = [
  ...'º1234567890\'¡qwertyuiop`+çasdfghjklñ´zxcvbnm,.-',
  ...'ª!"·$%&/()=?¿QWERTYUIOP^*ÇASDFGHJKLÑ¨ZXCVBNM;:_',
];

// Turkish Q
const TURKISH_CHARS = [
  ...'"1234567890*-qwertyuıopğü,asdfghjklşi<zxcvbnmöç.',
  ...'é!\'^+%&/()=?_QWERTYUIOPĞÜ;ASDFGHJKLŞİ>ZXCVBNMÖÇ:',
];

export const KEYBOARD_LAYOUTS: KeyboardLayout[] = [
  { id: 'en', name: 'English (US QWERTY)', nativeName: 'QWERTY', map: buildMapFromSequence([...US_KEYS]) },
  { id: 'ar', name: 'Arabic (101)', nativeName: 'العربية', rtl: true, map: ARABIC_101_MAP },
  { id: 'ru', name: 'Russian (JCUKEN)', nativeName: 'ЙЦУКЕН', map: buildMapFromSequence(RUSSIAN_CHARS) },
  { id: 'he', name: 'Hebrew (SI-1452)', nativeName: 'עברית', rtl: true, map: buildMapFromSequence(HEBREW_CHARS) },
  { id: 'fa', name: 'Persian (ISIRI)', nativeName: 'فارسی', rtl: true, map: PERSIAN_MAP },
  { id: 'el', name: 'Greek', nativeName: 'Ελληνικά', map: buildMapFromSequence(GREEK_CHARS) },
  { id: 'uk', name: 'Ukrainian', nativeName: 'Українська', map: buildMapFromSequence(UKRAINIAN_CHARS) },
  { id: 'ko', name: 'Korean (2-Beolsik)', nativeName: '두벌식', map: KOREAN_MAP },
  { id: 'fr', name: 'French (AZERTY)', nativeName: 'AZERTY', map: buildMapFromSequence(FRENCH_CHARS) },
  { id: 'de', name: 'German (QWERTZ)', nativeName: 'QWERTZ', map: buildMapFromSequence(GERMAN_CHARS) },
  { id: 'es', name: 'Spanish', nativeName: 'Español', map: buildMapFromSequence(SPANISH_CHARS) },
  { id: 'tr', name: 'Turkish (Q)', nativeName: 'Türkçe Q', map: buildMapFromSequence(TURKISH_CHARS) },
];

// ---------- Korean Hangul Jamo Composition / Decomposition ----------
const CHO = ['ㄱ','ㄲ','ㄴ','ㄷ','ㄸ','ㄹ','ㅁ','ㅂ','ㅃ','ㅅ','ㅆ','ㅇ','ㅈ','ㅉ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];
const JUNG = ['ㅏ','ㅐ','ㅑ','ㅒ','ㅓ','ㅔ','ㅕ','ㅖ','ㅗ','ㅘ','ㅙ','ㅚ','ㅛ','ㅜ','ㅝ','ㅞ','ㅟ','ㅠ','ㅡ','ㅢ','ㅣ'];
const JONG = ['','ㄱ','ㄲ','ㄳ','ㄴ','ㄵ','ㄶ','ㄷ','ㄹ','ㄺ','ㄻ','ㄼ','ㄽ','ㄾ','ㄿ','ㅀ','ㅁ','ㅂ','ㅄ','ㅅ','ㅆ','ㅇ','ㅈ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];

const COMP_VOWEL: Record<string, string> = {
  'ㅗㅏ': 'ㅘ', 'ㅗㅐ': 'ㅙ', 'ㅗㅣ': 'ㅚ', 'ㅜㅓ': 'ㅝ', 'ㅜㅔ': 'ㅞ', 'ㅜㅣ': 'ㅟ', 'ㅡㅣ': 'ㅢ',
};
const DECOMP_VOWEL: Record<string, string> = Object.fromEntries(
  Object.entries(COMP_VOWEL).map(([k, v]) => [v, k])
);

const COMP_JONG: Record<string, string> = {
  'ㄱㅅ': 'ㄳ', 'ㄴㅈ': 'ㄵ', 'ㄴㅎ': 'ㄶ', 'ㄹㄱ': 'ㄺ', 'ㄹㅁ': 'ㄻ', 'ㄹㅂ': 'ㄼ',
  'ㄹㅅ': 'ㄽ', 'ㄹㅌ': 'ㄾ', 'ㄹㅍ': 'ㄿ', 'ㄹㅎ': 'ㅀ', 'ㅂㅅ': 'ㅄ',
};
const DECOMP_JONG: Record<string, string> = Object.fromEntries(
  Object.entries(COMP_JONG).map(([k, v]) => [v, k])
);

function decomposeHangul(str: string): string {
  let out = '';
  for (const ch of str) {
    const code = ch.charCodeAt(0);
    if (code >= 0xac00 && code <= 0xd7a3) {
      const idx = code - 0xac00;
      const cho = CHO[Math.floor(idx / 588)];
      const jung = JUNG[Math.floor((idx % 588) / 28)];
      const jong = JONG[idx % 28];
      out += cho + (DECOMP_VOWEL[jung] ?? jung) + (DECOMP_JONG[jong] ?? jong);
    } else {
      out += ch;
    }
  }
  return out;
}

function composeHangul(jamoStr: string): string {
  const chars = [...jamoStr];
  let out = '';
  let i = 0;

  while (i < chars.length) {
    const c1 = chars[i];
    const choIdx = CHO.indexOf(c1);
    const next = chars[i + 1];
    if (choIdx !== -1 && next && JUNG.includes(next)) {
      let jungChar = next;
      let step = 2;
      const v2 = chars[i + 2];
      if (v2 && COMP_VOWEL[jungChar + v2]) {
        jungChar = COMP_VOWEL[jungChar + v2];
        step = 3;
      }
      const jungIdx = JUNG.indexOf(jungChar);
      let jongIdx = 0;
      const cand1 = chars[i + step];
      const cand2 = chars[i + step + 1];
      const cand3 = chars[i + step + 2];

      if (cand1 && JONG.includes(cand1) && !(cand2 && JUNG.includes(cand2))) {
        if (cand2 && COMP_JONG[cand1 + cand2] && !(cand3 && JUNG.includes(cand3))) {
          jongIdx = JONG.indexOf(COMP_JONG[cand1 + cand2]);
          step += 2;
        } else {
          jongIdx = JONG.indexOf(cand1);
          step += 1;
        }
      }

      out += String.fromCharCode(0xac00 + choIdx * 588 + jungIdx * 28 + jongIdx);
      i += step;
    } else {
      out += c1;
      i += 1;
    }
  }
  return out;
}

// Convert text typed while OS was set to `fromLayoutId` into what user meant on `toLayoutId`
export function convertKeyboardLayout(
  input: string,
  fromLayoutId: string,
  toLayoutId: string
): string {
  if (!input || fromLayoutId === toLayoutId) return input;

  const fromLayout = KEYBOARD_LAYOUTS.find((l) => l.id === fromLayoutId);
  const toLayout = KEYBOARD_LAYOUTS.find((l) => l.id === toLayoutId);
  if (!fromLayout || !toLayout) return input;

  // Prepare reverse lookup (output glyph -> physical US key), handling multi-char tokens first (e.g. Arabic لا)
  const reverseEntries = Object.entries(fromLayout.map)
    .filter(([, val]) => val.length > 0)
    .sort((a, b) => b[1].length - a[1].length);

  const multiCharEntries = reverseEntries.filter(([, val]) => val.length > 1);
  const singleCharMap = new Map<string, string>();
  for (const [usKey, val] of reverseEntries) {
    if (val.length === 1 && !singleCharMap.has(val)) {
      singleCharMap.set(val, usKey);
    }
  }

  const normalizedInput = fromLayoutId === 'ko' ? decomposeHangul(input) : input;

  let out = '';
  let i = 0;
  while (i < normalizedInput.length) {
    let matchedUsKey: string | null = null;
    let advance = 1;

    // Check multi-character ligatures first (e.g., لا -> b, لأ -> G, لإ -> T, لآ -> B)
    for (const [usKey, glyph] of multiCharEntries) {
      if (normalizedInput.startsWith(glyph, i)) {
        matchedUsKey = usKey;
        advance = glyph.length;
        break;
      }
    }

    if (matchedUsKey === null) {
      const ch = normalizedInput[i];
      matchedUsKey = singleCharMap.get(ch) ?? null;
    }

    if (matchedUsKey !== null) {
      out += toLayout.map[matchedUsKey] ?? matchedUsKey;
    } else {
      out += normalizedInput[i];
    }
    i += advance;
  }

  return toLayoutId === 'ko' ? composeHangul(out) : out;
}

// Common high-frequency words & trigrams for auto-detection scoring
const EN_COMMON = new Set([
  'the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'i', 'it', 'for', 'not',
  'on', 'with', 'he', 'as', 'you', 'do', 'at', 'this', 'but', 'his', 'by', 'from',
  'hey', 'hi', 'hello', 'world', 'how', 'are', 'good', 'morning', 'thanks', 'thank',
  'please', 'yes', 'no', 'what', 'where', 'when', 'why', 'who', 'can', 'will', 'just',
  'my', 'your', 'is', 'am', 'we', 'they', 'love', 'ok', 'okay', 'sorry', 'welcome',
  'code', 'test', 'help', 'work', 'time', 'day', 'name', 'like', 'know', 'think',
]);

const EN_VOWELS = /[aeiouy]/gi;

export interface AutoDetectResult {
  fromLayout: string;
  toLayout: string;
  converted: string;
  candidates: Array<{ from: string; to: string; result: string; label: string }>;
}

export function detectAndFixLayout(input: string): AutoDetectResult {
  const trimmed = input.trim();
  if (!trimmed) {
    return { fromLayout: 'ar', toLayout: 'en', converted: '', candidates: [] };
  }

  // Detect dominant Unicode script in input
  const hasArabic = /[\u0600-\u06FF]/.test(trimmed);
  const hasPersianSpecific = /[پچژگکی]/.test(trimmed);
  const hasCyrillic = /[\u0400-\u04FF]/.test(trimmed);
  const hasUkrainianSpecific = /[іїєґІЇЄҐ]/.test(trimmed);
  const hasHebrew = /[\u0590-\u05FF]/.test(trimmed);
  const hasGreek = /[\u0370-\u03FF]/.test(trimmed);
  const hasHangul = /[\uAC00-\uD7A3\u3130-\u318F]/.test(trimmed);

  // If input is non-Latin script, user almost certainly meant English (US QWERTY)
  if (hasArabic) {
    const primaryFrom = hasPersianSpecific ? 'fa' : 'ar';
    const altFrom = primaryFrom === 'ar' ? 'fa' : 'ar';
    const primaryRes = convertKeyboardLayout(input, primaryFrom, 'en');
    const altRes = convertKeyboardLayout(input, altFrom, 'en');
    return {
      fromLayout: primaryFrom,
      toLayout: 'en',
      converted: primaryRes,
      candidates: [
        { from: primaryFrom, to: 'en', result: primaryRes, label: `${primaryFrom === 'ar' ? 'Arabic' : 'Persian'} → English` },
        ...(altRes !== primaryRes
          ? [{ from: altFrom, to: 'en', result: altRes, label: `${altFrom === 'ar' ? 'Arabic' : 'Persian'} → English` }]
          : []),
      ],
    };
  }

  if (hasCyrillic) {
    const primaryFrom = hasUkrainianSpecific ? 'uk' : 'ru';
    const primaryRes = convertKeyboardLayout(input, primaryFrom, 'en');
    return {
      fromLayout: primaryFrom,
      toLayout: 'en',
      converted: primaryRes,
      candidates: [
        { from: primaryFrom, to: 'en', result: primaryRes, label: `${primaryFrom === 'uk' ? 'Ukrainian' : 'Russian'} → English` },
      ],
    };
  }

  if (hasHebrew) {
    const res = convertKeyboardLayout(input, 'he', 'en');
    return {
      fromLayout: 'he',
      toLayout: 'en',
      converted: res,
      candidates: [{ from: 'he', to: 'en', result: res, label: 'Hebrew → English' }],
    };
  }

  if (hasGreek) {
    const res = convertKeyboardLayout(input, 'el', 'en');
    return {
      fromLayout: 'el',
      toLayout: 'en',
      converted: res,
      candidates: [{ from: 'el', to: 'en', result: res, label: 'Greek → English' }],
    };
  }

  if (hasHangul) {
    const res = convertKeyboardLayout(input, 'ko', 'en');
    return {
      fromLayout: 'ko',
      toLayout: 'en',
      converted: res,
      candidates: [{ from: 'ko', to: 'en', result: res, label: 'Korean → English' }],
    };
  }

  // Input is Latin characters — check if it already looks like valid English or if it's Arabic/Russian/Hebrew/Korean typed on US QWERTY
  const words = trimmed.toLowerCase().split(/\s+/);
  const enWordHits = words.filter((w) => EN_COMMON.has(w.replace(/[^a-z]/g, ''))).length;
  const vowelCount = (trimmed.match(EN_VOWELS) || []).length;
  const letterCount = (trimmed.match(/[a-z]/gi) || []).length || 1;
  const vowelRatio = vowelCount / letterCount;

  const targets: Array<{ id: string; label: string }> = [
    { id: 'ar', label: 'English → Arabic' },
    { id: 'ru', label: 'English → Russian' },
    { id: 'he', label: 'English → Hebrew' },
    { id: 'ko', label: 'English → Korean' },
    { id: 'fa', label: 'English → Persian' },
    { id: 'el', label: 'English → Greek' },
  ];

  const candidates = targets.map((t) => ({
    from: 'en',
    to: t.id,
    result: convertKeyboardLayout(input, 'en', t.id),
    label: t.label,
  }));

  // Simple heuristic: if it contains typical Arabic-on-QWERTY keys (like ; ' [ ] , / mixed in words) or low vowels
  const hasArabicPunct = /[a-z][;',./[\]]|[;',./[\]][a-z]/i.test(trimmed);
  const hasRussianPattern = /(ghb|ntcn|ghbd|rfr|dtcm|xnj)/i.test(trimmed);

  let bestIdx = 0;
  if (hasRussianPattern) {
    bestIdx = 1; // Russian
  } else if (hasArabicPunct || (enWordHits === 0 && vowelRatio < 0.25)) {
    bestIdx = 0; // Arabic
  }

  const best = candidates[bestIdx];
  return {
    fromLayout: best.from,
    toLayout: best.to,
    converted: best.result,
    candidates,
  };
}

export const QUICK_KEY_EXAMPLES = [
  { label: 'اثغ', hint: 'Arabic → English', from: 'ar', to: 'en', text: 'اثغ' },
  { label: 'اثممخ صخقمي', hint: 'Arabic → English', from: 'ar', to: 'en', text: 'اثممخ صخقمي' },
  { label: 'lvpfh', hint: 'English → Arabic', from: 'en', to: 'ar', text: 'lvpfh' },
  { label: 'ghbdtn', hint: 'English → Russian', from: 'en', to: 'ru', text: 'ghbdtn' },
  { label: 'יקט', hint: 'Hebrew → English', from: 'he', to: 'en', text: 'יקט' },
  { label: 'dkssud', hint: 'English → Korean', from: 'en', to: 'ko', text: 'dkssud' },
];
