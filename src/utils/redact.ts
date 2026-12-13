export type RedactionType =
  | 'ip'
  | 'ipv6'
  | 'domain'
  | 'email'
  | 'hash'
  | 'secret'
  | 'auth';

export interface RedactionItem {
  id: string;
  type: RedactionType;
  typeLabel: string;
  originalValue: string;
  redactedPlaceholder: string;
  isRedacted: boolean;
}

interface TextSpan {
  start: number;
  end: number;
}

const SKIPPED_IPV4 = new Set(['0.0.0.0', '127.0.0.1', '255.255.255.0', '255.255.255.255']);
const SKIPPED_DOMAINS = new Set([
  'target.htb',
  'localhost.localdomain',
  'example.com',
  'example.org',
  'example.net',
  'test.local',
]);

const FILE_OR_CODE_EXTENSIONS = new Set([
  'txt', 'sh', 'bash', 'zsh', 'py', 'pyc', 'js', 'mjs', 'cjs', 'ts', 'tsx', 'jsx',
  'json', 'html', 'htm', 'css', 'scss', 'php', 'exe', 'dll', 'so', 'dylib', 'bin',
  'xml', 'yaml', 'yml', 'md', 'csv', 'tsv', 'log', 'conf', 'cfg', 'ini', 'env',
  'bak', 'old', 'tmp', 'swp', 'zip', 'tar', 'gz', 'bz2', 'xz', 'rar', '7z',
  'pdf', 'doc', 'docx', 'png', 'jpg', 'jpeg', 'gif', 'svg', 'ico', 'webp',
  'woff', 'woff2', 'ttf', 'eot', 'pem', 'key', 'crt', 'cer', 'pfx', 'p12', 'der',
  'rule', 'gnmap', 'nmap', 'nse', 'pcap', 'pcapng', 'cap', 'sql', 'db', 'sqlite',
  'bat', 'cmd', 'ps1', 'psm1', 'vbs', 'rb', 'pl', 'go', 'rs', 'c', 'cpp', 'h',
  'java', 'class', 'jar', 'war', 'asp', 'aspx', 'jsp', 'enum', 'vuln', 'pub',
  'lock', 'map', 'iso', 'img', 'vmdk', 'ova', 'ovf', 'kdbx', 'kirbi', 'ccache',
]);

const KNOWN_NETWORK_TLDS = new Set([
  // Standard generic & country TLDs
  'com', 'net', 'org', 'io', 'co', 'edu', 'gov', 'mil', 'int', 'info', 'biz',
  'name', 'pro', 'xyz', 'site', 'online', 'tech', 'app', 'dev', 'cloud', 'ai',
  'me', 'tv', 'cc', 'ws', 'us', 'uk', 'ca', 'de', 'fr', 'au', 'jp', 'cn', 'ru',
  'in', 'br', 'nl', 'se', 'ch', 'es', 'it', 'eu', 'sa', 'ae', 'eg', 'jo', 'qa',
  'kw', 'om', 'bh', 'ma', 'tn', 'dz', 'security', 'systems', 'network', 'services',
  // Non-standard / internal corporate / AD / lab TLDs
  'local', 'internal', 'corp', 'lan', 'intra', 'intranet', 'extranet', 'dmz',
  'ad', 'dc', 'htb', 'thm', 'lab', 'labs', 'home', 'priv', 'private', 'domain',
  'workgroup', 'office', 'prod', 'staging', 'stage', 'test', 'devnet', 'mgmt',
  'infra', 'core', 'svc', 'cluster', 'arpa',
]);

function overlapsSpan(spans: TextSpan[], start: number, end: number): boolean {
  return spans.some((s) => start < s.end && end > s.start);
}

