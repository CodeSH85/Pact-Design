import { useEffect, useState } from 'react'
import {
  Button,
  Popover,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  TooltipTrigger,
  toast
} from '@pact-design/react'
import {
  RiCheckLine,
  RiFileCopyLine,
  RiPaletteLine
} from '@remixicon/react'
import {
  applySiteBrand,
  buildThemeConfigJson,
  DEFAULT_DEMO_BRAND,
  DEMO_THEMES,
  type DemoBrandId
} from '../../utils/site-theme'
import { setPreviewDensity, usePreviewDensity } from '../../utils/preview-density'

export function ThemeCustomizer() {
  const [brand, setBrand] = useState<DemoBrandId>(DEFAULT_DEMO_BRAND)
  const [copied, setCopied] = useState(false)
  const density = usePreviewDensity()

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
      dialogProps={{ className: 'p-md flex flex-col gap-md max-h-[calc(100dvh-5rem)] overflow-y-auto' }}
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
        <span className="text-label-sm font-semibold text-fg">樣式主題</span>
        <div className="flex items-center gap-2xs">
          <TooltipTrigger>
            <Button
              variant="ghost"
              color="neutral"
              size="xs"
              icon
              aria-label="複製主題 json 檔"
              onClick={handleCopyConfig}
            >
              {copied ? <RiCheckLine /> : <RiFileCopyLine />}
            </Button>
            <Tooltip>複製主題 json 檔</Tooltip>
          </TooltipTrigger>
        </div>
      </div>

      <div className="flex flex-col gap-2xs" role="radiogroup" aria-label="預編譯主題預設">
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
                'flex items-center justify-between gap-sm px-sm py-xs rounded-xs border-sm text-left cursor-pointer transition-colors',
                'focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-focus focus-visible:outline-offset-2',
                isSelected
                  ? 'bg-layer-1-selected border-primary-strong text-fg'
                  : 'bg-layer-1 border-default hover:bg-layer-1-hover text-fg'
              ].join(' ')}
            >
              <div className="flex flex-col min-w-0">
                <span className="text-label-xs font-medium leading-tight">{preset.label}</span>
                <span className="text-caption-sm text-fg-subtle truncate">{preset.description}</span>
              </div>
              <div className="flex items-center gap-3xs shrink-0">
                {preset.swatches.map((color, idx) => (
                  <span
                    key={idx}
                    className="w-2.5 h-2.5 rounded-full border-sm border-black/15 shrink-0"
                    style={{ backgroundColor: color }}
                    aria-hidden="true"
                  />
                ))}
              </div>
            </button>
          )
        })}
      </div>

      <div className="flex flex-col gap-xs">
        <div className="flex items-center justify-between">
          <span className="text-label-xs font-medium text-fg">間距密度</span>
          <span className="text-caption-sm text-fg-subtle">套用於首頁與元件範例</span>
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
          <ToggleButton id="comfortable" size="sm" variant="solid" color="primary">舒適</ToggleButton>
          <ToggleButton id="compact" size="sm" variant="solid" color="primary">緊湊</ToggleButton>
        </ToggleButtonGroup>
      </div>
    </Popover>
  )
}
