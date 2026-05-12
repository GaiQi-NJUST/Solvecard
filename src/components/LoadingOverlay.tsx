import { useState, useEffect, useRef } from 'react';

// ========== 加载阶段定义 ==========

const STAGES = [
  { key: 'analyzing',  label: '分析题目', icon: '📋', start: 0,    end: 25 },
  { key: 'deriving',   label: '推导公式', icon: '📐', start: 25,   end: 55 },
  { key: 'organizing', label: '组织答案', icon: '✨', start: 55,   end: 85 },
  { key: 'rendering',  label: '渲染完成', icon: '✅', start: 85,   end: 100 },
];

// ========== 粒子 ==========

interface Particle {
  id: number;
  x: number;
  y: number;
  size: number;
  speedX: number;
  speedY: number;
  opacity: number;
  color: string;
}

function generateParticles(count: number): Particle[] {
  const colors = ['rgba(0,122,255,', 'rgba(88,86,214,', 'rgba(191,90,242,'];
  return Array.from({ length: count }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    y: Math.random() * 100,
    size: Math.random() * 3 + 1,
    speedX: (Math.random() - 0.5) * 0.3,
    speedY: (Math.random() - 0.5) * 0.3,
    opacity: Math.random() * 0.4 + 0.1,
    color: colors[Math.floor(Math.random() * colors.length)],
  }));
}

// ========== 组件 ==========

interface LoadingOverlayProps {
  /** 当前已收到的 token 数（用于估算进度） */
  tokenCount: number;
  /** 是否还在接收 token */
  loading: boolean;
}

export default function LoadingOverlay({ tokenCount, loading }: LoadingOverlayProps) {
  const [progress, setProgress] = useState(0);
  const [currentStageIdx, setCurrentStageIdx] = useState(0);
  const [particles, setParticles] = useState<Particle[]>([]);
  const rafRef = useRef<number>(0);

  // 初始化粒子
  useEffect(() => {
    setParticles(generateParticles(30));
  }, []);

  // 根据 token 数量 + 模拟推进进度
  useEffect(() => {
    if (!loading) {
      setProgress(100);
      return;
    }

    // 实际进度：token 越多越接近 85%（之后靠模拟）
    const realProgress = Math.min(85, tokenCount * 0.5);
    
    // 模拟进度：时间推进
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 99) return 99;
        // 越往后越慢
        const increment = prev < 30 ? 0.8 : prev < 60 ? 0.5 : prev < 85 ? 0.3 : 0.1;
        return Math.min(prev + increment, 99);
      });
    }, 200);

    return () => clearInterval(interval);
  }, [loading, tokenCount]);

  // 根据进度更新阶段
  useEffect(() => {
    const idx = STAGES.findLastIndex((s) => progress >= s.start);
    setCurrentStageIdx(Math.max(0, idx));
  }, [progress]);

  // 粒子动画
  useEffect(() => {
    if (!loading || particles.length === 0) return;

    const animate = () => {
      setParticles((prev) =>
        prev.map((p) => ({
          ...p,
          x: (p.x + p.speedX + 100) % 100,
          y: (p.y + p.speedY + 100) % 100,
        })),
      );
      rafRef.current = requestAnimationFrame(animate);
    };
    rafRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafRef.current);
  }, [loading, particles.length]);

  if (!loading) return null;

  const currentStage = STAGES[currentStageIdx];
  const nextStage = STAGES[currentStageIdx + 1];

  return (
    <div className="loading-overlay">
      {/* 粒子层 */}
      <div className="loading-particles">
        {particles.map((p) => (
          <div
            key={p.id}
            className="loading-particle"
            style={{
              left: `${p.x}%`,
              top: `${p.y}%`,
              width: p.size,
              height: p.size,
              opacity: p.opacity,
              background: `${p.color}0.6)`,
              boxShadow: `0 0 ${p.size * 4}px ${p.color}0.3)`,
            }}
          />
        ))}
      </div>

      {/* 主卡片 */}
      <div className="loading-card">
        {/* 发光图标 */}
        <div className="loading-icon-wrap">
          <div className="loading-icon-glow" />
          <span className="loading-icon">{currentStage.icon}</span>
        </div>

        {/* 阶段文字 */}
        <div className="loading-stage-text">
          {STAGES.map((stage, i) => (
            <span
              key={stage.key}
              className={`loading-stage-word ${i === currentStageIdx ? 'active' : ''} ${i < currentStageIdx ? 'done' : ''}`}
            >
              {i < currentStageIdx ? '✅' : stage.label}
              {i < STAGES.length - 1 && (
                <span className="loading-stage-sep">·</span>
              )}
            </span>
          ))}
        </div>

        {/* 进度条 */}
        <div className="loading-bar-track">
          <div
            className="loading-bar-fill"
            style={{ width: `${progress}%` }}
          >
            <div className="loading-bar-shine" />
          </div>
        </div>

        {/* 百分比 */}
        <div className="loading-pct">{Math.round(progress)}%</div>

        {/* 提示 */}
        <div className="loading-hint">AI 正在全力运算中</div>
      </div>
    </div>
  );
}
