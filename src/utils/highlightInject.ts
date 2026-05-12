// ============================================================
// 标注注入引擎
// 将 ManualHighlight 列表注入到原始 Markdown 字符串中
// ============================================================

import type { ManualHighlight, HighlightStyleId } from '../types/highlight';

/** 获取某样式对应的 CSS class 名 */
function styleToClass(style: HighlightStyleId): string {
  return `hl-manual-${style}`;
}

/**
 * 将标注列表注入到一段 Markdown 文本中
 * @param markdown 原始 Markdown
 * @param highlights 此 section 的标注列表
 * @returns 注入 <span> 后的 Markdown（rehype-raw 可渲染）
 */
export function injectHighlightsIntoMarkdown(
  markdown: string,
  highlights: ManualHighlight[],
): string {
  if (!highlights.length || !markdown) return markdown;

  // 按 text 分组
  const textMap = new Map<string, ManualHighlight[]>();
  for (const h of highlights) {
    const arr = textMap.get(h.text) || [];
    arr.push(h);
    textMap.set(h.text, arr);
  }

  // 收集所有替换位置（在原始字符串中的起止位置）
  interface Replacement {
    start: number;
    end: number;
    cssClass: string;
  }
  const allReplacements: Replacement[] = [];

  for (const [text, marks] of textMap) {
    let pos = -1;
    let occIdx = 0;
    while (true) {
      pos = markdown.indexOf(text, pos + 1);
      if (pos === -1) break;

      const mark = marks.find((m) => m.occurrenceIndex === occIdx);
      if (mark) {
        allReplacements.push({
          start: pos,
          end: pos + text.length,
          cssClass: styleToClass(mark.style),
        });
      }
      occIdx++;
    }
  }

  // 从后往前替换，避免位置偏移
  allReplacements.sort((a, b) => b.start - a.start);

  let result = markdown;
  for (const r of allReplacements) {
    result =
      result.slice(0, r.start) +
      `<span class="${r.cssClass}">` +
      result.slice(r.start, r.end) +
      `</span>` +
      result.slice(r.end);
  }

  return result;
}

// ============================================================
// 用户选择检测工具
// ============================================================

/**
 * 获取选中文本在原始内容中的位置信息
 * @returns { text, occurrenceIndex } 或 null
 */
export function getSelectionInfo(
  selectedText: string,
  originalContent: string,
): { text: string; occurrenceIndex: number } | null {
  if (!selectedText || !originalContent) return null;
  const trimmed = selectedText.trim();
  if (!trimmed) return null;

  // 找首次出现
  const idx = originalContent.indexOf(trimmed);
  if (idx === -1) return null;

  // 计数之前出现的次数
  let occurrenceIndex = 0;
  let searchPos = 0;
  while (true) {
    const found = originalContent.indexOf(trimmed, searchPos);
    if (found === -1 || found >= idx) break;
    occurrenceIndex++;
    searchPos = found + 1;
  }

  return { text: trimmed, occurrenceIndex };
}

/**
 * 判断一个 section 是否允许用户手动标注
 * 易错点 (mistakes) 和 最终答案 (finalAnswer) 不允许
 */
export function isSectionHighlightable(sectionId: string): boolean {
  return !sectionId.startsWith('mistakes') && sectionId !== 'finalAnswer';
}
