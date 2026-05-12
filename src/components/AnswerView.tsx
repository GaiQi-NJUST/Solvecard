import { useState, useCallback, useRef, useEffect } from 'react';
import MarkdownRenderer from './MarkdownRenderer';
import HighlightToolbar from './HighlightToolbar';
import type { AnswerData } from '../types/answer';
import type { ManualHighlight, HighlightStyleId } from '../types/highlight';
import { injectHighlightsIntoMarkdown, getSelectionInfo, isSectionHighlightable } from '../utils/highlightInject';

interface AnswerViewProps {
  data: AnswerData;
  /** 此答案的唯一标识（用于存储标注） */
  answerId?: string;
  /** 是否启用手动标注模式 */
  highlightMode?: boolean;
  /** 标注数据 */
  highlights?: ManualHighlight[];
  /** 添加标注回调 */
  onAddHighlight?: (h: Omit<ManualHighlight, 'id' | 'createdAt'>) => void;
  /** 删除标注回调 */
  onRemoveHighlight?: (id: string) => void;
}

// ========== 折叠卡片组件 ==========

function SectionCard({
  icon,
  title,
  gradient,
  children,
  defaultOpen = true,
  sectionId,
  highlightMode,
  onSectionSelect,
}: {
  icon: string;
  title: string;
  gradient: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
  sectionId: string;
  highlightMode?: boolean;
  onSectionSelect?: (sectionId: string, text: string) => void;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const sectionRef = useRef<HTMLDivElement>(null);

  // 标注模式下的文本选择监听
  useEffect(() => {
    if (!highlightMode || !onSectionSelect || !isSectionHighlightable(sectionId)) return;

    const el = sectionRef.current;
    if (!el) return;

    const handleMouseUp = () => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || !sel.toString().trim()) return;

      // 检查选中内容是否在这个 section 容器内
      let node: Node | null = sel.anchorNode;
      while (node) {
        if (node === el) {
          onSectionSelect(sectionId, sel.toString());
          return;
        }
        node = node.parentNode;
      }
    };

    el.addEventListener('mouseup', handleMouseUp);
    return () => el.removeEventListener('mouseup', handleMouseUp);
  }, [highlightMode, sectionId, onSectionSelect]);

  return (
    <div
      ref={sectionRef}
      className={`answer-section ${open ? 'open' : ''} ${highlightMode && isSectionHighlightable(sectionId) ? 'section-highlightable' : ''}`}
      style={{ background: gradient }}
      data-section-id={sectionId}
    >
      <button className="section-header" onClick={() => setOpen(!open)}>
        <span className="section-icon">{icon || <span className="section-icon-dot" />}</span>
        <span className="section-title">{title}</span>
        <span className={`section-arrow ${open ? 'rotated' : ''}`}>▾</span>
      </button>
      <div className={`section-body ${open ? 'expanded' : 'collapsed'}`}>
        <div className="section-content">{children}</div>
      </div>
    </div>
  );
}

function StepCard({
  index,
  step,
  defaultOpen,
  sectionId,
  highlightMode,
  onSectionSelect,
  children,
}: {
  index: number;
  step: { title: string; content: string };
  defaultOpen: boolean;
  children?: React.ReactNode;
  sectionId: string;
  highlightMode?: boolean;
  onSectionSelect?: (sectionId: string, text: string) => void;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const stepRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!highlightMode || !onSectionSelect) return;
    const el = stepRef.current;
    if (!el) return;

    const handleMouseUp = () => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || !sel.toString().trim()) return;
      let node: Node | null = sel.anchorNode;
      while (node) {
        if (node === el) {
          onSectionSelect(sectionId, sel.toString());
          return;
        }
        node = node.parentNode;
      }
    };
    el.addEventListener('mouseup', handleMouseUp);
    return () => el.removeEventListener('mouseup', handleMouseUp);
  }, [highlightMode, sectionId, onSectionSelect]);

  return (
    <div ref={stepRef} className={`step-card ${open ? 'open' : ''}`} data-section-id={sectionId}>
      <button className="step-header" onClick={() => setOpen(!open)}>
        <span className="step-number">{index + 1}</span>
        <span className="step-title">{step.title}</span>
        <span className={`step-arrow ${open ? 'rotated' : ''}`}>▾</span>
      </button>
      <div className={`step-body ${open ? 'expanded' : 'collapsed'}`}>
        <div className="step-content">{children ?? step.content}</div>
      </div>
    </div>
  );
}

