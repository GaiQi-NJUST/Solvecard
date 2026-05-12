import { useState, useEffect } from 'react';
import { PROVIDERS } from '../services/api';
import { CHINESE_FONTS, FONT_SIZES } from '../types/fonts';

// ========== 设置数据类型 ==========

export interface AppSettings {
  // API
  apiKey: string;
  providerId: string;
  model: string;

  // System
  customPrompt: string;

  // Appearance
  fontId: string;
  fontSize: number;

  // Feature Toggles
  enablePlotViewer: boolean;
  enableSvgInterpreter: boolean;
  enableAssistant: boolean;
  enableHighlightMode: boolean;
}

interface SettingsPanelProps {
  open: boolean;
  onClose: () => void;
  settings: AppSettings;
  onUpdate: (key: keyof AppSettings, value: unknown) => void;
}

// ========== 开关组件 ==========

function ToggleSwitch({
  checked,
  onChange,
  label,
  desc,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  desc?: string;
}) {
  return (
    <label className="setting-item">
      <div className="setting-item-info">
        <span className="setting-item-label">{label}</span>
        {desc && <span className="setting-item-desc">{desc}</span>}
      </div>
      <div
        className={`toggle-switch ${checked ? 'toggle-on' : ''}`}
        onClick={(e) => { e.preventDefault(); onChange(!checked); }}
        role="switch"
        aria-checked={checked}
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onChange(!checked); } }}
      >
        <div className="toggle-thumb" />
      </div>
    </label>
  );
}

// ========== 主面板 ==========

