import { useState, useEffect, useRef, useCallback } from 'react';

import HeroBanner from './components/HeroBanner';
import MoreMenu from './components/MoreMenu';
import AnswerView from './components/AnswerView';
import { useChat } from './hooks/useChat';
import { PROVIDERS } from './services/api';
import { parseAnswerJSON, answerToMarkdown, type AnswerData } from './types/answer';
import MarkdownRenderer from './components/MarkdownRenderer';
import AssistantPanel from './components/AssistantPanel';
import PlotViewer, { type PlotConfig } from './components/PlotViewer';
import SvgInterpreter from './components/SvgInterpreter';
import LoginPage, { getUserPrefix, migrateToUser, logoutUser, exportUserData } from './components/LoginPage';
import HistoryPanel, { addHistoryEntry, loadHistory, type HistoryEntry } from './components/HistoryPanel';
import LoadingOverlay from './components/LoadingOverlay';
import type { ManualHighlight, HighlightStyleId } from './types/highlight';
import { CHINESE_FONTS, FONT_SIZES, type FontOption } from './types/fonts';
import SettingsPanel, { type AppSettings } from './components/SettingsPanel';
import { injectHighlightsIntoMarkdown } from './utils/highlightInject';
import { answerToMarkdownWithHighlights } from './utils/highlightExport';

