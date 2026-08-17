/**
 * Settings page for the skin catalog, style variants, and element overrides.
 * The slot renderer binds `hooks.skin` as `useSkin` and the remaining inject
 * fields as props; this file never reaches ctx.
 */

import { useRef, useState } from 'react'
import { SKIN_ASSET_SLOTS, type SkinAssetSlot } from './asset-slots.ts'
import type { SkinManagerKey } from './locales.ts'
import { prepareSlotImage } from './prepare-image.ts'
import type { CustomSkinInput, SkinSnapshot, SkinStyle } from './runtime.ts'
import css from './SkinManagerSection.module.css'

/** Registration-side business face for the Skin manager section. */
export interface SkinManagerInjected {
  hooks: {
    /** Live catalog and customization snapshot. */
    skin: {
      getSnapshot: () => SkinSnapshot
      subscribe: (listener: () => void) => () => void
    }
  }
  setActive: (id: string) => void
  setStyle: (style: SkinStyle) => void
  replaceElement: (id: string, dataUri: string | null) => void
  setToken: (id: string, value: string | null) => void
  resetCustomizations: () => void
  createCustom: (input: CustomSkinInput) => boolean
  removeCustom: (id: string) => boolean
}

interface SkinManagerSectionProps extends SkinManagerInjected {
  t: (key: SkinManagerKey) => string
  useSkin: <T>(selector: (snapshot: SkinSnapshot) => T) => T
}

const STYLES: readonly { id: SkinStyle; label: SkinManagerKey; hint: SkinManagerKey }[] = [
  { id: 'full', label: 'style.full', hint: 'style.fullHint' },
  { id: 'characters', label: 'style.characters', hint: 'style.charactersHint' },
  { id: 'minimal', label: 'style.minimal', hint: 'style.minimalHint' },
]

const SCENE_SLOTS = SKIN_ASSET_SLOTS.filter(slot => slot.group === 'scene')
const CHROME_SLOTS = SKIN_ASSET_SLOTS.filter(slot => slot.group === 'chrome')

function errorKey(error: string | undefined): SkinManagerKey | undefined {
  if (error === undefined) return undefined
  const code = error.split(':')[0]
  if (code === 'unknown-skin') return 'error.unknown-skin'
  if (code === 'unknown-element') return 'error.unknown-element'
  if (code === 'unknown-token') return 'error.unknown-token'
  if (code === 'invalid-image') return 'error.invalid-image'
  if (code === 'image-too-large') return 'error.image-too-large'
  if (code === 'invalid-token') return 'error.invalid-token'
  if (code === 'invalid-name') return 'error.invalid-name'
  if (code === 'invalid-tagline') return 'error.invalid-tagline'
  if (code === 'storage-full') return 'error.storage-full'
  return undefined
}

function slotHint(slot: SkinAssetSlot, locale: string): string {
  return locale.startsWith('en') ? slot.hintEn : slot.hintZh
}

function slotLabel(slot: SkinAssetSlot, locale: string): string {
  return locale.startsWith('en') ? slot.labelEn : slot.labelZh
}

function activeLocale(t: (key: SkinManagerKey) => string): string {
  return t('nav') === 'Skins' ? 'en' : 'zh'
}

/**
 * Render the Skin manager settings section.
 * @param props - locale seat, snapshot hook, and mutation callbacks.
 */
