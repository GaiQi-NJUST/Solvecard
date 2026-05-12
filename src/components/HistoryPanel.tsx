import { useState, useEffect } from 'react';

// ========== 历史记录类型 ==========

export interface HistoryEntry {
  id: string;
  title: string;
  question: string;
  answer: string;           // 原始 AI 返回文本
  answerData: unknown;      // 解析后的 AnswerData（保留原始 JSON）
  createdAt: string;        // ISO timestamp
  updatedAt: string;
}

// ========== 存储工具 ==========

const HISTORY_KEY_PREFIX = 'ai-solver-history-';

function getHistoryKey(username: string): string {
  return `${HISTORY_KEY_PREFIX}${username}`;
}

export function loadHistory(username: string): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(getHistoryKey(username));
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveHistory(username: string, entries: HistoryEntry[]) {
  try {
    localStorage.setItem(getHistoryKey(username), JSON.stringify(entries));
  } catch {
    // localStorage 可能满
    console.warn('历史记录存储失败，可能已满');
  }
}

export function addHistoryEntry(
  username: string,
  question: string,
  answer: string,
  answerData: unknown,
): HistoryEntry {
  const entries = loadHistory(username);
  const now = new Date().toISOString();
  const title = question.slice(0, 60) + (question.length > 60 ? '...' : '');
  const entry: HistoryEntry = {
    id: crypto.randomUUID(),
    title,
    question,
    answer,
    answerData,
    createdAt: now,
    updatedAt: now,
  };
  entries.unshift(entry);
  // 最多保留 200 条
  if (entries.length > 200) entries.length = 200;
  saveHistory(username, entries);
  return entry;
}

export function updateHistoryEntry(
  username: string,
  id: string,
  updates: Partial<HistoryEntry>,
) {
  const entries = loadHistory(username);
  const idx = entries.findIndex((e) => e.id === id);
  if (idx === -1) return;
  entries[idx] = { ...entries[idx], ...updates, updatedAt: new Date().toISOString() };
  saveHistory(username, entries);
}

export function deleteHistoryEntry(username: string, id: string) {
  const entries = loadHistory(username).filter((e) => e.id !== id);
  saveHistory(username, entries);
}

export function clearHistory(username: string) {
  localStorage.removeItem(getHistoryKey(username));
}

// ========== React 组件 ==========

interface HistoryPanelProps {
  username: string;
  open: boolean;
  onClose: () => void;
  onRestore: (entry: HistoryEntry) => void;
}

export default function HistoryPanel({ username, open, onClose, onRestore }: HistoryPanelProps) {
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [search, setSearch] = useState('');

  // 加载
  useEffect(() => {
    if (!open) return;
    setEntries(loadHistory(username));
    setSearch('');
  }, [username, open]);

  // Esc 关闭
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open, onClose]);

  const filtered = search
    ? entries.filter((e) =>
        e.title.toLowerCase().includes(search.toLowerCase()) ||
        e.question.toLowerCase().includes(search.toLowerCase()),
      )
    : entries;

  if (!open) return null;

  return (
    <div className="history-overlay" onClick={onClose}>
      <div className="history-panel" onClick={(e) => e.stopPropagation()}>
        <div className="history-header">
          <span className="history-header-title">历史记录</span>
          <button className="history-close" onClick={onClose}>✕</button>
        </div>

        <div className="history-search">
          <input
            className="history-search-input"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="搜索问题..."
            autoFocus
          />
        </div>

        <div className="history-list">
          {filtered.length === 0 && (
            <div className="history-empty">
              <div className="history-empty-icon">📋</div>
              <p className="history-empty-text">
                {search ? '没有匹配的记录' : '还没有历史记录'}
              </p>
              {!search && (
                <p className="history-empty-sub">每次生成答案后会自动保存</p>
              )}
            </div>
          )}

          {filtered.map((entry) => (
            <div
              key={entry.id}
              className="history-item"
              onClick={() => { onRestore(entry); onClose(); }}
            >
              <div className="history-item-indicator" />
              <div className="history-item-info">
                <div className="history-item-title">{entry.title}</div>
                <div className="history-item-meta">
                  {new Date(entry.createdAt).toLocaleString('zh-CN')}
                </div>
              </div>
              <button
                className="history-item-delete"
                onClick={(e) => {
                  e.stopPropagation();
                  deleteHistoryEntry(username, entry.id);
                  setEntries((prev) => prev.filter((h) => h.id !== entry.id));
                }}
                title="删除"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
