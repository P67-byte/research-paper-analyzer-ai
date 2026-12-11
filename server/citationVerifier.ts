export interface VerifiedCitationResult {
  citationCount: number | null;
  citationSource: string | null;
  citationSourceUrl: string | null;
}

function normalizeTitleTokens(title: string): Set<string> {
  const cleaned = title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1);
  return new Set(cleaned);
}

function computeTitleSimilarity(a: string, b: string): number {
  const tokensA = normalizeTitleTokens(a);
  const tokensB = normalizeTitleTokens(b);
  if (tokensA.size === 0 || tokensB.size === 0) return 0;
  let intersection = 0;
  for (const t of tokensA) {
    if (tokensB.has(t)) intersection++;
  }
  const union = new Set([...tokensA, ...tokensB]).size;
  return intersection / union;
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 4000): Promise<unknown | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'ResearchPaperAnalyzerAI/1.0 (mailto:research-analyzer@example.org)',
        Accept: 'application/json',
      },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

interface OpenAlexWork {
  id?: string;
  title?: string;
  publication_year?: number;
  cited_by_count?: number;
  doi?: string;
}

interface CrossrefItem {
  DOI?: string;
  URL?: string;
  title?: string[];
  'is-referenced-by-count'?: number;
  published?: { 'date-parts'?: number[][] };
}

async function lookupByDoi(cleanDoi: string): Promise<VerifiedCitationResult | null> {
  const oaData = (await fetchJsonWithTimeout(
    `https://api.openalex.org/works/https://doi.org/${encodeURIComponent(cleanDoi)}`
  )) as OpenAlexWork | null;
  if (oaData && typeof oaData.cited_by_count === 'number') {
    return {
      citationCount: oaData.cited_by_count,
      citationSource: 'OpenAlex',
      citationSourceUrl: oaData.id ?? `https://doi.org/${cleanDoi}`,
    };
  }

  const crData = (await fetchJsonWithTimeout(
    `https://api.crossref.org/works/${encodeURIComponent(cleanDoi)}`
  )) as { message?: { 'is-referenced-by-count'?: number; URL?: string } } | null;
  if (crData?.message && typeof crData.message['is-referenced-by-count'] === 'number') {
    return {
      citationCount: crData.message['is-referenced-by-count'],
      citationSource: 'Crossref',
      citationSourceUrl: crData.message.URL ?? `https://doi.org/${cleanDoi}`,
    };
  }

  return null;
}

export async function verifyCitationCount(params: {
  title: string;
  doi: string | null;
  arxivId: string | null;
  publicationYear: number | null;
}): Promise<VerifiedCitationResult> {
  const { title, doi, arxivId, publicationYear } = params;

  // 1. Direct DOI lookup on OpenAlex / Crossref
  if (doi) {
    const cleanDoi = doi.replace(/^https?:\/\/(dx\.)?doi\.org\//i, '').trim();
    if (cleanDoi) {
      const doiResult = await lookupByDoi(cleanDoi);
      if (doiResult) return doiResult;
    }
  }

  // 2. arXiv DOI pattern (10.48550/arXiv.<baseId>) without version suffix (e.g. strip v2)
  if (arxivId) {
    const baseArxivId = arxivId.replace(/v\d+$/i, '').trim();
    if (baseArxivId) {
      const arxivDoi = `10.48550/arXiv.${baseArxivId}`;
      const oaArxiv = await lookupByDoi(arxivDoi);
      if (oaArxiv) return oaArxiv;
    }
  }

  // 3. Title search via Crossref (reliable public API without strict search budget),
  //    then cross-verify DOI on OpenAlex or return Crossref count if high-confidence match
  if (title && title.trim().length > 6) {
    const crSearch = (await fetchJsonWithTimeout(
      `https://api.crossref.org/works?query.title=${encodeURIComponent(title.trim())}&rows=5`
    )) as { message?: { items?: CrossrefItem[] } } | null;

    const items = crSearch?.message?.items;
    if (Array.isArray(items)) {
      let bestItem: CrossrefItem | null = null;
      let bestScore = 0;

      for (const item of items) {
        const candidateTitle = item.title?.[0];
        if (!candidateTitle) continue;
        const sim = computeTitleSimilarity(title, candidateTitle);
        if (sim >= 0.85) {
          const crYear = item.published?.['date-parts']?.[0]?.[0];
          const yearMatches =
            publicationYear === null ||
            typeof crYear !== 'number' ||
            Math.abs(crYear - publicationYear) <= 1;
          if (yearMatches && sim > bestScore) {
            bestScore = sim;
            bestItem = item;
          }
        }
      }

      if (bestItem) {
        if (bestItem.DOI) {
          const oaViaDoi = await lookupByDoi(bestItem.DOI);
          if (oaViaDoi) return oaViaDoi;
        }
        if (typeof bestItem['is-referenced-by-count'] === 'number') {
          return {
            citationCount: bestItem['is-referenced-by-count'],
            citationSource: 'Crossref',
            citationSourceUrl:
              bestItem.URL ?? (bestItem.DOI ? `https://doi.org/${bestItem.DOI}` : null),
          };
        }
      }
    }
  }

  // Not verifiable with high confidence
  return {
    citationCount: null,
    citationSource: null,
    citationSourceUrl: null,
  };
}
