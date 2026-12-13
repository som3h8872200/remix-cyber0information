export type AttackCategory =
  | 'recon'
  | 'web'
  | 'network'
  | 'active_directory'
  | 'priv_esc'
  | 'password_cracking'
  | 'post_exploit'
  | 'reverse_engineering'
  | 'cve_exploit';

export type MitrePhase =
  | 'Reconnaissance'
  | 'Resource Development'
  | 'Initial Access'
  | 'Execution'
  | 'Persistence'
  | 'Privilege Escalation'
  | 'Defense Evasion'
  | 'Credential Access'
  | 'Discovery'
  | 'Lateral Movement'
  | 'Collection'
  | 'Command and Control'
  | 'Exfiltration'
  | 'Impact';

export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';

export type TargetOS = 'Linux' | 'Windows' | 'Cross-Platform' | 'Web' | 'Network' | 'Cloud';

export type VerificationStatus = 'draft' | 'reviewed' | 'official';

export type ThemeMode = 'system' | 'dark' | 'light';

export interface CommandItem {
  id: string;
  command: string;
  description: string;
  explanation?: string;
  flagsExplanation?: string;
}

export interface CyberEntry {
  id: string;
  title: string;
  titleEn?: string;
  category: AttackCategory;
  phase: MitrePhase;
  tool: string;
  difficulty: DifficultyLevel;
  targetOS: TargetOS;
  description: string;
  commands: CommandItem[];
  prerequisites?: string[];
  tags: string[];
  cveOrRef?: string;
  mitreId?: string;
  mitreIds?: string[];
  mitigation?: string;
  detection?: string;
  notes?: string;
  sources?: string[];
  lastVerified?: string;
  verificationStatus?: VerificationStatus;
  createdAt: string;
  updatedAt: string;
  isCustom?: boolean;
  verified?: boolean;
}

export interface OpenRouterConfig {
  apiKey: string;
  model: string;
  siteUrl?: string;
  siteName?: string;
  sessionOnly?: boolean;
}

export interface AiParsedResult {
  title: string;
  titleEn?: string;
  category: AttackCategory;
  phase: MitrePhase;
  tool: string;
  difficulty: DifficultyLevel;
  targetOS: TargetOS;
  description: string;
  commands: Array<{
    command: string;
    description: string;
    explanation?: string;
    flagsExplanation?: string;
  }>;
  prerequisites?: string[];
  tags: string[];
  cveOrRef?: string;
  mitreId?: string;
  mitreIds?: string[];
  mitigation?: string;
  detection?: string;
  notes?: string;
  sources?: string[];
  lastVerified?: string;
  verificationStatus?: VerificationStatus;
  verified?: boolean;
}

export interface LabProfile {
  id: string;
  name: string;
  targetIp: string;
  targetDomain: string;
  targetPort: string;
  attackerIp: string;
  attackerPort: string;
  wordlistPath: string;
}

export interface UserCollection {
  id: string;
  name: string;
  description?: string;
  entryIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface PlaybookStep {
  id: string;
  entryId: string;
  note?: string;
  completed?: boolean;
}

export interface Playbook {
  id: string;
  title: string;
  description?: string;
  steps: PlaybookStep[];
  createdAt: string;
  updatedAt: string;
}
