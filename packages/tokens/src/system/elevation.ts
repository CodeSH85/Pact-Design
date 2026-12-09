import { createShadowToken } from '../builders/index.ts'
import { globalRefs, type GlobalRefPath } from '../global/index.ts'

type ElevationLevel = 'xs' | 'sm' | 'md' | 'lg' | 'xl'

function buildElevationShadow(
  level: ElevationLevel,
  cfg: {
    offsetX: GlobalRefPath<'dimension'>
    offsetY: GlobalRefPath<'dimension'>
    blur: GlobalRefPath<'dimension'>
    spread: GlobalRefPath<'dimension'>
  }
) {
  return createShadowToken({
    offsetX: `{${cfg.offsetX}}`,
    offsetY: `{${cfg.offsetY}}`,
    blur: `{${cfg.blur}}`,
    spread: `{${cfg.spread}}`,
    color: `{pd.system.color.shadow.${level}}`
  })
}

export const systemElevation = {
  xs: buildElevationShadow('xs', {
    offsetX: 'pd.global.elevation.offset.00',
    offsetY: 'pd.global.elevation.offset.01',
    blur: 'pd.global.elevation.blur.01',
    spread: 'pd.global.elevation.spread.00'
  }),
  sm: buildElevationShadow('sm', {
    offsetX: 'pd.global.elevation.offset.00',
    offsetY: 'pd.global.elevation.offset.02',
    blur: 'pd.global.elevation.blur.02',
    spread: 'pd.global.elevation.spread.00'
  }),
  md: buildElevationShadow('md', {
    offsetX: 'pd.global.elevation.offset.00',
    offsetY: 'pd.global.elevation.offset.03',
    blur: 'pd.global.elevation.blur.03',
    spread: 'pd.global.elevation.spread.inset-01'
  }),
  lg: buildElevationShadow('lg', {
    offsetX: 'pd.global.elevation.offset.00',
    offsetY: 'pd.global.elevation.offset.04',
    blur: 'pd.global.elevation.blur.04',
    spread: 'pd.global.elevation.spread.inset-02'
  }),
  xl: buildElevationShadow('xl', {
    offsetX: 'pd.global.elevation.offset.00',
    offsetY: 'pd.global.elevation.offset.05',
    blur: 'pd.global.elevation.blur.05',
    spread: 'pd.global.elevation.spread.inset-03'
  }),
  focus: {
    $root: createShadowToken({
      offsetX: '{pd.global.elevation.offset.00}',
      offsetY: '{pd.global.elevation.offset.00}',
      blur: '{pd.global.elevation.blur.00}',
      spread: '{pd.global.elevation.spread.03}',
      color: '{pd.system.color.border.focus.halo}'
    }),
    danger: createShadowToken({
      offsetX: '{pd.global.elevation.offset.00}',
      offsetY: '{pd.global.elevation.offset.00}',
      blur: '{pd.global.elevation.blur.00}',
      spread: '{pd.global.elevation.spread.03}',
      color: '{pd.system.color.border.focus.danger-halo}'
    })
  },
  z: globalRefs.refNumberMap({
    base: 'pd.global.elevation.z-index.00',
    docked: 'pd.global.elevation.z-index.01',
    dropdown: 'pd.global.elevation.z-index.02',
    sticky: 'pd.global.elevation.z-index.03',
    drawer: 'pd.global.elevation.z-index.04',
    modal: 'pd.global.elevation.z-index.05',
    popover: 'pd.global.elevation.z-index.06',
    toast: 'pd.global.elevation.z-index.07'
  })
} as const
