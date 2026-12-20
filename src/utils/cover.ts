/** 图书封面占位：低饱和文学色系，按书名稳定选取 */
export interface CoverPalette {
  /** 封面主色 */
  from: string
  /** 装订侧深色 */
  to: string
  /** 封面文字颜色 */
  ink: string
  /** 内框线 / 次级文字颜色 */
  line: string
  /** 次一级文字颜色 */
  soft: string
}

const PALETTES: CoverPalette[] = [
  // 墨绿
  { from: '#35594a', to: '#223d32', ink: '#f4efe2', line: 'rgba(238,228,205,0.38)', soft: 'rgba(238,228,205,0.72)' },
  // 黛蓝
  { from: '#3b4c60', to: '#26323f', ink: '#f1ede3', line: 'rgba(226,219,202,0.35)', soft: 'rgba(226,219,202,0.68)' },
  // 赭石
  { from: '#96593a', to: '#6b3d28', ink: '#f8efe1', line: 'rgba(246,230,206,0.4)', soft: 'rgba(246,230,206,0.75)' },
  // 芥末
  { from: '#a5813d', to: '#77602a', ink: '#faf1dc', line: 'rgba(250,237,210,0.4)', soft: 'rgba(250,237,210,0.75)' },
  // 梅子
  { from: '#6c4653', to: '#4a2e38', ink: '#f5ece6', line: 'rgba(240,222,212,0.38)', soft: 'rgba(240,222,212,0.7)' },
  // 松烟
  { from: '#4a4f4a', to: '#32352f', ink: '#f1eee5', line: 'rgba(231,226,213,0.34)', soft: 'rgba(231,226,213,0.68)' },
  // 砖红
  { from: '#8d4a3e', to: '#613027', ink: '#f8ede2', line: 'rgba(246,225,209,0.4)', soft: 'rgba(246,225,209,0.74)' },
  // 茶褐
  { from: '#6f5b42', to: '#4c3e2c', ink: '#f3ecdd', line: 'rgba(238,226,205,0.38)', soft: 'rgba(238,226,205,0.72)' },
  // 黛紫
  { from: '#55506b', to: '#393547', ink: '#f0ede8', line: 'rgba(228,222,214,0.36)', soft: 'rgba(228,222,214,0.7)' },
  // 湖青
  { from: '#3f6068', to: '#2a4248', ink: '#eef1e8', line: 'rgba(226,235,224,0.36)', soft: 'rgba(226,235,224,0.7)' },
]

function hashString(input: string): number {
  let hash = 0
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 31 + input.charCodeAt(i)) | 0
  }
  return Math.abs(hash)
}

/** 按书名生成稳定的封面配色 */
export function coverPalette(seed: string): CoverPalette {
  return PALETTES[hashString(seed || 'book') % PALETTES.length]!
}

/** 兼容旧接口：返回低饱和双色渐变（不再使用高饱和取色） */
export function coverGradient(seed: string): string {
  const palette = coverPalette(seed)
  return `linear-gradient(160deg, ${palette.from} 0%, ${palette.to} 100%)`
}

export function bookInitial(title: string): string {
  const trimmed = title.trim()
  if (!trimmed) return '书'
  return Array.from(trimmed)[0]!.toUpperCase()
}

/** 稳定馆藏编号，用于封面细节 */
export function coverSerial(seed: string): string {
  return String((hashString(seed || 'book') % 900) + 100).padStart(3, '0')
}
