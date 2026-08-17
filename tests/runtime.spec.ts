// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import {
  createSkinRuntime,
  MAID_ATELIER_SKIN_ID,
  MAX_ELEMENT_IMAGE_BYTES,
  NONE_SKIN_ID,
  SABER_GOLD,
  SABER_SKIN_ID,
  SKIN_STORAGE_KEY,
} from '../src/client/runtime.ts'

afterEach(() => {
  localStorage.clear()
})

describe('SkinRuntime', () => {
  it('defaults to the maid-atelier pack and persists selection', () => {
    const runtime = createSkinRuntime()
    expect(runtime.getSnapshot().activeSkin).toBe(MAID_ATELIER_SKIN_ID)
    expect(runtime.isVisualActive()).toBe(true)
    expect(runtime.getVisualAssets().brand).toBe('')
    expect(runtime.getVisualAssets().packId).toBe(MAID_ATELIER_SKIN_ID)

    runtime.setActive(NONE_SKIN_ID)
    expect(runtime.isVisualActive()).toBe(false)
    expect(JSON.parse(localStorage.getItem(SKIN_STORAGE_KEY)!).activeSkin).toBe(NONE_SKIN_ID)

    const reloaded = createSkinRuntime()
    expect(reloaded.getSnapshot().activeSkin).toBe(NONE_SKIN_ID)
  })

  it('rejects an unknown catalog id without changing the selection', () => {
    const runtime = createSkinRuntime()
    runtime.setActive('nope')
    expect(runtime.getSnapshot().activeSkin).toBe(MAID_ATELIER_SKIN_ID)
    expect(runtime.getSnapshot().error).toBe('unknown-skin:nope')
  })

  it('stores a data-image override and restores the pack default', () => {
    const runtime = createSkinRuntime()
    const uri = 'data:image/png;base64,QQ=='
    runtime.replaceElement('maid-left', uri)
    expect(runtime.getVisualAssets().maidLeft).toBe(uri)

    runtime.replaceElement('maid-left', null)
    expect(runtime.getVisualAssets().maidLeft).not.toBe(uri)
    expect(runtime.getSnapshot().elements['maid-left']).toBeUndefined()
  })

  it('rejects a remote URL and an oversized image', () => {
    const runtime = createSkinRuntime()
    runtime.replaceElement('maid-left', 'https://example.invalid/maid.png')
    expect(runtime.getSnapshot().error).toBe('invalid-image')

    const huge = `data:image/png;base64,${'A'.repeat(Math.ceil(MAX_ELEMENT_IMAGE_BYTES * 4 / 3) + 4)}`
    runtime.replaceElement('maid-left', huge)
    expect(runtime.getSnapshot().error).toBe('image-too-large')
  })

  it('registers a future pack and falls back when that pack is disposed', () => {
    const runtime = createSkinRuntime()
    const dispose = runtime.register({
      id: 'harbor',
      name: '夕港',
      nameEn: 'Harbor',
      tagline: 'later pack',
      accent: '#ff8800',
      previewSrc: '',
      elements: [],
      tokens: [],
    })
    runtime.setActive('harbor')
    expect(runtime.getSnapshot().activeSkin).toBe('harbor')
    dispose()
    expect(runtime.getSnapshot().activeSkin).toBe(MAID_ATELIER_SKIN_ID)
    expect(runtime.getSnapshot().packs.some(pack => pack.id === 'harbor')).toBe(false)
  })

  it('persists a custom pack and uses its art in the visual assets', () => {
    const runtime = createSkinRuntime()
    const uri = 'data:image/png;base64,QQ=='
    expect(runtime.createCustom({
      name: '港湾',
      tagline: 'dusk',
      accent: '#ff8800',
      assets: { 'maid-left': uri },
    })).toBe(true)
    expect(runtime.getSnapshot().activeSkin).toBe('custom')
    expect(runtime.getSnapshot().packs.find(pack => pack.id === 'custom')?.origin).toBe('custom')
    expect(runtime.isVisualActive()).toBe(true)
    expect(runtime.getVisualAssets().maidLeft).toBe(uri)
    expect(runtime.getVisualAssets().gold).toBe('#ff8800')

    const reloaded = createSkinRuntime()
    expect(reloaded.getSnapshot().activeSkin).toBe('custom')
    expect(reloaded.getVisualAssets().maidLeft).toBe(uri)
  })

  it('rejects an empty name and deletes a custom pack', () => {
    const runtime = createSkinRuntime()
    expect(runtime.createCustom({ name: '  ', tagline: '', accent: '#c5a468', assets: {} })).toBe(false)
    expect(runtime.getSnapshot().error).toBe('invalid-name')

    expect(runtime.createCustom({ name: 'Harbor', tagline: '', accent: '#c5a468', assets: {} })).toBe(true)
    const id = runtime.getSnapshot().activeSkin
    expect(id).toBe('harbor')
    expect(runtime.removeCustom(id)).toBe(true)
    expect(runtime.getSnapshot().activeSkin).toBe(MAID_ATELIER_SKIN_ID)
    expect(runtime.getSnapshot().packs.some(pack => pack.id === id)).toBe(false)
  })

  it('rejects a custom preview larger than the slot cap', () => {
    const runtime = createSkinRuntime()
    const huge = `data:image/png;base64,${'A'.repeat(Math.ceil(200 * 1024 * 4 / 3) + 4)}`
    expect(runtime.createCustom({
      name: 'Wide',
      tagline: '',
      accent: '#c5a468',
      assets: { preview: huge },
    })).toBe(false)
    expect(runtime.getSnapshot().error).toBe('image-too-large')
  })

  it('lists the saber pack and resolves its art when selected', () => {
    const runtime = createSkinRuntime()
    const maidChibi = runtime.getVisualAssets().chibi
    expect(runtime.getSnapshot().packs.some(pack => pack.id === SABER_SKIN_ID)).toBe(true)
    runtime.setActive(SABER_SKIN_ID)
    expect(runtime.isVisualActive()).toBe(true)
    expect(runtime.getVisualAssets().chibi).not.toBe(maidChibi)
    expect(runtime.getVisualAssets().brand).not.toBe('')
    expect(runtime.getVisualAssets().packId).toBe(SABER_SKIN_ID)
    expect(runtime.getVisualAssets().gold).toBe(SABER_GOLD)
  })

  it('overlays a replaced left character on the saber pack', () => {
    const runtime = createSkinRuntime()
    runtime.setActive(SABER_SKIN_ID)
    const uri = 'data:image/png;base64,QQ=='
    const before = runtime.getVisualAssets().maidLeft
    runtime.replaceElement('maid-left', uri)
    expect(runtime.getVisualAssets().maidLeft).toBe(uri)
    runtime.replaceElement('maid-left', null)
    expect(runtime.getVisualAssets().maidLeft).toBe(before)
  })
})
