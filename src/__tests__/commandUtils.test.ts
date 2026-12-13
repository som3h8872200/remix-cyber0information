import { describe, it, expect } from 'vitest';
import { replaceVars } from '../utils/commandUtils';
import { TargetVariables } from '../services/storage';

describe('commandUtils replaceVars', () => {
  it('replaces all lab variable placeholders accurately', () => {
    const vars: TargetVariables = {
      targetIp: '192.168.50.10',
      targetDomain: 'dc01.acme.local',
      targetPort: '8443',
      attackerIp: '10.10.14.99',
      attackerPort: '9001',
      wordlistPath: '/opt/lists/dirb.txt',
    };

    const cmd =
      'ffuf -u https://<TARGET_DOMAIN>:<TARGET_PORT>/FUZZ -H "X-Target: <TARGET_IP>" -w <WORDLIST> # cb <ATTACKER_IP>:<PORT> dc <DC_IP> dom <DOMAIN>';

    const resolved = replaceVars(cmd, vars);
    expect(resolved).toBe(
      'ffuf -u https://dc01.acme.local:8443/FUZZ -H "X-Target: 192.168.50.10" -w /opt/lists/dirb.txt # cb 10.10.14.99:9001 dc 192.168.50.10 dom dc01.acme.local'
    );
  });

  it('falls back to defaults when variable fields are empty and handles empty command strings', () => {
    const emptyVars: TargetVariables = {
      targetIp: '',
      targetDomain: '',
      targetPort: '',
      attackerIp: '',
      attackerPort: '',
      wordlistPath: '',
    };

    expect(replaceVars('', emptyVars)).toBe('');
    expect(replaceVars('nc <ATTACKER_IP> <PORT> -t <TARGET_IP>:<TARGET_PORT>', emptyVars)).toBe(
      'nc 10.10.14.5 4444 -t 10.10.11.24:80'
    );
  });
});
