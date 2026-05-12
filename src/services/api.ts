// ============================================================
// 多模型 API 统一模块
// 支持: DeepSeek / GLM-5 / Kimi / Qwen / GPT / Gemini / Claude / MiniMax
// ============================================================

export interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface StreamCallbacks {
  onToken: (token: string) => void;
  onDone: () => void;
  onError: (err: Error) => void;
}

// ============ 提供商配置 ============

export interface ProviderModel {
  value: string;
  label: string;
}

export interface ProviderConfig {
  id: string;
  name: string;
  icon: string;
  baseUrl: string;
  models: ProviderModel[];
  adapter: 'openai' | 'gemini' | 'claude';
  authType: 'bearer' | 'key' | 'x-api-key';
  extraHeaders?: Record<string, string>;
  docUrl: string;
}

export const PROVIDERS: ProviderConfig[] = [
  {
    id: 'deepseek',
    name: 'DeepSeek',
    icon: '🧠',
    baseUrl: 'https://api.deepseek.com/v1/chat/completions',
    models: [
      { value: 'deepseek-chat', label: 'DeepSeek V4' },
      { value: 'deepseek-reasoner', label: 'DeepSeek R1' },
    ],
    adapter: 'openai',
    authType: 'bearer',
    docUrl: 'https://platform.deepseek.com/api_keys',
  },
  {
    id: 'glm',
    name: 'GLM-5',
    icon: '🔬',
    baseUrl: 'https://open.bigmodel.cn/api/paas/v4/chat/completions',
    models: [
      { value: 'GLM-5-Plus', label: 'GLM-5-Plus' },
      { value: 'GLM-5-Air', label: 'GLM-5-Air' },
      { value: 'GLM-4-Plus', label: 'GLM-4-Plus' },
    ],
    adapter: 'openai',
    authType: 'bearer',
    docUrl: 'https://open.bigmodel.cn/',
  },
  {
    id: 'kimi',
    name: 'Kimi',
    icon: '🌙',
    baseUrl: 'https://api.moonshot.cn/v1/chat/completions',
    models: [
      { value: 'moonshot-v1-8k', label: 'Kimi v1 8K' },
      { value: 'moonshot-v1-32k', label: 'Kimi v1 32K' },
      { value: 'moonshot-v1-128k', label: 'Kimi v1 128K' },
    ],
    adapter: 'openai',
    authType: 'bearer',
    docUrl: 'https://platform.moonshot.cn/console/api-keys',
  },
  {
    id: 'qwen',
    name: '通义千问',
    icon: '🌐',
    baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions',
    models: [
      { value: 'qwen-plus', label: 'Qwen-Plus' },
      { value: 'qwen-max', label: 'Qwen-Max' },
      { value: 'qwen-turbo', label: 'Qwen-Turbo' },
    ],
    adapter: 'openai',
    authType: 'bearer',
    docUrl: 'https://help.aliyun.com/zh/model-studio/',
  },
  {
    id: 'minimax',
    name: 'MiniMax',
    icon: '🤖',
    baseUrl: 'https://api.minimax.chat/v1/chat/completions',
    models: [
      { value: 'MiniMax-T1', label: 'MiniMax-T1' },
      { value: 'abab7', label: 'Abab7' },
    ],
    adapter: 'openai',
    authType: 'bearer',
    docUrl: 'https://platform.minimaxi.com/',
  },
  {
    id: 'openai',
    name: 'OpenAI',
    icon: '⚡',
    baseUrl: 'https://api.openai.com/v1/chat/completions',
    models: [
      { value: 'gpt-4o', label: 'GPT-4o' },
      { value: 'gpt-4o-mini', label: 'GPT-4o-mini' },
      { value: 'gpt-4-turbo', label: 'GPT-4 Turbo' },
      { value: 'o4-mini', label: 'o4-mini' },
    ],
    adapter: 'openai',
    authType: 'bearer',
    docUrl: 'https://platform.openai.com/api-keys',
  },
  {
    id: 'gemini',
    name: 'Gemini',
    icon: '✨',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/models',
    models: [
      { value: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash' },
      { value: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro' },
      { value: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash' },
    ],
    adapter: 'gemini',
    authType: 'key',
    docUrl: 'https://aistudio.google.com/apikey',
  },
  {
    id: 'claude',
    name: 'Claude',
    icon: '🟣',
    baseUrl: 'https://api.anthropic.com/v1/messages',
    models: [
      { value: 'claude-sonnet-4-20250514', label: 'Claude Sonnet 4' },
      { value: 'claude-3-5-sonnet-20241022', label: 'Claude 3.5 Sonnet' },
      { value: 'claude-3-5-haiku-20241022', label: 'Claude 3.5 Haiku' },
    ],
    adapter: 'claude',
    authType: 'x-api-key',
    extraHeaders: { 'anthropic-version': '2023-06-01' },
    docUrl: 'https://console.anthropic.com/',
  },
];

export function getProvider(id: string): ProviderConfig | undefined {
  return PROVIDERS.find((p) => p.id === id);
}

// ============ System Prompt ============

export interface AnswerData {
  title: string;
  problem: string;
  idea: string;
  steps: { title: string; content: string }[];
  derivation: string;
  mistakes: string[];
  summary: string;
  finalAnswer: string;
}

function buildSystemPrompt(): string {
  return `你是一个专业的AI解题助手。你必须严格按照以下 JSON 格式返回结果，不要添加任何其他文字、注释或 markdown 包裹：

{
  "title": "简短题目标题",
  "problem": "题目内容（Markdown格式）",
  "idea": "解题思路（Markdown格式）",
  "steps": [
    { "title": "步骤1标题", "content": "步骤1详细内容（Markdown格式）" }
  ],
  "derivation": "推导过程（Markdown格式，含LaTeX公式）",
  "mistakes": ["易错点1", "易错点2"],
  "summary": "总结（Markdown格式）",
  "finalAnswer": "最终答案（Markdown格式，含LaTeX公式）"
}

规则：
1. 用中文回答，语言清晰、逻辑严密
2. 解题步骤分步展示，每步给出详细推导
3. 数学公式请用 $$...$$（独立行）或 $...$（行内）的 LaTeX 格式
4. 重要：不要在 $$...$$ 中使用 \\ 或 \newline 来换行，KaTeX 不支持显示模式下的换行。需要多行公式时，用多个单独的 $$...$$ 块或用 \begin{aligned}...\end{aligned} 环境。
4. 代码块请用三个反引号标注语言类型（如 \`\`\`python）
5. 只输出纯净 JSON，不要任何额外文字、说明或代码块标记
6. 如果题目信息不足，合理推断并给出完整的解题过程

【高亮标记规则】
7. 在 Markdown 内容中，用 HTML span 标签自动标记重点词：
   - <span class="hl-bold">重要术语</span> — 核心概念、定理名称
   - <span class="hl-red">关键数字或条件</span> — 关键数值、特殊条件
   - <span class="hl-blue">已知条件</span> — 题目给出的已知条件
   - <span class="hl-large">核心公式</span> — 解题依赖的核心公式
   - <span class="hl-key">最关键结论</span> — 最重要的中间结论
   - <span class="hl-warn">易错提醒</span> — 容易出错的地方
   - <span class="hl-def">定义</span> — 专业术语定义
   - 普通强调仍用标准 Markdown **加粗** 或 *斜体*
8. 不要过度标记——每个步骤或段落突出 2–3 个最关键的词即可
9. 高亮标记嵌套在 Markdown 内容中，上述 JSON 字段的 value 仍然是字符串
10. 高亮标记不要包裹 LaTeX 公式（$...$ / $$...$$），公式应放在高亮标记外层或用段落隔开，否则公式不渲染。
11. 【可选】你可以在 Markdown 中用 fenced code block（标记语言设为 plot）来输出函数曲线图，也可以用 ===plot=== ... ===plot=== 包裹。适用于展示函数图像、数据趋势、柱状对比等场景。格式：
12. 如果需要展示**物理运动、几何动画、动态演示**（如斜抛运动、自由落体、单摆、波形传播），必须使用 fenced code block（标记语言设为 svg）或 ===svg=== ... ===svg=== 来输出动画 SVG。SVG 中必须使用 viewBox 属性。动画使用 <animate> / <animateTransform> / <animateMotion> 实现。斜抛运动示例：
===svg===
<svg viewBox="0 0 500 260" xmlns="http://www.w3.org/2000/svg">
  <rect width="500" height="260" fill="#f8fbff" rx="8"/>
  <line x1="0" y1="230" x2="500" y2="230" stroke="#ccc" stroke-width="1.5"/>
  <path d="M30,220 Q160,20 470,220" fill="none" stroke="#007aff" stroke-width="2" stroke-dasharray="6,4" opacity="0.4"/>
  <circle r="8" fill="#ff2d55">
    <animateMotion dur="2.5s" repeatCount="indefinite" path="M30,220 Q160,20 470,220"/>
  </circle>
  <text x="250" y="254" font-size="12" text-anchor="middle" fill="#64748b">斜抛运动（消去 t 得轨迹方程 y = x·tanθ - g·x² / (2v₀²cos²θ)）</text>
</svg>
===svg===
===plot===
{
  "title": "图表标题",
  "xLabel": "x轴名称",
  "yLabel": "y轴名称",
  "type": "line | bar | scatter",
  "series": [{ "label": "图例名", "data": [{ "x": 0, "y": 0 }, ...] }]
}
===plot===
注意：data 数组是 {x, y} 对象列表，type=line 时自动连线并标点，type=bar 时绘制柱状图。不要过度使用，只在需要直观展示数值关系时使用。`;
}

// ============ OpenAI 适配器（兼容 DeepSeek / GLM / Kimi / Qwen / GPT / MiniMax） ============

async function streamOpenAI(
  messages: Message[],
  apiKey: string,
  model: string,
  baseUrl: string,
  extraHeaders: Record<string, string>,
  callbacks: StreamCallbacks,
  signal?: AbortSignal,
  customPrompt?: string,
): Promise<void> {
  const sysPrompt = customPrompt || buildSystemPrompt();
  const body = {
    model,
    messages: [
      { role: 'system', content: sysPrompt },
      ...messages.slice(-20),
    ],
    stream: true,
    temperature: 0.3,
    max_tokens: 8192,
  };

  const resp = await fetch(baseUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
      ...extraHeaders,
    },
    body: JSON.stringify(body),
    signal,
  });

  if (!resp.ok) {
    const text = await resp.text().catch(() => '');
    throw new Error(`API ${resp.status}: ${text || resp.statusText}`);
  }

  const reader = resp.body?.getReader();
  if (!reader) throw new Error('Response body is not readable');

  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith('data:')) continue;
        const payload = trimmed.slice(5).trim();
        if (payload === '[DONE]') {
          callbacks.onDone();
          return;
        }
        try {
          const parsed = JSON.parse(payload);
          const delta = parsed.choices?.[0]?.delta?.content;
          if (delta) callbacks.onToken(delta);
        } catch {
          // skip malformed lines
        }
      }
    }
    callbacks.onDone();
  } catch (err) {
    if ((err as Error).name === 'AbortError') {
      callbacks.onDone();
      return;
    }
    callbacks.onError(err as Error);
  } finally {
    reader.releaseLock();
  }
}