export function SkinManagerSection({
  t,
  useSkin,
  setActive,
  setStyle,
  replaceElement,
  setToken,
  resetCustomizations,
  createCustom,
  removeCustom,
}: SkinManagerSectionProps) {
  const snapshot = useSkin(value => value)
  const pack = snapshot.packs.find(item => item.id === snapshot.activeSkin)
  const showStudio = pack !== undefined && pack.elements.length > 0
  const customActive = pack?.origin === 'custom'
  const message = errorKey(snapshot.error)
  const fileRefs = useRef<Record<string, HTMLInputElement | null>>({})
  const [creating, setCreating] = useState(false)
  const [confirmRemove, setConfirmRemove] = useState(false)
  const [studioError, setStudioError] = useState<SkinManagerKey | undefined>(undefined)
  const [slotErrors, setSlotErrors] = useState<Partial<Record<string, SkinManagerKey>>>({})
  const locale = activeLocale(t)
  const banner = studioError ?? message

  if (creating) {
    return (
      <CreateSkinForm
        t={t}
        locale={locale}
        error={message}
        onCancel={() => { setCreating(false) }}
        onSubmit={(input) => {
          if (createCustom(input)) setCreating(false)
        }}
      />
    )
  }

  return (
    <div className={css.section}>
      <h2 className={css.heading}>{t('title')}</h2>
      <p className={css.intro}>{t('intro')}</p>

      <section className={css.group}>
        <h3 className={css.groupHead}>{t('catalog')}</h3>
        <ul className={css.cards}>
          {snapshot.packs.map((item) => {
            const active = item.id === snapshot.activeSkin
            return (
              <li key={item.id}>
                <button
                  type="button"
                  className={active ? `${css.card} ${css.cardActive}` : css.card}
                  aria-pressed={active}
                  onClick={() => { setActive(item.id) }}
                >
                  {item.previewSrc === ''
                    ? <span className={css.previewEmpty} />
                    : <img className={css.preview} src={item.previewSrc} alt="" />}
                  <p className={css.name}>{item.name}</p>
                  <p className={css.tagline}>{item.tagline}</p>
                  {active ? <p className={css.badge}>{t('using')}</p> : null}
                </button>
              </li>
            )
          })}
          <li>
            <button
              type="button"
              className={`${css.card} ${css.addCard}`}
              onClick={() => { setCreating(true) }}
            >
              <span className={css.addMark} aria-hidden="true">+</span>
              <p className={css.name}>{t('add')}</p>
              <p className={css.tagline}>{t('addHint')}</p>
            </button>
          </li>
        </ul>
      </section>

      {showStudio && pack !== undefined ? (
        <>
          <section className={css.group}>
            <h3 className={css.groupHead}>{t('style')}</h3>
            <div className={css.styles}>
              {STYLES.map(row => (
                <button
                  key={row.id}
                  type="button"
                  className={snapshot.style === row.id ? `${css.styleButton} ${css.styleActive}` : css.styleButton}
                  aria-pressed={snapshot.style === row.id}
                  onClick={() => { setStyle(row.id) }}
                >
                  <span className={css.styleLabel}>{t(row.label)}</span>
                  <span className={css.styleHint}>{t(row.hint)}</span>
                </button>
              ))}
            </div>
          </section>

          <section className={css.group}>
            <h3 className={css.groupHead}>{t('elements')}</h3>
            <p className={css.hint}>{t('elementsHint')}</p>
            <ul className={css.slots}>
              {pack.elements.map((element) => {
                const slot = SKIN_ASSET_SLOTS.find(item => item.id === element.id)
                const thumb = snapshot.elements[element.id]
                  ?? (element.id === 'chibi' ? pack.previewSrc : '')
                return (
                  <li key={element.id} className={css.slot}>
                    {thumb === ''
                      ? <span className={css.thumb} />
                      : <img className={css.thumb} src={thumb} alt="" />}
                    <div>
                      <p className={css.slotName}>{locale.startsWith('en') ? element.labelEn : element.labelZh}</p>
                      {slot !== undefined
                        ? <p className={css.slotHint}>{slotHint(slot, locale)}</p>
                        : null}
                      {slotErrors[element.id] !== undefined
                        ? <p className={css.slotError}>{t(slotErrors[element.id]!)}</p>
                        : null}
                    </div>
                    <div className={css.slotActions}>
                      <input
                        ref={(node) => { fileRefs.current[element.id] = node }}
                        className={css.file}
                        type="file"
                        accept="image/*"
                        onChange={(event) => {
                          const file = event.target.files?.[0]
                          event.target.value = ''
                          if (file === undefined) return
                          void prepareSlotImage(file, slot?.maxBytes ?? 2 * 1024 * 1024).then((prepared) => {
                            if ('error' in prepared) {
                              const key = errorKey(prepared.error)
                              if (key !== undefined) {
                                setSlotErrors(current => ({ ...current, [element.id]: key }))
                              }
                              return
                            }
                            setSlotErrors((current) => {
                              const next = { ...current }
                              delete next[element.id]
                              return next
                            })
                            setStudioError(undefined)
                            replaceElement(element.id, prepared.uri)
                          })
                        }}
                      />
                      <button
                        type="button"
                        className={css.action}
                        onClick={() => { fileRefs.current[element.id]?.click() }}
                      >
                        {t('replace')}
                      </button>
                      {snapshot.elements[element.id] !== undefined ? (
                        <button
                          type="button"
                          className={css.action}
                          onClick={() => { replaceElement(element.id, null) }}
                        >
                          {t('restore')}
                        </button>
                      ) : null}
                    </div>
                  </li>
                )
              })}
            </ul>
          </section>

          <section className={css.group}>
            <h3 className={css.groupHead}>{t('tokens')}</h3>
            {pack.tokens.map((token) => {
              const value = snapshot.tokens[token.id] ?? token.defaultValue
              return (
                <label key={token.id} className={css.tokenRow}>
                  <span>{locale.startsWith('en') ? token.labelEn : token.labelZh}</span>
                  <input
                    className={css.color}
                    type="color"
                    value={value}
                    onChange={(event) => { setToken(token.id, event.target.value) }}
                  />
                  {snapshot.tokens[token.id] !== undefined && snapshot.tokens[token.id] !== token.defaultValue ? (
                    <button
                      type="button"
                      className={css.action}
                      onClick={() => { setToken(token.id, null) }}
                    >
                      {t('restore')}
                    </button>
                  ) : null}
                </label>
              )
            })}
          </section>

          <div className={css.formActions}>
            <button type="button" className={css.action} onClick={() => { resetCustomizations() }}>
              {t('reset')}
            </button>
            {customActive ? (
              confirmRemove ? (
                <button
                  type="button"
                  className={`${css.action} ${css.danger}`}
                  onClick={() => {
                    removeCustom(pack.id)
                    setConfirmRemove(false)
                  }}
                >
                  {t('removeConfirm')}
                </button>
              ) : (
                <button type="button" className={css.action} onClick={() => { setConfirmRemove(true) }}>
                  {t('remove')}
                </button>
              )
            ) : null}
          </div>
        </>
      ) : null}

      {banner !== undefined ? <p className={css.error}>{t(banner)}</p> : null}
    </div>
  )
}

