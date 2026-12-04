import { OFFLINE_PHRASES } from '../data/languages';

export interface TranslationResult {
  translatedText: string;
  detectedSource?: string;
  engine: 'browser' | 'public' | 'offline';
}

interface ChromeTranslatorInstance {
  translate(input: string): Promise<string>;
  destroy?: () => void;
}

interface ChromeTranslatorConstructor {
  availability?: (opts: { sourceLanguage: string; targetLanguage: string }) => Promise<string>;
  create: (opts: { sourceLanguage: string; targetLanguage: string }) => Promise<ChromeTranslatorInstance>;
}

function getChromeTranslator(): ChromeTranslatorConstructor | null {
  const g = globalThis as unknown as { Translator?: ChromeTranslatorConstructor };
  return g.Translator ?? null;
}

function normalizeLangForMyMemory(code: string): string {
  if (code === 'zh-CN') return 'zh-CN';
  if (code === 'zh-TW') return 'zh-TW';
  return code;
}

function translateOfflineFallback(text: string, targetLang: string): string | null {
  const trimmed = text.trim();
  if (!trimmed) return '';
  const lower = trimmed.toLowerCase().replace(/[?.!,]+$/g, '');

  // Exact phrase match
  if (OFFLINE_PHRASES[lower]?.[targetLang]) {
    return OFFLINE_PHRASES[lower][targetLang];
  }

  // Word-by-word gloss match for known phrases
  const tokens = trimmed.split(/(\s+)/);
  let matched = 0;
  const out = tokens.map((tok) => {
    const clean = tok.toLowerCase().replace(/[?.!,]+$/g, '');
    const hit = OFFLINE_PHRASES[clean]?.[targetLang];
    if (hit) {
      matched += 1;
      return hit;
    }
    return tok;
  });

  return matched > 0 ? out.join('') : null;
}

export async function translateText(
  text: string,
  sourceLang: string, // 'auto' or language code
  targetLang: string,
  signal?: AbortSignal
): Promise<TranslationResult> {
  const trimmed = text.trim();
  if (!trimmed) {
    return { translatedText: '', engine: 'offline' };
  }

  if (sourceLang !== 'auto' && sourceLang === targetLang) {
    return { translatedText: trimmed, detectedSource: sourceLang, engine: 'offline' };
  }

  // 1. Try on-device Browser Translator API (Chrome 138+ built-in offline engine)
  if (sourceLang !== 'auto') {
    const BrowserTranslator = getChromeTranslator();
    if (BrowserTranslator) {
      try {
        const avail = BrowserTranslator.availability
          ? await BrowserTranslator.availability({
              sourceLanguage: sourceLang,
              targetLanguage: targetLang,
            })
          : 'available';
        if (avail === 'available' || avail === 'readily') {
          const instance = await BrowserTranslator.create({
            sourceLanguage: sourceLang,
            targetLanguage: targetLang,
          });
          const res = await instance.translate(trimmed);
          instance.destroy?.();
          if (res) {
            return { translatedText: res, detectedSource: sourceLang, engine: 'browser' };
          }
        }
      } catch {
        // Continue to next engine
      }
    }
  }

  // 2. Keyless public statistical/dictionary translation endpoint (no AI API key)
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(
      sourceLang
    )}&tl=${encodeURIComponent(targetLang)}&dt=t&q=${encodeURIComponent(trimmed)}`;
    const response = await fetch(url, { signal });
    if (response.ok) {
      const data = await response.json();
      if (Array.isArray(data) && Array.isArray(data[0])) {
        const combined = data[0]
          .map((seg: unknown) => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : ''))
          .join('');
        const detected = typeof data[2] === 'string' ? data[2] : undefined;
        if (combined) {
          return {
            translatedText: combined,
            detectedSource: detected,
            engine: 'public',
          };
        }
      }
    }
  } catch (err) {
    if ((err as Error)?.name === 'AbortError') throw err;
  }

  // 3. Secondary keyless public endpoint: MyMemory Translation Memory
  try {
    const src = sourceLang === 'auto' ? 'en' : normalizeLangForMyMemory(sourceLang);
    const tgt = normalizeLangForMyMemory(targetLang);
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
      trimmed.slice(0, 500)
    )}&langpair=${encodeURIComponent(`${src}|${tgt}`)}`;
    const response = await fetch(url, { signal });
    if (response.ok) {
      const data = await response.json();
      const translated = data?.responseData?.translatedText;
      if (typeof translated === 'string' && translated.trim()) {
        return {
          translatedText: translated,
          detectedSource: src,
          engine: 'public',
        };
      }
    }
  } catch (err) {
    if ((err as Error)?.name === 'AbortError') throw err;
  }

  // 4. Local offline lexicon fallback
  const offline = translateOfflineFallback(trimmed, targetLang);
  if (offline) {
    return { translatedText: offline, engine: 'offline' };
  }

  throw new Error('Offline and phrase not found in built-in lexicon. Reconnect for full 56-language translation.');
}
