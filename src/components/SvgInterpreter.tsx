import { useState, useRef, useEffect } from 'react';

// ========== SVG 动态解析器 ==========

interface SvgInterpreterProps {
  initialSvg?: string;
  className?: string;
}

export default function SvgInterpreter({ initialSvg, className }: SvgInterpreterProps) {
  const [svgInput, setSvgInput] = useState(initialSvg || '');
  const [renderedSvg, setRenderedSvg] = useState<string | null>(initialSvg || null);
  const [error, setError] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [showEditor, setShowEditor] = useState(false);
  const [elementCount, setElementCount] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleRender = () => {
    setError(null);
    const trimmed = svgInput.trim();
    if (!trimmed) {
      setRenderedSvg(null);
      setElementCount(0);
      return;
    }

    // 简易 SVG 验证
    if (!trimmed.includes('<svg') || !trimmed.includes('</svg>')) {
      setError('输入需要是有效的 SVG 代码（包含 <svg>...</svg>）');
      return;
    }

    try {
      // 解析计数 SVG 元素
      const count = (trimmed.match(/<[a-zA-Z][^>]*\/?>/g) || []).length;
      setElementCount(count);
      setRenderedSvg(trimmed);
      setZoom(1);
      setPan({ x: 0, y: 0 });
    } catch {
      setError('SVG 解析失败，请检查语法');
    }
  };

  // 鼠标拖拽平移
  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setPan({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
  };

  const handleMouseUp = () => setIsDragging(false);

  // 滚轮缩放（用原生 addEventListener 以支持 passive:false）
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const handler = (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY > 0 ? 0.9 : 1.1;
      setZoom((z) => Math.max(0.1, Math.min(10, z * delta)));
    };
    el.addEventListener('wheel', handler, { passive: false });
    return () => el.removeEventListener('wheel', handler);
  }, []);

  // 示例 SVG
  const examples = [
    {
      name: '正弦曲线',
      svg: `<svg width="400" height="250" xmlns="http://www.w3.org/2000/svg">
  <rect width="400" height="250" fill="#f8fbff" rx="8"/>
  <line x1="40" y1="210" x2="380" y2="210" stroke="#ccc" stroke-width="1"/>
  <line x1="40" y1="20" x2="40" y2="210" stroke="#ccc" stroke-width="1"/>
  <polyline points="40,125 60,87 80,53 100,30 120,20 140,30 160,53 180,87 200,125 220,163 240,197 260,220 280,230 300,220 320,197 340,163 360,125" fill="none" stroke="#007aff" stroke-width="2.5"/>
  <text x="210" y="238" font-size="13" text-anchor="middle" fill="#64748b">y = sin(x)</text>
</svg>`,
    },
    {
      name: '柱状图',
      svg: `<svg width="400" height="250" xmlns="http://www.w3.org/2000/svg">
  <rect width="400" height="250" fill="#f8fbff" rx="8"/>
  <rect x="60" y="140" width="40" height="70" rx="3" fill="#007aff"/>
  <rect x="110" y="100" width="40" height="110" rx="3" fill="#30d158"/>
  <rect x="160" y="60" width="40" height="150" rx="3" fill="#ff2d55"/>
  <rect x="210" y="90" width="40" height="120" rx="3" fill="#ff9f0a"/>
  <rect x="260" y="120" width="40" height="90" rx="3" fill="#bf5af2"/>
  <line x1="50" y1="210" x2="310" y2="210" stroke="#ddd" stroke-width="1"/>
  <text x="210" y="238" font-size="13" text-anchor="middle" fill="#64748b">销售额统计</text>
</svg>`,
    },
    {
      name: '维恩图',
      svg: `<svg width="400" height="250" xmlns="http://www.w3.org/2000/svg">
  <rect width="400" height="250" fill="#f8fbff" rx="8"/>
  <ellipse cx="160" cy="130" rx="80" ry="70" fill="rgba(0,122,255,0.15)" stroke="#007aff" stroke-width="2"/>
  <ellipse cx="240" cy="130" rx="80" ry="70" fill="rgba(48,209,88,0.15)" stroke="#30d158" stroke-width="2"/>
  <text x="120" y="110" font-size="14" text-anchor="middle" fill="#007aff" font-weight="600">集合 A</text>
  <text x="280" y="110" font-size="14" text-anchor="middle" fill="#30d158" font-weight="600">集合 B</text>
  <text x="200" y="135" font-size="13" text-anchor="middle" fill="#333" font-weight="500">A ∩ B</text>
</svg>`,
    },
  ];

  const handleExample = (svg: string) => {
    setSvgInput(svg);
    setRenderedSvg(svg);
    setError(null);
    const count = (svg.match(/<[a-zA-Z][^>]*\/?>/g) || []).length;
    setElementCount(count);
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  return (
    <div className={`svg-interpreter ${className || ''}`}>
      <div className="svg-header">
        <span className="svg-header-dot" />
        <span className="svg-title">SVG 动态解析器</span>
        <div className="svg-actions">
          <button
            className="svg-btn"
            onClick={() => setShowEditor(!showEditor)}
          >
            {showEditor ? '查看' : '编辑'} SVG
          </button>
          <button className="svg-btn" onClick={() => setZoom(1)}>
            重置
          </button>
        </div>
      </div>

      {/* 示例选择 */}
      <div className="svg-examples">
        {examples.map((ex) => (
          <button
            key={ex.name}
            className="svg-example-btn"
            onClick={() => handleExample(ex.svg)}
          >
            {ex.name}
          </button>
        ))}
      </div>

      {/* SVG 编辑器 */}
      {showEditor && (
        <div className="svg-editor">
          <textarea
            className="svg-textarea"
            value={svgInput}
            onChange={(e) => setSvgInput(e.target.value)}
            placeholder="在此输入或粘贴 SVG 代码..."
            rows={6}
            spellCheck={false}
          />
          <div className="svg-editor-actions">
            <button className="svg-btn svg-btn-primary" onClick={handleRender}>
              应用
            </button>
            {error && <span className="svg-error">{error}</span>}
          </div>
        </div>
      )}

      {/* SVG 渲染区 */}
      <div
        ref={containerRef}
        className="svg-viewport"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
      >
        {renderedSvg ? (
          <div
            className="svg-render"
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              transformOrigin: 'center',
              transition: isDragging ? 'none' : 'transform 0.15s ease',
            }}
            dangerouslySetInnerHTML={{ __html: renderedSvg }}
          />
        ) : (
          <div className="svg-empty">
            <div className="svg-empty-icon">⊞</div>
            <p>点击示例或粘贴 SVG 代码</p>
          </div>
        )}
      </div>

      {/* 状态栏 */}
      {renderedSvg && (
        <div className="svg-status-bar">
          <span>{(zoom * 100).toFixed(0)}%</span>
          <span>{elementCount} 个元素</span>
          <span className="svg-hint">拖拽平移 · 滚轮缩放</span>
        </div>
      )}
    </div>
  );
}
