/**
 * Image slots a custom skin may register. Hints are the atelier layout's
 * display sizes; uploads may differ. Each slot's maxBytes is enforced.
 */

/** One image slot the visual session or catalog preview can consume. */
export interface SkinAssetSlot {
  id: string
  /** VisualAssets field, or `preview` for the catalog card only. */
  assetKey: string
  group: 'scene' | 'chrome'
  recommended: boolean
  labelZh: string
  labelEn: string
  hintZh: string
  hintEn: string
  maxBytes: number
}

const kb = (n: number): number => n * 1024

/** Catalog preview plus every image the maid-atelier visual session reads. */
export const SKIN_ASSET_SLOTS: readonly SkinAssetSlot[] = [
  {
    id: 'preview',
    assetKey: 'preview',
    group: 'scene',
    recommended: true,
    labelZh: '目录预览',
    labelEn: 'Catalog preview',
    hintZh: '建议 440×176 px，PNG 或 WebP，不超过 200 KB。',
    hintEn: 'About 440×176 px, PNG or WebP, 200 KB or smaller.',
    maxBytes: kb(200),
  },
  {
    id: 'maid-left',
    assetKey: 'maidLeft',
    group: 'scene',
    recommended: true,
    labelZh: '左侧角色',
    labelEn: 'Left character',
    hintZh: '建议约 1400×2200 px，透明 PNG/WebP，不超过 800 KB。全身立绘，底部对齐。',
    hintEn: 'About 1400×2200 px, transparent PNG/WebP, 800 KB or smaller. Full figure, bottom-aligned.',
    maxBytes: kb(800),
  },
  {
    id: 'maid-right',
    assetKey: 'maidRight',
    group: 'scene',
    recommended: true,
    labelZh: '右侧角色',
    labelEn: 'Right character',
    hintZh: '建议约 1400×2100 px，透明 PNG/WebP，不超过 800 KB。全身立绘，底部对齐。',
    hintEn: 'About 1400×2100 px, transparent PNG/WebP, 800 KB or smaller. Full figure, bottom-aligned.',
    maxBytes: kb(800),
  },
  {
    id: 'palace-light',
    assetKey: 'palaceLight',
    group: 'scene',
    recommended: true,
    labelZh: '亮色背景',
    labelEn: 'Light backdrop',
    hintZh: '建议 1920×1080 或 2560×1440 px，JPEG/WebP 铺满视口，不超过 1 MB。',
    hintEn: '1920×1080 or 2560×1440 px, JPEG/WebP covering the viewport, 1 MB or smaller.',
    maxBytes: kb(1024),
  },
  {
    id: 'palace-dark',
    assetKey: 'palaceDark',
    group: 'scene',
    recommended: true,
    labelZh: '暗色背景',
    labelEn: 'Dark backdrop',
    hintZh: '建议 1920×1080 或 2560×1440 px，暗色主题背景，不超过 1 MB。',
    hintEn: '1920×1080 or 2560×1440 px, dark-theme backdrop, 1 MB or smaller.',
    maxBytes: kb(1024),
  },
  {
    id: 'chibi',
    assetKey: 'chibi',
    group: 'scene',
    recommended: true,
    labelZh: '侧栏 Q 版',
    labelEn: 'Sidebar mascot',
    hintZh: '建议约 640×800 px，透明 PNG/WebP，不超过 300 KB。',
    hintEn: 'About 640×800 px, transparent PNG/WebP, 300 KB or smaller.',
    maxBytes: kb(300),
  },
  {
    id: 'composer-frame',
    assetKey: 'composerFrame',
    group: 'scene',
    recommended: false,
    labelZh: '输入框装饰',
    labelEn: 'Composer frame',
    hintZh: '建议约 1200×800 px，九宫格边框且中间透明，PNG/WebP，不超过 500 KB。',
    hintEn: 'About 1200×800 px, 9-slice frame with a transparent center, PNG/WebP, 500 KB or smaller.',
    maxBytes: kb(500),
  },
  {
    id: 'icon',
    assetKey: 'icon',
    group: 'chrome',
    recommended: false,
    labelZh: '网站图标',
    labelEn: 'Favicon',
    hintZh: '建议 64×64 或 128×128 px，PNG，不超过 50 KB。',
    hintEn: '64×64 or 128×128 px, PNG, 50 KB or smaller.',
    maxBytes: kb(50),
  },
  {
    id: 'bow',
    assetKey: 'bow',
    group: 'chrome',
    recommended: false,
    labelZh: '蝴蝶结饰件',
    labelEn: 'Bow ornament',
    hintZh: '建议约 256×256 px，透明 PNG/WebP，不超过 150 KB。',
    hintEn: 'About 256×256 px, transparent PNG/WebP, 150 KB or smaller.',
    maxBytes: kb(150),
  },
  {
    id: 'new-session',
    assetKey: 'newSession',
    group: 'chrome',
    recommended: false,
    labelZh: '新会话按钮',
    labelEn: 'New-session button',
    hintZh: '建议约 480×96 px，按钮贴图，PNG/WebP，不超过 200 KB。',
    hintEn: 'About 480×96 px, button art, PNG/WebP, 200 KB or smaller.',
    maxBytes: kb(200),
  },
  {
    id: 'sidebar-swag',
    assetKey: 'sidebarSwag',
    group: 'chrome',
    recommended: false,
    labelZh: '侧栏垂饰',
    labelEn: 'Sidebar swag',
    hintZh: '建议约 560×160 px，透明 PNG/WebP，不超过 200 KB。',
    hintEn: 'About 560×160 px, transparent PNG/WebP, 200 KB or smaller.',
    maxBytes: kb(200),
  },
  {
    id: 'top-trim',
    assetKey: 'topTrim',
    group: 'chrome',
    recommended: false,
    labelZh: '顶部花边',
    labelEn: 'Top trim',
    hintZh: '横向可平铺条带，建议约 128×48 px 或更宽，不超过 100 KB。',
    hintEn: 'Horizontal tile, about 128×48 px or wider, 100 KB or smaller.',
    maxBytes: kb(100),
  },
  {
    id: 'bottom-trim',
    assetKey: 'bottomTrim',
    group: 'chrome',
    recommended: false,
    labelZh: '底部花边',
    labelEn: 'Bottom trim',
    hintZh: '横向可平铺条带，建议约 128×48 px 或更宽，不超过 100 KB。',
    hintEn: 'Horizontal tile, about 128×48 px or wider, 100 KB or smaller.',
    maxBytes: kb(100),
  },
  {
    id: 'bottom-crest',
    assetKey: 'bottomCrest',
    group: 'chrome',
    recommended: false,
    labelZh: '底部纹章',
    labelEn: 'Bottom crest',
    hintZh: '建议约 800×200 px，透明 PNG/WebP，不超过 300 KB。',
    hintEn: 'About 800×200 px, transparent PNG/WebP, 300 KB or smaller.',
    maxBytes: kb(300),
  },
  {
    id: 'sidebar-corner',
    assetKey: 'sidebarCorner',
    group: 'chrome',
    recommended: false,
    labelZh: '侧栏角花',
    labelEn: 'Sidebar corner',
    hintZh: '建议约 256×256 px，透明 PNG/WebP，不超过 150 KB。',
    hintEn: 'About 256×256 px, transparent PNG/WebP, 150 KB or smaller.',
    maxBytes: kb(150),
  },
  {
    id: 'settings-frame',
    assetKey: 'settingsFrame',
    group: 'chrome',
    recommended: false,
    labelZh: '设置页边框',
    labelEn: 'Settings frame',
    hintZh: '建议约 1200×800 px，九宫格边框，PNG/WebP，不超过 500 KB。',
    hintEn: 'About 1200×800 px, 9-slice frame, PNG/WebP, 500 KB or smaller.',
    maxBytes: kb(500),
  },
  {
    id: 'workspace-ribbon',
    assetKey: 'workspaceRibbon',
    group: 'chrome',
    recommended: false,
    labelZh: '工作区缎带',
    labelEn: 'Workspace ribbon',
    hintZh: '建议约 480×80 px，透明 PNG/WebP，不超过 150 KB。',
    hintEn: 'About 480×80 px, transparent PNG/WebP, 150 KB or smaller.',
    maxBytes: kb(150),
  },
  {
    id: 'workspace-shield',
    assetKey: 'workspaceShield',
    group: 'chrome',
    recommended: false,
    labelZh: '工作区盾徽',
    labelEn: 'Workspace shield',
    hintZh: '建议约 128×128 px，透明 PNG/WebP，不超过 100 KB。',
    hintEn: 'About 128×128 px, transparent PNG/WebP, 100 KB or smaller.',
    maxBytes: kb(100),
  },
  {
    id: 'brand',
    assetKey: 'brand',
    group: 'chrome',
    recommended: false,
    labelZh: '侧栏字标',
    labelEn: 'Sidebar wordmark',
    hintZh: '建议约 560×160 px，透明 PNG/WebP，不超过 150 KB。替换侧栏产品字标。',
    hintEn: 'About 560×160 px, transparent PNG/WebP, 150 KB or smaller. Replaces the sidebar wordmark.',
    maxBytes: kb(150),
  },
]

/** Look up a slot by id.
 * @param id - slot id from {@link SKIN_ASSET_SLOTS}.
 * @returns the slot, or undefined when the id is not in the catalog.
 */
export function slotById(id: string): SkinAssetSlot | undefined {
  return SKIN_ASSET_SLOTS.find(slot => slot.id === id)
}
