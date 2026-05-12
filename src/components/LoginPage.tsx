import { useState, useEffect } from 'react';

// ========== 简单哈希工具（浏览器原生，无需依赖） ==========

async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password + 'SolveCraft-salt');
  const hash = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

// ========== 用户存储 ==========

const USERS_KEY = 'ai-solver-users';

function getStoredUsers(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(USERS_KEY) || '{}');
  } catch {
    return {};
  }
}

function storeUsers(users: Record<string, string>) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function getCurrentUser(): string | null {
  return localStorage.getItem('ai-solver-current-user');
}

function setCurrentUser(username: string | null) {
  if (username) {
    localStorage.setItem('ai-solver-current-user', username);
  } else {
    localStorage.removeItem('ai-solver-current-user');
  }
}

// ========== 数据导出 ==========

function exportUserData(username: string) {
  const prefix = `ai-solver-${username}-`;
  const data: Record<string, string> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && (key.startsWith(prefix) || key === `ai-key-${username}`)) {
      data[key] = localStorage.getItem(key) || '';
    }
  }
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `SolveCraft-backup-${username}-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

// ========== 组件 ==========

interface LoginPageProps {
  onLogin: (username: string) => void;
}

export default function LoginPage({ onLogin }: LoginPageProps) {
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // 尝试自动登录
  useEffect(() => {
    const saved = getCurrentUser();
    if (saved) {
      const users = getStoredUsers();
      if (users[saved]) {
        onLogin(saved);
      }
    }
  }, [onLogin]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!username.trim() || !password.trim()) {
      setError('请输入用户名和密码');
      return;
    }
    setLoading(true);
    try {
      const users = getStoredUsers();
      const hashed = await hashPassword(password);
      if (users[username.trim()] !== hashed) {
        setError('用户名或密码错误');
        setLoading(false);
        return;
      }
      setCurrentUser(username.trim());
      onLogin(username.trim());
    } catch {
      setError('登录失败，请重试');
    }
    setLoading(false);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!username.trim() || !password.trim()) {
      setError('请输入用户名和密码');
      return;
    }
    if (password.length < 4) {
      setError('密码至少 4 位');
      return;
    }
    if (password !== confirmPassword) {
      setError('两次密码不一致');
      return;
    }
    setLoading(true);
    try {
      const users = getStoredUsers();
      if (users[username.trim()]) {
        setError('用户名已存在');
        setLoading(false);
        return;
      }
      const hashed = await hashPassword(password);
      users[username.trim()] = hashed;
      storeUsers(users);
      setCurrentUser(username.trim());
      onLogin(username.trim());
    } catch {
      setError('注册失败，请重试');
    }
    setLoading(false);
  };

  return (
    <div className="login-page">
      <div className="login-bg">
        <div className="login-bg-glow" />
        <div className="login-bg-glow-r" />
      </div>
      <div className="login-card">
        <div className="login-brand">
          <div className="login-logo">
            <div className="login-logo-dot" />
          </div>
          <h1 className="login-title">SolveCraft</h1>
          <p className="login-desc">AI 解题网页生成器</p>
        </div>

        <div className="login-tabs">
          <button
            className={`login-tab ${tab === 'login' ? 'active' : ''}`}
            onClick={() => setTab('login')}
          >
            登录
          </button>
          <button
            className={`login-tab ${tab === 'register' ? 'active' : ''}`}
            onClick={() => setTab('register')}
          >
            注册
          </button>
        </div>

        <form className="login-form" onSubmit={tab === 'login' ? handleLogin : handleRegister}>
          <div className="login-field">
            <label className="login-label">用户名</label>
            <input
              className="login-input"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="输入用户名"
              autoFocus
              autoComplete="username"
            />
          </div>
          <div className="login-field">
            <label className="login-label">密码</label>
            <input
              className="login-input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="输入密码"
              autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
            />
          </div>
          {tab === 'register' && (
            <div className="login-field">
              <label className="login-label">确认密码</label>
              <input
                className="login-input"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="再次输入密码"
                autoComplete="new-password"
              />
            </div>
          )}
          {error && <div className="login-error">{error}</div>}
          <button
            className="login-btn"
            type="submit"
            disabled={loading || !username.trim() || !password.trim()}
          >
            {loading ? '处理中...' : tab === 'login' ? '登 录' : '注 册'}
          </button>
        </form>

        <div className="login-footer">
          <span className="login-footer-text">数据仅存储在本地浏览器</span>
        </div>
      </div>
    </div>
  );
}

// ========== 用户工具（供 App.tsx 使用） ==========

/** 获取当前用户的 localStorage 键名前缀 */
export function getUserPrefix(username: string): string {
  return `ai-solver-${username}-`;
}

/** 将旧的无用户数据迁移到当前用户 */
export function migrateToUser(username: string) {
  const oldKeys = [
    'ai-solver-provider', 'ai-solver-model', 'ai-solver-custom-prompt',
    'ai-solver-font', 'ai-solver-font-size',
    'ai-solver-enable-assistant', 'ai-solver-enable-plot',
    'ai-solver-enable-svg', 'ai-solver-enable-highlight',
    'ai-solver-assistant-provider', 'ai-solver-assistant-model',
  ];
  const prefix = getUserPrefix(username);
  for (const key of oldKeys) {
    const val = localStorage.getItem(key);
    if (val !== null) {
      localStorage.setItem(prefix + key, val);
    }
  }
  // 迁移 API key
  const providers = ['deepseek', 'openai', 'claude', 'gemini', 'qwen', 'glm', 'kimi', 'minimax'];
  for (const p of providers) {
    const key = `ai-key-${p}`;
    const val = localStorage.getItem(key);
    if (val !== null) {
      localStorage.setItem(prefix + key, val);
    }
  }
}

/** 当前用户退出 */
export function logoutUser() {
  localStorage.removeItem('ai-solver-current-user');
}

/** 导出当前用户所有数据 */
export { exportUserData };
