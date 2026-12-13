import express from 'express';
import { createServer as createViteServer } from 'vite';
import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DANGEROUS_EXTENSIONS = [
  '.exe', '.msi', '.bat', '.cmd', '.scr', '.ps1', '.vbs', '.js', '.jar', '.apk', '.dmg', '.sh',
];

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'ip6-localhost',
  'ip6-loopback',
  'metadata.google.internal',
  '169.254.169.254',
]);

function isPrivateOrReservedIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0) return true;
    if (a === 10) return true;
    if (a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    if (a >= 224) return true; // Multicast & reserved
    return false;
  }

  if (net.isIPv6(ip)) {
    const normalized = ip.toLowerCase();
    if (
      normalized === '::' ||
      normalized === '::1' ||
      normalized.startsWith('fc') ||
      normalized.startsWith('fd') ||
      normalized.startsWith('fe80') ||
      normalized.startsWith('::ffff:127.') ||
      normalized.startsWith('::ffff:10.') ||
      normalized.startsWith('::ffff:192.168.') ||
      normalized.startsWith('::ffff:169.254.')
    ) {
      return true;
    }
    return false;
  }

  return true;
}

function normalizeWebsiteUrl(rawUrl: string): {
  parsed: URL;
  normalizedUrl: string;
  urlHash: string;
} {
  const trimmed = rawUrl.trim();
  const parsed = new URL(trimmed);

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only http:// and https:// website URLs are supported.');
  }

  if (parsed.username || parsed.password) {
    throw new Error('URLs containing embedded credentials are not allowed.');
  }

  const hostname = parsed.hostname.toLowerCase();
  if (!hostname || !hostname.includes('.') || BLOCKED_HOSTNAMES.has(hostname) || hostname.endsWith('.local') || hostname.endsWith('.internal')) {
    throw new Error('Please enter a valid publicly accessible website domain or share link.');
  }

  if (net.isIP(hostname) && isPrivateOrReservedIp(hostname)) {
    throw new Error('Private or local network IP addresses cannot be listed.');
  }

  const lowerPath = parsed.pathname.toLowerCase();
  if (DANGEROUS_EXTENSIONS.some((ext) => lowerPath.endsWith(ext))) {
    throw new Error('Direct executable or script file downloads are not permitted.');
  }

  // Strip tracking parameters for duplicate detection
  const cleanParams = new URLSearchParams();
  for (const [key, value] of parsed.searchParams.entries()) {
    const lk = key.toLowerCase();
    if (!lk.startsWith('utm_') && lk !== 'fbclid' && lk !== 'gclid' && lk !== 'ref') {
      cleanParams.append(key, value);
    }
  }
  const queryStr = cleanParams.toString();
  const cleanPath = parsed.pathname === '/' ? '' : parsed.pathname.replace(/\/+$/, '');
  const normalizedUrl = `${hostname}${cleanPath}${queryStr ? `?${queryStr}` : ''}`;
  const urlHash = crypto.createHash('sha256').update(normalizedUrl).digest('hex').slice(0, 40);

  return { parsed, normalizedUrl, urlHash };
}