// ============ Gemini 适配器 ============

async function streamGemini(
  messages: Message[],
  apiKey: string,
  model: string,
  baseUrl: string,
  callbacks: StreamCallbacks,
  signal?: AbortSignal,
  customPrompt?: string,
): Promise<void> {
  // Gemini 需要将 messages 转换为 contents 格式
  const contents = messages.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));

  const sysPrompt = customPrompt || buildSystemPrompt();
  const systemMsg = messages.find((m) => m.role === 'system');
  const systemInstruction = systemMsg
    ? { parts: [{ text: systemMsg.content }] }
    : { parts: [{ text: sysPrompt }] };

  const body = {
    systemInstruction,
    contents: contents.filter((c) => c.role !== 'system'),
    generationConfig: {
      temperature: 0.3,
      maxOutputTokens: 8192,
    },
  };

  const url = `${baseUrl}/${model}:streamGenerateContent?alt=sse&key=${apiKey}`;

  const resp = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });

  if (!resp.ok) {
    const text = await resp.text().catch(() => '');
    throw new Error(`Gemini ${resp.status}: ${text || resp.statusText}`);
  }

  const reader = resp.body?.getReader();
  if (!reader) throw new Error('Response body is not readable');

  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        try {
          const parsed = JSON.parse(trimmed);
          const text = parsed.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) callbacks.onToken(text);
        } catch {
          // skip
        }
      }
    }
    callbacks.onDone();
  } catch (err) {
    if ((err as Error).name === 'AbortError') {
      callbacks.onDone();
      return;
    }
    callbacks.onError(err as Error);
  } finally {
    reader.releaseLock();
  }
}

