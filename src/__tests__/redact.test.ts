import { describe, it, expect } from 'vitest';
import { detectSensitiveItems, applyRedaction } from '../utils/redact';

describe('redact utility', () => {
  it('detects IPv4 addresses while skipping loopback and masks', () => {
    const sample =
      'nmap -sC -sV 10.10.11.24 -oN scan.nmap # local 127.0.0.1 mask 255.255.255.0 bind 0.0.0.0';
    const items = detectSensitiveItems(sample);
    const ips = items.filter((i) => i.type === 'ip').map((i) => i.originalValue);

    expect(ips).toEqual(['10.10.11.24']);
  });

  it('detects IPv6 addresses including compressed CIDR and skips loopback ::1', () => {
    const sample =
      'ping6 2001:db8:85a3::8a2e:370:7334 and fe80::1/64 but ignore ::1 and :: and timestamp 12:34:56';
    const items = detectSensitiveItems(sample);
    const ipv6s = items.filter((i) => i.type === 'ipv6').map((i) => i.originalValue);

    expect(ipv6s).toContain('2001:db8:85a3::8a2e:370:7334');
    expect(ipv6s).toContain('fe80::1/64');
    expect(ipv6s).not.toContain('::1');
    expect(ipv6s).not.toContain('::');
    expect(ipv6s).not.toContain('12:34:56');
  });

  it('detects standard and non-standard/internal domains while avoiding filenames and code identifiers', () => {
    const sample = [
      'impacket-secretsdump dc01.corp.local',
      'curl -k https://portal.acme.internal/login',
      'dig @10.10.10.2 ad.client-org.com',
      'ssh://admin@git.myorg.customtld',
      // Negative cases that MUST NOT be flagged as domains:
      'gobuster -w rockyou.txt -x php,html',
      './linpeas.sh > out.log && tar -xzf archive.tar.gz',
      'nmap --script http.vuln config.json',
      'System.Net.Sockets.TcpClient s.connect',
      'http://target.htb/index.php',
    ].join('\n');

    const items = detectSensitiveItems(sample);
    const domains = items.filter((i) => i.type === 'domain').map((i) => i.originalValue);

    expect(domains).toContain('dc01.corp.local');
    expect(domains).toContain('portal.acme.internal');
    expect(domains).toContain('ad.client-org.com');
    expect(domains).toContain('git.myorg.customtld');

    expect(domains).not.toContain('rockyou.txt');
    expect(domains).not.toContain('linpeas.sh');
    expect(domains).not.toContain('out.log');
    expect(domains).not.toContain('archive.tar.gz');
    expect(domains).not.toContain('http.vuln');
    expect(domains).not.toContain('config.json');
    expect(domains).not.toContain('System.Net.Sockets.TcpClient');
    expect(domains).not.toContain('s.connect');
    expect(domains).not.toContain('target.htb');
  });

  it('detects emails, user:pass@host credentials, prefixed hashes, raw hashes, and Authorization headers', () => {
    const sample = [
      'Contact: sec.analyst@corp.local',
      'ssh://svc_backup:Sup3rS3cret!@dc01.corp.local',
      'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.payload.sig',
      'Authorization: Basic YWRtaW46cGFzc3dvcmQxMjM=',
      '$krb5tgs$23$*svc_sql$CORP.LOCAL$MSSQLSvc/dc01.corp.local*$abc123def456',
      '$2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW',
      'NTLM: 8846f7eaee8fb117ad06bdd830b7586c',
      'api_key=sk_live_9876543210abcdef',
    ].join('\n');

    const items = detectSensitiveItems(sample);
    const byType = (t: string) => items.filter((i) => i.type === t).map((i) => i.originalValue);

    expect(byType('email')).toContain('sec.analyst@corp.local');
    expect(byType('secret')).toContain('svc_backup:Sup3rS3cret!');
    expect(byType('secret')).toContain('sk_live_9876543210abcdef');
    expect(byType('auth')).toContain(
      'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.payload.sig'
    );
    expect(byType('auth')).toContain('Basic YWRtaW46cGFzc3dvcmQxMjM=');
    expect(byType('hash')).toContain(
      '$krb5tgs$23$*svc_sql$CORP.LOCAL$MSSQLSvc/dc01.corp.local*$abc123def456'
    );
    expect(byType('hash')).toContain(
      '$2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW'
    );
    expect(byType('hash')).toContain('8846f7eaee8fb117ad06bdd830b7586c');
  });

  it('replaces sensitive values only on complete token boundaries without corrupting longer tokens', () => {
    const text = 'password=pass1 and password=pass123 on 10.10.1.5 and 10.10.1.50 against corp.local & dc01.corp.local';
    const result = applyRedaction(text, [
      {
        id: '1',
        type: 'secret',
        typeLabel: 'Secret',
        originalValue: 'pass1',
        redactedPlaceholder: '<PASSWORD_1>',
        isRedacted: true,
      },
      {
        id: '2',
        type: 'ip',
        typeLabel: 'IP',
        originalValue: '10.10.1.5',
        redactedPlaceholder: '<TARGET_IP_1>',
        isRedacted: true,
      },
      {
        id: '3',
        type: 'domain',
        typeLabel: 'Domain',
        originalValue: 'corp.local',
        redactedPlaceholder: '<TARGET_DOMAIN_1>',
        isRedacted: true,
      },
    ]);

    expect(result).toContain('password=<PASSWORD_1>');
    expect(result).toContain('password=pass123');
    expect(result).toContain('<TARGET_IP_1> and 10.10.1.50');
    expect(result).toContain('<TARGET_DOMAIN_1> & dc01.corp.local');
  });
});
