import type { Ingredient, RawMeal } from '@/src/types/recipe';

const MAX_INGREDIENTS = 20;

/** Extract ingredients from TheMealDB strIngredientN / strMeasureN fields. */
export function extractIngredients(raw: RawMeal): Ingredient[] {
  const result: Ingredient[] = [];
  for (let i = 1; i <= MAX_INGREDIENTS; i++) {
    const rawName = raw[`strIngredient${i}`];
    const rawMeasure = raw[`strMeasure${i}`];
    const name = typeof rawName === 'string' ? rawName.trim() : '';
    if (!name) continue;
    const measure = typeof rawMeasure === 'string' ? rawMeasure.replace(/\s+/g, ' ').trim() : '';
    result.push({ name, measure });
  }
  return result;
}

const NUMBER_PREFIX = /^\s*(?:step\s*)?\d+\s*[.):\-]\s*/i;
const STEP_ONLY_LINE = /^\s*(?:step\s*)?\d+\s*[:.)\-]?\s*$/i;

function cleanLine(line: string): string {
  return line.replace(NUMBER_PREFIX, '').replace(/\s+/g, ' ').trim();
}

/** Split a block of text into sentences without changing any words. */
function splitSentences(text: string): string[] {
  // Split after ., ! or ? when followed by whitespace and a capital/number/quote.
  // Uses a lookahead only (no lookbehind) so it works on all JS engines.
  const SENTINEL = '\u0001';
  const marked = text.replace(/([.!?])\s+(?=[A-Z0-9"'(])/g, `$1${SENTINEL}`);
  return marked
    .split(SENTINEL)
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

function splitLongParagraph(paragraph: string, maxLength = 240): string[] {
  const sentences = splitSentences(paragraph);
  if (sentences.length <= 1) return [paragraph];
  const chunks: string[] = [];
  let current = '';
  for (const sentence of sentences) {
    if (!current) {
      current = sentence;
    } else if (current.length + sentence.length + 1 <= maxLength) {
      current = `${current} ${sentence}`;
    } else {
      chunks.push(current);
      current = sentence;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

/**
 * Turn raw recipe instructions into readable cooking steps.
 * Never invents content: steps are only split from the original text.
 */
export function splitInstructions(instructions: string | null | undefined): string[] {
  if (!instructions) return [];
  const normalized = instructions.replace(/\r\n?/g, '\n').trim();
  if (!normalized) return [];

  const rawLines = normalized
    .split('\n')
    .map((line) => cleanLine(line))
    .filter((line) => line.length > 0 && !STEP_ONLY_LINE.test(line) && !/^step\s*\d+$/i.test(line));

  const steps: string[] = [];
  for (const line of rawLines) {
    if (line.length > 240) {
      steps.push(...splitLongParagraph(line));
    } else {
      steps.push(line);
    }
  }

  // If everything came back as one big run-on paragraph, split into sentences.
  if (steps.length === 1 && steps[0].length > 140) {
    const sentences = splitSentences(steps[0]);
    if (sentences.length > 1) return sentences;
  }

  return steps;
}

/** Deterministic estimate used because TheMealDB has no cooking time field. */
export function estimateTimeMinutes(ingredients: Ingredient[], steps: string[]): number {
  // Filter-only results have no ingredient or step data, so do not guess a time.
  if (ingredients.length === 0 && steps.length === 0) return 0;
  const raw = 10 + ingredients.length * 2 + steps.length * 4;
  return Math.min(90, Math.max(15, Math.round(raw / 5) * 5));
}

export function normalizeIngredientName(name: string): string {
  return name
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[.,;]+$/g, '')
    .trim();
}
