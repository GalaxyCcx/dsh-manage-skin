/**
 * Skin catalog, active selection, and per-element overrides.
 * Selection, custom packs, and image data URIs persist in localStorage
 * and never enter the Host settings document. Plugin packs still call
 * {@link SkinRuntime.register}; the settings page also creates custom packs.
 */

import { SKIN_ASSET_SLOTS, slotById } from './asset-slots.ts'
import {
  MAID_ATELIER_CHIBI,
  MAID_ATELIER_ICON,
  MAID_ATELIER_BOW_CLEAN,
  MAID_ATELIER_NEW_SESSION,
  MAID_ATELIER_SIDEBAR_SWAG,
  MAID_ATELIER_TOP_TRIM_TILE,
} from './art.ts'
import {
  MAID_ATELIER_MAID_LEFT,
  MAID_ATELIER_MAID_RIGHT,
  MAID_ATELIER_PALACE_DARK,
  MAID_ATELIER_PALACE_LIGHT,
} from './background-art.generated.ts'
import {
  MAID_ATELIER_BOTTOM_CREST,
  MAID_ATELIER_BOTTOM_TRIM_TILE,
  MAID_ATELIER_COMPOSER_FRAME,
  MAID_ATELIER_SETTINGS_FRAME,
  MAID_ATELIER_SIDEBAR_CORNER,
} from './chrome-art.generated.ts'
import {
  MAID_ATELIER_WORKSPACE_RIBBON,
  MAID_ATELIER_WORKSPACE_SHIELD,
} from './workspace-art.generated.ts'
import {
  SABER_BOW,
  SABER_BOTTOM_CREST,
  SABER_BOTTOM_TRIM,
  SABER_BRAND,
  SABER_CHIBI,
  SABER_COMPOSER_FRAME,
  SABER_ICON,
  SABER_LEFT,
  SABER_NEW_SESSION,
  SABER_PALACE_DARK,
  SABER_PALACE_LIGHT,
  SABER_RIGHT,
  SABER_SETTINGS_FRAME,
  SABER_SIDEBAR_CORNER,
  SABER_SIDEBAR_SWAG,
  SABER_TOP_TRIM,
  SABER_WORKSPACE_RIBBON,
  SABER_WORKSPACE_SHIELD,
} from './saber-art.generated.ts'

/** Built-in "no skin" catalog id. */
export const NONE_SKIN_ID = 'none'

/** Catalog id of the maid-atelier visual pack this plugin owns. */
export const MAID_ATELIER_SKIN_ID = 'maid-atelier'

/** Catalog id of the Saber visual pack this plugin owns. */
export const SABER_SKIN_ID = 'saber'

/** Default gold token for the Saber pack. */
export const SABER_GOLD = '#d4af37'

/** localStorage key for the manager document. */
export const SKIN_STORAGE_KEY = 'dsh-skin-maid-atelier'

/** Maximum accepted replacement image, in bytes. */
export const MAX_ELEMENT_IMAGE_BYTES = 2 * 1024 * 1024

/** Visual density of the maid-atelier pack. */
export type SkinStyle = 'full' | 'characters' | 'minimal'

const SKIN_STYLES: readonly SkinStyle[] = ['full', 'characters', 'minimal']

/** One replaceable image slot on a skin pack. */
export interface SkinElementSpec {
  id: string
  labelZh: string
  labelEn: string
}

/** One CSS custom-property override on a skin pack. */
export interface SkinTokenSpec {
  id: string
  labelZh: string
  labelEn: string
  cssVar: string
  defaultValue: string
}

/** How a catalog row was introduced. */
export type SkinPackOrigin = 'builtin' | 'custom' | 'plugin'

/** One selectable skin in the manager catalog. */
export interface SkinPack {
  id: string
  name: string
  nameEn: string
  tagline: string
  accent: string
  previewSrc: string
  origin: SkinPackOrigin
  elements: readonly SkinElementSpec[]
  tokens: readonly SkinTokenSpec[]
}

/** Fields collected by the Add-skin form. */
export interface CustomSkinInput {
  name: string
  tagline: string
  accent: string
  assets: Readonly<Record<string, string>>
}

