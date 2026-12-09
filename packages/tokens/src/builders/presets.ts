import { foundationRefs } from '../system/index.ts'

/**
 * Shared 5-step (xs..xl) control sizing tokens used by Button and Field.
 */
export function buildControlGeometry() {
  return {
    height: foundationRefs.refDimensionMap({
      xs: 'pd.system.size.control.xs',
      sm: 'pd.system.size.control.sm',
      md: 'pd.system.size.control.md',
      lg: 'pd.system.size.control.lg',
      xl: 'pd.system.size.control.xl'
    }),
    'padding-x': foundationRefs.refDimensionMap({
      xs: 'pd.system.spacing.xs',
      sm: 'pd.system.spacing.sm',
      md: 'pd.system.spacing.md',
      lg: 'pd.system.spacing.lg',
      xl: 'pd.system.spacing.xl'
    }),
    gap: foundationRefs.refDimensionMap({
      xs: 'pd.system.spacing.2xs',
      sm: 'pd.system.spacing.xs',
      md: 'pd.system.spacing.xs',
      lg: 'pd.system.spacing.sm',
      xl: 'pd.system.spacing.sm'
    }),
    radius: foundationRefs.refDimensionMap({
      xs: 'pd.system.radius.2xs',
      sm: 'pd.system.radius.xs',
      md: 'pd.system.radius.sm',
      lg: 'pd.system.radius.md',
      xl: 'pd.system.radius.lg'
    })
  }
}
