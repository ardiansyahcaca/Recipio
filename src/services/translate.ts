/**
 * Lightweight text translation used to show recipe content from the
 * English-only TheMealDB API in Indonesian.
 *
 * Primary provider: Google Translate web endpoint (no key, CORS enabled).
 * Fallback provider: MyMemory (no key).
 * Every translated string is cached in memory for the session. If both
 * providers fail, the original text is returned so the app still works.
 */

export type TranslateDirection = {
  from: 'en' | 'id';
  to: 'en' | 'id';
};

const GOOGLE_URL = 'https://clients5.google.com/translate_a/t';
const MYMEMORY_URL = 'https://api.mymemory.translated.net/get';
const REQUEST_TIMEOUT_MS = 9000;
const MAX_ITEMS_PER_REQUEST = 40;
const MAX_CHARS_PER_REQUEST = 1700;
const MAX_FALLBACK_CHARS = 450;
const MAX_FALLBACK_ITEMS = 4;

const cache = new Map<string, string>();

function cacheKey(text: string, direction: TranslateDirection): string {
  return `${direction.from}:${direction.to}:${text}`;
}

function isTranslatable(text: string): boolean {
  // Skip pure numbers, fractions and punctuation such as "2" or "1/2".
  return /[A-Za-z]/.test(text);
}


async function fetchWithTimeout(url: string): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, { signal: controller.signal, headers: { Accept: 'application/json' } });
  } finally {
    clearTimeout(timer);
  }
}

async function translateWithGoogle(
  texts: string[],
  direction: TranslateDirection
): Promise<(string | null)[]> {
  const params = new URLSearchParams({
    client: 'dict-chrome-ex',
    sl: direction.from,
    tl: direction.to,
  });
  for (const text of texts) params.append('q', text);
  const response = await fetchWithTimeout(`${GOOGLE_URL}?${params.toString()}`);
  if (!response.ok) throw new Error(`Translate status ${response.status}`);
  const data: unknown = await response.json();
  if (!Array.isArray(data) || data.length !== texts.length) {
    throw new Error('Unexpected translation response');
  }
  return data.map((item) => (typeof item === 'string' ? item : null));
}

async function translateWithMyMemory(
  text: string,
  direction: TranslateDirection
): Promise<string | null> {
  if (text.length > MAX_FALLBACK_CHARS) return null;
  const params = new URLSearchParams({
    q: text,
    langpair: `${direction.from}|${direction.to}`,
  });
  const response = await fetchWithTimeout(`${MYMEMORY_URL}?${params.toString()}`);
  if (!response.ok) return null;
  const data = (await response.json()) as {
    responseStatus?: number;
    responseData?: { translatedText?: string };
  };
  if (data.responseStatus !== 200) return null;
  const translated = data.responseData?.translatedText;
  return typeof translated === 'string' && translated.trim() ? translated : null;
}

/**
 * Translate a list of strings. The result has the same length and order.
 * Empty or numeric-only entries are returned unchanged.
 */
export async function translateBatch(
  texts: string[],
  direction: TranslateDirection
): Promise<string[]> {
  if (direction.from === direction.to || texts.length === 0) return [...texts];

  const result = [...texts];
  const pending: number[] = [];
  for (let i = 0; i < texts.length; i++) {
    const text = texts[i];
    if (!text || !isTranslatable(text)) continue;
    const cached = cache.get(cacheKey(text, direction));
    if (cached !== undefined) result[i] = cached;
    else pending.push(i);
  }
  if (pending.length === 0) return result;

  // Group pending indexes into requests that stay under the provider limits.
  const chunks: number[][] = [];
  let current: number[] = [];
  let chars = 0;
  for (const index of pending) {
    const length = texts[index].length;
    if (
      current.length > 0 &&
      (current.length >= MAX_ITEMS_PER_REQUEST || chars + length > MAX_CHARS_PER_REQUEST)
    ) {
      chunks.push(current);
      current = [];
      chars = 0;
    }
    current.push(index);
    chars += length;
  }
  if (current.length > 0) chunks.push(current);

  for (const chunkIndexes of chunks) {
    const chunk = chunkIndexes.map((i) => texts[i]);
    let translated: (string | null)[] | null = null;
    try {
      translated = await translateWithGoogle(chunk, direction);
    } catch {
      translated = null;
    }

    // Limit the slow per-item fallback so a provider outage never blocks UI.
    let fallbackLeft = MAX_FALLBACK_ITEMS;
    for (let j = 0; j < chunk.length; j++) {
      const index = chunkIndexes[j];
      let value = translated?.[j] ?? null;
      if (!value && fallbackLeft > 0) {
        fallbackLeft -= 1;
        try {
          value = await translateWithMyMemory(chunk[j], direction);
        } catch {
          value = null;
        }
      }
      if (value) {
        cache.set(cacheKey(chunk[j], direction), value);
        result[index] = value;
      }
    }
  }

  return result;
}

/** Translate one short string, such as a search query. */
export async function translateText(
  text: string,
  direction: TranslateDirection
): Promise<string> {
  const trimmed = text.trim();
  if (!trimmed) return text;
  const [translated] = await translateBatch([trimmed], direction);
  return translated || text;
}