/** Resolved images and tokens consumed by the maid-atelier visual session. */
export interface VisualAssets {
  maidLeft: string
  maidRight: string
  palaceLight: string
  palaceDark: string
  chibi: string
  icon: string
  bow: string
  newSession: string
  sidebarSwag: string
  topTrim: string
  bottomTrim: string
  bottomCrest: string
  sidebarCorner: string
  composerFrame: string
  settingsFrame: string
  workspaceRibbon: string
  workspaceShield: string
  /** Empty keeps the product vector wordmark. */
  brand: string
  /** Catalog id of the resolved pack (`maid-atelier`, `saber`, or a custom id). */
  packId: string
  style: SkinStyle
  gold: string | undefined
}

type PackArt = Omit<VisualAssets, 'style' | 'gold' | 'packId'>

const RESERVED_SKIN_IDS = new Set([NONE_SKIN_ID, MAID_ATELIER_SKIN_ID, SABER_SKIN_ID])

/** Immutable manager snapshot published to the settings page. */
export interface SkinSnapshot {
  activeSkin: string
  style: SkinStyle
  packs: readonly SkinPack[]
  elements: Readonly<Record<string, string>>
  tokens: Readonly<Record<string, string>>
  revision: number
  error: string | undefined
}

interface StoredCustomPack {
  id: string
  name: string
  tagline: string
  accent: string
  assets: Record<string, string>
}

interface StoredDocument {
  activeSkin: string
  style: SkinStyle
  elements: Record<string, string>
  tokens: Record<string, string>
  customPacks: StoredCustomPack[]
}

const MAID_ELEMENT_IDS = [
  'maid-left',
  'maid-right',
  'palace-light',
  'palace-dark',
  'chibi',
  'composer-frame',
] as const

const MAID_ELEMENTS: readonly SkinElementSpec[] = MAID_ELEMENT_IDS.map((id) => {
  const slot = slotById(id)!
  return { id: slot.id, labelZh: slot.labelZh, labelEn: slot.labelEn }
})

const CUSTOM_ELEMENTS: readonly SkinElementSpec[] = SKIN_ASSET_SLOTS.map(slot => ({
  id: slot.id,
  labelZh: slot.labelZh,
  labelEn: slot.labelEn,
}))

const MAID_TOKENS: readonly SkinTokenSpec[] = [
  { id: 'gold', labelZh: '金色强调', labelEn: 'Gold accent', cssVar: '--maid-gold', defaultValue: '#c5a468' },
]

const NONE_PACK: SkinPack = {
  id: NONE_SKIN_ID,
  name: '默认界面',
  nameEn: 'Default UI',
  tagline: '还原 DeepSeek Harness 原版外观',
  accent: '#4176e6',
  previewSrc: '',
  origin: 'builtin',
  elements: [],
  tokens: [],
}

const MAID_PACK: SkinPack = {
  id: MAID_ATELIER_SKIN_ID,
  name: '深海女仆工坊',
  nameEn: 'Abyssal Maid Atelier',
  tagline: '双女仆背景、深海蓝蕾丝界面与 Q 版侧栏',
  accent: '#c5a468',
  previewSrc: MAID_ATELIER_CHIBI,
  origin: 'builtin',
  elements: MAID_ELEMENTS,
  tokens: MAID_TOKENS,
}

const SABER_TOKENS: readonly SkinTokenSpec[] = [
  { id: 'gold', labelZh: '金色强调', labelEn: 'Gold accent', cssVar: '--maid-gold', defaultValue: SABER_GOLD },
]

const SABER_PACK: SkinPack = {
  id: SABER_SKIN_ID,
  name: '骑士王',
  nameEn: 'Saber',
  tagline: '阿尔托莉雅立绘、王庭昼夜与蓝金纹章',
  accent: SABER_GOLD,
  previewSrc: SABER_CHIBI,
  origin: 'builtin',
  elements: CUSTOM_ELEMENTS,
  tokens: SABER_TOKENS,
}

