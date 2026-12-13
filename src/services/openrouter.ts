import { AiParsedResult, AttackCategory, DifficultyLevel, MitrePhase, OpenRouterConfig, TargetOS } from '../types/cyber';
import { normalizeToolName } from '../utils/tools';

export const POPULAR_OPENROUTER_MODELS = [
  { id: 'deepseek/deepseek-chat', name: 'DeepSeek V3 (سريع ودقيق واقتصادي جداً - مُستحسن)', recommended: true },
  { id: 'anthropic/claude-3.5-sonnet', name: 'Claude 3.5 Sonnet (أعلى دقة في فهم شيفرات وأدوات الاختراق)', recommended: false },
  { id: 'meta-llama/llama-3.3-70b-instruct', name: 'Meta Llama 3.3 70B (مفتوح المصدر وقوي)', recommended: false },
  { id: 'google/gemini-2.0-flash-exp:free', name: 'Gemini 2.0 Flash (مجاني وسريع عبر OpenRouter)', recommended: false },
  { id: 'openai/gpt-4o-mini', name: 'OpenAI GPT-4o-mini (متوازن وسريع)', recommended: false },
  { id: 'qwen/qwen-2.5-72b-instruct', name: 'Qwen 2.5 72B (ممتاز للبرمجة والأمن السيبراني)', recommended: false },
];

const SYSTEM_PROMPT = `You are the core intelligence parsing engine of the offensive cybersecurity knowledge platform "Cyber0information".
The user is an offensive cybersecurity specialist who records daily lab and engagement notes, tools, commands, CVE analysis, techniques, and cheat sheets.
Your job is to analyze their raw input (which may be in Arabic, English, or a mix of commands and messy notes) and automatically extract, organize, and classify it into a clean, structured JSON object.

Strict Rules:
1. Return ONLY a valid JSON object without surrounding explanations.
2. The JSON object must strictly match this structure:
{
  "title": "عنوان واضح واحترافي بالعربية للموضوع أو الأداة أو الهجوم",
  "titleEn": "Clear professional English title",
  "category": "recon" | "web" | "network" | "active_directory" | "priv_esc" | "password_cracking" | "post_exploit" | "reverse_engineering" | "cve_exploit",
  "phase": "Reconnaissance" | "Resource Development" | "Initial Access" | "Execution" | "Persistence" | "Privilege Escalation" | "Defense Evasion" | "Credential Access" | "Discovery" | "Lateral Movement" | "Collection" | "Command and Control" | "Exfiltration" | "Impact",
  "tool": "اسم الأداة الرئيسية المستخدمة مثل Nmap, SQLmap, Mimikatz, Burp Suite, Bash, إلخ",
  "difficulty": "Beginner" | "Intermediate" | "Advanced" | "Expert",
  "targetOS": "Linux" | "Windows" | "Cross-Platform" | "Web" | "Network" | "Cloud",
  "description": "شرح احترافي مركز باللغة العربية حول ماهية الهجوم أو التقنية وطريقة عملها",
  "commands": [
    {
      "command": "الأمر الفعلي الجاهز للتشغيل مع استخدام علامات مثل <TARGET_IP> أو <DOMAIN> للمتغيرات",
      "description": "شرح ما يقوم به هذا الأمر بالعربية",
      "flagsExplanation": "توضيح مفصل لسويتشات وخيارات الأمر مثل: -sV: كشف الإصدار | -p: المنفذ"
    }
  ],
  "prerequisites": ["المتطلبات المسبقة لتنفيذ الهجوم، مثل: صلاحيات Root، أو شل أولي، إلخ"],
  "tags": ["كلمات دلالية بالإنجليزية مثل: nmap, recon, port-scanning, smb"],
  "cveOrRef": "معرف الـ CVE أو CWE إن وجد أو اتركه فارغاً",
  "mitreId": "رمز مصفوفة MITRE ATT&CK إن أمكن مثل T1046 أو T1558",
  "mitigation": "طريقة الحماية والتصدي والكشف لهذا الهجوم لخبراء الدفاع السيبراني Blue Team",
  "notes": "نصائح أو ملاحظات وتنبيهات عملية للمختبر"
}`;