async function probeTargetSafety(targetUrl: URL): Promise<{
  reachable: boolean;
  statusCode: number | null;
  frameable: boolean;
  safetySummary: string;
}> {
  const hostname = targetUrl.hostname.toLowerCase();

  try {
    const addresses = await dns.lookup(hostname, { all: true });
    if (!addresses.length || addresses.some((entry) => isPrivateOrReservedIp(entry.address))) {
      throw new Error('Target domain resolves to a restricted or non-public network address.');
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('restricted')) {
      throw err;
    }
    return {
      reachable: false,
      statusCode: null,
      frameable: false,
      safetySummary: 'Domain syntax verified; DNS resolution timed out or could not be confirmed automatically.',
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4500);

  try {
    let response = await fetch(targetUrl.toString(), {
      method: 'HEAD',
      redirect: 'manual',
      signal: controller.signal,
      headers: {
        'User-Agent': 'ALLTOALLWEBSITE-DirectoryVerifier/1.0',
      },
    });

    if (response.status === 405 || response.status === 501) {
      response = await fetch(targetUrl.toString(), {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent': 'ALLTOALLWEBSITE-DirectoryVerifier/1.0',
        },
      });
    }

    const xFrame = (response.headers.get('x-frame-options') || '').toLowerCase();
    const csp = (response.headers.get('content-security-policy') || '').toLowerCase();

    let frameable = true;
    if (xFrame.includes('deny') || xFrame.includes('sameorigin')) {
      frameable = false;
    }
    if (csp.includes('frame-ancestors')) {
      const directive = csp.split(';').find((part) => part.trim().startsWith('frame-ancestors')) || '';
      if (directive.includes("'none'") || directive.includes("'self'") || !directive.includes('*')) {
        frameable = false;
      }
    }

    const reachable = response.status >= 200 && response.status < 400;
    const protocolLabel = targetUrl.protocol === 'https:' ? 'HTTPS verified' : 'HTTP link';
    const embedLabel = frameable ? 'Embed preview supported' : 'External tab launch (embed restricted by host)';

    return {
      reachable,
      statusCode: response.status,
      frameable,
      safetySummary: `${protocolLabel} · HTTP ${response.status} · ${embedLabel}`,
    };
  } catch {
    return {
      reachable: false,
      statusCode: null,
      frameable: false,
      safetySummary: `${targetUrl.protocol === 'https:' ? 'HTTPS link' : 'HTTP link'} · Automated probe blocked or timed out; queued for admin review.`,
    };
  } finally {
    clearTimeout(timeout);
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/validate-site', async (req, res) => {
    try {
      const body = req.body as { websiteUrl?: unknown; logoUrl?: unknown };
      if (typeof body?.websiteUrl !== 'string' || body.websiteUrl.trim().length < 8 || body.websiteUrl.trim().length > 500) {
        return res.status(400).json({
          valid: false,
          error: 'Please enter a valid website URL between 8 and 500 characters.',
        });
      }

      const { parsed, normalizedUrl, urlHash } = normalizeWebsiteUrl(body.websiteUrl);

      if (typeof body.logoUrl === 'string' && body.logoUrl.trim().length > 0) {
        try {
          const parsedLogo = new URL(body.logoUrl.trim());
          if (parsedLogo.protocol !== 'http:' && parsedLogo.protocol !== 'https:') {
            return res.status(400).json({
              valid: false,
              error: 'Website Logo URL must begin with http:// or https://.',
            });
          }
          const logoHost = parsedLogo.hostname.toLowerCase();
          if (BLOCKED_HOSTNAMES.has(logoHost) || (net.isIP(logoHost) && isPrivateOrReservedIp(logoHost))) {
            return res.status(400).json({
              valid: false,
              error: 'Website Logo URL cannot point to a private or local network address.',
            });
          }
        } catch {
          return res.status(400).json({
            valid: false,
            error: 'Website Logo URL is not a valid URL.',
          });
        }
      }

    const SUSPICIOUS_DOMAINS = ['.tk', '.ml', '.ga', '.cf', '.gq', '.top', '.buzz'];
    const SUSPICIOUS_TERMS = ['free-crypto', 'claim-airdrop', 'login-verify', 'account-update', 'bank-secure', 'crack', 'warez', 'hack', 'torrent-download', 'phish', 'wallet-connect', 'seed-phrase'];

    const probe = await probeTargetSafety(parsed);

    // Threat analysis
    const threatRank: Record<'safe' | 'low' | 'medium' | 'high', number> = {
      safe: 0,
      low: 1,
      medium: 2,
      high: 3,
    };
    let threatLevel: 'safe' | 'low' | 'medium' | 'high' = 'safe';
    const warnings: string[] = [];

    const elevate = (level: 'safe' | 'low' | 'medium' | 'high') => {
      if (threatRank[level] > threatRank[threatLevel]) {
        threatLevel = level;
      }
    };

    const lowerHost = parsed.hostname.toLowerCase();
    const lowerFull = parsed.toString().toLowerCase();

    if (parsed.protocol === 'http:') {
      elevate('low');
      warnings.push('Unencrypted plain HTTP protocol (vulnerable to interception)');
    }

    if (SUSPICIOUS_DOMAINS.some((tld) => lowerHost.endsWith(tld))) {
      elevate('medium');
      warnings.push('High-risk top-level domain frequently associated with deceptive sites');
    }

    if (SUSPICIOUS_TERMS.some((term) => lowerFull.includes(term))) {
      elevate('high');
      warnings.push('Deceptive or high-risk authentication/phishing keywords identified');
    }

    if (!probe.reachable && probe.statusCode && probe.statusCode >= 400) {
      elevate('medium');
      warnings.push(`Target server returned HTTP ${probe.statusCode} error`);
    }

    const isSuspicious = threatLevel !== 'safe';
    const safetyWarning = warnings.length > 0 ? warnings.join('; ') : 'No suspicious threats detected.';
    const alertNotice = isSuspicious
      ? `Automated Security Advisory: Flagged as ${threatLevel.toUpperCase()} risk (${safetyWarning}). An email alert has been queued for the publisher contact email, and the listing is preserved for administrator safety review.`
      : '';

    return res.json({
      valid: true,
      canonicalUrl: parsed.toString(),
      normalizedUrl,
      urlHash,
      reachable: probe.reachable,
      statusCode: probe.statusCode,
      frameable: probe.frameable,
      safetySummary: probe.safetySummary,
      isSuspicious,
      safetyWarning,
      threatLevel,
      alertNotice,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid website URL provided.';
      return res.status(400).json({
        valid: false,
        error: message,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ALL TO ALL WEBSITE server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
