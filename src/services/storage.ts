import { CyberEntry, OpenRouterConfig } from '../types/cyber';
import { INITIAL_ENTRIES } from '../data/initialData';

const STORAGE_KEY_ENTRIES = 'cyber0_entries_v1';
const STORAGE_KEY_CONFIG = 'cyber0_openrouter_config_v1';
const STORAGE_KEY_CUSTOM_VARIABLES = 'cyber0_custom_vars_v1';

export interface TargetVariables {
  targetIp: string;
  targetDomain: string;
  targetPort: string;
  attackerIp: string;
  attackerPort: string;
  wordlistPath: string;
}

export const DEFAULT_VARIABLES: TargetVariables = {
  targetIp: '10.10.11.24',
  targetDomain: 'target.htb',
  targetPort: '80',
  attackerIp: '10.10.14.5',
  attackerPort: '4444',
  wordlistPath: '/usr/share/wordlists/rockyou.txt',
};

export function loadEntries(): CyberEntry[] {
  if (typeof window === 'undefined') return INITIAL_ENTRIES;
  try {
    const raw = localStorage.getItem(STORAGE_KEY_ENTRIES);
    if (!raw) {
      saveEntries(INITIAL_ENTRIES);
      return INITIAL_ENTRIES;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
    return INITIAL_ENTRIES;
  } catch (err) {
    console.error('Error loading entries from localStorage:', err);
    return INITIAL_ENTRIES;
  }
}

export function saveEntries(entries: CyberEntry[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY_ENTRIES, JSON.stringify(entries));
  } catch (err) {
    console.error('Error saving entries to localStorage:', err);
  }
}

export function loadOpenRouterConfig(): OpenRouterConfig {
  if (typeof window === 'undefined') {
    return { apiKey: '', model: 'deepseek/deepseek-chat' };
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY_CONFIG);
    if (!raw) {
      return { apiKey: '', model: 'deepseek/deepseek-chat' };
    }
    return JSON.parse(raw);
  } catch {
    return { apiKey: '', model: 'deepseek/deepseek-chat' };
  }
}

export function saveOpenRouterConfig(config: OpenRouterConfig): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY_CONFIG, JSON.stringify(config));
  } catch (err) {
    console.error('Error saving config to localStorage:', err);
  }
}

export function loadTargetVariables(): TargetVariables {
  if (typeof window === 'undefined') return DEFAULT_VARIABLES;
  try {
    const raw = localStorage.getItem(STORAGE_KEY_CUSTOM_VARIABLES);
    if (!raw) return DEFAULT_VARIABLES;
    return { ...DEFAULT_VARIABLES, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_VARIABLES;
  }
}

export function saveTargetVariables(vars: TargetVariables): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY_CUSTOM_VARIABLES, JSON.stringify(vars));
  } catch (err) {
    console.error('Error saving variables:', err);
  }
}

export function exportEntriesToJson(entries: CyberEntry[]): void {
  const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(entries, null, 2));
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute('href', dataStr);
  downloadAnchor.setAttribute('download', `cyber0information-backup-${new Date().toISOString().slice(0, 10)}.json`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
}

export function exportEntriesToMarkdown(entries: CyberEntry[]): void {
  let md = `# Cyber0information — قاعدة معارف الأمن السيبراني الهجومي\n`;
  md += `تاريخ التصدير: ${new Date().toLocaleDateString('ar-EG')} - ${new Date().toLocaleTimeString('ar-EG')}\n\n`;
  md += `إجمالي السجلات: ${entries.length} تقنية وأداة\n\n---\n\n`;

  entries.forEach((entry, idx) => {
    md += `## ${idx + 1}. ${entry.title} (${entry.tool})\n\n`;
    if (entry.titleEn) md += `**English:** ${entry.titleEn}\n\n`;
    md += `- **التصنيف:** ${entry.category}\n`;
    md += `- **مرحلة الهجوم (MITRE ATT&CK):** ${entry.phase} (${entry.mitreId || 'N/A'})\n`;
    md += `- **المستوى:** ${entry.difficulty} | **الهدف:** ${entry.targetOS}\n`;
    if (entry.cveOrRef) md += `- **المرجع/CVE:** ${entry.cveOrRef}\n`;
    md += `- **الوسوم:** ${entry.tags.join(', ')}\n\n`;
    md += `### الشرح والمنهجية:\n${entry.description}\n\n`;

    if (entry.commands && entry.commands.length > 0) {
      md += `### الأوامر التشغيلية:\n\n`;
      entry.commands.forEach((c) => {
        md += `#### ${c.description}\n`;
        md += `\`\`\`bash\n${c.command}\n\`\`\`\n`;
        if (c.flagsExplanation) {
          md += `> **توضيح الخيارات:** ${c.flagsExplanation}\n\n`;
        }
      });
    }

    if (entry.mitigation) {
      md += `### الدفاع والتصدي (Mitigation):\n${entry.mitigation}\n\n`;
    }

    if (entry.notes) {
      md += `### ملاحظات المختبر:\n> ${entry.notes}\n\n`;
    }

    md += `---\n\n`;
  });

  const dataStr = 'data:text/markdown;charset=utf-8,' + encodeURIComponent(md);
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute('href', dataStr);
  downloadAnchor.setAttribute('download', `cyber0information-notes-${new Date().toISOString().slice(0, 10)}.md`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
}

export function importEntriesFromJson(jsonString: string): CyberEntry[] {
  const parsed = JSON.parse(jsonString);
  if (!Array.isArray(parsed)) {
    throw new Error('الملف لا يحتوي على مصفوفة بيانات صالحة.');
  }

  // Basic validation
  const validEntries: CyberEntry[] = parsed.map((item, idx) => {
    if (!item.title || !item.category || !item.tool) {
      throw new Error(`العنصر رقم ${idx + 1} يفتقد إلى الحقول الأساسية.`);
    }
    return {
      ...item,
      id: item.id || `entry-import-${idx}-${Date.now()}`,
      commands: Array.isArray(item.commands) ? item.commands : [],
      tags: Array.isArray(item.tags) ? item.tags : [],
      createdAt: item.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  });

  return validEntries;
}
