import dns from 'node:dns/promises';
import net from 'node:net';

export class UrlValidationError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = 'UrlValidationError';
    this.statusCode = statusCode;
  }
}

function isPrivateOrReservedIpv4(ip: string): boolean {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 127) return true; // 127.0.0.0/8 loopback
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local / cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
  if (a >= 224) return true; // Multicast & reserved
  return false;
}

function isPrivateOrReservedIp(ip: string): boolean {
  const normalized = ip.toLowerCase();
  if (net.isIPv4(normalized)) {
    return isPrivateOrReservedIpv4(normalized);
  }
  if (net.isIPv6(normalized)) {
    if (normalized === '::' || normalized === '::1') return true;
    if (normalized.startsWith('::ffff:')) {
      const mappedV4 = normalized.slice('::ffff:'.length);
      if (net.isIPv4(mappedV4)) {
        return isPrivateOrReservedIpv4(mappedV4);
      }
    }
    // Unique local (fc00::/7) and link-local (fe80::/10)
    if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true;
    if (
      normalized.startsWith('fe8') ||
      normalized.startsWith('fe9') ||
      normalized.startsWith('fea') ||
      normalized.startsWith('feb')
    ) {
      return true;
    }
    if (normalized.startsWith('ff')) return true; // Multicast
    return false;
  }
  return true;
}

export async function assertSafePublicUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new UrlValidationError('Please enter a valid URL starting with https:// or http://.');
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new UrlValidationError('Only http:// and https:// URLs are supported.');
  }

  if (parsed.username || parsed.password) {
    throw new UrlValidationError('URLs containing embedded credentials are not allowed.');
  }

  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    throw new UrlValidationError('Local and private network URLs cannot be fetched.');
  }

  if (net.isIP(host)) {
    if (isPrivateOrReservedIp(host)) {
      throw new UrlValidationError('Private or reserved IP addresses cannot be fetched.');
    }
    return parsed;
  }

  let records: { address: string; family: number }[];
  try {
    records = await dns.lookup(host, { all: true });
  } catch {
    throw new UrlValidationError(`Could not resolve host "${host}". Please check the URL.`);
  }

  if (!records || records.length === 0) {
    throw new UrlValidationError(`Could not resolve host "${host}".`);
  }

  for (const record of records) {
    if (isPrivateOrReservedIp(record.address)) {
      throw new UrlValidationError('Target host resolves to a private or restricted network address.');
    }
  }

  return parsed;
}

const MAX_REMOTE_BYTES = 20 * 1024 * 1024; // 20 MB

export async function safeFetchWithRedirects(
  rawUrl: string,
  timeoutMs = 25000,
  maxRedirects = 4
): Promise<{ response: Response; finalUrl: string; buffer: Buffer }> {
  let currentUrl = (await assertSafePublicUrl(rawUrl)).toString();

  for (let hop = 0; hop <= maxRedirects; hop++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    let res: Response;
    try {
      res = await fetch(currentUrl, {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent':
            'ResearchPaperAnalyzerAI/1.0 (Educational Engineering Tool; +https://arxiv.org)',
          Accept: 'application/pdf,text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.8',
        },
      });
    } catch (err: unknown) {
      clearTimeout(timer);
      const message = err instanceof Error && err.name === 'AbortError'
        ? 'Request timed out while downloading the research paper.'
        : 'Network error while attempting to retrieve the URL.';
      throw new UrlValidationError(message, 502);
    }

    if (res.status >= 300 && res.status < 400) {
      clearTimeout(timer);
      const location = res.headers.get('location');
      if (!location) {
        throw new UrlValidationError('Remote server returned a redirect without a destination.', 502);
      }
      const nextUrl = new URL(location, currentUrl).toString();
      currentUrl = (await assertSafePublicUrl(nextUrl)).toString();
      continue;
    }

    try {
      const contentLengthHeader = res.headers.get('content-length');
      if (contentLengthHeader) {
        const len = Number(contentLengthHeader);
        if (!Number.isNaN(len) && len > MAX_REMOTE_BYTES) {
          throw new UrlValidationError('Remote document exceeds the 20 MB maximum size limit.', 413);
        }
      }

      const reader = res.body?.getReader();
      if (!reader) {
        const arrBuf = await res.arrayBuffer();
        clearTimeout(timer);
        if (arrBuf.byteLength > MAX_REMOTE_BYTES) {
          throw new UrlValidationError('Remote document exceeds the 20 MB maximum size limit.', 413);
        }
        return { response: res, finalUrl: currentUrl, buffer: Buffer.from(arrBuf) };
      }

      const chunks: Uint8Array[] = [];
      let total = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          total += value.byteLength;
          if (total > MAX_REMOTE_BYTES) {
            await reader.cancel();
            throw new UrlValidationError('Remote document exceeds the 20 MB maximum size limit.', 413);
          }
          chunks.push(value);
        }
      }
      clearTimeout(timer);
      return { response: res, finalUrl: currentUrl, buffer: Buffer.concat(chunks) };
    } catch (err) {
      clearTimeout(timer);
      if (err instanceof UrlValidationError) throw err;
      throw new UrlValidationError('Failed while reading response stream from the paper URL.', 502);
    }
  }

  throw new UrlValidationError('Too many redirects while fetching the paper URL.', 502);
}

export function isPdfBuffer(buf: Buffer): boolean {
  if (buf.length < 5) return false;
  return buf.subarray(0, 5).toString('ascii') === '%PDF-';
}
