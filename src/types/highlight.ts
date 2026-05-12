// ============================================================
// 手动标注系统类型定义
// 用户可以在答案卡片上划词标注（加粗/换色/字号/字体/动画）
// ============================================================

/** 标注样式标识 */
export type HighlightStyleId =
  | 'bold'
  | 'red'
  | 'blue'
  | 'italic'
  | 'large'
  | 'serif'
  | 'mono'
  | 'anim'
  | 'underline';

/** 标注样式元信息（供 UI 渲染） */
export interface HighlightStyleMeta {
  id: HighlightStyleId;
  label: string;
  icon: string;
  desc: string;
  cssClass: string;
}

export const HIGHLIGHT_STYLES: HighlightStyleMeta[] = [
  { id: 'bold',      label: 'B',   icon: '𝐁',   desc: '加粗',       cssClass: 'hl-manual-bold' },
  { id: 'red',       label: '🔴',  icon: '🔴',  desc: '红色',       cssClass: 'hl-manual-red' },
  { id: 'blue',      label: '🔵',  icon: '🔵',  desc: '蓝色',       cssClass: 'hl-manual-blue' },
  { id: 'italic',    label: 'I',   icon: '𝐼',   desc: '斜体',       cssClass: 'hl-manual-italic' },
  { id: 'large',     label: 'T↑',  icon: '🔼',  desc: '大字号',     cssClass: 'hl-manual-large' },
  { id: 'serif',     label: 'S',   icon: '𝐒',   desc: '衬线体',     cssClass: 'hl-manual-serif' },
  { id: 'mono',      label: 'M',   icon: '𝐌',   desc: '等宽体',     cssClass: 'hl-manual-mono' },
  { id: 'anim',      label: '✨',  icon: '✨',  desc: '呼吸动画',   cssClass: 'hl-manual-anim' },
  { id: 'underline', label: 'U',   icon: '𝐔',   desc: '下划线',     cssClass: 'hl-manual-underline' },
];

/** 单条标注记录 */
export interface ManualHighlight {
  id: string;
  /** 所属段落标识: 'problem' | 'idea' | 'steps-0' | 'derivation' | 'summary' */
  sectionId: string;
  /** 选中的原文（用于定位） */
  text: string;
  /** 在原文中第几次出现（用于消除重复文本歧义） */
  occurrenceIndex: number;
  /** 标注样式 */
  style: HighlightStyleId;
  /** 创建时间戳 */
  createdAt: number;
}

/** 一组标注，按 answerId 分组 */
export interface HighlightGroup {
  answerId: string;
  highlights: ManualHighlight[];
}
