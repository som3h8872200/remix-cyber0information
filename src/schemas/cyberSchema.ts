import { z } from 'zod';
import {
  AttackCategory,
  DifficultyLevel,
  MitrePhase,
  TargetOS,
  VerificationStatus,
} from '../types/cyber';

export const CURRENT_SCHEMA_VERSION = 3;

export const attackCategorySchema = z.enum([
  'recon',
  'web',
  'network',
  'active_directory',
  'priv_esc',
  'password_cracking',
  'post_exploit',
  'reverse_engineering',
  'cve_exploit',
]) satisfies z.ZodType<AttackCategory>;

export const mitrePhaseSchema = z.enum([
  'Reconnaissance',
  'Resource Development',
  'Initial Access',
  'Execution',
  'Persistence',
  'Privilege Escalation',
  'Defense Evasion',
  'Credential Access',
  'Discovery',
  'Lateral Movement',
  'Collection',
  'Command and Control',
  'Exfiltration',
  'Impact',
]) satisfies z.ZodType<MitrePhase>;

export const difficultyLevelSchema = z.enum([
  'Beginner',
  'Intermediate',
  'Advanced',
  'Expert',
]) satisfies z.ZodType<DifficultyLevel>;

export const targetOSSchema = z.enum([
  'Linux',
  'Windows',
  'Cross-Platform',
  'Web',
  'Network',
  'Cloud',
]) satisfies z.ZodType<TargetOS>;

export const verificationStatusSchema = z.enum([
  'draft',
  'reviewed',
  'official',
]) satisfies z.ZodType<VerificationStatus>;

export const commandItemSchema = z
  .object({
    id: z.string().min(1),
    command: z.string().min(1),
    description: z.string(),
    explanation: z.string().optional(),
    flagsExplanation: z.string().optional(),
  })
  .strict();

export const cyberEntrySchema = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1),
    titleEn: z.string().optional(),
    category: attackCategorySchema,
    phase: mitrePhaseSchema,
    tool: z.string().min(1),
    difficulty: difficultyLevelSchema,
    targetOS: targetOSSchema,
    description: z.string(),
    commands: z.array(commandItemSchema),
    prerequisites: z.array(z.string()).optional(),
    tags: z.array(z.string()),
    cveOrRef: z.string().optional(),
    mitreId: z.string().optional(),
    mitreIds: z.array(z.string()).optional(),
    mitigation: z.string().optional(),
    detection: z.string().optional(),
    notes: z.string().optional(),
    sources: z.array(z.string()).optional(),
    lastVerified: z.string().optional(),
    verificationStatus: verificationStatusSchema.optional(),
    createdAt: z.string(),
    updatedAt: z.string(),
    isCustom: z.boolean().optional(),
    verified: z.boolean().optional(),
  })
  .strict();

export const storedDatabaseSchema = z
  .object({
    schemaVersion: z.number().int().min(1),
    entries: z.array(cyberEntrySchema),
    exportedAt: z.string().optional(),
  })
  .strict();

export const targetVariablesSchema = z
  .object({
    targetIp: z.string(),
    targetDomain: z.string(),
    targetPort: z.string(),
    attackerIp: z.string(),
    attackerPort: z.string(),
    wordlistPath: z.string(),
  })
  .strict();

export const labProfileSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    targetIp: z.string(),
    targetDomain: z.string(),
    targetPort: z.string(),
    attackerIp: z.string(),
    attackerPort: z.string(),
    wordlistPath: z.string(),
  })
  .strict();

export const userCollectionSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    description: z.string().optional(),
    entryIds: z.array(z.string()),
    createdAt: z.string(),
    updatedAt: z.string(),
  })
  .strict();

export const playbookStepSchema = z
  .object({
    id: z.string().min(1),
    entryId: z.string().min(1),
    note: z.string().optional(),
    completed: z.boolean().optional(),
  })
  .strict();

export const playbookSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1),
    description: z.string().optional(),
    steps: z.array(playbookStepSchema),
    createdAt: z.string(),
    updatedAt: z.string(),
  })
  .strict();

export const openRouterConfigSchema = z
  .object({
    apiKey: z.string(),
    model: z.string(),
    siteUrl: z.string().optional(),
    siteName: z.string().optional(),
    sessionOnly: z.boolean().optional(),
  })
  .strict();
