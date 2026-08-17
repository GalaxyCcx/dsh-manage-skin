import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = join(root, 'extracted-assets')

function extractConst(source, key) {
  const token = `export const ${key} = `
  const start = source.indexOf(token)
  if (start < 0) throw new Error(`missing ${key}`)
  const from = start + token.length
  const quote = source[from]
  if (quote !== "'" && quote !== '"' && quote !== '`') throw new Error(`${key} is not a string`)
  if (quote === '`') {
    const end = source.indexOf('`', from + 1)
    return source.slice(from + 1, end)
  }
  const end = source.indexOf(`${quote};`, from + 1)
  return source.slice(from + 1, end)
}

function decodeDataUri(uri) {
  const match = /^data:(image\/[a-z0-9.+-]+);base64,(.+)$/s.exec(uri)
  if (match === null) throw new Error('not a data URI')
  return {
    mime: match[1],
    buf: Buffer.from(match[2], 'base64'),
    ext: match[1].includes('webp') ? 'webp' : match[1].includes('png') ? 'png' : 'bin',
  }
}

function webpSize(buf) {
  const tag = buf.toString('ascii', 12, 16)
  if (tag === 'VP8X') return { width: 1 + buf.readUIntLE(24, 3), height: 1 + buf.readUIntLE(27, 3) }
  if (tag === 'VP8 ') return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff }
  if (tag === 'VP8L') {
    const bits = buf.readUInt32LE(21)
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 }
  }
  return { width: 0, height: 0 }
}

function kb(n) {
  return `${(n / 1024).toFixed(1)} KB`
}

const catalog = [
  { id: 'maid-left', label: '左侧角色', group: '场景', usage: '视口左侧全身立绘，底对齐，显示高度最高约 1180px', hint: '约 1400×2200 px，透明，≤800 KB', file: 'src/client/background-art.generated.ts', key: 'MAID_ATELIER_MAID_LEFT' },
  { id: 'maid-right', label: '右侧角色', group: '场景', usage: '视口右侧全身立绘，底对齐，显示高度最高约 1120px', hint: '约 1400×2100 px，透明，≤800 KB', file: 'src/client/background-art.generated.ts', key: 'MAID_ATELIER_MAID_RIGHT' },
  { id: 'palace-light', label: '亮色背景', group: '场景', usage: 'body 背景 cover 铺满视口（亮色主题）', hint: '1920×1080 或 2560×1440，≤1 MB', file: 'src/client/background-art.generated.ts', key: 'MAID_ATELIER_PALACE_LIGHT' },
  { id: 'palace-dark', label: '暗色背景', group: '场景', usage: 'body 背景 cover 铺满视口（暗色主题）', hint: '1920×1080 或 2560×1440，≤1 MB', file: 'src/client/background-art.generated.ts', key: 'MAID_ATELIER_PALACE_DARK' },
  { id: 'chibi', label: '侧栏 Q 版', group: '场景', usage: '侧栏底部 Q 版；目录预览也用这张', hint: '约 640×800 px，透明，≤300 KB', file: 'src/client/art.ts', key: 'MAID_ATELIER_CHIBI' },
  { id: 'composer-frame', label: '输入框装饰', group: '场景', usage: '输入卡片九宫格边框，中间应透明', hint: '约 1200×800 px，九宫格，≤500 KB', file: 'src/client/chrome-art.generated.ts', key: 'MAID_ATELIER_COMPOSER_FRAME' },
  { id: 'icon', label: '网站图标', group: '饰件', usage: 'favicon', hint: '64×64 或 128×128 px，≤50 KB', file: 'src/client/art.ts', key: 'MAID_ATELIER_ICON' },
  { id: 'bow', label: '蝴蝶结饰件', group: '饰件', usage: 'CSS 变量 --maid-bow-art', hint: '约 256×256 px，透明，≤150 KB', file: 'src/client/art.ts', key: 'MAID_ATELIER_BOW_CLEAN' },
  { id: 'new-session', label: '新会话按钮', group: '饰件', usage: '侧栏「新会话」按钮贴图', hint: '约 480×96 px，≤200 KB', file: 'src/client/art.ts', key: 'MAID_ATELIER_NEW_SESSION' },
  { id: 'sidebar-swag', label: '侧栏垂饰', group: '饰件', usage: '侧栏底部垂帘', hint: '约 560×160 px，透明，≤200 KB', file: 'src/client/art.ts', key: 'MAID_ATELIER_SIDEBAR_SWAG' },
  { id: 'top-trim', label: '顶部花边', group: '饰件', usage: '视口顶部横向平铺', hint: '可平铺条带，约 128×48 px，≤100 KB', file: 'src/client/art.ts', key: 'MAID_ATELIER_TOP_TRIM_TILE' },
  { id: 'bottom-trim', label: '底部花边', group: '饰件', usage: '视口底部横向平铺', hint: '可平铺条带，约 128×48 px，≤100 KB', file: 'src/client/chrome-art.generated.ts', key: 'MAID_ATELIER_BOTTOM_TRIM_TILE' },
  { id: 'bottom-crest', label: '底部纹章', group: '饰件', usage: '底部中央纹章', hint: '约 800×200 px，透明，≤300 KB', file: 'src/client/chrome-art.generated.ts', key: 'MAID_ATELIER_BOTTOM_CREST' },
  { id: 'sidebar-corner', label: '侧栏角花', group: '饰件', usage: '侧栏四角（同一张翻转）', hint: '约 256×256 px，透明，≤150 KB', file: 'src/client/chrome-art.generated.ts', key: 'MAID_ATELIER_SIDEBAR_CORNER' },
  { id: 'settings-frame', label: '设置页边框', group: '饰件', usage: '设置面板九宫格边框', hint: '约 1200×800 px，九宫格，≤500 KB', file: 'src/client/chrome-art.generated.ts', key: 'MAID_ATELIER_SETTINGS_FRAME' },
  { id: 'workspace-ribbon', label: '工作区缎带', group: '饰件', usage: '侧栏工作区行缎带', hint: '约 480×80 px，透明，≤150 KB', file: 'src/client/workspace-art.generated.ts', key: 'MAID_ATELIER_WORKSPACE_RIBBON' },
  { id: 'workspace-shield', label: '工作区盾徽', group: '饰件', usage: '侧栏工作区行盾徽', hint: '约 128×128 px，透明，≤100 KB', file: 'src/client/workspace-art.generated.ts', key: 'MAID_ATELIER_WORKSPACE_SHIELD' },
  { id: 'brand', label: '侧栏字标图', group: '其它', usage: '侧栏品牌图资源（当前不是可替换槽位）', hint: '按原图比例', file: 'src/client/art.ts', key: 'MAID_ATELIER_BRAND' },
]

