import { useState, useRef, useEffect, useCallback } from 'react';
import { streamChat, PROVIDERS, type Message } from '../services/api';
import MarkdownRenderer from './MarkdownRenderer';

// ========== 浮动小助手面板 ==========

interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  loading?: boolean;
  error?: string;
}

export default function AssistantPanel() {
  const [open, setOpen] = useState(false);
  const [providerId, setProviderId] = useState('deepseek');
  const [model, setModel] = useState('deepseek-chat');
  const [apiKey, setApiKey] = useState('');
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [contextText, setContextText] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  // 加载配置
  useEffect(() => {
    const pid = localStorage.getItem('ai-solver-assistant-provider') || 'deepseek';
    const mdl = localStorage.getItem('ai-solver-assistant-model') || 'deepseek-chat';
    const key = localStorage.getItem('ai-key-assistant') || '';
    setProviderId(pid);
    setModel(mdl);
    setApiKey(key);
  }, []);

  // 监听选中文本（划线提问）
  useEffect(() => {
    if (!open) return;

    const handleMouseUp = () => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || !sel.toString().trim()) return;

      // 检查选中是否在答案区域内
      let node: Node | null = sel.anchorNode;
      let inAnswer = false;
      while (node) {
        if (node instanceof HTMLElement && (
          node.closest?.('.answer-view') ||
          node.closest?.('.panel-output')
        )) {
          inAnswer = true;
          break;
        }
        node = node.parentNode;
      }

      if (inAnswer) {
        const text = sel.toString().trim().slice(0, 800);
        setContextText(text);
      }
    };

    document.addEventListener('mouseup', handleMouseUp);
    return () => document.removeEventListener('mouseup', handleMouseUp);
  }, [open]);

  // 输入框焦点
  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [open]);

  // 滚动到底部
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // 发送消息
  const handleSend = useCallback(async () => {
    const text = input.trim();
    if (!text || !apiKey || loading) return;

    const userMsg: AssistantMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: contextText ? `[选中内容]\n${contextText}\n\n[提问]\n${text}` : text,
    };

    const assistantMsg: AssistantMessage = {
      id: crypto.randomUUID(),
      role: 'assistant',
      content: '',
      loading: true,
    };

    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    setInput('');
    setContextText('');
    setLoading(true);

    const apiMessages: Message[] = messages
      .filter((m) => !m.loading && !m.error)
      .map((m) => ({ role: m.role, content: m.content }));

    if (contextText) {
      apiMessages.push({ role: 'user', content: userMsg.content });
    } else {
      apiMessages.push({ role: 'user', content: text });
    }

    const controller = new AbortController();
    abortRef.current = controller;

    let fullContent = '';

    try {
      await streamChat(apiMessages, apiKey, providerId, model, {
        onToken: (token) => {
          fullContent += token;
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsg.id
                ? { ...m, content: fullContent }
                : m,
            ),
          );
        },
        onDone: () => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsg.id
                ? { ...m, loading: false }
                : m,
            ),
          );
          setLoading(false);
        },
        onError: (err) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsg.id
                ? { ...m, loading: false, error: err.message }
                : m,
            ),
          );
          setLoading(false);
        },
      }, controller.signal);
    } catch {
      // handled in streamChat
    }
  }, [input, contextText, apiKey, providerId, model, loading, messages]);

  // 快捷键
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
    if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  const currentProvider = PROVIDERS.find((p) => p.id === providerId);

  return (
    <>
      {/* 浮动按钮 */}
      <button
        className={`assistant-fab ${open ? 'active' : ''}`}
        onClick={() => setOpen(!open)}
        title="打开/关闭小助手"
      >
        <span className="assistant-fab-icon">{open ? '✕' : '💬'}</span>
      </button>

      {/* 面板 */}
      {open && (
        <div className="assistant-panel">
          {/* 头部 */}
          <div className="assistant-header">
            <div className="assistant-header-left">
              <span className="assistant-icon">🤖</span>
              <span className="assistant-title">AI 小助手</span>
            </div>
            <div className="assistant-header-right">
              <button
                className="assistant-btn assistant-btn-small"
                onClick={() => setShowSettings(!showSettings)}
                title="API 设置"
              >
                ⚙️
              </button>
              <button
                className="assistant-btn assistant-btn-small"
                onClick={() => setOpen(false)}
                title="关闭"
              >
                ✕
              </button>
            </div>
          </div>

          {/* API 设置 */}
          {showSettings && (
            <div className="assistant-settings">
              <div className="assistant-field">
                <label>API Key（独立密钥）</label>
                <input
                  type="password"
                  value={apiKey}
                  onChange={(e) => {
                    setApiKey(e.target.value);
                    localStorage.setItem('ai-key-assistant', e.target.value);
                  }}
                  placeholder="sk-..."
                />
              </div>
              <div className="assistant-field">
                <label>提供商</label>
                <select
                  value={providerId}
                  onChange={(e) => {
                    setProviderId(e.target.value);
                    localStorage.setItem('ai-solver-assistant-provider', e.target.value);
                    const p = PROVIDERS.find((pr) => pr.id === e.target.value);
                    if (p) {
                      setModel(p.models[0]?.value || 'deepseek-chat');
                    }
                  }}
                >
                  {PROVIDERS.map((p) => (
                    <option key={p.id} value={p.id}>{p.icon} {p.name}</option>
                  ))}
                </select>
              </div>
              <div className="assistant-field">
                <label>模型</label>
                <select
                  value={model}
                  onChange={(e) => {
                    setModel(e.target.value);
                    localStorage.setItem('ai-solver-assistant-model', e.target.value);
                  }}
                >
                  {PROVIDERS.find((p) => p.id === providerId)?.models.map((m) => (
                    <option key={m.value} value={m.value}>{m.label}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* 消息列表 */}
          <div className="assistant-messages">
            {messages.length === 0 && (
              <div className="assistant-empty">
                <div className="assistant-empty-icon">💬</div>
                <p className="assistant-empty-title">有什么需要帮忙的？</p>
                <p className="assistant-empty-desc">
                  在解题报告中<span className="assistant-hl">选中文本</span>即可划线提问
                </p>
                {!apiKey && (
                  <p className="assistant-empty-warn">
                    ⚠️ 请先设置 API Key
                  </p>
                )}
              </div>
            )}

            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`assistant-msg ${msg.role === 'user' ? 'assistant-msg-user' : 'assistant-msg-ai'}`}
              >
                <div className="assistant-msg-avatar">
                  {msg.role === 'user' ? '👤' : '🤖'}
                </div>
                <div className="assistant-msg-content">
                  {msg.loading && !msg.content ? (
                    <div className="assistant-typing">
                      <span>●</span><span>●</span><span>●</span>
                    </div>
                  ) : (
                    <MarkdownRenderer content={msg.content} />
                  )}
                  {msg.error && (
                    <div className="assistant-error">{msg.error}</div>
                  )}
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* 上下文提示 */}
          {contextText && (
            <div className="assistant-context-bar">
              <span className="assistant-context-icon">📌</span>
              <span className="assistant-context-text">
                选中：「{contextText.slice(0, 60)}...」
              </span>
              <button
                className="assistant-context-clear"
                onClick={() => setContextText('')}
              >
                ✕
              </button>
            </div>
          )}

          {/* 输入区 */}
          <div className="assistant-input-area">
            <textarea
              ref={inputRef}
              className="assistant-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={contextText ? '针对选中内容提问...' : (apiKey ? '输入问题...' : '请先设置 API Key...')}
              disabled={!apiKey || loading}
              rows={2}
            />
            <button
              className="assistant-send-btn"
              onClick={handleSend}
              disabled={!input.trim() || !apiKey || loading}
            >
              ➤
            </button>
          </div>
        </div>
      )}
    </>
  );
}
