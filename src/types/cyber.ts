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
  | 'Initial Access'
  | 'Execution'
  | 'Persistence'
  | 'Privilege Escalation'
  | 'Defense Evasion'
  | 'Credential Access'
  | 'Discovery'
  | 'Lateral Movement'
  | 'Collection'
  | 'Exfiltration';

export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';

export type TargetOS = 'Linux' | 'Windows' | 'Cross-Platform' | 'Web' | 'Network' | 'Cloud';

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
  mitigation?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  isCustom?: boolean;
}

export interface OpenRouterConfig {
  apiKey: string;
  model: string;
  siteUrl?: string;
  siteName?: string;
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
  mitigation?: string;
  notes?: string;
}