export async function parseWithOpenRouter(
  rawInput: string,
  config: OpenRouterConfig
): Promise<AiParsedResult> {
  if (!config.apiKey || config.apiKey.trim() === '') {
    throw new Error('لم يتم إدخال مفتاح OpenRouter API. يمكنك إدخاله من الإعدادات أو استخدام المصنف الذكي المدمج.');
  }

  const model = config.model || 'deepseek/deepseek-chat';

  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.apiKey.trim()}`,
      'HTTP-Referer': typeof window !== 'undefined' ? window.location.origin : 'https://cyber0information.app',
      'X-Title': 'Cyber0information Cybersecurity Knowledge Base',
    },
    body: JSON.stringify({
      model: model,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        {
          role: 'user',
          content: `يرجى تحليل هذه البيانات الخام في الأمن السيبراني وتنظيمها بدقة داخل JSON المطلوب:\n\n${rawInput}`,
        },
      ],
      temperature: 0.2,
      response_format: { type: 'json_object' },
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const message = errorData?.error?.message || `خطأ في استجابة OpenRouter: رمز الحالة ${response.status}`;
    throw new Error(message);
  }

  const data = await response.json();
  const textContent = data.choices?.[0]?.message?.content;

  if (!textContent) {
    throw new Error('لم يتم استلام محتوى من خادم OpenRouter.');
  }

  // Parse JSON cleanly, handling optional markdown formatting
  let cleanJson = textContent.trim();
  if (cleanJson.startsWith('```json')) {
    cleanJson = cleanJson.replace(/^```json/, '').replace(/```$/, '').trim();
  } else if (cleanJson.startsWith('```')) {
    cleanJson = cleanJson.replace(/^```/, '').replace(/```$/, '').trim();
  }

  try {
    const parsed = JSON.parse(cleanJson);
    return sanitizeAiResult(parsed, rawInput);
  } catch {
    throw new Error('فشل تفسير استجابة الذكاء الاصطناعي كـ JSON صالح.');
  }
}