export default function SettingsPanel({ open, onClose, settings, onUpdate }: SettingsPanelProps) {
  const [tab, setTab] = useState<'api' | 'appearance' | 'tools'>('api');

  // Esc 关闭
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open, onClose]);

  if (!open) return null;

  const currentProvider = PROVIDERS.find((p) => p.id === settings.providerId);
  const currentFont = CHINESE_FONTS.find((f) => f.id === settings.fontId);

  return (
    <div className="settings-overlay" onClick={onClose}>
      <div className="settings-modal" onClick={(e) => e.stopPropagation()}>
        {/* 头部 */}
        <div className="settings-header">
          <div className="settings-brand">
            <div className="settings-icon"><div className="settings-icon-dot" /></div>
            <span className="settings-title">设置</span>
            <span className="settings-subtitle">SolveCraft</span>
          </div>
          <button className="settings-close" onClick={onClose}>✕</button>
        </div>

        {/* 标签页 */}
        <div className="settings-tabs">
          <button
            className={`settings-tab ${tab === 'api' ? 'active' : ''}`}
            onClick={() => setTab('api')}
          >
            API
          </button>
          <button
            className={`settings-tab ${tab === 'appearance' ? 'active' : ''}`}
            onClick={() => setTab('appearance')}
          >
            外观
          </button>
          <button
            className={`settings-tab ${tab === 'tools' ? 'active' : ''}`}
            onClick={() => setTab('tools')}
          >
            工具
          </button>
        </div>

        {/* 内容 */}
        <div className="settings-body">
          {/* === API 标签 === */}
          {tab === 'api' && (
            <div className="settings-group">
              <div className="settings-group-title">AI 模型配置</div>

              <div className="setting-item">
                <div className="setting-item-info">
                  <span className="setting-item-label">API Key</span>
                  <span className="setting-item-desc">你的 API 密钥，仅储存在本地</span>
                </div>
                <input
                  className="setting-input setting-input-key"
                  type="password"
                  value={settings.apiKey}
                  onChange={(e) => { onUpdate('apiKey', e.target.value); localStorage.setItem(`ai-key-${settings.providerId}`, e.target.value); }}
                  placeholder="sk-..."
                />
              </div>

              <div className="setting-item setting-item-col">
                <div className="setting-item-info">
                  <span className="setting-item-label">提供商</span>
                </div>
                <div className="setting-provider-select">
                  <select
                    className="setting-select"
                    value={settings.providerId}
                    onChange={(e) => {
                      onUpdate('providerId', e.target.value);
                      localStorage.setItem('ai-solver-provider', e.target.value);
                      const p = PROVIDERS.find((pr) => pr.id === e.target.value);
                      if (p) {
                        onUpdate('model', p.models[0]?.value || '');
                        localStorage.setItem('ai-solver-model', p.models[0]?.value || '');
                      }
                    }}
                  >
                    {PROVIDERS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.icon} {p.name}
                      </option>
                    ))}
                  </select>
                  <span className="setting-provider-badge">
                    {currentProvider?.icon} {currentProvider?.name}
                  </span>
                </div>
              </div>

              <div className="setting-item setting-item-col">
                <div className="setting-item-info">
                  <span className="setting-item-label">模型</span>
                </div>
                <select
                  className="setting-select"
                  value={settings.model}
                  onChange={(e) => { onUpdate('model', e.target.value); localStorage.setItem('ai-solver-model', e.target.value); }}
                >
                  {PROVIDERS.find((p) => p.id === settings.providerId)?.models.map((m) => (
                    <option key={m.value} value={m.value}>{m.label}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* === 外观标签 === */}
          {tab === 'appearance' && (
            <div className="settings-group">
              <div className="settings-group-title">编辑器外观</div>

              <div className="setting-item setting-item-col">
                <div className="setting-item-info">
                  <span className="setting-item-label">字体</span>
                  <span className="setting-item-desc">
                    当前：{currentFont?.name || '系统默认'} · {settings.fontSize}px
                  </span>
                </div>
                <div className="setting-font-grid">
                  {CHINESE_FONTS.map((f) => (
                    <button
                      key={f.id}
                      className={`setting-font-btn ${settings.fontId === f.id ? 'active' : ''}`}
                      onClick={() => { onUpdate('fontId', f.id); localStorage.setItem('ai-solver-font', f.id); }}
                      style={{ fontFamily: f.fontFamily }}
                    >
                      <span className="setting-font-name">{f.name}</span>
                      <span className="setting-font-preview">Aa 你好</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="setting-item setting-item-col">
                <div className="setting-item-info">
                  <span className="setting-item-label">字号</span>
                </div>
                <div className="setting-size-row">
                  <input
                    type="range"
                    className="setting-slider"
                    min={12}
                    max={24}
                    step={1}
                    value={settings.fontSize}
                    onChange={(e) => { onUpdate('fontSize', Number(e.target.value)); localStorage.setItem('ai-solver-font-size', e.target.value); }}
                  />
                  <div className="setting-size-presets">
                    {FONT_SIZES.map((s) => (
                      <button
                        key={s.value}
                        className={`setting-size-btn ${settings.fontSize === s.value ? 'active' : ''}`}
                        onClick={() => { onUpdate('fontSize', s.value); localStorage.setItem('ai-solver-font-size', String(s.value)); }}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* === 工具标签 === */}
          {tab === 'tools' && (
            <>
              <div className="settings-group">
                <div className="settings-group-title">功能开关</div>

                <ToggleSwitch
                  checked={settings.enableAssistant}
                  onChange={(v) => { onUpdate('enableAssistant', v); localStorage.setItem('ai-solver-enable-assistant', String(v)); }}
                  label="AI 小助手"
                  desc="右下角浮动面板，支持划线提问"
                />

                <ToggleSwitch
                  checked={settings.enableHighlightMode}
                  onChange={(v) => { onUpdate('enableHighlightMode', v); localStorage.setItem('ai-solver-enable-highlight', String(v)); }}
                  label="标注模式"
                  desc="答题报告中选中文本添加高亮样式"
                />

                <ToggleSwitch
                  checked={settings.enablePlotViewer}
                  onChange={(v) => { onUpdate('enablePlotViewer', v); localStorage.setItem('ai-solver-enable-plot', String(v)); }}
                  label="自动绘图"
                  desc="渲染函数曲线、柱状图等数据图表"
                />

                <ToggleSwitch
                  checked={settings.enableSvgInterpreter}
                  onChange={(v) => { onUpdate('enableSvgInterpreter', v); localStorage.setItem('ai-solver-enable-svg', String(v)); }}
                  label="SVG 解析器"
                  desc="动态展示和交互式浏览 SVG 图形"
                />
              </div>

              <div className="settings-group">
                <div className="settings-group-title">高级</div>

                <div className="setting-item setting-item-col">
                  <div className="setting-item-info">
                    <span className="setting-item-label">自定义 AI 提示词</span>
                    <span className="setting-item-desc">覆盖默认系统提示词，留空使用默认</span>
                  </div>
                  <textarea
                    className="setting-textarea"
                    value={settings.customPrompt}
                    onChange={(e) => { onUpdate('customPrompt', e.target.value); localStorage.setItem('ai-solver-custom-prompt', e.target.value); }}
                    placeholder="留空使用默认提示词（AI 解题助手，返回 JSON 格式结构化解题报告）"
                    rows={5}
                  />
                </div>
              </div>
            </>
          )}
        </div>

        {/* 底部 */}
        <div className="settings-footer">
          <span className="settings-footer-hint">设置自动保存到浏览器本地</span>
          <button className="settings-btn-done" onClick={onClose}>
            完成
          </button>
        </div>
      </div>
    </div>
  );
}