await mkdir(outDir, { recursive: true })
const sources = {}
const rows = []
for (const item of catalog) {
  sources[item.file] ??= await readFile(join(root, item.file), 'utf8')
  const uri = extractConst(sources[item.file], item.key)
  const { mime, buf, ext } = decodeDataUri(uri)
  const filename = `${String(rows.length + 1).padStart(2, '0')}-${item.id}.${ext}`
  await writeFile(join(outDir, filename), buf)
  const size = ext === 'webp' ? webpSize(buf) : { width: 0, height: 0 }
  rows.push({ ...item, filename, mime, bytes: buf.length, sizeKb: kb(buf.length), width: size.width, height: size.height })
}

const titlebar = extractConst(await readFile(join(root, 'src/client/titlebar-brand.ts'), 'utf8'), 'MAID_ATELIER_TITLEBAR_BRAND')
await writeFile(join(outDir, '19-titlebar-brand.svg'), titlebar, 'utf8')
rows.push({
  id: 'titlebar-brand',
  label: '标题栏字标',
  group: '其它',
  usage: '无框标题栏左侧 SVG 字标',
  hint: '矢量 SVG，随字号着色',
  file: 'src/client/titlebar-brand.ts',
  key: 'MAID_ATELIER_TITLEBAR_BRAND',
  filename: '19-titlebar-brand.svg',
  mime: 'image/svg+xml',
  bytes: Buffer.byteLength(titlebar),
  sizeKb: kb(Buffer.byteLength(titlebar)),
  width: 156,
  height: 18,
})

await writeFile(join(outDir, 'manifest.json'), `${JSON.stringify(rows, null, 2)}\n`)
await writeFile(join(outDir, 'index.html'), `<!doctype html>
<meta charset="utf-8">
<title>深海女仆工坊 · 素材一览</title>
<style>
  body { font: 14px/1.45 system-ui, sans-serif; margin: 24px; background: #12141a; color: #e8e6e3; }
  h1 { font-size: 20px; font-weight: 600; }
  h2 { font-size: 16px; margin: 0 0 8px; }
  p { color: #9a9590; }
  article { margin: 28px 0; padding: 16px 0; border-top: 1px solid #2a2d36; }
  .meta { color: #9a9590; font-size: 13px; }
  .checker { display: inline-block; padding: 12px; background:
    repeating-conic-gradient(#2a2d36 0% 25%, #1a1c22 0% 50%) 50% / 16px 16px; border-radius: 8px; }
  img { max-width: min(100%, 960px); max-height: 520px; height: auto; vertical-align: middle; }
  code { font-size: 12px; }
</style>
<h1>深海女仆工坊 · 现用素材</h1>
<p>从当前皮肤抽出的原图。格子底用来看透明通道。每张图也可以直接打开同目录下的文件。</p>
${rows.map(row => `
<article id="${row.id}">
  <h2>${row.label} <code>${row.id}</code></h2>
  <p class="meta">${row.group} · ${row.width}×${row.height} px · ${row.sizeKb} · ${row.mime}<br>${row.usage}<br>设计建议：${row.hint}<br>文件：${row.filename}</p>
  <div class="checker"><img src="${row.filename}" alt="${row.label}"></div>
</article>`).join('\n')}
`)

console.log(JSON.stringify(rows.map(r => ({
  id: r.id, label: r.label, group: r.group, width: r.width, height: r.height, bytes: r.bytes, sizeKb: r.sizeKb, filename: r.filename, usage: r.usage, hint: r.hint,
})), null, 2))
