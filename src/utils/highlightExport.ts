// ============================================================
// 标注导出工具
// 将带标注的答案导出为 Markdown / HTML
// ============================================================

import type { AnswerData } from '../types/answer';
import type { ManualHighlight, HighlightStyleId } from '../types/highlight';

/** Markdown 中手动标注样式的转换规则 */
const STYLE_TO_MD: Record<HighlightStyleId, string> = {
  bold: '**',       // **text**
  red: '**',        // 降级为加粗（无法保留颜色）
  blue: '**',       // 降级为加粗
  italic: '*',      // *text*
  large: '**',      // 降级为加粗
  serif: '',        // 无法在纯 Markdown 中表达
  mono: '`',        // `text`
  anim: '**',       // 降级为加粗
  underline: '__',  // __text__
};

/**
 * 将标注嵌入到 Markdown 内容中（用于导出）
 * 优先保留语义相近的格式，无法保留的降级为加粗/斜体
 */
export function highlightsToMarkdown(
  markdown: string,
  highlights: ManualHighlight[],
): string {
  if (!highlights.length) return markdown;

  const textMap = new Map<string, ManualHighlight[]>();
  for (const h of highlights) {
    const arr = textMap.get(h.text) || [];
    arr.push(h);
    textMap.set(h.text, arr);
  }

  interface Replacement {
    start: number;
    end: number;
    wrapper: string;
  }
  const all: Replacement[] = [];

  for (const [text, marks] of textMap) {
    let pos = -1;
    let occIdx = 0;
    while (true) {
      pos = markdown.indexOf(text, pos + 1);
      if (pos === -1) break;

      const mark = marks.find((m) => m.occurrenceIndex === occIdx);
      if (mark) {
        const delim = STYLE_TO_MD[mark.style] || '';
        all.push({
          start: pos,
          end: pos + text.length,
          wrapper: delim,
        });
      }
      occIdx++;
    }
  }

  all.sort((a, b) => b.start - a.start);

  let result = markdown;
  for (const r of all) {
    if (r.wrapper) {
      result =
        result.slice(0, r.start) +
        r.wrapper +
        result.slice(r.start, r.end) +
        r.wrapper +
        result.slice(r.end);
    }
  }
  return result;
}

/**
 * 将 AnswerData 转换为带标注的完整 Markdown
 */
export function answerToMarkdownWithHighlights(
  data: AnswerData,
  highlightsMap: Record<string, ManualHighlight[]>,
): string {
  let md = `# ${data.title}\n\n`;

  md += `## 题目\n\n${injectForSection('problem', data.problem)}\n\n`;
  if (data.idea) md += `## 思路\n\n${injectForSection('idea', data.idea)}\n\n`;
  if (data.steps.length) {
    data.steps.forEach((s, i) => {
      md += `## 第${i + 1}步：${s.title}\n\n${injectForSection(`steps-${i}`, s.content)}\n\n`;
    });
  }
  if (data.derivation) md += `## 推导\n\n${injectForSection('derivation', data.derivation)}\n\n`;
  if (data.mistakes.length) {
    md += `## 易错点\n\n`;
    data.mistakes.forEach((m) => {
      md += `- ${m}\n`;
    });
    md += '\n';
  }
  if (data.summary) md += `## 总结\n\n${injectForSection('summary', data.summary)}\n\n`;
  if (data.finalAnswer) md += `## 最终答案\n\n${data.finalAnswer}\n`;

  return md;

  function injectForSection(sectionId: string, content: string): string {
    return highlightsToMarkdown(content, highlightsMap[sectionId] || []);
  }
}