function isValidIPv6(raw: string): boolean {
  const addr = raw.split('/')[0];
  if (!addr || !addr.includes(':')) return false;
  if (addr === '::' || addr === '::1' || addr === '0:0:0:0:0:0:0:1' || addr === '0:0:0:0:0:0:0:0') {
    return false;
  }

  const doubleColonParts = addr.split('::');
  if (doubleColonParts.length > 2) return false;

  const hasDoubleColon = doubleColonParts.length === 2;
  const groups = addr.split(':').filter((_, idx, arr) => {
    // Allow empty groups only where :: splits
    if (!hasDoubleColon) return true;
    return !(idx > 0 && idx < arr.length - 1 && arr[idx] === '');
  });

  if (!hasDoubleColon && groups.length !== 8) {
    // Also allow IPv4-mapped IPv6 like ::ffff:192.0.2.128 or 0:0:0:0:0:ffff:192.0.2.128
    return false;
  }

  if (hasDoubleColon) {
    const left = doubleColonParts[0] ? doubleColonParts[0].split(':') : [];
    const right = doubleColonParts[1] ? doubleColonParts[1].split(':') : [];
    if (left.length + right.length >= 8) return false;
    const allSegs = [...left, ...right];
    if (allSegs.length === 0) return false;
    const validSegs = allSegs.every((seg, i) => {
      if (i === allSegs.length - 1 && /^\d+\.\d+\.\d+\.\d+$/.test(seg)) return true;
      return /^[0-9a-fA-F]{1,4}$/.test(seg);
    });
    return validSegs;
  }

  return groups.every((g) => /^[0-9a-fA-F]{1,4}$/.test(g));
}

function isLikelyDomain(candidate: string, surroundingContext: string): boolean {
  const lower = candidate.toLowerCase();
  if (SKIPPED_DOMAINS.has(lower)) return false;
  if (/^\d+(?:\.\d+)+$/.test(lower)) return false;

  const parts = lower.split('.');
  if (parts.length < 2) return false;

  const tld = parts[parts.length - 1];
  if (!/^[a-z]{2,24}$/.test(tld)) return false;
  if (FILE_OR_CODE_EXTENSIONS.has(tld)) return false;

  // Reject filenames like "archive.tar.gz" or NSE scripts like "http.vuln"
  if (parts.some((p) => FILE_OR_CODE_EXTENSIONS.has(p) && p !== 'com' && p !== 'org' && p !== 'net')) {
    // Allow subdomains like "app.dev.corp.local" or "api.key.company.com" unless last/penultimate is clear code extension
    if (parts[parts.length - 2] === 'tar') return false;
  }

  // Reject CamelCase code identifiers (e.g. System.Net.Sockets, client.GetStream) unless TLD is a known network TLD
  if (!KNOWN_NETWORK_TLDS.has(tld)) {
    const hasCamelCaseCode = /[a-z][A-Z]/.test(candidate) || /^[A-Z][a-z]+\.[A-Z][a-z]+/.test(candidate);
    if (hasCamelCaseCode) return false;

    // For uncommon custom TLDs, require network context (URL scheme, @, or host/domain flag)
    const hasNetworkContext =
      /(?:https?|ssh|ldap|ldaps|smb|rdp|winrm|ftp|sftp|postgres|mysql):\/\/$/i.test(
        surroundingContext.slice(0, 20)
      ) ||
      /@$/.test(surroundingContext.slice(0, 20)) ||
      /(?:--host|--domain|--url|-u|-d|-h)\s+$/i.test(surroundingContext.slice(0, 20));

    if (!hasNetworkContext) return false;
  }

  return true;
}

/**
 * Scans raw text for sensitive cybersecurity artifacts:
 * - Prefixed hashes ($krb5tgs$, $krb5asrep$, $2a$, $6$, etc.) & raw hex hashes (32-64 chars)
 * - Authorization headers (Bearer / Basic / Digest / Token)
 * - user:pass@host credentials
 * - Email addresses
 * - IPv4 and IPv6 addresses
 * - Domain names and non-standard/internal hostnames
 * - Passwords, API keys, and tokens
 */
