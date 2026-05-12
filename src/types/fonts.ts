// ============================================================
// 中文字体与字号配置
// ============================================================

export interface FontOption {
  id: string;
  name: string;
  fontFamily: string;
  category: 'serif' | 'sans' | 'mono';
}

export const CHINESE_FONTS: FontOption[] = [
  { id: 'system',   name: '系统默认',     fontFamily: '-apple-system, "SF Pro Display", "PingFang SC", "Helvetica Neue", system-ui, sans-serif', category: 'sans' },
  { id: 'pingfang', name: '苹方',          fontFamily: '"PingFang SC", "Hiragino Sans GB", system-ui, sans-serif', category: 'sans' },
  { id: 'notosans', name: '思源黑体',      fontFamily: '"Noto Sans SC", "Source Han Sans SC", sans-serif', category: 'sans' },
  { id: 'notoserif', name: '思源宋体',     fontFamily: '"Noto Serif SC", "Source Han Serif SC", serif', category: 'serif' },
  { id: 'songti',   name: '宋体',          fontFamily: '"SimSun", "Songti SC", serif', category: 'serif' },
  { id: 'heiti',    name: '黑体',          fontFamily: '"SimHei", "Heiti SC", sans-serif', category: 'sans' },
  { id: 'kaiti',    name: '楷体',          fontFamily: '"KaiTi", "STKaiti", serif', category: 'serif' },
  { id: 'microsoftyahei', name: '微软雅黑', fontFamily: '"Microsoft YaHei", "Microsoft YaHei UI", sans-serif', category: 'sans' },
  { id: 'dengxian', name: '等线',          fontFamily: '"DengXian", "STXihei", sans-serif', category: 'sans' },
  { id: 'fangsong', name: '仿宋',          fontFamily: '"FangSong", "STFangsong", serif', category: 'serif' },
  { id: 'mono',     name: '等宽',          fontFamily: '"SF Mono", "JetBrains Mono", "Fira Code", "Consolas", monospace', category: 'mono' },
];

export const FONT_SIZES = [
  { value: 12, label: '12px' },
  { value: 13, label: '13px' },
  { value: 14, label: '14px' },
  { value: 15, label: '15px' },
  { value: 16, label: '16px' },
  { value: 18, label: '18px' },
  { value: 20, label: '20px' },
  { value: 22, label: '22px' },
  { value: 24, label: '24px' },
];

export const FONT_CATEGORY_LABELS: Record<string, string> = {
  serif: '衬线体',
  sans: '无衬线体',
  mono: '等宽体',
};
