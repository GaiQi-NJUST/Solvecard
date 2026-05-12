# SolveCraft — AI 解题网页生成器

**SolveCraft** 是一个基于 Vite + React + TypeScript 的 AI 解题助手。输入题目，AI 返回结构化解题报告（含思路、步骤、推导、易错点、总结、最终答案），并支持交互式标注、绘图、SVG 解析、历史记录等增强功能。

## 功能概览

### 🧠 多模型 AI 解题
- 支持 **7 个 AI 提供商**：DeepSeek / GLM-5 / Kimi / 通义千问 / OpenAI (GPT) / Gemini / Claude
- 流式输出，逐步渲染答案
- 解析为结构化 JSON：标题、题目、思路、步骤、推导、易错点、总结、最终答案

### 📄 答案渲染
- 折叠卡片式展示，可逐段展开/收起
- LaTeX 公式渲染（KaTeX）
- 代码高亮（react-syntax-highlighter）
- 导出 HTML / Markdown（含标注）

### 🖍 高亮标注系统
- 选中答案文本 → 选择样式（粗体/红色/蓝色/斜体/大号/衬线/等宽/下划线/脉冲动画）
- 标注数据持久化，导出时自动嵌入

### 📈 绘图工具
- Canvas 绘图面板，支持三种图表类型：
  - **折线图**（line）
  - **柱状图**（bar）
  - **散点图**（scatter）
- 多系列叠加、图例、网格、工具提示

### 🎨 SVG 解析器
- 实时渲染 SVG 代码
- **鼠标拖拽平移** + **滚轮缩放**
- 内置三个示例（正弦曲线、柱状图、维恩图）
- 可编辑 SVG 源码，即时预览

### 🤖 浮动 AI 小助手
- 独立于主对话的悬浮聊天面板
- **划线提问**：在解题报告中选中文本，自动附带上文提问
- 独立 API Key 管理，不干扰主模型
- 快捷键：Enter 发送，Esc 关闭

### 🔐 用户登录
- 本地 SHA-256 密码鉴权，无需注册到服务器
- 多用户数据隔离（localStorage 按用户前缀存储）
- 自动登录 / 退出 / 数据导出备份

### 📚 历史记录
- 每次生成答案自动保存
- 浏览历史列表、搜索、恢复（标题/题目/答案完整还原）
- 删除不需要的历史条目

### ⚙️ 设置面板
- **API 设置**：提供商切换、模型选择、API Key 管理
- **外观**：字体选择（11 款中文字体）、字号调整
- **工具开关**：浮动助手 / 绘图工具 / SVG 解析器 / 标注模式 独立开关

### 🎬 加载动画
- 全屏毛玻璃遮罩 + 30 个浮动粒子
- 四阶段进度（分析题目→推导公式→组织答案→渲染完成）
- 梯度进度条 + 阶段状态文字

## 快速开始

### 环境要求
- Node.js 18+
- npm 9+

### 安装
```bash
git clone https://github.com/GaiQi-NJUST/Solvecard.git
cd Solvecard
npm install
```

### 运行
```bash
npm run dev
```
浏览器打开 http://localhost:5173（若端口被占用则自动使用 5174）

### 构建
```bash
npm run build
npm run preview   # 预览构建产物
```

## 使用说明

### 首次使用
1. 启动后进入 **登录页面**，注册一个新用户
2. 点击右上角 ⚙️ 打开 **设置面板**
3. 选择 AI 提供商（如 DeepSeek）
4. 填写 API Key（需在对应平台获取）
5. 选择模型（如 `deepseek-chat`）

### 生成答案
1. 在左侧输入框中粘贴题目
2. 点击「生成答案」
3. 等待流式生成完成，右侧面板展示完整解题报告

### 标注高亮
1. 点击更多菜单（⋯）→ **🖍 标注模式**
2. section 显示蓝色高亮边框
3. 框选任意文本 → 弹出样式选择工具栏
4. 选择样式（粗体/红色/蓝色 等）

### 划线提问
1. 确认底部浮动按钮 💬 已启用（可在设置中开启）
2. 在答案中 **选中任意文本**
3. 面板底部出现「📌 选中：...」
4. 输入问题，AI 会基于选中内容回答

### 绘图 / SVG
- **绘图工具**：在更多菜单中选择 → 编辑数据 / 切换图表类型
- **SVG 解析器**：粘贴 SVG 代码或点击示例 → 拖拽平移 + 滚轮缩放

## 技术栈

| 层 | 技术 |
|---|---|
| 框架 | React 19 + TypeScript 5.8 |
| 构建 | Vite 8 + Rolldown |
| 流式渲染 | 原生 Fetch + ReadableStream |
| Markdown | react-markdown + rehype-highlight + rehype-katex |
| LaTeX | KaTeX 0.16 |
| 绘图 | Canvas API |
| 密码 | Web Crypto API (SHA-256) |
| 存储 | localStorage + 用户命名空间隔离 |

## 目录结构

```
src/
├── components/
│   ├── AnswerView.tsx        # 答案渲染
│   ├── AssistantPanel.tsx    # 浮动小助手
│   ├── HeroBanner.tsx        # 首页面板
│   ├── HighlightToolbar.tsx  # 标注工具栏
│   ├── HistoryPanel.tsx      # 历史记录
│   ├── LoadingOverlay.tsx    # 加载动画
│   ├── LoginPage.tsx         # 用户登录
│   ├── MarkdownRenderer.tsx  # Markdown 渲染器
│   ├── MoreMenu.tsx          # 更多菜单
│   ├── PlotViewer.tsx        # 绘图工具
│   ├── SettingsPanel.tsx     # 设置面板
│   └── SvgInterpreter.tsx    # SVG 解析器
├── hooks/
│   └── useChat.ts            # 聊天逻辑 Hook
├── services/
│   └── api.ts                # 多模型 API 统一入口
├── types/
│   ├── answer.ts             # 答案数据结构
│   ├── fonts.ts              # 字体配置
│   └── highlight.ts          # 标注类型
├── utils/
│   ├── highlightExport.ts    # 标注导出
│   └── highlightInject.ts    # 标注注入
├── App.tsx                   # 主组件
├── index.css                 # 全局样式
└── main.tsx                  # 入口
```

## License

MIT
