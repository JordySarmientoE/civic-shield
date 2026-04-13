import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { query } from "@/lib/db/client";

type CandidateRow = {
  id: number;
  slug: string;
  full_name: string;
};

type CatalogEntry = {
  name: string;
  url: string;
};

const CATALOG_URL = "https://mipresi2026.pe/candidatos";
const OUTPUT_DIR = path.join(process.cwd(), "public", "candidates");

function normalizeName(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function levenshtein(a: string, b: string) {
  const matrix = Array.from({ length: b.length + 1 }, () => new Array<number>(a.length + 1).fill(0));

  for (let i = 0; i <= b.length; i += 1) matrix[i][0] = i;
  for (let j = 0; j <= a.length; j += 1) matrix[0][j] = j;

  for (let i = 1; i <= b.length; i += 1) {
    for (let j = 1; j <= a.length; j += 1) {
      const cost = a[j - 1] === b[i - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost
      );
    }
  }

  return matrix[b.length][a.length];
}

function similarity(a: string, b: string) {
  const max = Math.max(a.length, b.length);
  return max === 0 ? 1 : 1 - levenshtein(a, b) / max;
}

function tokenize(value: string) {
  return normalizeName(value)
    .split(" ")
    .filter(Boolean);
}

function tokenScore(candidateName: string, sourceName: string) {
  const candidateTokens = tokenize(candidateName);
  const sourceTokens = tokenize(sourceName);
  const sourceSet = new Set(sourceTokens);
  const overlap = candidateTokens.filter((token) => sourceSet.has(token));
  const overlapRatio = candidateTokens.length ? overlap.length / candidateTokens.length : 0;
  const sourceCoverage = sourceTokens.length ? overlap.length / sourceTokens.length : 0;
  const surnameBonus =
    candidateTokens.length >= 2 && sourceSet.has(candidateTokens[candidateTokens.length - 1]) ? 0.12 : 0;
  const compactSimilarity = similarity(normalizeName(candidateName), normalizeName(sourceName)) * 0.25;

  return overlapRatio * 0.65 + sourceCoverage * 0.15 + surnameBonus + compactSimilarity;
}

async function fetchText(url: string) {
  const response = await fetch(url, {
    headers: {
      "user-agent": "CivicShieldBot/1.0"
    }
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.status}`);
  }

  return response.text();
}

async function fetchBytes(url: string) {
  const response = await fetch(url, {
    headers: {
      "user-agent": "CivicShieldBot/1.0"
    }
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch image ${url}: ${response.status}`);
  }

  return Buffer.from(await response.arrayBuffer());
}

function extractCatalogEntries(html: string) {
  const entries = new Map<string, CatalogEntry>();
  const regex = /href="(https:\/\/mipresi2026\.pe\/candidatos\/[^"]+|\/candidatos\/[^"]+)"/g;

  for (const match of html.matchAll(regex)) {
    const rawUrl = match[1];
    const url = rawUrl.startsWith("http") ? rawUrl : `https://mipresi2026.pe${rawUrl}`;
    const slug = url.split("/candidatos/")[1]?.split(/[#?]/)[0];
    if (!slug) continue;

    const pretty = slug
      .split("-")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ");

    entries.set(slug, { name: pretty, url });
  }

  return Array.from(entries.values());
}

function extractCanonicalName(html: string) {
  const titleMatch = html.match(/<h1[^>]*>\s*([^<]+?)\s*(?:—|-)\s*Candidato Presidencial Perú 2026\s*<\/h1>/i);
  if (titleMatch?.[1]) return titleMatch[1].trim();

  const ogMatch = html.match(/<meta\s+property="og:title"\s+content="([^"]+?)\s*[—-]\s*Candidato Presidencial Perú 2026"/i);
  if (ogMatch?.[1]) return ogMatch[1].trim();

  return null;
}

function extractPhotoUrl(html: string) {
  const jneMatch = html.match(/https:\/\/mpesije\.jne\.gob\.pe\/apidocs\/[^"' ]+\.(?:jpg|jpeg|png)/i);
  if (jneMatch) return jneMatch[0];

  const imgMatch = html.match(/<img[^>]+src="([^"]+)"/i);
  if (imgMatch?.[1]) return imgMatch[1].startsWith("http") ? imgMatch[1] : `https://mipresi2026.pe${imgMatch[1]}`;

  return null;
}

async function getCandidates() {
  const result = await query<CandidateRow>("SELECT id, slug, full_name FROM candidates ORDER BY full_name ASC");
  return result.rows;
}

async function main() {
  await mkdir(OUTPUT_DIR, { recursive: true });

  const [catalogHtml, candidates] = await Promise.all([fetchText(CATALOG_URL), getCandidates()]);
  const catalogEntries = extractCatalogEntries(catalogHtml);
  const pageCache = new Map<string, { name: string; photoUrl: string | null }>();

  for (const entry of catalogEntries) {
    try {
      const html = await fetchText(entry.url);
      pageCache.set(entry.url, {
        name: extractCanonicalName(html) ?? entry.name,
        photoUrl: extractPhotoUrl(html)
      });
    } catch (error) {
      console.warn(`Skipping ${entry.url}`, error);
    }
  }

  let updated = 0;

  for (const candidate of candidates) {
    const target = normalizeName(candidate.full_name);
    const match = Array.from(pageCache.entries())
      .map(([url, value]) => ({
        url,
        name: value.name,
        photoUrl: value.photoUrl,
        score: tokenScore(candidate.full_name, value.name)
      }))
      .sort((left, right) => right.score - left.score)[0];

    if (!match || match.score < 0.68 || !match.photoUrl) {
      console.warn(`No photo match for ${candidate.full_name}`);
      continue;
    }

    const extension = path.extname(new URL(match.photoUrl).pathname) || ".jpg";
    const relativePath = `/candidates/${candidate.slug}${extension}`;
    const absolutePath = path.join(OUTPUT_DIR, `${candidate.slug}${extension}`);
    const bytes = await fetchBytes(match.photoUrl);
    await writeFile(absolutePath, bytes);
    await query("UPDATE candidates SET photo_url = $1 WHERE id = $2", [relativePath, candidate.id]);
    updated += 1;
    console.log(`Stored photo for ${candidate.full_name} <- ${match.name} (${Math.round(match.score * 100)}%)`);
  }

  console.log(`Updated ${updated} candidate photos.`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