const DEFAULT_ASSETS: PackArt = {
  maidLeft: MAID_ATELIER_MAID_LEFT,
  maidRight: MAID_ATELIER_MAID_RIGHT,
  palaceLight: MAID_ATELIER_PALACE_LIGHT,
  palaceDark: MAID_ATELIER_PALACE_DARK,
  chibi: MAID_ATELIER_CHIBI,
  icon: MAID_ATELIER_ICON,
  bow: MAID_ATELIER_BOW_CLEAN,
  newSession: MAID_ATELIER_NEW_SESSION,
  sidebarSwag: MAID_ATELIER_SIDEBAR_SWAG,
  topTrim: MAID_ATELIER_TOP_TRIM_TILE,
  bottomTrim: MAID_ATELIER_BOTTOM_TRIM_TILE,
  bottomCrest: MAID_ATELIER_BOTTOM_CREST,
  sidebarCorner: MAID_ATELIER_SIDEBAR_CORNER,
  composerFrame: MAID_ATELIER_COMPOSER_FRAME,
  settingsFrame: MAID_ATELIER_SETTINGS_FRAME,
  workspaceRibbon: MAID_ATELIER_WORKSPACE_RIBBON,
  workspaceShield: MAID_ATELIER_WORKSPACE_SHIELD,
  brand: '',
}

const SABER_ASSETS: PackArt = {
  maidLeft: SABER_LEFT,
  maidRight: SABER_RIGHT,
  palaceLight: SABER_PALACE_LIGHT,
  palaceDark: SABER_PALACE_DARK,
  chibi: SABER_CHIBI,
  icon: SABER_ICON,
  bow: SABER_BOW,
  newSession: SABER_NEW_SESSION,
  sidebarSwag: SABER_SIDEBAR_SWAG,
  topTrim: SABER_TOP_TRIM,
  bottomTrim: SABER_BOTTOM_TRIM,
  bottomCrest: SABER_BOTTOM_CREST,
  sidebarCorner: SABER_SIDEBAR_CORNER,
  composerFrame: SABER_COMPOSER_FRAME,
  settingsFrame: SABER_SETTINGS_FRAME,
  workspaceRibbon: SABER_WORKSPACE_RIBBON,
  workspaceShield: SABER_WORKSPACE_SHIELD,
  brand: SABER_BRAND,
}

function isSkinStyle(value: unknown): value is SkinStyle {
  return SKIN_STYLES.some(style => style === value)
}

function isDataImageUri(value: string): boolean {
  return value.startsWith('data:image/') && value.includes(',')
}

function inspectDataImage(value: string, maxBytes: number): 'invalid-image' | 'image-too-large' | undefined {
  if (!isDataImageUri(value)) return 'invalid-image'
  const comma = value.indexOf(',')
  const payload = value.slice(comma + 1)
  const bytes = Math.ceil(payload.length * 0.75)
  if (bytes > maxBytes) return 'image-too-large'
  return undefined
}

function isAccent(value: string): boolean {
  return /^#[0-9A-Fa-f]{6}$/.test(value)
}

function readAssetMap(value: unknown): Record<string, string> {
  const assets: Record<string, string> = {}
  if (typeof value !== 'object' || value === null) return assets
  for (const [id, uri] of Object.entries(value as Record<string, unknown>)) {
    const slot = slotById(id)
    if (slot === undefined || typeof uri !== 'string') continue
    if (inspectDataImage(uri, MAX_ELEMENT_IMAGE_BYTES) !== undefined) continue
    assets[id] = uri
  }
  return assets
}

function readCustomPacks(value: unknown): StoredCustomPack[] {
  if (!Array.isArray(value)) return []
  const packs: StoredCustomPack[] = []
  const seen = new Set<string>(RESERVED_SKIN_IDS)
  for (const item of value) {
    if (typeof item !== 'object' || item === null) continue
    const record = item as Record<string, unknown>
    if (typeof record.id !== 'string' || record.id.length === 0 || seen.has(record.id)) continue
    if (typeof record.name !== 'string' || record.name.length === 0 || record.name.length > 40) continue
    const tagline = typeof record.tagline === 'string' ? record.tagline.slice(0, 80) : ''
    const accent = typeof record.accent === 'string' && isAccent(record.accent) ? record.accent : '#c5a468'
    seen.add(record.id)
    packs.push({
      id: record.id,
      name: record.name,
      tagline,
      accent,
      assets: readAssetMap(record.assets),
    })
  }
  return packs
}

