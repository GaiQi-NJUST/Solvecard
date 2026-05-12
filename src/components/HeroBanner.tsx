export default function HeroBanner() {
  return (
    <div className="hero-banner">
      <div className="hero-glow" />
      <div className="hero-label">Premium AI Homework Workspace</div>
      <h1 className="hero-title">
        把题目变成一张{' '}
        <span className="hero-gradient-text">闪亮答案卡</span>
      </h1>
      <p className="hero-desc">
        输入题目，AI 自动生成结构化解题报告 —— 包含思路、步骤、推导、易错点与总结，支持数学公式与代码高亮。
      </p>
    </div>
  );
}
