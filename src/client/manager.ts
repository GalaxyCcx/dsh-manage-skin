/**
 * Optional Settings-page contribution. Visual apply does not wait on slots or
 * locale; this injector runs once those services exist.
 */

import type { Context } from '@deepseek-ai/cordis'
import { en, zh } from './locales.ts'
import { SkinManagerSection } from './SkinManagerSection.tsx'
import type { CustomSkinInput, SkinRuntime } from './runtime.ts'

const NS = 'settings.skins'

interface LocaleService {
  register: (ns: string, dicts: { zh: Record<string, string>; en: Record<string, string> }) => () => void
  bind: (ns: string) => (key: string) => string
}

interface SlotsService {
  inject: (name: string, factory: () => unknown) => void
  register: (options: Record<string, unknown>, component: unknown) => unknown
}

interface ManagerContext extends Context {
  locale: LocaleService
  slots: SlotsService
}

/**
 * Register the Skin manager settings section when the settings shell is present.
 * @param ctx - client context; no-ops when `inject` is absent (unit-test fakes).
 * @param runtime - shared catalog/preference owner.
 */
export function registerSkinManager(ctx: Context, runtime: SkinRuntime): void {
  if (typeof ctx.inject !== 'function') return
  ctx.inject(['slots', 'locale'], (ui: ManagerContext) => {
    ui.effect(
      () => ui.locale.register(NS, { zh, en }),
      'ui-skin-maid-atelier: settings dictionaries',
    )
    const t = ui.locale.bind(NS)
    ui.slots.inject('settings.section', () => ui.slots.register({
      name: 'settings.section',
      id: 'skins',
      order: 25,
      label: () => t('nav'),
      locale: NS,
      inject: () => ({
        hooks: { skin: runtime.observable() },
        setActive: (id: string) => { runtime.setActive(id) },
        setStyle: (style: 'full' | 'characters' | 'minimal') => { runtime.setStyle(style) },
        replaceElement: (id: string, dataUri: string | null) => { runtime.replaceElement(id, dataUri) },
        setToken: (id: string, value: string | null) => { runtime.setToken(id, value) },
        resetCustomizations: () => { runtime.resetCustomizations() },
        createCustom: (input: CustomSkinInput) => runtime.createCustom(input),
        removeCustom: (id: string) => runtime.removeCustom(id),
      }),
    }, SkinManagerSection))
  })
}