// ============ Claude 适配器 ============

async function streamClaude(
  messages: Message[],
  apiKey: string,
  model: string,
  baseUrl: string,
  extraHeaders: Record<string, string>,
  callbacks: StreamCallbacks,
  signal?: AbortSignal,
  customPrompt?: string,
): Promise<void> {
  const sysPrompt = customPrompt || buildSystemPrompt();
  const systemMsg = messages.find((m) => m.role === 'system');

  const claudeMessages = messages
    .filter((m) => m.role !== 'system')
    .map((m) => ({
      role: m.role,
      content: m.content,
    }));

  const body: Record<string, unknown> = {
    model,
    max_tokens: 8192,
    messages: claudeMessages,
    stream: true,
  };

  if (systemMsg) {
    body.system = systemMsg.content;
  } else {
    body.system = sysPrompt;
  }

  const resp = await fetch(baseUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      ...extraHeaders,
    },
    body: JSON.stringify(body),
    signal,
  });

  if (!resp.ok) {
    const text = await resp.text().catch(() => '');
    throw new Error(`Claude ${resp.status}: ${text || resp.statusText}`);
  }

  const reader = resp.body?.getReader();
  if (!reader) throw new Error('Response body is not readable');

  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;

        if (trimmed.startsWith('data: ')) {
          const payload = trimmed.slice(6);
          try {
            const parsed = JSON.parse(payload);
            if (parsed.type === 'content_block_delta' && parsed.delta?.text) {
              callbacks.onToken(parsed.delta.text);
            }
            if (parsed.type === 'message_stop') {
              // done
            }
          } catch {
            // skip
          }
        }
      }
    }
    callbacks.onDone();
  } catch (err) {
    if ((err as Error).name === 'AbortError') {
      callbacks.onDone();
      return;
    }
    callbacks.onError(err as Error);
  } finally {
    reader.releaseLock();
  }
}

// ============ 统一入口 ============

export async function streamChat(
  messages: Message[],
  apiKey: string,
  providerId: string,
  model: string,
  callbacks: StreamCallbacks,
  signal?: AbortSignal,
  customPrompt?: string,
): Promise<void> {
  const provider = getProvider(providerId);
  if (!provider) {
    callbacks.onError(new Error(`未知提供商: ${providerId}`));
    return;
  }

  const adapter = provider.adapter;

  try {
    switch (adapter) {
      case 'openai':
        await streamOpenAI(
          messages, apiKey, model, provider.baseUrl,
          provider.extraHeaders || {},
          callbacks, signal, customPrompt,
        );
        break;
      case 'gemini':
        await streamGemini(
          messages, apiKey, model, provider.baseUrl,
          callbacks, signal, customPrompt,
        );
        break;
      case 'claude':
        await streamClaude(
          messages, apiKey, model, provider.baseUrl,
          provider.extraHeaders || {},
          callbacks, signal, customPrompt,
        );
        break;
    }
  } catch (err) {
    if ((err as Error).name !== 'AbortError') {
      callbacks.onError(err as Error);
    }
  }
}
