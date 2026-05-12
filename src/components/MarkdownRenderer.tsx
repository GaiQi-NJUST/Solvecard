import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import rehypeRaw from 'rehype-raw';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneLight } from 'react-syntax-highlighter/dist/esm/styles/prism';
import 'katex/dist/katex.min.css';
import PlotViewer, { type PlotConfig, type PlotSeries } from './PlotViewer';

interface MarkdownRendererProps {
  content: string;
}

function CodeBlock({
  className,
  children,
  ...props
}: {
  className?: string;
  children?: React.ReactNode;
}) {
  const match = /language-(\w+)/.exec(className || '');
  const code = String(children).replace(/\n$/, '');

  if (!match) {
    return (
      <code className={className} {...props}>
        {children}
      </code>
    );
  }

  // 检测 plot 语言 -> 渲染为图表
  if (match[1] === 'plot') {
    try {
      const trimmed = code.trim();
      // 如果内容被 ===plot=== 包裹还没处理完，手动清理
      const jsonStr = trimmed.replace(/^===plot===/, '').replace(/===plot===$/, '').trim();
      const plotConfig = JSON.parse(jsonStr) as PlotConfig;
      if (plotConfig && plotConfig.series && plotConfig.series.length > 0) {
        return <PlotViewer config={plotConfig} />;
      }
    } catch (e) {
      // JSON 解析失败，回退为普通代码块
      console.warn('[Plot] 解析失败:', (e as Error).message, '原始内容:', code.slice(0, 100));
    }
  }

  // 检测 svg 语言 -> 渲染为可交互 SVG（支持 animate 动画）
  if (match[1] === 'svg') {
    const trimmed = code.trim();
    if (trimmed.startsWith('<svg') && trimmed.endsWith('</svg>')) {
      return (
        <div className="svg-render-block" dangerouslySetInnerHTML={{ __html: trimmed }} />
      );
    }
  }

  return (
    <div className="code-block-wrapper">
      <div className="code-block-header">
        <span className="code-lang">{match[1]}</span>
        <button
          className="copy-btn"
          onClick={() => navigator.clipboard.writeText(code)}
        >
          复制
        </button>
      </div>
      <SyntaxHighlighter
        style={oneLight}
        language={match[1]}
        PreTag="div"
        customStyle={{
          margin: 0,
          borderRadius: '0 0 8px 8px',
          fontSize: '14px',
          lineHeight: '1.6',
        }}
      >
        {code}
      </SyntaxHighlighter>
    </div>
  );
}

function InlineCode(props: React.HTMLAttributes<HTMLElement>) {
  return <code className="inline-code" {...props} />;
}

function Table(props: React.TableHTMLAttributes<HTMLTableElement>) {
  return (
    <div className="table-wrapper">
      <table {...props} />
    </div>
  );
}

/** 预处理 Markdown：===plot=== / ===svg=== 标记 + 修复 KaTeX 不兼容的 LaTeX */
function preprocessMarkdown(raw: string): string {
  // 1. 先处理 ===plot=== / ===svg=== 标记
  //    支持两种格式：
  //    - 多行：===plot===\n{json}\n===plot===
  //    - 单行：===plot=== {json} ===plot===
  let result = raw
    .replace(/^===plot===\n/gm, '```plot\n')
    .replace(/\n===plot===$/gm, '\n```')
    .replace(/\n===plot===\n/g, '\n```\n')
    // 单行格式：===plot=== {json} ===plot===
    .replace(/===plot===\s*([\s\S]*?)\s*===plot===/g, '```plot\n$1\n```')
    .replace(/^===svg===\n/gm, '```svg\n')
    .replace(/\n===svg===$/gm, '\n```')
    .replace(/\n===svg===\n/g, '\n```\n')
    // 单行格式：===svg=== <svg>...</svg> ===svg===
    .replace(/===svg===\s*([\s\S]*?)\s*===svg===/g, '```svg\n$1\n```');

  // 2. 修复 KaTeX：将 $$...$$ 中孤立的 \\ 换行拆分为多个独立的 $$...$$ 块
  //    注意：跳过 \begin{aligned}...\end{aligned} 内的 \\（这是合法语法）
  result = result.replace(/\$\$([\s\S]*?)\$\$/g, (match, inner: string) => {
    if (!inner.includes('\\\\')) return match;
    // 如果内容被 \begin{...} 和 \end{...} 包裹，说明是合法多行环境，不动
    if (/\\begin\{[a-z]+\*?\}/.test(inner)) return match;
    // 按 \\ 分割，每段独立成 $$...$$
    const parts = inner.split(/\\\\+/).map(p => p.trim()).filter(Boolean);
    if (parts.length <= 1) return match;
    return parts.map(p => `$$\n${p}\n$$`).join('\n');
  });

  return result;
}

export default function MarkdownRenderer({ content }: MarkdownRendererProps) {
  const processed = preprocessMarkdown(content);
  return (
    <div className="markdown-body">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[[rehypeKatex, { strict: false }], rehypeRaw]}
        components={{
          code({ className, children, ...props }) {
            // if it has a language class, it's a block code via react-markdown's fenced code
            if (className) {
              return (
                <CodeBlock className={className} {...props}>
                  {children}
                </CodeBlock>
              );
            }
            return <InlineCode {...(props as any)}>{children}</InlineCode>;
          },
          pre({ children }) {
            // pre wraps code blocks; we let CodeBlock handle the styling
            return <>{children}</>;
          },
          table: Table,
        }}
      >
        {processed}
      </ReactMarkdown>
    </div>
  );
}
