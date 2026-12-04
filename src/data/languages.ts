export interface LanguageOption {
  code: string;
  name: string;
  nativeName: string;
  speechCode: string;
  rtl?: boolean;
}

export const LANGUAGES: LanguageOption[] = [
  { code: 'en', name: 'English', nativeName: 'English', speechCode: 'en-US' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', speechCode: 'ar-SA', rtl: true },
  { code: 'es', name: 'Spanish', nativeName: 'Español', speechCode: 'es-ES' },
  { code: 'fr', name: 'French', nativeName: 'Français', speechCode: 'fr-FR' },
  { code: 'de', name: 'German', nativeName: 'Deutsch', speechCode: 'de-DE' },
  { code: 'it', name: 'Italian', nativeName: 'Italiano', speechCode: 'it-IT' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português', speechCode: 'pt-BR' },
  { code: 'ru', name: 'Russian', nativeName: 'Русский', speechCode: 'ru-RU' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語', speechCode: 'ja-JP' },
  { code: 'ko', name: 'Korean', nativeName: '한국어', speechCode: 'ko-KR' },
  { code: 'zh-CN', name: 'Chinese (Simplified)', nativeName: '简体中文', speechCode: 'zh-CN' },
  { code: 'zh-TW', name: 'Chinese (Traditional)', nativeName: '繁體中文', speechCode: 'zh-TW' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', speechCode: 'hi-IN' },
  { code: 'tr', name: 'Turkish', nativeName: 'Türkçe', speechCode: 'tr-TR' },
  { code: 'nl', name: 'Dutch', nativeName: 'Nederlands', speechCode: 'nl-NL' },
  { code: 'pl', name: 'Polish', nativeName: 'Polski', speechCode: 'pl-PL' },
  { code: 'sv', name: 'Swedish', nativeName: 'Svenska', speechCode: 'sv-SE' },
  { code: 'no', name: 'Norwegian', nativeName: 'Norsk', speechCode: 'nb-NO' },
  { code: 'da', name: 'Danish', nativeName: 'Dansk', speechCode: 'da-DK' },
  { code: 'fi', name: 'Finnish', nativeName: 'Suomi', speechCode: 'fi-FI' },
  { code: 'el', name: 'Greek', nativeName: 'Ελληνικά', speechCode: 'el-GR' },
  { code: 'cs', name: 'Czech', nativeName: 'Čeština', speechCode: 'cs-CZ' },
  { code: 'sk', name: 'Slovak', nativeName: 'Slovenčina', speechCode: 'sk-SK' },
  { code: 'hu', name: 'Hungarian', nativeName: 'Magyar', speechCode: 'hu-HU' },
  { code: 'ro', name: 'Romanian', nativeName: 'Română', speechCode: 'ro-RO' },
  { code: 'bg', name: 'Bulgarian', nativeName: 'Български', speechCode: 'bg-BG' },
  { code: 'uk', name: 'Ukrainian', nativeName: 'Українська', speechCode: 'uk-UA' },
  { code: 'he', name: 'Hebrew', nativeName: 'עברית', speechCode: 'he-IL', rtl: true },
  { code: 'fa', name: 'Persian', nativeName: 'فارسی', speechCode: 'fa-IR', rtl: true },
  { code: 'ur', name: 'Urdu', nativeName: 'اردو', speechCode: 'ur-PK', rtl: true },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', speechCode: 'bn-BD' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', speechCode: 'ta-IN' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', speechCode: 'te-IN' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी', speechCode: 'mr-IN' },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', speechCode: 'gu-IN' },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', speechCode: 'pa-IN' },
  { code: 'th', name: 'Thai', nativeName: 'ไทย', speechCode: 'th-TH' },
  { code: 'vi', name: 'Vietnamese', nativeName: 'Tiếng Việt', speechCode: 'vi-VN' },
  { code: 'id', name: 'Indonesian', nativeName: 'Bahasa Indonesia', speechCode: 'id-ID' },
  { code: 'ms', name: 'Malay', nativeName: 'Bahasa Melayu', speechCode: 'ms-MY' },
  { code: 'tl', name: 'Filipino', nativeName: 'Filipino', speechCode: 'fil-PH' },
  { code: 'sw', name: 'Swahili', nativeName: 'Kiswahili', speechCode: 'sw-KE' },
  { code: 'af', name: 'Afrikaans', nativeName: 'Afrikaans', speechCode: 'af-ZA' },
  { code: 'ca', name: 'Catalan', nativeName: 'Català', speechCode: 'ca-ES' },
  { code: 'hr', name: 'Croatian', nativeName: 'Hrvatski', speechCode: 'hr-HR' },
  { code: 'sr', name: 'Serbian', nativeName: 'Српски', speechCode: 'sr-RS' },
  { code: 'sl', name: 'Slovenian', nativeName: 'Slovenščina', speechCode: 'sl-SI' },
  { code: 'lt', name: 'Lithuanian', nativeName: 'Lietuvių', speechCode: 'lt-LT' },
  { code: 'lv', name: 'Latvian', nativeName: 'Latviešu', speechCode: 'lv-LV' },
  { code: 'et', name: 'Estonian', nativeName: 'Eesti', speechCode: 'et-EE' },
  { code: 'is', name: 'Icelandic', nativeName: 'Íslenska', speechCode: 'is-IS' },
  { code: 'ga', name: 'Irish', nativeName: 'Gaeilge', speechCode: 'ga-IE' },
  { code: 'cy', name: 'Welsh', nativeName: 'Cymraeg', speechCode: 'cy-GB' },
  { code: 'ka', name: 'Georgian', nativeName: 'ქართული', speechCode: 'ka-GE' },
  { code: 'hy', name: 'Armenian', nativeName: 'Հայերեն', speechCode: 'hy-AM' },
  { code: 'kk', name: 'Kazakh', nativeName: 'Қазақша', speechCode: 'kk-KZ' },
];

// Compact local dictionary fallback for offline operation
export const OFFLINE_PHRASES: Record<string, Record<string, string>> = {
  hello: {
    ar: 'مرحبا', es: 'hola', fr: 'bonjour', de: 'hallo', it: 'ciao', pt: 'olá',
    ru: 'привет', ja: 'こんにちは', ko: '안녕하세요', 'zh-CN': '你好', 'zh-TW': '你好',
    hi: 'नमस्ते', tr: 'merhaba', nl: 'hallo', pl: 'cześć', sv: 'hej', el: 'γεια σου',
    he: 'שלום', fa: 'سلام', uk: 'привіт', vi: 'xin chào', th: 'สวัสดี', id: 'halo',
  },
  hey: {
    ar: 'أهلاً', es: 'oye', fr: 'salut', de: 'hey', it: 'ehi', pt: 'oi',
    ru: 'привет', ja: 'やあ', ko: '안녕', 'zh-CN': '嘿', tr: 'selam', el: 'γεια',
    he: 'היי', fa: 'سلام', uk: 'привіт',
  },
  'thank you': {
    ar: 'شكراً لك', es: 'gracias', fr: 'merci', de: 'danke', it: 'grazie', pt: 'obrigado',
    ru: 'спасибо', ja: 'ありがとう', ko: '감사합니다', 'zh-CN': '谢谢', 'zh-TW': '謝謝',
    hi: 'धन्यवाद', tr: 'teşekkürler', nl: 'dank je', pl: 'dziękuję', sv: 'tack',
    el: 'ευχαριστώ', he: 'תודה', fa: 'ممنونم', uk: 'дякую', vi: 'cảm ơn', th: 'ขอบคุณ', id: 'terima kasih',
  },
  'good morning': {
    ar: 'صباح الخير', es: 'buenos días', fr: 'bonjour', de: 'guten Morgen', it: 'buongiorno',
    pt: 'bom dia', ru: 'доброе утро', ja: 'おはようございます', ko: '좋은 아침이에요',
    'zh-CN': '早上好', hi: 'सुप्रभात', tr: 'günaydın', nl: 'goedemorgen', pl: 'dzień dobry',
    el: 'καλημέρα', he: 'בוקר טוב', fa: 'صبح بخیر', uk: 'доброго ранку',
  },
  'how are you': {
    ar: 'كيف حالك؟', es: '¿cómo estás?', fr: 'comment allez-vous ?', de: 'wie geht es dir?',
    it: 'come stai?', pt: 'como você está?', ru: 'как дела?', ja: 'お元気ですか？',
    ko: '어떻게 지내세요?', 'zh-CN': '你好吗？', hi: 'आप कैसे हैं?', tr: 'nasılsın?',
    he: 'מה שלומך?', fa: 'حالت چطوره؟', uk: 'як справи?',
  },
  goodbye: {
    ar: 'مع السلامة', es: 'adiós', fr: 'au revoir', de: 'auf Wiedersehen', it: 'arrivederci',
    pt: 'adeus', ru: 'до свидания', ja: 'さようなら', ko: '안녕히 가세요', 'zh-CN': '再见',
    hi: 'अलविदा', tr: 'hoşça kal', nl: 'tot ziens', pl: 'do widzenia', el: 'αντίο',
    he: 'להתראות', fa: 'خداحافظ', uk: 'до побачення',
  },
  yes: {
    ar: 'نعم', es: 'sí', fr: 'oui', de: 'ja', it: 'sì', pt: 'sim', ru: 'да',
    ja: 'はい', ko: '네', 'zh-CN': '是', hi: 'हाँ', tr: 'evet', he: 'כן', fa: 'بله',
  },
  no: {
    ar: 'لا', es: 'no', fr: 'non', de: 'nein', it: 'no', pt: 'não', ru: 'нет',
    ja: 'いいえ', ko: '아니요', 'zh-CN': '不', hi: 'नहीं', tr: 'hayır', he: 'לא', fa: 'نه',
  },
  please: {
    ar: 'من فضلك', es: 'por favor', fr: "s'il vous plaît", de: 'bitte', it: 'per favore',
    pt: 'por favor', ru: 'пожалуйста', ja: 'お願いします', ko: '제발', 'zh-CN': '请',
    hi: 'कृपया', tr: 'lütfen', he: 'בבקשה', fa: 'لطفاً',
  },
  world: {
    ar: 'عالم', es: 'mundo', fr: 'monde', de: 'Welt', it: 'mondo', pt: 'mundo',
    ru: 'мир', ja: '世界', ko: '세계', 'zh-CN': '世界', hi: 'दुनिया', tr: 'dünya',
    he: 'עולם', fa: 'جهان', uk: 'світ',
  },
  welcome: {
    ar: 'أهلاً وسهلاً', es: 'bienvenido', fr: 'bienvenue', de: 'willkommen', it: 'benvenuto',
    pt: 'bem-vindo', ru: 'добро пожаловать', ja: 'ようこそ', ko: '환영합니다', 'zh-CN': '欢迎',
    tr: 'hoş geldiniz', he: 'ברוך הבא', fa: 'خوش آمدید',
  },
};