function emptyDocument(): StoredDocument {
  return {
    activeSkin: MAID_ATELIER_SKIN_ID,
    style: 'full',
    elements: {},
    tokens: {},
    customPacks: [],
  }
}

function allocateCustomId(name: string, taken: ReadonlySet<string>): string {
  const base = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24)
  const prefix = base.length === 0 ? 'custom' : base
  if (!taken.has(prefix)) return prefix
  let n = 2
  while (taken.has(`${prefix}-${n}`)) n += 1
  return `${prefix}-${n}`
}

function toCustomSkinPack(pack: StoredCustomPack): SkinPack {
  return {
    id: pack.id,
    name: pack.name,
    nameEn: pack.name,
    tagline: pack.tagline,
    accent: pack.accent,
    previewSrc: pack.assets.preview ?? pack.assets.chibi ?? '',
    origin: 'custom',
    elements: CUSTOM_ELEMENTS,
    tokens: MAID_TOKENS,
  }
}

function pickAsset(source: Record<string, string>, id: string, fallback: string): string {
  return source[id] ?? fallback
}

function packArt(id: string): PackArt {
  return id === SABER_SKIN_ID ? SABER_ASSETS : DEFAULT_ASSETS
}

function packGold(id: string): string | undefined {
  return id === SABER_SKIN_ID ? SABER_GOLD : undefined
}

function resolveVisual(
  source: Record<string, string>,
  style: SkinStyle,
  gold: string | undefined,
  defaults: PackArt,
  packId: string,
): VisualAssets {
  return {
    maidLeft: pickAsset(source, 'maid-left', defaults.maidLeft),
    maidRight: pickAsset(source, 'maid-right', defaults.maidRight),
    palaceLight: pickAsset(source, 'palace-light', defaults.palaceLight),
    palaceDark: pickAsset(source, 'palace-dark', defaults.palaceDark),
    chibi: pickAsset(source, 'chibi', defaults.chibi),
    icon: pickAsset(source, 'icon', defaults.icon),
    bow: pickAsset(source, 'bow', defaults.bow),
    newSession: pickAsset(source, 'new-session', defaults.newSession),
    sidebarSwag: pickAsset(source, 'sidebar-swag', defaults.sidebarSwag),
    topTrim: pickAsset(source, 'top-trim', defaults.topTrim),
    bottomTrim: pickAsset(source, 'bottom-trim', defaults.bottomTrim),
    bottomCrest: pickAsset(source, 'bottom-crest', defaults.bottomCrest),
    sidebarCorner: pickAsset(source, 'sidebar-corner', defaults.sidebarCorner),
    composerFrame: pickAsset(source, 'composer-frame', defaults.composerFrame),
    settingsFrame: pickAsset(source, 'settings-frame', defaults.settingsFrame),
    workspaceRibbon: pickAsset(source, 'workspace-ribbon', defaults.workspaceRibbon),
    workspaceShield: pickAsset(source, 'workspace-shield', defaults.workspaceShield),
    brand: pickAsset(source, 'brand', defaults.brand),
    packId,
    style,
    gold,
  }
}

function readStored(storage: Storage): StoredDocument {
  const fallback = emptyDocument()
  const raw = storage.getItem(SKIN_STORAGE_KEY)
  if (raw === null) return fallback
  try {
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) return fallback
    const record = parsed as Record<string, unknown>
    const activeSkin = typeof record.activeSkin === 'string' && record.activeSkin.length > 0
      ? record.activeSkin
      : fallback.activeSkin
    const style = isSkinStyle(record.style) ? record.style : fallback.style
    const elements = readAssetMap(record.elements)
    const tokens: Record<string, string> = {}
    if (typeof record.tokens === 'object' && record.tokens !== null) {
      for (const [id, value] of Object.entries(record.tokens as Record<string, unknown>)) {
        if (typeof value === 'string' && value.length > 0 && value.length <= 64) tokens[id] = value
      }
    }
    return { activeSkin, style, elements, tokens, customPacks: readCustomPacks(record.customPacks) }
  } catch {
    return fallback
  }
}

