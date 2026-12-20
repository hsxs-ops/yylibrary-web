/** 图书封面占位：根据书名生成稳定的渐变色与首字 */
const GRADIENTS: Array<[string, string]> = [
  ['#1d4ed8', '#3b82f6'],
  ['#0f766e', '#14b8a6'],
  ['#7c3aed', '#a78bfa'],
  ['#b45309', '#f59e0b'],
  ['#be123c', '#fb7185'],
  ['#0369a1', '#38bdf8'],
  ['#4338ca', '#818cf8'],
  ['#15803d', '#4ade80'],
  ['#9d174d', '#f472b6'],
  ['#a16207', '#facc15'],
]

function hashString(input: string): number {
  let hash = 0
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 31 + input.charCodeAt(i)) | 0
  }
  return Math.abs(hash)
}

export function coverGradient(seed: string): string {
  const [from, to] = GRADIENTS[hashString(seed || 'book') % GRADIENTS.length]!
  return `linear-gradient(135deg, ${from} 0%, ${to} 100%)`
}

export function bookInitial(title: string): string {
  const trimmed = title.trim()
  if (!trimmed) return '书'
  return Array.from(trimmed)[0]!.toUpperCase()
}
