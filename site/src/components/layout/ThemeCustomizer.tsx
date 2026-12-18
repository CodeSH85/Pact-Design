import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import {
  Button,
  Chip,
  Popover,
  Separator,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  TooltipTrigger,
  toast
} from '@pact-design/react'
import {
  RiCheckLine,
  RiFileCopyLine,
  RiPaletteLine,
  RiRestartLine
} from '@remixicon/react'
import {
  applySiteTheme,
  buildSiteThemeCss,
  DEFAULT_SITE_THEME,
  EXPOSED_THEME_VARS,
  isDefaultSiteTheme,
  ROLE_PRESETS,
  SURFACE_PRESETS,
  type SiteThemeSelection
} from '../../utils/site-theme'
import { setPreviewDensity, usePreviewDensity } from '../../utils/preview-density'
import { setPreviewDirection, usePreviewDirection } from '../../utils/preview-direction'

interface SwatchOption {
  id: string
  label: string
  swatchColor: string
  contrastColor?: string
}

interface SwatchGroupProps {
  title: string
  activeLabel: string
  options: ReadonlyArray<SwatchOption>
  selectedId: string
  columns?: 5 | 6
  onSelect: (id: string) => void
}

function SwatchGroup({
  title,
  activeLabel,
  options,
  selectedId,
  columns = 5,
  onSelect
}: SwatchGroupProps) {
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([])

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const count = options.length
    if (count === 0) return
    let nextIndex = -1
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = (index + 1) % count
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = (index - 1 + count) % count
    } else if (event.key === 'Home') {
      nextIndex = 0
    } else if (event.key === 'End') {
      nextIndex = count - 1
    }
    if (nextIndex < 0) return
    event.preventDefault()
    onSelect(options[nextIndex].id)
    buttonRefs.current[nextIndex]?.focus()
  }

  return (
    <div className="flex flex-col gap-xs">
      <div className="flex items-center justify-between">
        <span className="text-label-xs font-medium text-fg">{title}</span>
        <span className="text-caption-sm text-fg-subtle">{activeLabel}</span>
      </div>
      <div
        className={`grid ${columns === 6 ? 'grid-cols-6' : 'grid-cols-5'} gap-xs`}
        role="radiogroup"
        aria-label={title}
      >
        {options.map((opt, index) => {
          const isSelected = opt.id === selectedId
          return (
            <TooltipTrigger key={opt.id} delay={400}>
              <button
                ref={(el) => {
                  buttonRefs.current[index] = el
                }}
                type="button"
                role="radio"
                tabIndex={isSelected ? 0 : -1}
                aria-checked={isSelected}
                aria-label={`${title}: ${opt.label}`}
                onClick={() => onSelect(opt.id)}
                onKeyDown={(event) => handleKeyDown(event, index)}
                className={[
                  'w-7 h-7 rounded-full cursor-pointer transition-transform border-sm',
                  'flex items-center justify-center p-0 mx-auto',
                  'focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-focus focus-visible:outline-offset-2',
                  isSelected
                    ? 'ring-2 ring-focus ring-offset-2 ring-offset-base border-transparent scale-105'
                    : 'border-default hover:scale-110'
                ].join(' ')}
                style={{ backgroundColor: opt.swatchColor }}
              >
                {isSelected && (
                  <RiCheckLine
                    className="w-3.5 h-3.5 drop-shadow-xs"
                    style={{ color: opt.contrastColor ?? 'var(--pd-system-color-fg-on-solid)' }}
                    aria-hidden="true"
                  />
                )}
              </button>
              <Tooltip>{opt.label}</Tooltip>
            </TooltipTrigger>
          )
        })}
      </div>
    </div>
  )
}