// ========== 标注渲染包装 ==========

function HighlightableMarkdown({
  content,
  highlights,
  sectionId,
}: {
  content: string;
  highlights: ManualHighlight[];
  sectionId: string;
}) {
  const sectionHighlights = highlights.filter((h) => h.sectionId === sectionId);
  const injected = injectHighlightsIntoMarkdown(content, sectionHighlights);
  return <MarkdownRenderer content={injected} />;
}

// ========== 主组件 ==========

export default function AnswerView({
  data,
  answerId,
  highlightMode = false,
  highlights = [],
  onAddHighlight,
  onRemoveHighlight,
}: AnswerViewProps) {
  // 工具栏位置和选中信息
  const [toolbarState, setToolbarState] = useState<{
    x: number;
    y: number;
    sectionId: string;
    selectedText: string;
  } | null>(null);

  // 处理文本选中 → 显示工具栏
  const handleSectionSelect = useCallback(
    (sectionId: string, selectedText: string) => {
      if (!highlightMode || !onAddHighlight) return;
      if (!isSectionHighlightable(sectionId)) return;

      const sel = window.getSelection();
      if (!sel || sel.rangeCount === 0) return;
      const range = sel.getRangeAt(0);
      const rect = range.getBoundingClientRect();

      // 清除旧选择（在读取位置之后进行）
      window.getSelection()?.removeAllRanges();

      // 计算工具栏位置（在选中内容上方）
      const toolbarX = Math.max(8, Math.min(rect.left + rect.width / 2 - 160, window.innerWidth - 340));
      const toolbarY = Math.max(4, rect.top - 52);

      setToolbarState({
        x: toolbarX,
        y: toolbarY,
        sectionId,
        selectedText: selectedText.trim(),
      });
    },
    [highlightMode, onAddHighlight],
  );

  // 应用标注样式
  const handleSelectStyle = useCallback(
    (style: HighlightStyleId) => {
      if (!toolbarState || !onAddHighlight) return;

      // 从 originalContent 获取 occurrenceIndex
      const originalContent = getOriginalContent(data, toolbarState.sectionId);
      if (!originalContent) return;

      const info = getSelectionInfo(toolbarState.selectedText, originalContent);
      if (!info) return;

      onAddHighlight({
        sectionId: toolbarState.sectionId,
        text: info.text,
        occurrenceIndex: info.occurrenceIndex,
        style,
      });

      setToolbarState(null);
    },
    [toolbarState, data, onAddHighlight],
  );

  // 标注模式的键盘快捷键
  useEffect(() => {
    if (!highlightMode) return;

    const styleShortcuts: Record<string, HighlightStyleId> = {
      'b': 'bold',
      'i': 'italic',
      'u': 'underline',
      'r': 'red',
      'l': 'blue',
      't': 'large',
      's': 'serif',
      'm': 'mono',
      'k': 'anim',
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      // 仅在工具栏可见时响应快捷键
      if (!toolbarState) return;
      // 忽略输入框内的快捷键
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const key = e.key.toLowerCase();
      if (e.ctrlKey || e.metaKey) {
        if (styleShortcuts[key]) {
          e.preventDefault();
          handleSelectStyle(styleShortcuts[key]);
        }
        // Ctrl+Z 关闭工具栏
        if (key === 'z') {
          e.preventDefault();
          setToolbarState(null);
        }
      }
      // Esc 关闭工具栏
      if (e.key === 'Escape') {
        setToolbarState(null);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [highlightMode, toolbarState, handleSelectStyle]);

  const selectedHighlights = highlights; // 全部传入子组件进行过滤

  return (
    <div className="answer-view">
      {/* Cover Card */}
      <div className="answer-cover">
        <div className="cover-glow" />
        <div className="cover-badge">AI 解题报告</div>
        <h2 className="cover-title">{data.title}</h2>
        <p className="cover-desc">
          {highlightMode
            ? '🖍 标注模式已开启 — 选中文本即可添加高亮样式'
            : '系统已整理为结构化解题网页，包含思路、步骤、推导、总结等模块。'}
        </p>
      </div>

      {/* 标注计数器 */}
      {highlightMode && highlights.length > 0 && (
        <div className="hl-stats-bar">
          <span>📌 已添加 <strong>{highlights.length}</strong> 处标注</span>
          {onRemoveHighlight && (
            <button
              className="hl-clear-btn"
              onClick={() => {
                // 全部清除
                highlights.forEach((h) => onRemoveHighlight(h.id));
              }}
            >
              清除全部
            </button>
          )}
        </div>
      )}

      {/* Problem */}
      <SectionCard
        icon="" title="题目" sectionId="problem"
        gradient="linear-gradient(135deg, rgba(255,255,255,0.7), rgba(240,245,255,0.7))"
        highlightMode={highlightMode} onSectionSelect={handleSectionSelect}
      >
        <HighlightableMarkdown content={data.problem} highlights={highlights} sectionId="problem" />
      </SectionCard>

      {/* Idea */}
      {data.idea && (
        <SectionCard
          icon="" title="思路" sectionId="idea"
          gradient="linear-gradient(135deg, rgba(255,255,255,0.7), rgba(255,248,240,0.7))"
          highlightMode={highlightMode} onSectionSelect={handleSectionSelect}
        >
          <HighlightableMarkdown content={data.idea} highlights={highlights} sectionId="idea" />
        </SectionCard>
      )}

      {/* Steps */}
      {data.steps.length > 0 && (
        <SectionCard
          icon="" title="步骤" sectionId="steps"
          gradient="linear-gradient(135deg, rgba(255,255,255,0.7), rgba(240,255,248,0.7))"
          highlightMode={highlightMode}
        >
          <div className="steps-list">
            {data.steps.map((step, i) => (
              <StepCard
                key={i}
                index={i}
                step={step}
                defaultOpen={i === 0}
                sectionId={`steps-${i}`}
                highlightMode={highlightMode}
                onSectionSelect={handleSectionSelect}
              >
                <HighlightableMarkdown content={step.content} highlights={highlights} sectionId={`steps-${i}`} />
              </StepCard>
            ))}
          </div>
        </SectionCard>
      )}

      {/* Derivation */}
      {data.derivation && (
        <SectionCard
          icon="" title="推导" sectionId="derivation"
          gradient="linear-gradient(135deg, rgba(240,248,255,0.7), rgba(248,240,255,0.7))"
          highlightMode={highlightMode} onSectionSelect={handleSectionSelect}
        >
          <div className="derivation-box">
            <HighlightableMarkdown content={data.derivation} highlights={highlights} sectionId="derivation" />
          </div>
        </SectionCard>
      )}

      {/* Mistakes — 不可标注 */}
      {data.mistakes.length > 0 && (
        <SectionCard
          icon="" title="易错点" sectionId="mistakes"
          gradient="linear-gradient(135deg, rgba(255,248,240,0.7), rgba(255,240,245,0.7))"
        >
          <ul className="mistakes-list">
            {data.mistakes.map((m, i) => (
              <li key={i}>
                <span className="mistake-warn-badge">⚠️</span>
                <MarkdownRenderer content={m} />
              </li>
            ))}
          </ul>
        </SectionCard>
      )}

      {/* Summary */}
      {data.summary && (
        <SectionCard
          icon="" title="总结" sectionId="summary"
          gradient="linear-gradient(135deg, rgba(240,255,248,0.7), rgba(240,248,255,0.7))"
          highlightMode={highlightMode} onSectionSelect={handleSectionSelect}
        >
          <HighlightableMarkdown content={data.summary} highlights={highlights} sectionId="summary" />
        </SectionCard>
      )}

      {/* Final Answer — 不可标注 */}
      {data.finalAnswer && (
        <div className="final-answer-section" data-section-id="finalAnswer">
          <div className="final-badge">最终答案</div>
          <div className="final-content">
            <MarkdownRenderer content={data.finalAnswer} />
          </div>
        </div>
      )}

      {/* Floating Toolbar */}
      {toolbarState && (
        <HighlightToolbar
          x={toolbarState.x}
          y={toolbarState.y}
          onSelect={handleSelectStyle}
          onClose={() => setToolbarState(null)}
        />
      )}
    </div>
  );
}

/** 根据 sectionId 获取原始 Markdown 内容 */
function getOriginalContent(data: AnswerData, sectionId: string): string | null {
  if (sectionId === 'problem') return data.problem;
  if (sectionId === 'idea') return data.idea;
  if (sectionId === 'derivation') return data.derivation;
  if (sectionId === 'summary') return data.summary;
  if (sectionId.startsWith('steps-')) {
    const idx = parseInt(sectionId.replace('steps-', ''), 10);
    return data.steps[idx]?.content ?? null;
  }
  return null;
}