function writeStored(storage: Storage, document: StoredDocument): void {
  storage.setItem(SKIN_STORAGE_KEY, JSON.stringify(document))
}

function resolveStorage(): Storage | undefined {
  try {
    return globalThis.localStorage
  } catch {
    return undefined
  }
}

/**
 * Catalog and preference owner for the skin manager.
 * @param storage - injectable store; omitted, uses `localStorage` when present.
 */
export class SkinRuntime {
  private readonly storage: Storage | undefined
  private readonly extraPacks: SkinPack[] = []
  private document: StoredDocument
  private revision = 0
  private error: string | undefined
  private snapshot: SkinSnapshot
  private readonly listeners = new Set<() => void>()

  constructor(storage: Storage | undefined = resolveStorage()) {
    this.storage = storage
    this.document = storage === undefined
      ? emptyDocument()
      : readStored(storage)
    if (!this.packs().some(pack => pack.id === this.document.activeSkin)) {
      this.document = { ...this.document, activeSkin: MAID_ATELIER_SKIN_ID }
    }
    this.snapshot = this.buildSnapshot()
  }

  /**
   * @returns the current immutable snapshot (stable until the next mutation).
   */
  getSnapshot(): SkinSnapshot {
    return this.snapshot
  }

  /**
   * Observable face for the settings-page `hooks.skin` compartment.
   * @returns getSnapshot/subscribe pair the slot renderer binds as `useSkin`.
   */
  observable(): { getSnapshot: () => SkinSnapshot; subscribe: (listener: () => void) => () => void } {
    return {
      getSnapshot: () => this.snapshot,
      subscribe: listener => this.subscribe(listener),
    }
  }

