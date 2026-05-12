import { useRef, useEffect } from 'react';
import { HIGHLIGHT_STYLES, type HighlightStyleId } from '../types/highlight';

interface HighlightToolbarProps {
  x: number;
  y: number;
  onSelect: (style: HighlightStyleId) => void;
  onClose: () => void;
}

export default function HighlightToolbar({ x, y, onSelect, onClose }: HighlightToolbarProps) {
  const ref = useRef<HTMLDivElement>(null);

  // 点击工具栏外部时关闭
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    };
    // 延迟一点注册，避免自身点击触发关闭
    const timer = setTimeout(() => {
      document.addEventListener('mousedown', handler);
    }, 0);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('mousedown', handler);
    };
  }, [onClose]);

  return (
    <div
      ref={ref}
      className="hl-toolbar"
      style={{ left: x, top: y }}
    >
      {HIGHLIGHT_STYLES.map((s) => (
        <button
          key={s.id}
          className="hl-toolbar-btn"
          onClick={() => onSelect(s.id)}
          title={s.desc}
          data-style={s.id}
        >
          {s.icon}
        </button>
      ))}
      <div className="hl-toolbar-divider" />
      <button className="hl-toolbar-btn hl-toolbar-btn-close" onClick={onClose} title="关闭">
        ✕
      </button>
    </div>
  );
}
