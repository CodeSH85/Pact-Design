import { useEffect, useState } from 'react'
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
  applySiteBrand,
  buildThemeConfigJson,
  DEFAULT_DEMO_BRAND,
  DEMO_THEMES,
  EXPOSED_THEME_VARS,
  type DemoBrandId
} from '../../utils/site-theme'
import { setPreviewDensity, usePreviewDensity } from '../../utils/preview-density'
import { setPreviewDirection, usePreviewDirection } from '../../utils/preview-direction'

export function ThemeCustomizer() {
  const [brand, setBrand] = useState<DemoBrandId>(DEFAULT_DEMO_BRAND)
  const [copied, setCopied] = useState(false)
  const density = usePreviewDensity()
  const direction = usePreviewDirection()

  useEffect(() => {
    applySiteBrand(brand)
  }, [brand])

  const isDefault = brand === DEFAULT_DEMO_BRAND

  const handleCopyConfig = async() => {
    const json = buildThemeConfigJson(brand)
    try {
      await navigator.clipboard.writeText(json)
      setCopied(true)
      toast.success('已複製 pact.theme.json', undefined, { timeout: 1800 })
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
          aria-label="切換預編譯主題"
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
        <span className="text-label-sm font-semibold text-fg">Build-Time Themes</span>
        <div className="flex items-center gap-2xs">
          <TooltipTrigger>
            <Button
              variant="ghost"
              color="neutral"
              size="xs"
              icon
              disabled={isDefault}
              aria-label="複製 pact.theme.json"
              onClick={handleCopyConfig}
            >
              {copied ? <RiCheckLine /> : <RiFileCopyLine />}
            </Button>
            <Tooltip>複製 pact.theme.json</Tooltip>
          </TooltipTrigger>
          <TooltipTrigger>
            <Button
              variant="ghost"
              color="neutral"
              size="xs"
              icon
              disabled={isDefault}
              aria-label="重設預設主題"
              onClick={() => setBrand(DEFAULT_DEMO_BRAND)}
            >
              <RiRestartLine />
            </Button>
            <Tooltip>重設預設主題</Tooltip>
          </TooltipTrigger>
        </div>
      </div>

      <div className="flex flex-col gap-xs" role="radiogroup" aria-label="預編譯主題預設">
        <div className="grid grid-cols-2 gap-xs">
          {DEMO_THEMES.map((preset) => {
            const isSelected = preset.id === brand
            return (
              <button
                key={preset.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => setBrand(preset.id)}
                className={[
                  'flex flex-col gap-2xs p-xs rounded-xs border-sm text-left cursor-pointer transition-colors',
                  'focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-focus focus-visible:outline-offset-2',
                  isSelected
                    ? 'bg-layer-1-selected border-primary-strong text-fg'
                    : 'bg-layer-1 border-default hover:bg-layer-1-hover text-fg'
                ].join(' ')}
              >
                <div className="flex items-center justify-between gap-xs">
                  <span className="text-label-xs font-medium">{preset.label}</span>
                  <div className="flex items-center gap-3xs">
                    {preset.swatches.map((color, idx) => (
                      <span
                        key={idx}
                        className="w-2.5 h-2.5 rounded-full border-sm border-black/15 shrink-0"
                        style={{ backgroundColor: color }}
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                </div>
                <span className="text-caption-sm text-fg-subtle truncate">{preset.description}</span>
              </button>
            )
          })}
        </div>
      </div>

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
