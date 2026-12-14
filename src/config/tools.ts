import type { NavItem } from '@/types'

export const categories = ['日常工具', '开发工具', '图像与设计', '趣味性'] as const
export type ToolCategory = typeof categories[number]

export interface ToolItem extends NavItem {
  category: ToolCategory
  description: string
  keywords: string[]
}

export const tools: ToolItem[] = [
  { path: '/qr-code', category: '日常工具', label: '二维码工具', icon: '', available: true, description: '生成网址、文字与 Wi-Fi 二维码，读取截图', keywords: ['二维码', '扫码', 'qrcode', 'qr', 'wifi', '识别'] },
  { path: '/calculator', category: '日常工具', label: '计算器', icon: '算', available: true, description: '计算表达式、科学函数和常用数值', keywords: ['计算', '科学', '表达式', 'calculator', 'math'] },
  { path: '/text-counter', category: '日常工具', label: '文本工具', icon: '字', available: true, description: '统计字数，去重并整理文本', keywords: ['字数', '统计', '去重', '空格', '换行', 'text', 'count'] },
  { path: '/json-viewer', category: '开发工具', label: 'JSON 查看', icon: '文', available: true, description: '格式化 JSON，查看结构与内容差异', keywords: ['json', '格式化', '对比', '比较', '压缩', '树形'] },
  { path: '/sql-formatter', category: '开发工具', label: 'SQL 整理', icon: '排', available: true, description: '整理 SQL 排版与关键词大小写', keywords: ['sql', 'mysql', '数据库', '格式化', '排版'] },
  { path: '/timestamp', category: '日常工具', label: '时间转换', icon: '时', available: true, description: '转换时间戳、日期与 UTC 时间', keywords: ['时间戳', '日期', 'timestamp', 'unix', 'utc'] },
  { path: '/password', category: '日常工具', label: '密码生成', icon: '密', available: true, description: '按长度和字符要求生成随机密码', keywords: ['密码', '随机', 'password', '安全'] },
  { path: '/color', category: '图像与设计', label: '颜色转换', icon: '色', available: true, description: '转换 HEX、RGB 与 HSL 颜色', keywords: ['颜色', '色值', 'color', 'hex', 'rgb', 'hsl'] },
  { path: '/image-compress', category: '图像与设计', label: '图片压缩', icon: '图', available: true, description: '批量压缩图片、缩放与转换格式', keywords: ['图片', '压缩', '照片', '缩放', 'image', 'jpg', 'png', 'webp'] },
  { path: '/decision-wheel', category: '趣味性', label: '选择转盘', icon: '', available: true, description: '随机选择、按权重抽签与人员分组', keywords: ['转盘', '抽签', '随机', '选择困难', '分组', 'wheel'] },
  { path: '/reaction-test', category: '趣味性', label: '反应测试', icon: 'reaction', available: true, description: '等待变绿后点击，完成五轮反应挑战', keywords: ['反应', '测试', '速度', 'reaction', '小游戏'] },
]

export interface ToolCollection extends NavItem {
  category: ToolCategory
  description: string
}
export const collections: ToolCollection[] = [
  { path: '/everyday', label: '日常工具', category: '日常工具', icon: 'everyday', available: true, description: '计算、文本、二维码、时间和密码' },
  { path: '/development', label: '开发工具', category: '开发工具', icon: 'development', available: true, description: '查看 JSON 和整理 SQL' },
  { path: '/design', label: '图像与设计', category: '图像与设计', icon: 'design', available: true, description: '压缩图片和转换颜色' },
  { path: '/fun', label: '趣味性', category: '趣味性', icon: 'fun', available: true, description: '选择转盘和反应测试' },
]
export const defaultFavoritePaths = ['/calculator', '/text-counter', '/json-viewer', '/timestamp']
export const navItems: NavItem[] = [
  { path: '/', label: '首页', icon: '#', available: true },
  ...collections,
  ...tools,
]
export function collectionForTool(path: string): ToolCollection | undefined {
  const tool = tools.find(item => item.path === path)
  return tool ? collections.find(item => item.category === tool.category) : undefined
}

export function searchTools(query: string): ToolItem[] {
  const words = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean)
  return tools.filter(tool => {
    const content = [tool.label, tool.description, ...tool.keywords].join(' ').toLocaleLowerCase()
    return words.every(word => content.includes(word))
  })
}
