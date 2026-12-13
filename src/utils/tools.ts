/**
 * Standardized offensive cybersecurity tools dictionary.
 * Ensures consistent naming, case-insensitivity, and proper grouping.
 */

export const CANONICAL_TOOLS: Record<string, string> = {
  nmap: 'Nmap',
  sqlmap: 'SQLmap',
  'burp suite': 'Burp Suite',
  burpsuite: 'Burp Suite',
  burp: 'Burp Suite',
  ffuf: 'FFUF',
  gobuster: 'Gobuster',
  mimikatz: 'Mimikatz',
  linpeas: 'LinPEAS',
  winpeas: 'WinPEAS',
  responder: 'Responder',
  printspoofer: 'PrintSpoofer',
  chisel: 'Chisel',
  hashcat: 'Hashcat',
  bloodhound: 'BloodHound',
  sharphound: 'SharpHound',
  impacket: 'Impacket',
  'impacket / rubeus': 'Impacket / Rubeus',
  rubeus: 'Rubeus',
  hydra: 'Hydra',
  wireshark: 'Wireshark',
  ghidra: 'Ghidra',
  metasploit: 'Metasploit',
  msfvenom: 'Metasploit (msfvenom)',
  msfconsole: 'Metasploit',
  'bash / python / socat': 'Bash / Python / Socat',
  'linpeas / gtfobins': 'LinPEAS / GTFOBins',
  gtfobins: 'GTFOBins',
  aircrack: 'Aircrack-ng',
  'aircrack-ng': 'Aircrack-ng',
  bettercap: 'Bettercap',
  netcat: 'Netcat',
  socat: 'Socat',
  powershell: 'PowerShell',
  bash: 'Bash',
  python: 'Python',
};

/**
 * Normalizes tool name using canonical dictionary or formatted title case.
 */
export function normalizeToolName(toolName: string): string {
  if (!toolName) return 'Cyber Tool';
  const clean = toolName.trim();
  const lower = clean.toLowerCase();

  if (CANONICAL_TOOLS[lower]) {
    return CANONICAL_TOOLS[lower];
  }

  // Fallback: capitalize words nicely
  return clean
    .split(/\s+/)
    .map((w) => (w.length <= 3 ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' ');
}
