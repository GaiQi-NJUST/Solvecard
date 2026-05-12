import { useRef, useEffect, useState, useCallback } from 'react';

// ========== 数据定义 ==========

export interface PlotSeries {
  label: string;
  data: { x: number; y: number }[];
  color?: string;
  dashed?: boolean;
  lineWidth?: number;
}

export interface PlotConfig {
  title?: string;
  xLabel?: string;
  yLabel?: string;
  type: 'line' | 'scatter' | 'bar';
  series: PlotSeries[];
  grid?: boolean;
  aspectRatio?: number;
}

// ========== 预设颜色 ==========

const COLORS = [
  '#007aff', '#ff2d55', '#30d158', '#ff9f0a', '#bf5af2',
  '#64d2ff', '#ff6482', '#34c759', '#ffd60a', '#5856d6',
];

// ========== 绘图引擎 ==========

function drawPlot(canvas: HTMLCanvasElement, config: PlotConfig) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  ctx.scale(dpr, dpr);

  const W = rect.width;
  const H = rect.height;
  const M = { top: 36, right: 20, bottom: 48, left: 56 }; // margins
  const plotW = W - M.left - M.right;
  const plotH = H - M.top - M.bottom;

  // 计算数据范围
  let xMin = Infinity, xMax = -Infinity, yMin = Infinity, yMax = -Infinity;
  for (const s of config.series) {
    for (const p of s.data) {
      if (p.x < xMin) xMin = p.x;
      if (p.x > xMax) xMax = p.x;
      if (p.y < yMin) yMin = p.y;
      if (p.y > yMax) yMax = p.y;
    }
  }
  if (xMin === Infinity) { xMin = 0; xMax = 1; }
  if (yMin === Infinity) { yMin = 0; yMax = 1; }
  const xPad = (xMax - xMin) * 0.05 || 0.5;
  const yPad = (yMax - yMin) * 0.1 || 0.5;
  xMin -= xPad; xMax += xPad;
  yMin -= yPad; yMax += yPad;

  const toX = (v: number) => M.left + ((v - xMin) / (xMax - xMin)) * plotW;
  const toY = (v: number) => M.top + plotH - ((v - yMin) / (yMax - yMin)) * plotH;

  // 清空 + 圆角背景（兼容 roundRect 不可用的情况）
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(0, 0, W, H, 12);
  } else {
    ctx.rect(0, 0, W, H);
  }
  ctx.fill();

  // 网格
  if (config.grid !== false) {
    ctx.strokeStyle = 'rgba(0,0,0,0.06)';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= 5; i++) {
      const x = M.left + (i / 5) * plotW;
      ctx.beginPath(); ctx.moveTo(x, M.top); ctx.lineTo(x, M.top + plotH); ctx.stroke();
      const y = M.top + (i / 5) * plotH;
      ctx.beginPath(); ctx.moveTo(M.left, y); ctx.lineTo(M.left + plotW, y); ctx.stroke();
    }
  }

  // 坐标轴
  ctx.strokeStyle = 'rgba(0,0,0,0.15)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(M.left, M.top); ctx.lineTo(M.left, M.top + plotH); ctx.lineTo(M.left + plotW, M.top + plotH);
  ctx.stroke();

  // 刻度标签
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.font = '10px -apple-system, sans-serif';
  ctx.textAlign = 'center';
  for (let i = 0; i <= 5; i++) {
    const v = xMin + (i / 5) * (xMax - xMin);
    const x = toX(v);
    ctx.fillText(formatNum(v), x, M.top + plotH + 16);
  }
  ctx.textAlign = 'right';
  for (let i = 0; i <= 5; i++) {
    const v = yMin + (i / 5) * (yMax - yMin);
    const y = toY(v);
    ctx.fillText(formatNum(v), M.left - 6, y + 4);
  }

  // 轴标签
  if (config.xLabel) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.font = '11px -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(config.xLabel, M.left + plotW / 2, H - 6);
  }
  if (config.yLabel) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.font = '11px -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.save();
    ctx.translate(14, M.top + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(config.yLabel, 0, 0);
    ctx.restore();
  }

  // 标题
  if (config.title) {
    ctx.fillStyle = 'rgba(0,0,0,0.85)';
    ctx.font = '600 13px -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(config.title, W / 2, 18);
  }

  // 绘制数据系列
  config.series.forEach((series, idx) => {
    const color = series.color || COLORS[idx % COLORS.length];
    const pts = series.data;

    if (pts.length === 0) return;

    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = series.lineWidth || 2;

    if (series.dashed) {
      ctx.setLineDash([6, 3]);
    } else {
      ctx.setLineDash([]);
    }

    if (config.type === 'line' || config.type === 'scatter') {
      if (config.type === 'line') {
        ctx.beginPath();
        pts.forEach((p, i) => {
          const x = toX(p.x);
          const y = toY(p.y);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.stroke();
      }

      // 描点
      pts.forEach((p) => {
        const x = toX(p.x);
        const y = toY(p.y);
        ctx.beginPath();
        ctx.arc(x, y, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.strokeStyle = color;
        ctx.lineWidth = series.lineWidth || 2;
      });
    }

    if (config.type === 'bar') {
      const barW = Math.min(plotW / pts.length * 0.6, 40);
      pts.forEach((p) => {
        const x = toX(p.x) - barW / 2;
        const y0 = toY(0);
        const y1 = toY(p.y);
        const h = Math.abs(y1 - y0);
        if (h < 1) return;
        ctx.fillStyle = color + '99';
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
          ctx.roundRect(x, Math.min(y0, y1), barW, h, [2, 2, 0, 0]);
        } else {
          ctx.rect(x, Math.min(y0, y1), barW, h);
        }
        ctx.fill();
        ctx.fillStyle = color;
        ctx.fillRect(x, Math.min(y0, y1), barW, 2);
      });
    }

    ctx.setLineDash([]);
  });

  // 图例
  if (config.series.length > 1) {
    const legendY = H - 24;
    let legendX = M.left + 8;
    ctx.font = '10px -apple-system, sans-serif';
    config.series.forEach((s, i) => {
      const color = s.color || COLORS[i % COLORS.length];
      const label = `${s.label}`;
      const tw = ctx.measureText(label).width;

      ctx.fillStyle = color;
      ctx.fillRect(legendX, legendY + 3, 12, 3);
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.textAlign = 'left';
      ctx.fillText(label, legendX + 16, legendY + 7);

      legendX += tw + 28;
    });
  }
}

function formatNum(v: number): string {
  if (Math.abs(v) >= 1000 || Math.abs(v) < 0.01) return v.toExponential(1);
  if (Number.isInteger(v)) return String(v);
  return v.toFixed(2);
}

// ========== React 组件 ==========

interface PlotViewerProps {
  config: PlotConfig;
  width?: number;
  height?: number;
  className?: string;
}

export default function PlotViewer({ config, width, height = 280, className }: PlotViewerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [containerWidth, setContainerWidth] = useState(width || 400);

  const measuredRef = useCallback((node: HTMLDivElement | null) => {
    if (node) {
      const w = node.getBoundingClientRect().width;
      setContainerWidth(w);
    }
  }, []);

  // 窗口 resize 时重新绘制
  useEffect(() => {
    const handler = () => {
      if (canvasRef.current) drawPlot(canvasRef.current, config);
    };
    window.addEventListener('resize', handler);
    return () => window.removeEventListener('resize', handler);
  }, [config]);

  useEffect(() => {
    if (!canvasRef.current) return;
    drawPlot(canvasRef.current, config);
  }, [config, containerWidth]);

  const label = config.type === 'line' ? '函数曲线' : config.type === 'bar' ? '柱状图' : '散点图';

  return (
    <div className={`plot-viewer ${className || ''}`} ref={measuredRef}>
      <div className="plot-header">
        <span className="plot-header-dot" />
        <span className="plot-type-label">{label}</span>
        {config.series.length > 1 && (
          <span className="plot-series-count">{config.series.length} 组数据</span>
        )}
      </div>
      <canvas
        ref={canvasRef}
        style={{ width: '100%', height }}
        className="plot-canvas"
      />
    </div>
  );
}
