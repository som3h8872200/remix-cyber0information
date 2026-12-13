import { TargetVariables } from '../services/storage';

/**
 * Replaces placeholders in commands with active lab variables.
 * Handles target IP, target domain, target port, attacker IP, attacker port, and wordlist path.
 */
export function replaceVars(command: string, vars: TargetVariables): string {
  if (!command) return '';

  return command
    .replace(/<TARGET_IP>/g, vars.targetIp || '10.10.11.24')
    .replace(/<TARGET_DOMAIN>/g, vars.targetDomain || 'target.htb')
    .replace(/<TARGET_PORT>/g, vars.targetPort || '80')
    .replace(/<ATTACKER_IP>/g, vars.attackerIp || '10.10.14.5')
    .replace(/<PORT>/g, vars.attackerPort || '4444')
    .replace(/<DC_IP>/g, vars.targetIp || '10.10.11.24')
    .replace(/<DOMAIN>/g, vars.targetDomain || 'target.htb')
    .replace(/<WORDLIST>/g, vars.wordlistPath || '/usr/share/wordlists/rockyou.txt');
}
