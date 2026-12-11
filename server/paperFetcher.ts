import { isPdfBuffer, safeFetchWithRedirects, UrlValidationError } from './security.ts';

export type FetchedPaperContent =
  | {
      kind: 'pdf';
      buffer: Buffer;
      sourceLabel: string;
      resolvedUrl: string;
      arxivId: string | null;
    }
  | {
      kind: 'text';
      text: string;
      sourceLabel: string;
      resolvedUrl: string;
      arxivId: string | null;
    };

function extractArxivIdFromUrl(rawUrl: string): string | null {
  try {
    const u = new URL(rawUrl);
    if (!u.hostname.toLowerCase().includes('arxiv.org')) return null;
    const match = u.pathname.match(/\/(?:abs|pdf|html)\/([a-z\-]+\/\d{7}|\d{4}\.\d{4,5})(?:v\d+)?(?:\.pdf)?/i);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

function getCandidatePdfUrl(rawUrl: string): { pdfUrl: string | null; arxivId: string | null } {
  const arxivId = extractArxivIdFromUrl(rawUrl);
  if (arxivId) {
    return { pdfUrl: `https://arxiv.org/pdf/${arxivId}.pdf`, arxivId };
  }

  try {
    const u = new URL(rawUrl);
    const host = u.hostname.toLowerCase();
    if (host === 'openreview.net' && u.pathname === '/forum' && u.searchParams.get('id')) {
      return {
        pdfUrl: `https://openreview.net/pdf?id=${encodeURIComponent(u.searchParams.get('id')!)}`,
        arxivId: null,
      };
    }
    if (host === 'aclanthology.org' && !u.pathname.endsWith('.pdf')) {
      const cleanPath = u.pathname.replace(/\/$/, '');
      if (cleanPath.length > 1) {
        return { pdfUrl: `https://aclanthology.org${cleanPath}.pdf`, arxivId: null };
      }
    }
  } catch {
    // ignore
  }
  return { pdfUrl: null, arxivId: null };
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#(\d+);/g, (_, num) => {
      const code = Number(num);
      return Number.isFinite(code) ? String.fromCharCode(code) : '';
    });
}

function extractMetaCitationPdfUrl(html: string, baseUrl: string): string | null {
  const match =
    html.match(/<meta[^>]+name=["']citation_pdf_url["'][^>]+content=["']([^"']+)["']/i) ??
    html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+name=["']citation_pdf_url["']/i);
  if (!match?.[1]) return null;
  try {
    return new URL(match[1], baseUrl).toString();
  } catch {
    return null;
  }
}

function extractReadableTextFromHtml(html: string): string {
  const metaLines: string[] = [];
  const metaRegex = /<meta[^>]+name=["'](citation_[^"']+|dc\.[^"']+|description)["'][^>]+content=["']([^"']+)["'][^>]*>/gi;
  let m: RegExpExecArray | null;
  while ((m = metaRegex.exec(html)) !== null) {
    metaLines.push(`${m[1]}: ${decodeHtmlEntities(m[2])}`);
  }

  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const titleLine = titleMatch ? `Page Title: ${decodeHtmlEntities(titleMatch[1].trim())}` : '';

  const stripped = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<\/(p|div|section|article|h1|h2|h3|h4|li|tr)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ');

  const cleaned = decodeHtmlEntities(stripped)
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  const headerBlock = [titleLine, ...metaLines].filter(Boolean).join('\n');
  const combined = headerBlock ? `${headerBlock}\n\n${cleaned}` : cleaned;
  return combined.slice(0, 120000);
}

export async function fetchPaperFromUrl(rawUrl: string): Promise<FetchedPaperContent> {
  const { pdfUrl, arxivId } = getCandidatePdfUrl(rawUrl);

  // Try direct academic PDF route first if we recognized arXiv / OpenReview / ACL
  if (pdfUrl && pdfUrl !== rawUrl) {
    try {
      const pdfAttempt = await safeFetchWithRedirects(pdfUrl);
      if (pdfAttempt.response.ok && isPdfBuffer(pdfAttempt.buffer)) {
        return {
          kind: 'pdf',
          buffer: pdfAttempt.buffer,
          sourceLabel: rawUrl,
          resolvedUrl: pdfAttempt.finalUrl,
          arxivId,
        };
      }
    } catch {
      // Fall back to the original URL
    }
  }

  const primary = await safeFetchWithRedirects(rawUrl);
  if (!primary.response.ok) {
    if (primary.response.status === 401 || primary.response.status === 403) {
      throw new UrlValidationError(
        `The publisher blocked automated access (HTTP ${primary.response.status}). Please download the PDF manually and use the Upload PDF option.`,
        422
      );
    }
    if (primary.response.status === 404) {
      throw new UrlValidationError('The paper URL returned 404 Not Found. Please verify the link.', 404);
    }
    throw new UrlValidationError(
      `Could not retrieve the paper (HTTP ${primary.response.status}). Try uploading the PDF directly.`,
      422
    );
  }

  const contentType = (primary.response.headers.get('content-type') || '').toLowerCase();
  if (contentType.includes('application/pdf') || isPdfBuffer(primary.buffer)) {
    return {
      kind: 'pdf',
      buffer: primary.buffer,
      sourceLabel: rawUrl,
      resolvedUrl: primary.finalUrl,
      arxivId,
    };
  }

  if (contentType.includes('text/html') || contentType.includes('application/xhtml+xml')) {
    const html = primary.buffer.toString('utf-8');
    const embeddedPdfUrl = extractMetaCitationPdfUrl(html, primary.finalUrl);
    if (embeddedPdfUrl) {
      try {
        const embeddedAttempt = await safeFetchWithRedirects(embeddedPdfUrl);
        if (embeddedAttempt.response.ok && isPdfBuffer(embeddedAttempt.buffer)) {
          return {
            kind: 'pdf',
            buffer: embeddedAttempt.buffer,
            sourceLabel: rawUrl,
            resolvedUrl: embeddedAttempt.finalUrl,
            arxivId: arxivId ?? extractArxivIdFromUrl(embeddedPdfUrl),
          };
        }
      } catch {
        // Continue with HTML text extraction
      }
    }

    const extractedText = extractReadableTextFromHtml(html);
    if (
      extractedText.length < 250 ||
      /enable javascript and cookies|cf-browser-verification|captcha/i.test(extractedText.slice(0, 1000))
    ) {
      throw new UrlValidationError(
        'This webpage does not expose enough readable paper content (it may require login, JavaScript rendering, or bot verification). Please download the PDF and upload it directly.',
        422
      );
    }

    return {
      kind: 'text',
      text: extractedText,
      sourceLabel: rawUrl,
      resolvedUrl: primary.finalUrl,
      arxivId,
    };
  }

  if (contentType.includes('text/plain')) {
    const text = primary.buffer.toString('utf-8').trim().slice(0, 120000);
    if (text.length < 200) {
      throw new UrlValidationError('The provided text URL contains too little content to analyze.', 422);
    }
    return {
      kind: 'text',
      text,
      sourceLabel: rawUrl,
      resolvedUrl: primary.finalUrl,
      arxivId,
    };
  }

  throw new UrlValidationError(
    `Unsupported content type "${contentType || 'unknown'}". Please provide a direct PDF link, arXiv/academic paper URL, or upload a PDF file.`,
    422
  );
}