function ChatApp({ user }: { user: string }) {
  const { messages, loading, streamingId, sendMessage, stopGeneration, clearMessages } = useChat();

  const [inputText, setInputText] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [providerId, setProviderId] = useState('deepseek');
  const [model, setModel] = useState('deepseek-chat');
  const [customPrompt, setCustomPrompt] = useState('');
  const [fontId, setFontId] = useState('system');
  const [fontSize, setFontSize] = useState(16);
  const [showSettings, setShowSettings] = useState(false);
  const [enableAssistant, setEnableAssistant] = useState(() => localStorage.getItem('ai-solver-enable-assistant') !== 'false');
  const [enablePlotViewer, setEnablePlotViewer] = useState(() => localStorage.getItem('ai-solver-enable-plot') !== 'false');
  const [enableSvgInterpreter, setEnableSvgInterpreter] = useState(() => localStorage.getItem('ai-solver-enable-svg') !== 'false');
  const [enableHighlightModeToggle, setEnableHighlightModeToggle] = useState(() => localStorage.getItem('ai-solver-enable-highlight') !== 'false');
  const [showPlotTool, setShowPlotTool] = useState(false);
  const [showSvgTool, setShowSvgTool] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [tokenCount, setTokenCount] = useState(0);

  const [answerData, setAnswerData] = useState<AnswerData | null>(null);
  const [answerStatus, setAnswerStatus] = useState<'idle' | 'generating' | 'done' | 'failed'>('idle');
  const [rawContent, setRawContent] = useState('');
  const [parsingFailed, setParsingFailed] = useState(false);

  // 标注系统状态
  const [highlightMode, setHighlightMode] = useState(false);
  const [highlights, setHighlights] = useState<ManualHighlight[]>([]);
  const answerIdRef = useRef<string>(crypto.randomUUID());

  // 每次新生成答案时重置 answerId 和标注
  useEffect(() => {
    if (answerData) return;
    answerIdRef.current = crypto.randomUUID();
    setHighlights([]);
  }, [answerData]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load config
  const loadConfig = useCallback(() => {
    const pid = localStorage.getItem('ai-solver-provider') || 'deepseek';
    const mdl = localStorage.getItem('ai-solver-model') || 'deepseek-chat';
    const key = localStorage.getItem(`ai-key-${pid}`) || '';
    setProviderId(pid);
    setModel(mdl);
    setApiKey(key);
    setCustomPrompt(localStorage.getItem('ai-solver-custom-prompt') || '');
    setFontId(localStorage.getItem('ai-solver-font') || 'system');
    setFontSize(Number(localStorage.getItem('ai-solver-font-size')) || 16);
  }, []);

  useEffect(() => { loadConfig(); }, [loadConfig]);

  // 自动保存历史记录
  useEffect(() => {
    if (!answerData || answerStatus !== 'done') return;
    // 查找最后一个 user 消息作为问题
    const lastUserMsg = [...messages].reverse().find((m) => m.role === 'user');
    if (!lastUserMsg || !rawContent) return;
    addHistoryEntry(user, lastUserMsg.content, rawContent, answerData);
  }, [answerData, answerStatus]);

  // 应用字体/字号到根元素
  const currentFont = CHINESE_FONTS.find((f) => f.id === fontId) || CHINESE_FONTS[0];
  useEffect(() => {
    document.documentElement.style.setProperty('--app-font-family', currentFont.fontFamily);
    document.documentElement.style.setProperty('--app-font-size', `${fontSize}px`);
    localStorage.setItem('ai-solver-font', fontId);
    localStorage.setItem('ai-solver-font-size', String(fontSize));
  }, [fontId, fontSize, currentFont.fontFamily]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, answerData]);

  // Watch for new assistant messages and parse JSON
  useEffect(() => {
    const lastMsg = messages[messages.length - 1];
    if (lastMsg && lastMsg.role === 'assistant' && !lastMsg.streaming && !lastMsg.error) {
      const content = lastMsg.content;
      setRawContent(content);
      setParsingFailed(false);

      if (content) {
        const parsed = parseAnswerJSON(content);
        if (parsed) {
          setAnswerData(parsed);
          setAnswerStatus('done');
        } else {
          setParsingFailed(true);
          setAnswerData(null);
          setAnswerStatus('done');
        }
      }
    } else if (lastMsg && lastMsg.streaming) {
      setAnswerStatus('generating');
      setTokenCount((prev) => prev + 1);
      // Try incremental parsing
      const parsed = parseAnswerJSON(lastMsg.content);
      if (parsed) {
        setAnswerData(parsed);
        setParsingFailed(false);
      }
    } else if (lastMsg && lastMsg.error) {
      setAnswerStatus('failed');
    }
  }, [messages]);

  const handleSend = () => {
    const text = inputText.trim();
    if (!text || !apiKey || loading) return;
    setAnswerData(null);
    setAnswerStatus('generating');
    setParsingFailed(false);
    setRawContent('');
    sendMessage(text, providerId, model, apiKey, customPrompt);
    setInputText('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleNewChat = () => {
    clearMessages();
    setAnswerData(null);
    setAnswerStatus('idle');
    setParsingFailed(false);
    setRawContent('');
  };

  // 标注系统回调
  const handleAddHighlight = (h: Omit<ManualHighlight, 'id' | 'createdAt'>) => {
    const newHighlight: ManualHighlight = {
      ...h,
      id: crypto.randomUUID(),
      createdAt: Date.now(),
    };
    setHighlights((prev) => [...prev, newHighlight]);
  };

  const handleRemoveHighlight = (id: string) => {
    setHighlights((prev) => prev.filter((h) => h.id !== id));
  };

  const handleExportHTML = () => {
    if (!answerData) return;

    const sections = answerViewHTML(answerData);
    const html = buildExportHTML(sections);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SolveCraft-${answerData.title.slice(0, 20).replace(/[^\w\u4e00-\u9fff]/g, '')}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyHTML = async () => {
    if (!answerData) return;
    const sections = answerViewHTML(answerData);
    const html = buildExportHTML(sections);
    await navigator.clipboard.writeText(html);
  };

  const handleExportMarkdown = () => {
    if (!answerData) return;
    // 按 sectionId 分组构建 highlights map
    const highlightsMap: Record<string, ManualHighlight[]> = {};
    for (const h of highlights) {
      const arr = highlightsMap[h.sectionId] || [];
      arr.push(h);
      highlightsMap[h.sectionId] = arr;
    }
    const md = answerToMarkdownWithHighlights(answerData, highlightsMap);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SolveCraft-${answerData.title.slice(0, 20).replace(/[^\w\u4e00-\u9fff]/g, '')}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const moreMenuItems = [
    { id: 'new', label: '新建对话', icon: '', action: handleNewChat },
    ...(enableHighlightModeToggle ? [{
      id: 'highlight', label: highlightMode ? '退出标注' : '标注模式', icon: '', action: () => setHighlightMode((v) => !v), disabled: !answerData,
    }] : []),
    ...(enablePlotViewer ? [{ id: 'plot', label: '绘图工具', icon: '', action: () => setShowPlotTool(true) }] : []),
    ...(enableSvgInterpreter ? [{ id: 'svg', label: 'SVG 解析器', icon: '', action: () => setShowSvgTool(true) }] : []),
    { id: 'history', label: '历史记录', icon: '', action: () => setShowHistory(true) },
    { id: 'settings', label: '设置', icon: '', action: () => setShowSettings(true) },
    { id: 'clear', label: '清空结果', icon: '', action: () => { setAnswerData(null); setAnswerStatus('idle'); clearMessages(); } },
    { id: 'export-data', label: '导出备份', icon: '', action: () => exportUserData(user) },
    { id: 'logout', label: '退出登录', icon: '', action: () => { logoutUser(); window.location.reload(); } },
  ];

  const statusLabel = answerStatus === 'idle' ? 'Ready' : answerStatus === 'generating' ? 'Generating' : answerStatus === 'done' ? (parsingFailed ? 'Done' : 'Done') : 'Failed';

  const hasKey = !!apiKey;

  const currentProvider = PROVIDERS.find((p) => p.id === providerId);

  // 设置面板状态
  const settings: AppSettings = {
    apiKey, providerId, model,
    customPrompt,
    fontId, fontSize,
    enableAssistant, enablePlotViewer, enableSvgInterpreter,
    enableHighlightMode: enableHighlightModeToggle,
  };

  const handleSettingsUpdate = (key: keyof AppSettings, value: unknown) => {
    switch (key) {
      case 'apiKey': setApiKey(value as string); break;
      case 'providerId': setProviderId(value as string); break;
      case 'model': setModel(value as string); break;
      case 'customPrompt': setCustomPrompt(value as string); break;
      case 'fontId': setFontId(value as string); break;
      case 'fontSize': setFontSize(value as number); break;
      case 'enableAssistant': setEnableAssistant(value as boolean); break;
      case 'enablePlotViewer': setEnablePlotViewer(value as boolean); break;
      case 'enableSvgInterpreter': setEnableSvgInterpreter(value as boolean); break;
      case 'enableHighlightMode': setEnableHighlightModeToggle(value as boolean); break;
    }
  };

  return (
    <div className="app-root">
      {/* Background Effects */}
      <div className="bg-glow bg-glow-1" />
      <div className="bg-glow bg-glow-2" />
      <div className="bg-glow bg-glow-3" />
      <div className="bg-grid" />

      <div className="app-layout">
        {/* Top Navigation */}
        <header className="app-header">
          <div className="brand">
            <div className="brand-icon">
              <span>✦</span>
            </div>
            <div className="brand-text">
              <span className="brand-name">SolveCraft</span>
              <span className="brand-sub">AI 解题网页生成器</span>
            </div>
          </div>
          <div className="header-actions">
            <div className="header-toolbar">
              <button
                className="header-tool-btn"
                onClick={handleExportHTML}
                disabled={!answerData}
                data-tip="导出 HTML"
              >📄</button>
              <button
                className="header-tool-btn"
                onClick={handleCopyHTML}
                disabled={!answerData}
                data-tip="复制 HTML"
              >📋</button>
              <button
                className="header-tool-btn"
                onClick={handleExportMarkdown}
                disabled={!answerData}
                data-tip="导出 Markdown"
              >📝</button>
              <button
                className="header-tool-btn"
                onClick={() => setShowHistory(true)}
                data-tip="历史记录"
              >📚</button>
            </div>
            <button
              className="btn-primary"
              onClick={handleSend}
              disabled={!inputText.trim() || !hasKey || loading}
            >
              生成答案
            </button>
            <MoreMenu items={moreMenuItems} />
          </div>
        </header>

        {/* Hero */}
        <HeroBanner />

        {/* Main Content */}
        <main className="main-content">
          {/* Left Panel — Input */}
          <div className="panel panel-input">
            <div className="panel-header">
              <h3 className="panel-title">输入题目</h3>
              <span className="panel-tag">Question</span>
            </div>
            <div className="input-area">
              <textarea
                className="input-textarea-lg"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="请输入题目，例如：解方程 x² &#45; 5x + 6 = 0，并说明每一步。"
                disabled={loading}
              />
            </div>
            <div className="input-actions">
              <button
                className="btn-primary btn-generate"
                onClick={handleSend}
                disabled={!inputText.trim() || !hasKey || loading}
              >
                {loading ? '生成中...' : '生成答案'}
              </button>
              <MoreMenu items={moreMenuItems} />
            </div>


          </div>

          {/* Right Panel — Output */}
          <div className="panel panel-output">
            <div className="panel-header">
              <h3 className="panel-title">输出答案</h3>
              <span className={`panel-tag status-${answerStatus}`}>{statusLabel}</span>
            </div>
            <div className="output-area">
              {answerStatus === 'idle' && (
                <div className="empty-state">
                  <div className="empty-icon" />
                  <h3 className="empty-title">等待生成</h3>
                  <p className="empty-desc">
                    你的答案会以高级卡片形式显示在这里，支持公式、折叠步骤和导出。
                  </p>
                </div>
              )}

              {/* LoadingOverlay 已替换旧的 loading-state（见下方） */}

              {answerData && (
  <AnswerView
    data={answerData}
    answerId={answerIdRef.current}
    highlightMode={highlightMode}
    highlights={highlights}
    onAddHighlight={handleAddHighlight}
    onRemoveHighlight={handleRemoveHighlight}
  />
)}

              {parsingFailed && rawContent && !answerData && (
                <div className="panel-output-inner">
                  <MarkdownRenderer content={rawContent} />
                </div>
              )}

              {/* 旧 loading 状态替换为全屏遮罩 */}
              {answerStatus === 'generating' && !answerData && (
                <LoadingOverlay tokenCount={tokenCount} loading={true} />
              )}
            </div>
          </div>
        </main>
      </div>
      <HistoryPanel
        username={user}
        open={showHistory}
        onClose={() => setShowHistory(false)}
        onRestore={(entry) => {
          // 恢复历史记录：把问题和答案填入界面
          setInputText(entry.question);
          if (typeof entry.answerData === 'object' && entry.answerData && 'title' in entry.answerData) {
            const restored = entry.answerData as AnswerData;
            if (restored.title && restored.problem) {
              setAnswerData(restored);
              setAnswerStatus('done');
              setParsingFailed(false);
              setRawContent(entry.answer);
              setHighlights([]);
              answerIdRef.current = crypto.randomUUID();
              // 清空已有消息
              clearMessages();
            }
          }
        }}
      />
      {enableAssistant && <AssistantPanel />}

      {/* 绘图工具弹窗 */}
      {showPlotTool && (
        <div className="tool-modal-overlay" onClick={() => setShowPlotTool(false)}>
          <div className="tool-modal" onClick={(e) => e.stopPropagation()}>
            <div className="tool-modal-header">
              <span>📈 绘图工具</span>
              <button className="tool-modal-close" onClick={() => setShowPlotTool(false)}>✕</button>
            </div>
            <div className="tool-modal-body">
              <PlotViewer
                config={{
                  title: '示例函数曲线',
                  xLabel: 'x',
                  yLabel: 'y',
                  type: 'line',
                  series: [
                    {
                      label: 'y = sin(x)',
                      data: Array.from({ length: 50 }, (_, i) => {
                        const x = (i / 49) * Math.PI * 4;
                        return { x, y: Math.sin(x) };
                      }),
                    },
                    {
                      label: 'y = cos(x)',
                      data: Array.from({ length: 50 }, (_, i) => {
                        const x = (i / 49) * Math.PI * 4;
                        return { x, y: Math.cos(x) };
                      }),
                      dashed: true,
                    },
                  ],
                }}
                height={300}
              />
              <p className="tool-modal-hint">数据由 AI 返回时自动渲染为图表</p>
            </div>
          </div>
        </div>
      )}

      {/* SVG 解析器弹窗 */}
      {showSvgTool && (
        <div className="tool-modal-overlay" onClick={() => setShowSvgTool(false)}>
          <div className="tool-modal tool-modal-wide" onClick={(e) => e.stopPropagation()}>
            <div className="tool-modal-header">
              <span>🎨 SVG 解析器</span>
              <button className="tool-modal-close" onClick={() => setShowSvgTool(false)}>✕</button>
            </div>
            <div className="tool-modal-body">
              <SvgInterpreter />
            </div>
          </div>
        </div>
      )}

      <SettingsPanel
        open={showSettings}
        onClose={() => setShowSettings(false)}
        settings={settings}
        onUpdate={handleSettingsUpdate}
      />
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState<string | null>(null);

  if (!user) {
    return (
      <LoginPage
        onLogin={(name) => {
          migrateToUser(name);
          setUser(name);
        }}
      />
    );
  }

  return <ChatApp user={user} />;
}

// ============ Export HTML Helpers ============

function answerViewHTML(data: AnswerData, highlights: ManualHighlight[] = []): string {
  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  let stepsHTML = '';
  data.steps.forEach((s, i) => {
    stepsHTML += `
      <div class="sc-step">
        <div class="sc-step-h" onclick="this.parentElement.classList.toggle('open')">
          <span class="sc-step-num">${i + 1}</span>
          <span>${esc(s.title)}</span>
          <span class="sc-arrow">▾</span>
        </div>
        <div class="sc-step-body"><div class="sc-step-c">${esc(s.content)}</div></div>
      </div>`;
  });

  let mistakesHTML = '';
  data.mistakes.forEach((m) => { mistakesHTML += `<li>${esc(m)}</li>`; });

  return `
    <div class="sc-cover">
      <div class="sc-cover-badge">✦ AI 解题报告</div>
      <h2 class="sc-cover-title">${esc(data.title)}</h2>
      <p class="sc-cover-desc">系统已整理为结构化解题网页。</p>
    </div>
    <div class="sc-card"><h3>📋 题目</h3><div>${esc(data.problem)}</div></div>
    ${data.idea ? `<div class="sc-card"><h3>💡 思路</h3><div>${esc(data.idea)}</div></div>` : ''}
    ${data.steps.length ? `<div class="sc-card"><h3>👣 步骤</h3>${stepsHTML}</div>` : ''}
    ${data.derivation ? `<div class="sc-card"><h3>📐 推导</h3><div>${esc(data.derivation)}</div></div>` : ''}
    ${data.mistakes.length ? `<div class="sc-card"><h3>⚠️ 易错点</h3><ul>${mistakesHTML}</ul></div>` : ''}
    ${data.summary ? `<div class="sc-card"><h3>✨ 总结</h3><div>${esc(data.summary)}</div></div>` : ''}
    ${data.finalAnswer ? `<div class="sc-final"><div class="sc-final-badge">最终答案</div><div>${esc(data.finalAnswer)}</div></div>` : ''}`;
}

function buildExportHTML(sections: string): string {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>SolveCraft - 解题报告</title>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css">
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:-apple-system,BlinkMacSystemFont,'SF Pro Display','SF Pro Text','PingFang SC','Helvetica Neue',sans-serif;background:linear-gradient(135deg,#0f0c29,#302b63,#24243e);color:#e2e8f0;line-height:1.6;min-height:100vh;padding:40px 20px}
.container{max-width:820px;margin:0 auto}
.sc-cover{background:linear-gradient(135deg,#007aff,#5856d6,#bf5af2);border-radius:28px;padding:40px;color:#fff;position:relative;overflow:hidden;margin-bottom:24px;box-shadow:0 20px 40px rgba(0,122,255,0.25);animation:coverIn .8s ease}
@keyframes coverIn{from{opacity:0;transform:translateY(-20px) scale(.97)}to{opacity:1;transform:translateY(0) scale(1)}}
.sc-cover::before{content:'';position:absolute;top:-60px;right:-60px;width:200px;height:200px;background:rgba(255,255,255,0.1);border-radius:50%;filter:blur(30px)}
.sc-cover::after{content:'';position:absolute;bottom:-40px;left:-40px;width:160px;height:160px;background:rgba(255,255,255,0.06);border-radius:50%;filter:blur(20px)}
.sc-cover-badge{display:inline-block;padding:4px 14px;background:rgba(255,255,255,0.2);border-radius:20px;font-size:.8rem;margin-bottom:12px;backdrop-filter:blur(4px)}
.sc-cover-title{font-size:1.6rem;font-weight:700;letter-spacing:-.02em;margin-bottom:8px}
.sc-cover-desc{font-size:.9rem;opacity:.8}
.sc-card{background:rgba(255,255,255,0.07);backdrop-filter:blur(20px);border-radius:28px;padding:24px;margin-bottom:16px;border:.5px solid rgba(255,255,255,0.1);box-shadow:0 8px 32px rgba(0,0,0,.2);transition:transform .3s,box-shadow .3s}
.sc-card:hover{transform:translateY(-2px);box-shadow:0 12px 40px rgba(0,0,0,.3)}
.sc-card h3{font-size:1rem;font-weight:600;margin-bottom:12px;display:flex;align-items:center;gap:8px}
.sc-card-badge{font-size:.65rem;background:rgba(255,255,255,0.12);padding:2px 10px;border-radius:20px;font-weight:400}
.sc-card-warn{border-left:3px solid #ff2d55}
.sc-card-flashcard{border-left:3px solid #30d158}
.sc-flip-card{perspective:1000px;margin-bottom:12px}
.sc-flip-inner{position:relative;width:100%;transition:transform .6s cubic-bezier(.25,.1,.25,1);transform-style:preserve-3d;cursor:pointer;min-height:60px}
.sc-flip-inner.flipped{transform:rotateY(180deg)}
.sc-flip-front,.sc-flip-back{position:absolute;top:0;left:0;width:100%;backface-visibility:hidden;border-radius:16px}
.sc-flip-front{z-index:2}
.sc-flip-back{transform:rotateY(180deg);background:rgba(88,86,214,0.15);border:.5px solid rgba(255,255,255,0.08);border-radius:16px;padding:20px;display:flex;align-items:center;justify-content:center;min-height:100px}
.sc-flip-back-content{text-align:center}
.sc-flip-back-badge{display:inline-block;padding:3px 12px;background:rgba(88,86,214,0.3);border-radius:20px;font-size:.75rem;margin-bottom:10px;color:#bf5af2}
.sc-flip-back-text{font-size:.85rem;color:rgba(255,255,255,0.6);margin-bottom:12px;line-height:1.5}
.sc-btn-flip{padding:8px 20px;border:1px solid rgba(255,255,255,0.2);border-radius:12px;background:rgba(255,255,255,0.08);color:#e2e8f0;font-size:.8rem;cursor:pointer;transition:background .2s}
.sc-btn-flip:hover{background:rgba(255,255,255,0.15)}
.sc-flip-hint{text-align:center;font-size:.7rem;color:rgba(255,255,255,0.3);padding:6px 0 2px;letter-spacing:.3px}
.sc-step{border:.5px solid rgba(255,255,255,0.08);border-radius:16px;overflow:hidden;background:rgba(255,255,255,0.04)}
.sc-step-h{display:flex;align-items:center;gap:10px;padding:14px 16px;cursor:pointer;background:rgba(255,255,255,0.03);transition:background .2s}
.sc-step-h:hover{background:rgba(255,255,255,0.08);transform:scale(1.02)}
.sc-step-num{display:flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:8px;background:linear-gradient(135deg,#30d158,#007aff);color:#fff;font-size:.8rem;font-weight:600;flex-shrink:0}
.sc-arrow{margin-left:auto;transition:transform .3s;color:rgba(255,255,255,0.3)}
.sc-step.open .sc-arrow{transform:rotate(180deg)}
.sc-step-body{max-height:0;overflow:hidden;transition:max-height .4s ease}
.sc-step.open .sc-step-body{max-height:3000px}
.sc-step-c{padding:12px 16px;font-size:.85rem;color:rgba(255,255,255,0.85)}
.sc-final{background:linear-gradient(135deg,#30d158,#007aff);border-radius:28px;padding:28px;color:#fff;margin-top:16px;box-shadow:0 8px 24px rgba(48,209,88,.15);cursor:pointer;transition:transform .3s,box-shadow .3s}
.sc-final:hover{transform:translateY(-2px);box-shadow:0 12px 32px rgba(48,209,88,.25)}
.sc-final-badge{display:inline-block;padding:4px 14px;background:rgba(255,255,255,.2);border-radius:20px;font-size:.8rem;margin-bottom:12px}
.sc-final-content{line-height:1.7}
.sc-final a{color:rgba(255,255,255,.85)}
.sc-final-decrypt .sc-final-content{transition:filter .6s,transform .6s}
.sc-final-decrypt.decrypted .sc-final-content{filter:blur(0)!important;animation:decryptReveal .8s ease}
@keyframes decryptReveal{0%{filter:blur(8px);transform:scale(.95)}50%{filter:blur(2px);transform:scale(1.02)}100%{filter:blur(0);transform:scale(1)}}
.sc-final-decrypt.decrypted .sc-final-badge::before{content:'🔓 '}
.sc-final-decrypt.decrypted .sc-final-badge{background:rgba(255,255,255,.3)}
.hl-manual-bold{font-weight:800}
.hl-manual-red{color:#ff2d55;font-weight:600}
.hl-manual-blue{color:#64d2ff;font-weight:500}
.hl-manual-italic{font-style:italic}
.hl-manual-large{font-size:1.15em;font-weight:600;color:#bf5af2}
.hl-manual-serif{font-family:Georgia,'Times New Roman',serif;font-weight:600}
.hl-manual-mono{font-family:'SF Mono','JetBrains Mono',monospace}
.hl-manual-anim{display:inline-block;animation:hlPulse 2s ease-in-out infinite;font-weight:700;color:#64d2ff}
@keyframes hlPulse{0%,100%{box-shadow:0 0 0 0 rgba(100,210,255,.2)}50%{box-shadow:0 0 0 6px rgba(100,210,255,.05)}}
.hl-manual-underline{text-decoration:underline;text-underline-offset:3px;text-decoration-color:#007aff;text-decoration-thickness:2px}
.katex-display{margin:10px 0!important;overflow-x:auto}
code{background:rgba(255,255,255,0.08);border-radius:5px;padding:2px 6px;font-size:.9em}
pre{background:#1e293b;color:#e2e8f0;border-radius:12px;padding:16px;overflow-x:auto;margin:12px 0;border:.5px solid rgba(255,255,255,0.06)}
ul{padding-left:20px}
li{margin-bottom:4px}
@media(max-width:640px){.sc-cover{padding:28px 20px}.sc-cover-title{font-size:1.3rem}.sc-flip-back{min-height:80px}}
</style>
</head>
<body>
<div class="container">${sections}</div>
<script src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js"></script>
<script>
document.querySelectorAll('.sc-step-c, .sc-card div:not(.sc-flip-back-content):not(.sc-flip-back-text):not(.sc-flip-hint):not(.sc-card-badge):not(.sc-final-content), .sc-final-content').forEach(function(el){
  var t=el.innerHTML;
  t=t.replace(/\$\$([\s\S]*?)\$\$/g,function(m,c){try{return katex.renderToString(c,{displayMode:true,throwOnError:false})}catch(e){return m}});
  t=t.replace(/\$([^$]+?)\$/g,function(m,c){try{return katex.renderToString(c,{displayMode:false,throwOnError:false})}catch(e){return m}});
  el.innerHTML=t;
});
function decryptFinal(el){if(el.classList.contains('decrypted'))return;el.classList.add('decrypted');}
setTimeout(function(){document.querySelectorAll('.sc-final-decrypt:not(.decrypted)').forEach(function(el){el.classList.add('decrypted');el.style.transition='opacity .6s';});},3000);
</script>
</body>
</html>`;
}