export function parseLocallyWithHeuristics(rawInput: string): AiParsedResult {
  const lower = rawInput.toLowerCase();
  
  // Detect tool
  let detectedTool = 'Cyber Tool';
  if (lower.includes('nmap')) detectedTool = 'Nmap';
  else if (lower.includes('sqlmap')) detectedTool = 'SQLmap';
  else if (lower.includes('burp')) detectedTool = 'Burp Suite';
  else if (lower.includes('gobuster')) detectedTool = 'Gobuster';
  else if (lower.includes('ffuf')) detectedTool = 'FFUF';
  else if (lower.includes('mimikatz')) detectedTool = 'Mimikatz';
  else if (lower.includes('hashcat')) detectedTool = 'Hashcat';
  else if (lower.includes('hydra')) detectedTool = 'Hydra';
  else if (lower.includes('linpeas')) detectedTool = 'LinPEAS';
  else if (lower.includes('winpeas')) detectedTool = 'WinPEAS';
  else if (lower.includes('responder')) detectedTool = 'Responder';
  else if (lower.includes('rubeus')) detectedTool = 'Rubeus';
  else if (lower.includes('impacket') || lower.includes('getuserspns')) detectedTool = 'Impacket';
  else if (lower.includes('chisel')) detectedTool = 'Chisel';
  else if (lower.includes('bloodhound') || lower.includes('sharphound')) detectedTool = 'BloodHound';
  else if (lower.includes('metasploit') || lower.includes('msfvenom') || lower.includes('msfconsole')) detectedTool = 'Metasploit';
  else if (lower.includes('ghidra')) detectedTool = 'Ghidra';
  else if (lower.includes('wireshark') || lower.includes('tshark')) detectedTool = 'Wireshark';

  const canonicalTool = normalizeToolName(detectedTool);

  // Detect category & phase
  let category: AttackCategory = 'recon';
  let phase: MitrePhase = 'Reconnaissance';

  if (lower.includes('sqli') || lower.includes('xss') || lower.includes('burp') || lower.includes('sqlmap') || lower.includes('lfi') || lower.includes('rfi') || lower.includes('web') || lower.includes('ffuf') || lower.includes('gobuster')) {
    category = 'web';
    phase = lower.includes('fuzz') || lower.includes('gobuster') ? 'Reconnaissance' : 'Initial Access';
  } else if (lower.includes('active directory') || lower.includes('kerberos') || lower.includes('kerberoast') || lower.includes('mimikatz') || lower.includes('domain admin') || lower.includes('spn') || lower.includes('bloodhound')) {
    category = 'active_directory';
    phase = lower.includes('bloodhound') ? 'Discovery' : 'Credential Access';
  } else if (lower.includes('suid') || lower.includes('linpeas') || lower.includes('winpeas') || lower.includes('privesc') || lower.includes('privilege escalation') || lower.includes('sudo') || lower.includes('printspoofer') || lower.includes('seimpersonate')) {
    category = 'priv_esc';
    phase = 'Privilege Escalation';
  } else if (lower.includes('hashcat') || lower.includes('john') || lower.includes('hydra') || lower.includes('crack') || lower.includes('rockyou') || lower.includes('wordlist')) {
    category = 'password_cracking';
    phase = 'Credential Access';
  } else if (lower.includes('chisel') || lower.includes('tunnel') || lower.includes('reverse shell') || lower.includes('proxychains') || lower.includes('pivot') || lower.includes('lateral movement')) {
    category = 'post_exploit';
    phase = lower.includes('reverse shell') ? 'Execution' : 'Lateral Movement';
  } else if (lower.includes('responder') || lower.includes('llmnr') || lower.includes('wireshark') || lower.includes('aircrack') || lower.includes('wifi') || lower.includes('arp')) {
    category = 'network';
    phase = 'Credential Access';
  } else if (lower.includes('ghidra') || lower.includes('ida') || lower.includes('reverse') || lower.includes('disassembler') || lower.includes('radare2')) {
    category = 'reverse_engineering';
    phase = 'Discovery';
  } else if (lower.includes('cve-') || lower.includes('exploit') || lower.includes('rce')) {
    category = 'cve_exploit';
    phase = 'Initial Access';
  }

  // Detect Target OS
  let targetOS: TargetOS = 'Cross-Platform';
  if (lower.includes('cloud') || lower.includes('aws') || lower.includes('azure') || lower.includes('gcp') || lower.includes('s3')) {
    targetOS = 'Cloud';
  } else if (lower.includes('windows') || lower.includes('active directory') || lower.includes('powershell') || lower.includes('mimikatz')) {
    targetOS = 'Windows';
  } else if (lower.includes('linux') || lower.includes('suid') || lower.includes('linpeas') || lower.includes('/etc/shadow') || lower.includes('bash')) {
    targetOS = 'Linux';
  } else if (category === 'web') {
    targetOS = 'Web';
  } else if (category === 'network') {
    targetOS = 'Network';
  }

  // Extract commands
  const lines = rawInput.split('\n').map(l => l.trim()).filter(Boolean);
  const commandLines: Array<{ command: string; description: string; flagsExplanation?: string }> = [];

  for (const line of lines) {
    if (line.startsWith('$') || line.startsWith('#') || line.startsWith('>') || /^[a-zA-Z0-9_-]+\s+-[a-zA-Z0-9]/.test(line)) {
      const cleanCmd = line.replace(/^[$#>]\s*/, '');
      commandLines.push({
        command: cleanCmd,
        description: `أمر ${canonicalTool} مستخرج تلقائياً من الملاحظات.`,
        flagsExplanation: 'تم استخراج هذا الأمر وتحليله عبر المصنف الذكي المدمج.'
      });
    }
  }

  if (commandLines.length === 0) {
    commandLines.push({
      command: lines[0] || `${canonicalTool.toLowerCase()} -h`,
      description: 'أمر أساسي مستخرج من الملاحظات المدخلة.',
      flagsExplanation: 'راجع شاشة التعديل لتخصيص الخيارات والمعاملات.'
    });
  }

  // Extract tags
  const tagsSet = new Set<string>([canonicalTool.toLowerCase().replace(/[\s/]+/g, '-'), category]);
  if (lower.includes('linux')) tagsSet.add('linux');
  if (lower.includes('windows')) tagsSet.add('windows');
  if (lower.includes('cloud')) tagsSet.add('cloud');
  if (lower.includes('kerberos')) tagsSet.add('kerberos');
  if (lower.includes('cve')) tagsSet.add('cve');
  if (lower.includes('recon')) tagsSet.add('recon');

  return {
    title: `توثيق: ${canonicalTool} - ${getCategoryArabicName(category)}`,
    titleEn: `${canonicalTool} Operations & Notes`,
    category,
    phase,
    tool: canonicalTool,
    difficulty: 'Intermediate',
    targetOS,
    description: lines.length > 1 ? lines.slice(0, 3).join(' ') : `توثيق وإجراءات هجومية مستخرجة حول أداة ${canonicalTool}.`,
    commands: commandLines,
    prerequisites: ['شل أولي أو وصول إلى الهدف أو بيئة المعمل الافتراضي'],
    tags: Array.from(tagsSet),
    mitreId: phase === 'Reconnaissance' ? 'T1595' : phase === 'Credential Access' ? 'T1003' : 'T1059',
    mitigation: 'تطبيق التحديثات الدورية ومراقبة النشاط المشبوه في السجلات وتقييد الصلاحيات غير الضرورية.',
    notes: 'تمت معالجة هذه التدوينة عبر المصنف الداخلي للمنصة (غير مُراجَع). يمكنك مراجعتها وحفظها.',
    verified: false,
  };
}

function getCategoryArabicName(cat: AttackCategory): string {
  switch (cat) {
    case 'recon': return 'الاستطلاع وفحص الأهداف';
    case 'web': return 'اختراق تطبيقات الويب';
    case 'network': return 'اختراق الشبكات';
    case 'active_directory': return 'اختراق Active Directory';
    case 'priv_esc': return 'تصعيد الصلاحيات';
    case 'password_cracking': return 'كسر كلمات المرور';
    case 'post_exploit': return 'ما بعد الاستغلال والأنفاق';
    case 'reverse_engineering': return 'الهندسة العكسية';
    case 'cve_exploit': return 'استغلال الثغرات';
    default: return 'عمليات أمنية';
  }
}

export function sanitizeAiResult(raw: Record<string, unknown>, originalInput: string): AiParsedResult {
  const categories: AttackCategory[] = [
    'recon', 'web', 'network', 'active_directory', 'priv_esc',
    'password_cracking', 'post_exploit', 'reverse_engineering', 'cve_exploit'
  ];
  const phases: MitrePhase[] = [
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
  ];
  const difficulties: DifficultyLevel[] = ['Beginner', 'Intermediate', 'Advanced', 'Expert'];
  const targets: TargetOS[] = ['Linux', 'Windows', 'Cross-Platform', 'Web', 'Network', 'Cloud'];

  const category = (categories.includes(raw.category as AttackCategory) ? raw.category : 'recon') as AttackCategory;
  const phase = (phases.includes(raw.phase as MitrePhase) ? raw.phase : 'Reconnaissance') as MitrePhase;
  const difficulty = (difficulties.includes(raw.difficulty as DifficultyLevel) ? raw.difficulty : 'Intermediate') as DifficultyLevel;
  const targetOS = (targets.includes(raw.targetOS as TargetOS) ? raw.targetOS : 'Cross-Platform') as TargetOS;

  const rawCommands = Array.isArray(raw.commands) ? raw.commands : [];
  const commands = rawCommands.map((c: Record<string, string>, idx: number) => ({
    id: `cmd-ai-${idx}-${Date.now()}`,
    command: String(c.command || '').trim(),
    description: String(c.description || 'أمر تشغيلي').trim(),
    flagsExplanation: String(c.flagsExplanation || '').trim()
  })).filter(c => c.command.length > 0);

  if (commands.length === 0) {
    commands.push({
      id: `cmd-ai-fallback-${Date.now()}`,
      command: '# راجع توثيق الأداة للخيارات المناسبة',
      description: 'أمر افتراضي',
      flagsExplanation: ''
    });
  }

  const tags = Array.isArray(raw.tags) ? raw.tags.map(t => String(t).trim()).filter(Boolean) : ['cybersecurity', 'offensive-security'];
  const toolName = normalizeToolName(String(raw.tool || 'Cyber Tool'));
  const mitreId = raw.mitreId ? String(raw.mitreId).trim() : undefined;
  const mitreIds = Array.isArray(raw.mitreIds)
    ? raw.mitreIds.map((m) => String(m).trim()).filter(Boolean)
    : mitreId
      ? [mitreId]
      : undefined;

  return {
    title: String(raw.title || 'توثيق أمني جديد').trim(),
    titleEn: String(raw.titleEn || 'Cyber Technique').trim(),
    category,
    phase,
    tool: toolName,
    difficulty,
    targetOS,
    description: String(raw.description || originalInput.slice(0, 150)).trim(),
    commands,
    prerequisites: Array.isArray(raw.prerequisites) ? raw.prerequisites.map(p => String(p).trim()).filter(Boolean) : [],
    tags,
    cveOrRef: raw.cveOrRef ? String(raw.cveOrRef).trim() : undefined,
    mitreId,
    mitreIds,
    mitigation: raw.mitigation ? String(raw.mitigation).trim() : undefined,
    detection: raw.detection ? String(raw.detection).trim() : undefined,
    notes: raw.notes ? String(raw.notes).trim() : undefined,
    sources: Array.isArray(raw.sources) ? raw.sources.map((s) => String(s).trim()).filter(Boolean) : undefined,
    lastVerified: raw.lastVerified ? String(raw.lastVerified).trim() : undefined,
    verificationStatus: raw.verificationStatus === 'official' || raw.verificationStatus === 'reviewed' || raw.verificationStatus === 'draft'
      ? raw.verificationStatus
      : 'reviewed',
    verified: true,
  };
}

export async function testOpenRouterConnection(apiKey: string, model: string): Promise<{ success: boolean; message: string }> {
  try {
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey.trim()}`,
        'HTTP-Referer': typeof window !== 'undefined' ? window.location.origin : 'https://cyber0information.app',
        'X-Title': 'Cyber0information Check',
      },
      body: JSON.stringify({
        model: model || 'deepseek/deepseek-chat',
        messages: [{ role: 'user', content: 'respond with OK' }],
        max_tokens: 5,
      }),
    });

    if (response.ok) {
      return { success: true, message: 'تم الاتصال بـ OpenRouter API بنجاح ومفتاحك نشط وصالح!' };
    } else {
      const err = await response.json().catch(() => ({}));
      return { success: false, message: err?.error?.message || `فشل الاتصال: رمز الخطأ ${response.status}` };
    }
  } catch (e: unknown) {
    const errMessage = e instanceof Error ? e.message : 'خطأ غير معروف في الاتصال بالشبكة';
    return { success: false, message: `فشل الاتصال: ${errMessage}` };
  }
}
