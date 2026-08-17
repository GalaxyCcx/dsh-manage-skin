import { clientBundle } from './build/tsdown.client.ts'

export default clientBundle('dsh-manage-skin', ['src/index.ts'], {
  portableCssModuleIds: true,
})