export function detectSensitiveItems(text: string): RedactionItem[] {
  const items: RedactionItem[] = [];
  const seenValues = new Set<string>();
  const coveredSpans: TextSpan[] = [];

  const addItem = (
    type: RedactionType,
    typeLabel: string,
    originalValue: string,
    placeholder: string,
    start: number,
    end: number
  ) => {
    if (!originalValue || seenValues.has(originalValue)) return;
    seenValues.add(originalValue);
    coveredSpans.push({ start, end });
    items.push({
      id: `redact-${type}-${items.filter((i) => i.type === type).length + 1}`,
      type,
      typeLabel,
      originalValue,
      redactedPlaceholder: placeholder,
      isRedacted: true,
    });
  };

  // 1. Authorization Headers
  const authRegex =
    /\bAuthorization\s*:\s*((?:Bearer|Basic|Digest|Token|ApiKey|Negotiate|NTLM|AWS4-HMAC-SHA256)\s+[^\r\n;'"<>]+|[^\s;'"<>]{8,})/gi;
  let authMatch: RegExpExecArray | null;
  let authCounter = 1;
  while ((authMatch = authRegex.exec(text)) !== null) {
    const val = authMatch[1].trim();
    const start = authMatch.index + authMatch[0].indexOf(val);
    const end = start + val.length;
    if (!seenValues.has(val)) {
      addItem(
        'auth',
        'ترويسة مصادقة / Authorization',
        val,
        `<AUTH_TOKEN_${authCounter}>`,
        start,
        end
      );
      authCounter++;
    }
  }

  // 2. Prefixed Hashes ($krb5tgs$, $krb5asrep$, $2a$, $2b$, $2y$, $6$, $5$, $1$, $apr1$, $argon2id$, etc.)
  const prefixedHashRegex =
    /\$(?:krb5(?:tgs|asrep)|2[aby]|1|5|6|apr1|y|P|H|argon2(?:i|d|id))\$[^\s'"<>]+/g;
  let pHashMatch: RegExpExecArray | null;
  let hashCounter = 1;
  while ((pHashMatch = prefixedHashRegex.exec(text)) !== null) {
    const val = pHashMatch[0];
    const start = pHashMatch.index;
    const end = start + val.length;
    if (!overlapsSpan(coveredSpans, start, end) && !seenValues.has(val)) {
      addItem('hash', 'تجزئة مشفرة / Hash', val, `<HASH_${hashCounter}>`, start, end);
      hashCounter++;
    }
  }

  // 3. user:pass@host Credentials
  const userPassRegex =
    /(?:^|[\s'"(]|(?:https?|ssh|ftp|sftp|ldap|ldaps|smb|rdp|winrm|postgres|mysql|mongodb|redis):\/\/)([A-Za-z0-9._-]{1,64}:(?!\/\/)[^\s@'"<>]{2,64})@(?:[A-Za-z0-9.-]+|\[[0-9a-fA-F:]+\])/gi;
  let upMatch: RegExpExecArray | null;
  let secretCounter = 1;
  while ((upMatch = userPassRegex.exec(text)) !== null) {
    const val = upMatch[1];
    const start = upMatch.index + upMatch[0].indexOf(val);
    const end = start + val.length;
    if (!overlapsSpan(coveredSpans, start, end) && !seenValues.has(val)) {
      addItem(
        'secret',
        'بيانات دخول (user:pass)',
        val,
        `<CREDENTIALS_${secretCounter}>`,
        start,
        end
      );
      secretCounter++;
    }
  }

  // 4. Email Addresses (skip URI user@host preceded by scheme://)
  const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,24}\b/g;
  let emailMatch: RegExpExecArray | null;
  let emailCounter = 1;
  while ((emailMatch = emailRegex.exec(text)) !== null) {
    const val = emailMatch[0];
    const start = emailMatch.index;
    const end = start + val.length;
    const prefixBeforeUser = text.slice(Math.max(0, start - 16), start);
    if (/:\/\/$/.test(prefixBeforeUser)) continue;
    if (!overlapsSpan(coveredSpans, start, end) && !seenValues.has(val)) {
      addItem('email', 'بريد إلكتروني / Email', val, `<EMAIL_${emailCounter}>`, start, end);
      emailCounter++;
    }
  }

  // 5. IPv6 Addresses
  const ipv6Regex =
    /(?<![A-Za-z0-9:])(?:[0-9a-fA-F]{0,4}:){2,7}(?:[0-9a-fA-F]{0,4}|\d{1,3}(?:\.\d{1,3}){3})(?:\/\d{1,3})?(?![A-Za-z0-9:])/g;
  let ipv6Match: RegExpExecArray | null;
  let ipv6Counter = 1;
  while ((ipv6Match = ipv6Regex.exec(text)) !== null) {
    const val = ipv6Match[0];
    const start = ipv6Match.index;
    const end = start + val.length;
    if (
      !overlapsSpan(coveredSpans, start, end) &&
      isValidIPv6(val) &&
      !seenValues.has(val)
    ) {
      addItem('ipv6', 'عنوان IPv6', val, `<TARGET_IPV6_${ipv6Counter}>`, start, end);
      ipv6Counter++;
    }
  }

  // 6. IPv4 Addresses
  const ipRegex = /\b(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\b/g;
  let ipMatch: RegExpExecArray | null;
  let ipCounter = 1;
  while ((ipMatch = ipRegex.exec(text)) !== null) {
    const val = ipMatch[0];
    const start = ipMatch.index;
    const end = start + val.length;
    if (SKIPPED_IPV4.has(val)) continue;
    if (!overlapsSpan(coveredSpans, start, end) && !seenValues.has(val)) {
      addItem('ip', 'عنوان IP', val, `<TARGET_IP_${ipCounter}>`, start, end);
      ipCounter++;
    }
  }

  // 7. Raw Cryptographic Hex Hashes (32 to 64 hex characters)
  const hashRegex = /\b[a-fA-F0-9]{32,64}\b/g;
  let hashMatch: RegExpExecArray | null;
  while ((hashMatch = hashRegex.exec(text)) !== null) {
    const val = hashMatch[0];
    const start = hashMatch.index;
    const end = start + val.length;
    if (!overlapsSpan(coveredSpans, start, end) && !seenValues.has(val)) {
      addItem('hash', 'تجزئة مشفرة / Hash', val, `<HASH_${hashCounter}>`, start, end);
      hashCounter++;
    }
  }

  // 8. Passwords, Tokens & API Keys (key=val / key: val)
  const secretRegex =
    /(?:password|passwd|pwd|token|api[_-]?key|secret|pass)\s*[:=]\s*(['"]?)([^\s;'"<>]+)\1/gi;
  let secretMatch: RegExpExecArray | null;
  while ((secretMatch = secretRegex.exec(text)) !== null) {
    const val = secretMatch[2];
    const start = secretMatch.index + secretMatch[0].indexOf(val);
    const end = start + val.length;
    if (
      val &&
      val.length > 2 &&
      !overlapsSpan(coveredSpans, start, end) &&
      !seenValues.has(val)
    ) {
      addItem('secret', 'كلمة مرور / رمز سري', val, `<PASSWORD_${secretCounter}>`, start, end);
      secretCounter++;
    }
  }

  // 9. Domains & Non-Standard Hostnames
  const domainRegex =
    /(?<![A-Za-z0-9_.-])([a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+)(?![A-Za-z0-9_.-])/g;
  let domainMatch: RegExpExecArray | null;
  let domainCounter = 1;
  while ((domainMatch = domainRegex.exec(text)) !== null) {
    const val = domainMatch[1];
    const start = domainMatch.index;
    const end = start + val.length;
    const prefixCtx = text.slice(Math.max(0, start - 20), start);
    if (
      !overlapsSpan(coveredSpans, start, end) &&
      isLikelyDomain(val, prefixCtx) &&
      !seenValues.has(val)
    ) {
      addItem('domain', 'نطاق / اسم مضيف', val, `<TARGET_DOMAIN_${domainCounter}>`, start, end);
      domainCounter++;
    }
  }

  return items;
}

/**
 * Applies redaction to text, substituting sensitive values with placeholders
 * ONLY on complete token/word boundaries (longest matches first) so partial
 * strings never corrupt unrelated tokens.
 */
export function applyRedaction(text: string, items: RedactionItem[]): string {
  const activeItems = items
    .filter((item) => item.isRedacted && item.originalValue)
    .sort((a, b) => b.originalValue.length - a.originalValue.length);

  let result = text;
  for (const item of activeItems) {
    const escaped = item.originalValue.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    let pattern: RegExp;

    if (item.type === 'ipv6') {
      pattern = new RegExp(`(?<![A-Za-z0-9_.:-])${escaped}(?![A-Za-z0-9_.:-])`, 'g');
    } else if (item.type === 'hash') {
      pattern = new RegExp(`(?<![A-Za-z0-9_.$-])${escaped}(?![A-Za-z0-9_.$-])`, 'g');
    } else {
      pattern = new RegExp(`(?<![A-Za-z0-9_.-])${escaped}(?![A-Za-z0-9_.-])`, 'g');
    }

    result = result.replace(pattern, item.redactedPlaceholder);
  }
  return result;
}
