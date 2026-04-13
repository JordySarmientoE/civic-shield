import { normalizeWhitespace } from "@/lib/utils/text";

export function tokenizeHeadline(headline: string) {
  return normalizeWhitespace(headline)
    .toLowerCase()
    .split(/[^a-záéíóúñ0-9]+/i)
    .filter((token) => token.length > 2);
}

export function jaccardSimilarity(a: string, b: string) {
  const aSet = new Set(tokenizeHeadline(a));
  const bSet = new Set(tokenizeHeadline(b));
  const intersection = [...aSet].filter((token) => bSet.has(token)).length;
  const union = new Set([...aSet, ...bSet]).size;
  return union === 0 ? 0 : intersection / union;
}
