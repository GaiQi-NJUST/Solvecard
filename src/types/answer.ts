export interface AnswerStep {
  title: string;
  content: string;
}

export interface AnswerData {
  title: string;
  problem: string;
  idea: string;
  steps: AnswerStep[];
  derivation: string;
  mistakes: string[];
  summary: string;
  finalAnswer: string;
}

export function parseAnswerJSON(text: string): AnswerData | null {
  // Try to find JSON in the response (handles cases where AI adds extra text)
  const jsonMatch = text.match(/\{[\s\S]*"title"[\s\S]*"finalAnswer"[\s\S]*\}/);
  const jsonStr = jsonMatch ? jsonMatch[0] : text;

  try {
    const data = JSON.parse(jsonStr);
    // Validate required fields
    if (!data.title || !data.problem) return null;
    return {
      title: data.title || '',
      problem: data.problem || '',
      idea: data.idea || '',
      steps: Array.isArray(data.steps) ? data.steps : [],
      derivation: data.derivation || '',
      mistakes: Array.isArray(data.mistakes) ? data.mistakes : [],
      summary: data.summary || '',
      finalAnswer: data.finalAnswer || '',
    };
  } catch {
    return null;
  }
}

export function answerToMarkdown(data: AnswerData): string {
  let md = `# ${data.title}\n\n`;
  md += `## 题目\n\n${data.problem}\n\n`;
  if (data.idea) md += `## 思路\n\n${data.idea}\n\n`;
  if (data.steps.length) {
    data.steps.forEach((s, i) => {
      md += `## 第${i + 1}步：${s.title}\n\n${s.content}\n\n`;
    });
  }
  if (data.derivation) md += `## 推导\n\n${data.derivation}\n\n`;
  if (data.mistakes.length) {
    md += `## 易错点\n\n`;
    data.mistakes.forEach((m) => { md += `- ${m}\n`; });
    md += '\n';
  }
  if (data.summary) md += `## 总结\n\n${data.summary}\n\n`;
  if (data.finalAnswer) md += `## 最终答案\n\n${data.finalAnswer}\n`;
  return md;
}