interface CreateSkinFormProps {
  t: (key: SkinManagerKey) => string
  locale: string
  error: SkinManagerKey | undefined
  onCancel: () => void
  onSubmit: (input: CustomSkinInput) => void
}

function CreateSkinForm({ t, locale, error, onCancel, onSubmit }: CreateSkinFormProps) {
  const [name, setName] = useState('')
  const [tagline, setTagline] = useState('')
  const [accent, setAccent] = useState('#c5a468')
  const [assets, setAssets] = useState<Record<string, string>>({})
  const [localError, setLocalError] = useState<SkinManagerKey | undefined>(undefined)
  const fileRefs = useRef<Record<string, HTMLInputElement | null>>({})

  const assignFile = (slot: SkinAssetSlot, file: File | undefined): void => {
    if (file === undefined) return
    void prepareSlotImage(file, slot.maxBytes).then((prepared) => {
      if ('error' in prepared) {
        const key = errorKey(prepared.error)
        if (key !== undefined) setLocalError(key)
        return
      }
      setLocalError(undefined)
      setAssets(current => ({ ...current, [slot.id]: prepared.uri }))
    })
  }

  return (
    <div className={css.section}>
      <h2 className={css.heading}>{t('createTitle')}</h2>
      <p className={css.intro}>{t('createIntro')}</p>

      <label className={css.field}>
        <span className={css.fieldLabel}>{t('fieldName')}</span>
        <span className={css.fieldHint}>{t('fieldNameHint')}</span>
        <input
          className={css.fieldInput}
          value={name}
          maxLength={40}
          onChange={(event) => { setName(event.target.value) }}
        />
      </label>

      <label className={css.field}>
        <span className={css.fieldLabel}>{t('fieldTagline')}</span>
        <span className={css.fieldHint}>{t('fieldTaglineHint')}</span>
        <input
          className={css.fieldInput}
          value={tagline}
          maxLength={80}
          onChange={(event) => { setTagline(event.target.value) }}
        />
      </label>

      <label className={css.field}>
        <span className={css.fieldLabel}>{t('fieldAccent')}</span>
        <span className={css.fieldHint}>{t('fieldAccentHint')}</span>
        <input
          className={css.color}
          type="color"
          value={accent}
          onChange={(event) => { setAccent(event.target.value) }}
        />
      </label>

      <AssetGroup
        title={t('assetsScene')}
        slots={SCENE_SLOTS}
        locale={locale}
        assets={assets}
        t={t}
        fileRefs={fileRefs}
        onPick={assignFile}
        onClear={(id) => {
          setAssets((current) => {
            const next = { ...current }
            delete next[id]
            return next
          })
        }}
      />
      <AssetGroup
        title={t('assetsChrome')}
        slots={CHROME_SLOTS}
        locale={locale}
        assets={assets}
        t={t}
        fileRefs={fileRefs}
        onPick={assignFile}
        onClear={(id) => {
          setAssets((current) => {
            const next = { ...current }
            delete next[id]
            return next
          })
        }}
      />

      {localError !== undefined ? <p className={css.error}>{t(localError)}</p> : null}
      {error !== undefined ? <p className={css.error}>{t(error)}</p> : null}

      <div className={css.formActions}>
        <button
          type="button"
          className={css.action}
          onClick={() => {
            onSubmit({ name, tagline, accent, assets })
          }}
        >
          {t('submit')}
        </button>
        <button type="button" className={css.action} onClick={onCancel}>
          {t('cancel')}
        </button>
      </div>
    </div>
  )
}