export function ThemeCustomizer() {
  const [selection, setSelection] = useState<SiteThemeSelection>(DEFAULT_SITE_THEME)
  const [copied, setCopied] = useState(false)
  const density = usePreviewDensity()
  const direction = usePreviewDirection()

  useEffect(() => {
    applySiteTheme(selection)
  }, [selection])

  const isDefault = isDefaultSiteTheme(selection)
  const primaryLabel = ROLE_PRESETS.find((p) => p.id === selection.primary)?.label ?? selection.primary
  const secondaryLabel = ROLE_PRESETS.find((p) => p.id === selection.secondary)?.label ?? selection.secondary
  const surfaceLabel = SURFACE_PRESETS.find((p) => p.id === selection.surface)?.label ?? selection.surface

  const handleCopyCss = async() => {
    const css = buildSiteThemeCss(selection) || '/* Using default Pact Design theme tokens */'
    try {
      await navigator.clipboard.writeText(css)
      setCopied(true)
      toast.success('已複製主題 CSS 變數', undefined, { timeout: 1800 })
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      toast.danger('無法寫入剪貼簿', undefined, { timeout: 2000 })
    }
  }

  return (
    <Popover
      contentProps={{ placement: 'bottom end', className: 'w-18rem max-w-[calc(100vw-1rem)]' }}
      dialogProps={{ className: 'p-md flex flex-col gap-md' }}
      trigger={(
        <Button
          variant="ghost"
          color="neutral"
          size="sm"
          icon
          aria-label="預覽主題配色"
          className="relative"
        >
          <RiPaletteLine />
          {!isDefault && (
            <span
              className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-primary-solid"
              aria-hidden="true"
            />
          )}
        </Button>
      )}
    >
      <div className="flex items-center justify-between gap-xs">
        <span className="text-label-sm font-semibold text-fg">Theme Preview</span>
        <div className="flex items-center gap-2xs">
          <TooltipTrigger>
            <Button
              variant="ghost"
              color="neutral"
              size="xs"
              icon
              disabled={isDefault}
              aria-label="複製主題 CSS"
              onClick={handleCopyCss}
            >
              {copied ? <RiCheckLine /> : <RiFileCopyLine />}
            </Button>
            <Tooltip>複製覆寫 CSS</Tooltip>
          </TooltipTrigger>
          <TooltipTrigger>
            <Button
              variant="ghost"
              color="neutral"
              size="xs"
              icon
              disabled={isDefault}
              aria-label="重設預設主題"
              onClick={() => setSelection(DEFAULT_SITE_THEME)}
            >
              <RiRestartLine />
            </Button>
            <Tooltip>重設預設值</Tooltip>
          </TooltipTrigger>
        </div>
      </div>

      <SwatchGroup
        title="Primary"
        activeLabel={primaryLabel}
        options={ROLE_PRESETS}
        selectedId={selection.primary}
        columns={6}
        onSelect={(id) => setSelection((prev) => ({ ...prev, primary: id as SiteThemeSelection['primary'] }))}
      />

      <SwatchGroup
        title="Secondary"
        activeLabel={secondaryLabel}
        options={ROLE_PRESETS}
        selectedId={selection.secondary}
        columns={6}
        onSelect={(id) => setSelection((prev) => ({ ...prev, secondary: id as SiteThemeSelection['secondary'] }))}
      />

      <SwatchGroup
        title="Surface"
        activeLabel={surfaceLabel}
        options={SURFACE_PRESETS}
        selectedId={selection.surface}
        onSelect={(id) => setSelection((prev) => ({ ...prev, surface: id as SiteThemeSelection['surface'] }))}
      />

      <div className="flex flex-col gap-xs">
        <div className="flex items-center justify-between">
          <span className="text-label-xs font-medium text-fg">Density</span>
          <span className="text-caption-sm text-fg-subtle">僅套用於元件範例</span>
        </div>
        <ToggleButtonGroup
          aria-label="元件範例密度"
          selectionMode="single"
          disallowEmptySelection
          value={[density]}
          onValueChange={(keys) => {
            const next = keys[0]
            if (next === 'comfortable' || next === 'compact') setPreviewDensity(next)
          }}
        >
          <ToggleButton id="comfortable" size="sm" variant="solid" color="primary">Comfortable</ToggleButton>
          <ToggleButton id="compact" size="sm" variant="solid" color="primary">Compact</ToggleButton>
        </ToggleButtonGroup>
      </div>

      <div className="flex flex-col gap-xs">
        <div className="flex items-center justify-between">
          <span className="text-label-xs font-medium text-fg">Direction</span>
          <span className="text-caption-sm text-fg-subtle">僅套用於元件範例</span>
        </div>
        <ToggleButtonGroup
          aria-label="元件範例書寫方向"
          selectionMode="single"
          disallowEmptySelection
          value={[direction]}
          onValueChange={(keys) => {
            const next = keys[0]
            if (next === 'ltr' || next === 'rtl') setPreviewDirection(next)
          }}
        >
          <ToggleButton id="ltr" size="sm" variant="solid" color="primary">LTR</ToggleButton>
          <ToggleButton id="rtl" size="sm" variant="solid" color="primary">RTL</ToggleButton>
        </ToggleButtonGroup>
      </div>

      <Separator />

      <div className="flex flex-col gap-xs">
        <div className="flex items-center justify-between">
          <span className="text-label-xs font-medium text-fg">Theme Variables</span>
          <div className="flex items-center gap-2xs">
            <Chip color="primary" size="xs">Primary</Chip>
            <Chip color="secondary" size="xs">Secondary</Chip>
          </div>
        </div>

        <div className="flex flex-col gap-2xs">
          {EXPOSED_THEME_VARS.map(({ cssVar }) => (
            <div
              key={cssVar}
              className="flex items-center justify-between gap-xs px-xs py-3xs rounded-2xs bg-layer-1 border-sm border-subtle"
            >
              <code className="text-mono-xs text-fg-muted truncate">{cssVar}</code>
              <span
                className="w-3.5 h-3.5 rounded-2xs shrink-0 border-sm border-default"
                style={{ backgroundColor: `var(${cssVar})` }}
                aria-hidden="true"
              />
            </div>
          ))}
        </div>
      </div>
    </Popover>
  )
}