  /**
   * Observe snapshot replacements.
   * @param listener - invoked after each mutation.
   * @returns disposer removing this listener.
   */
  subscribe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }

  /**
   * Register an additional skin pack. Duplicate ids throw.
   * @param pack - catalog row; disposing removes it and falls back if it was active.
   * @returns disposer.
   */
  register(pack: Omit<SkinPack, 'origin'> & { origin?: SkinPackOrigin }): () => void {
    if (RESERVED_SKIN_IDS.has(pack.id)) {
      throw new Error(`skin "${pack.id}" is built in`)
    }
    if (this.packs().some(existing => existing.id === pack.id)) {
      throw new Error(`skin "${pack.id}" is already registered`)
    }
    const stored: SkinPack = { ...pack, origin: pack.origin ?? 'plugin' }
    this.extraPacks.push(stored)
    this.publish()
    return () => {
      const index = this.extraPacks.indexOf(stored)
      if (index < 0) return
      this.extraPacks.splice(index, 1)
      if (this.document.activeSkin === stored.id) {
        this.commit({ ...this.document, activeSkin: MAID_ATELIER_SKIN_ID })
        return
      }
      this.publish()
    }
  }

  /**
   * Persist a user-authored pack and select it.
   * @param input - name, optional tagline/accent, and slot-id data URIs.
   * @returns whether the pack was stored; false leaves the previous catalog and sets `error`.
   */
  createCustom(input: CustomSkinInput): boolean {
    const name = input.name.trim()
    if (name.length === 0 || name.length > 40) {
      this.error = 'invalid-name'
      this.publish()
      return false
    }
    const tagline = input.tagline.trim()
    if (tagline.length > 80) {
      this.error = 'invalid-tagline'
      this.publish()
      return false
    }
    const accent = input.accent.trim() === '' ? '#c5a468' : input.accent.trim()
    if (!isAccent(accent)) {
      this.error = 'invalid-token'
      this.publish()
      return false
    }
    const assets: Record<string, string> = {}
    for (const [id, uri] of Object.entries(input.assets)) {
      const slot = slotById(id)
      if (slot === undefined) {
        this.error = `unknown-element:${id}`
        this.publish()
        return false
      }
      const issue = inspectDataImage(uri, slot.maxBytes)
      if (issue !== undefined) {
        this.error = issue
        this.publish()
        return false
      }
      assets[id] = uri
    }
    const taken = new Set(this.packs().map(pack => pack.id))
    const pack: StoredCustomPack = {
      id: allocateCustomId(name, taken),
      name,
      tagline,
      accent,
      assets,
    }
    return this.commit({
      ...this.document,
      customPacks: [...this.document.customPacks, pack],
      activeSkin: pack.id,
    })
  }

  /**
   * Delete a user-authored pack. Built-in and plugin packs are rejected.
   * @param id - custom pack id.
   * @returns whether the pack was removed.
   */
  removeCustom(id: string): boolean {
    const index = this.document.customPacks.findIndex(pack => pack.id === id)
    if (index < 0) {
      this.error = `unknown-skin:${id}`
      this.publish()
      return false
    }
    const customPacks = this.document.customPacks.filter(pack => pack.id !== id)
    const activeSkin = this.document.activeSkin === id
      ? MAID_ATELIER_SKIN_ID
      : this.document.activeSkin
    return this.commit({ ...this.document, customPacks, activeSkin })
  }

  /**
   * @returns whether a visual session should be mounted (anything but Default UI).
   */
  isVisualActive(): boolean {
    const id = this.document.activeSkin
    if (id === NONE_SKIN_ID) return false
    if (id === MAID_ATELIER_SKIN_ID || id === SABER_SKIN_ID) return true
    return this.document.customPacks.some(pack => pack.id === id)
  }

  /**
   * @returns resolved images, style, and token overrides for the visual session.
   */
  getVisualAssets(): VisualAssets {
    const custom = this.activeCustom()
    if (custom !== undefined) {
      return resolveVisual(custom.assets, this.document.style, custom.accent, DEFAULT_ASSETS, custom.id)
    }
    const id = this.document.activeSkin
    const gold = this.document.tokens.gold ?? packGold(id)
    return resolveVisual(this.document.elements, this.document.style, gold, packArt(id), id)
  }

  /**
   * Select a catalog id. Unknown ids are rejected and the previous selection stands.
   * @param id - `none`, `maid-atelier`, a custom pack id, or a registered pack id.
   */
  setActive(id: string): void {
    if (!this.packs().some(pack => pack.id === id)) {
      this.error = `unknown-skin:${id}`
      this.publish()
      return
    }
    if (this.document.activeSkin === id) return
    this.commit({ ...this.document, activeSkin: id })
  }

  /**
   * Set the visual density for every atelier-based pack.
   * @param style - full chrome, characters-and-backdrop, or backdrop only.
   */
  setStyle(style: SkinStyle): void {
    if (this.document.style === style) return
    this.commit({ ...this.document, style })
  }

  /**
   * Replace or clear one image slot on the active pack.
   * @param id - element id from the active pack.
   * @param dataUri - `data:image/...` URI, or `null` to restore the pack default.
   */
  replaceElement(id: string, dataUri: string | null): void {
    const slot = slotById(id)
    if (slot === undefined) {
      this.error = `unknown-element:${id}`
      this.publish()
      return
    }
    const custom = this.activeCustom()
    if (custom !== undefined) {
      if (dataUri === null) {
        if (custom.assets[id] === undefined) return
        const assets = { ...custom.assets }
        delete assets[id]
        this.replaceCustom(custom.id, { ...custom, assets })
        return
      }
      const issue = inspectDataImage(dataUri, slot.maxBytes)
      if (issue !== undefined) {
        this.error = issue
        this.publish()
        return
      }
      this.replaceCustom(custom.id, { ...custom, assets: { ...custom.assets, [id]: dataUri } })
      return
    }
    if (dataUri === null) {
      if (this.document.elements[id] === undefined) return
      const elements = { ...this.document.elements }
      delete elements[id]
      this.commit({ ...this.document, elements })
      return
    }
    const issue = inspectDataImage(dataUri, MAX_ELEMENT_IMAGE_BYTES)
    if (issue !== undefined) {
      this.error = issue
      this.publish()
      return
    }
    this.commit({
      ...this.document,
      elements: { ...this.document.elements, [id]: dataUri },
    })
  }

  /**
   * Replace or clear one token on the active pack.
   * @param id - token id from the active pack.
   * @param value - CSS value, or `null` to restore the pack default.
   */
  setToken(id: string, value: string | null): void {
    if (!MAID_TOKENS.some(token => token.id === id)) {
      this.error = `unknown-token:${id}`
      this.publish()
      return
    }
    const custom = this.activeCustom()
    if (custom !== undefined) {
      if (id !== 'gold') return
      if (value === null) {
        this.replaceCustom(custom.id, { ...custom, accent: '#c5a468' })
        return
      }
      const trimmed = value.trim()
      if (!isAccent(trimmed)) {
        this.error = 'invalid-token'
        this.publish()
        return
      }
      this.replaceCustom(custom.id, { ...custom, accent: trimmed })
      return
    }
    if (value === null) {
      if (this.document.tokens[id] === undefined) return
      const tokens = { ...this.document.tokens }
      delete tokens[id]
      this.commit({ ...this.document, tokens })
      return
    }
    const trimmed = value.trim()
    if (trimmed.length === 0 || trimmed.length > 64 || /[;\n{}]/.test(trimmed)) {
      this.error = 'invalid-token'
      this.publish()
      return
    }
    this.commit({
      ...this.document,
      tokens: { ...this.document.tokens, [id]: trimmed },
    })
  }

  /** Restore pack defaults for images and tokens; keep the active skin and style. */
  resetCustomizations(): void {
    const custom = this.activeCustom()
    if (custom !== undefined) {
      if (Object.keys(custom.assets).length === 0 && custom.accent === '#c5a468') return
      this.replaceCustom(custom.id, { ...custom, assets: {}, accent: '#c5a468' })
      return
    }
    if (Object.keys(this.document.elements).length === 0 && Object.keys(this.document.tokens).length === 0) {
      return
    }
    this.commit({ ...this.document, elements: {}, tokens: {} })
  }

  private activeCustom(): StoredCustomPack | undefined {
    return this.document.customPacks.find(pack => pack.id === this.document.activeSkin)
  }

  private replaceCustom(id: string, next: StoredCustomPack): void {
    this.commit({
      ...this.document,
      customPacks: this.document.customPacks.map(pack => pack.id === id ? next : pack),
    })
  }

  private packs(): SkinPack[] {
    return [
      NONE_PACK,
      MAID_PACK,
      SABER_PACK,
      ...this.document.customPacks.map(toCustomSkinPack),
      ...this.extraPacks,
    ]
  }

  /**
   * Write `next` when storage accepts it; otherwise keep the previous document and set `storage-full`.
   * @param next - candidate document.
   * @returns whether the write landed.
   */
  private commit(next: StoredDocument): boolean {
    const previous = this.document
    this.document = next
    if (!this.write()) {
      this.document = previous
      this.publish()
      return false
    }
    this.error = undefined
    this.publish()
    return true
  }

  private write(): boolean {
    if (this.storage === undefined) return true
    try {
      writeStored(this.storage, this.document)
      return true
    } catch {
      this.error = 'storage-full'
      return false
    }
  }

  private buildSnapshot(): SkinSnapshot {
    const custom = this.activeCustom()
    const elements = custom?.assets ?? this.document.elements
    const tokens = custom === undefined
      ? this.document.tokens
      : { gold: custom.accent }
    return Object.freeze({
      activeSkin: this.document.activeSkin,
      style: this.document.style,
      packs: Object.freeze([...this.packs()]),
      elements: Object.freeze({ ...elements }),
      tokens: Object.freeze({ ...tokens }),
      revision: this.revision,
      error: this.error,
    })
  }

  private publish(): void {
    this.revision += 1
    this.snapshot = this.buildSnapshot()
    for (const listener of [...this.listeners]) listener()
  }
}

/**
 * Construct a runtime. Production apply uses the no-arg form.
 * @param storage - test double; omitted, uses `localStorage`.
 * @returns a new runtime.
 */
export function createSkinRuntime(storage?: Storage): SkinRuntime {
  return new SkinRuntime(storage)
}