interface AssetGroupProps {
  title: string
  slots: readonly SkinAssetSlot[]
  locale: string
  assets: Record<string, string>
  t: (key: SkinManagerKey) => string
  fileRefs: { current: Record<string, HTMLInputElement | null> }
  onPick: (slot: SkinAssetSlot, file: File | undefined) => void
  onClear: (id: string) => void
}

function AssetGroup({ title, slots, locale, assets, t, fileRefs, onPick, onClear }: AssetGroupProps) {
  return (
    <section className={css.group}>
      <h3 className={css.groupHead}>{title}</h3>
      <ul className={css.slots}>
        {slots.map((slot) => {
          const thumb = assets[slot.id] ?? ''
          return (
            <li key={slot.id} className={css.slotWide}>
              {thumb === ''
                ? <span className={css.thumb} />
                : <img className={css.thumb} src={thumb} alt="" />}
              <div>
                <p className={css.slotName}>
                  {slotLabel(slot, locale)}
                  {slot.recommended ? <span className={css.badge}>{locale.startsWith('en') ? 'Recommended' : '建议上传'}</span> : null}
                </p>
                <p className={css.slotHint}>{slotHint(slot, locale)}</p>
              </div>
              <div className={css.slotActions}>
                <input
                  ref={(node) => { fileRefs.current[slot.id] = node }}
                  className={css.file}
                  type="file"
                  accept="image/*"
                  onChange={(event) => {
                    const file = event.target.files?.[0]
                    event.target.value = ''
                    onPick(slot, file)
                  }}
                />
                <button
                  type="button"
                  className={css.action}
                  onClick={() => { fileRefs.current[slot.id]?.click() }}
                >
                  {t('upload')}
                </button>
                {thumb !== '' ? (
                  <button type="button" className={css.action} onClick={() => { onClear(slot.id) }}>
                    {t('clear')}
                  </button>
                ) : null}
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
