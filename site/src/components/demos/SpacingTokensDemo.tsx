import { dimensionToPx, parseTokenRef } from '@pact-design/tokens/utils/token.js'
import {
  TokenCodeChip,
  TokenSpecCell,
  TokenSpecRow,
  TokenSpecTable,
  copyTokenText,
  cssVarExpr,
  formatDimWithPx,
  formatMultiple,
  useTokenCatalogData
} from './token-showcase-shared'

export function SpacingPaddingDemo() {
  const { has, val, v } = useTokenCatalogData()
  const sizes = ['xs', 'sm', 'md', 'lg', 'xl'].filter((s) => has(`pd.system.spacing.${s}`))

  if (sizes.length === 0) return null

  return (
    <div className="flex flex-col gap-xs my-xs">
      <div className="flex flex-wrap items-center justify-between gap-xs sm:gap-sm">
        <h3 className="text-label-md font-medium text-fg m-0">
          常用容器內距視覺對照（Padding Preview）
        </h3>
        <span className="text-caption-md text-fg-subtle">點擊複製對應 CSS 變數</span>
      </div>
      <div className="flex flex-wrap items-end gap-sm sm:gap-md p-sm sm:p-md rounded-xs bg-layer-2 border border-default">
        {sizes.map((s) => {
          const id = `pd.system.spacing.${s}`
          return (
            <button
              key={id}
              type="button"
              onClick={() => void copyTokenText(cssVarExpr(id))}
              title={`點擊複製 ${cssVarExpr(id)}`}
              className="flex flex-col items-center gap-2xs bg-transparent border-0 p-0 cursor-pointer group"
            >
              <div
                style={{ padding: v(id) }}
                className="bg-info-subtle border-sm border-dashed border-info-subtle rounded-xs transition-transform group-hover:-translate-y-1px"
              >
                <div className="w-10 h-10 bg-primary-solid rounded-2xs" />
              </div>
              <code className="text-mono-xs text-fg">{s}</code>
              <span className="text-mono-xs text-fg-subtle tabular-nums">
                {formatDimWithPx(val(id))}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function SpacingScaleDemo() {
  const { displayPath, inFile, isSystem, val, v } = useTokenCatalogData()
  const spacing = inFile('spacing').filter((t) => t.type === 'dimension')
  const sysSpacing = spacing.filter(isSystem)
  const globalSpacing = spacing.filter((t) => !isSystem(t))

  const renderSpacingBar = (id: string, value: ReturnType<typeof val>) => {
    const px = dimensionToPx(value) ?? 0
    if (px <= 0) {
      return (
        <div className="flex items-center gap-xs">
          <div className="w-full border-t border-dashed border-default" />
        </div>
      )
    }
    return (
      <div
        className="w-full bg-primary-solid rounded-2xs"
        style={{ height: v(id) }}
      />
    )
  }

  return (
    <div className="flex flex-col gap-md my-xs">
      {sysSpacing.length > 0 && (
        <TokenSpecTable
          title="System · 語意間距尺度"
          description="點擊 Token 複製對應 CSS 變數；右側色條高度代表實際間距大小。"
          columns={[
            { key: 'token', header: 'Token', className: 'w-44' },
            { key: 'ref', header: '參照', className: 'w-36' },
            { key: 'multiple', header: '倍數 (8px)', className: 'w-24' },
            { key: 'value', header: '數值', className: 'w-36' },
            { key: 'example', header: '視覺預覽' }
          ]}
        >
          {sysSpacing.map((t) => {
            const value = val(t.id)
            return (
              <TokenSpecRow key={t.id}>
                <TokenSpecCell className="whitespace-nowrap">
                  <TokenCodeChip tokenId={t.id} label={displayPath(t)} />
                </TokenSpecCell>
                <TokenSpecCell className="text-mono-xs text-fg-subtle whitespace-nowrap">
                  {parseTokenRef(t.node.$value)?.replace(/^pd\.global\./, '') ?? '—'}
                </TokenSpecCell>
                <TokenSpecCell className="text-mono-xs tabular-nums text-fg-subtle whitespace-nowrap">
                  {formatMultiple(value, 8)}
                </TokenSpecCell>
                <TokenSpecCell className="text-mono-xs tabular-nums text-fg-muted whitespace-nowrap">
                  {formatDimWithPx(value)}
                </TokenSpecCell>
                <TokenSpecCell className="min-w-12rem">
                  {renderSpacingBar(t.id, value)}
                </TokenSpecCell>
              </TokenSpecRow>
            )
          })}
        </TokenSpecTable>
      )}

      {globalSpacing.length > 0 && (
        <TokenSpecTable
          title="Global · 間距原始尺度"
          columns={[
            { key: 'token', header: 'Token', className: 'w-44' },
            { key: 'multiple', header: '倍數 (8px)', className: 'w-24' },
            { key: 'value', header: '數值', className: 'w-36' },
            { key: 'example', header: '視覺預覽' }
          ]}
        >
          {globalSpacing.map((t) => {
            const value = val(t.id)
            return (
              <TokenSpecRow key={t.id}>
                <TokenSpecCell className="whitespace-nowrap">
                  <TokenCodeChip tokenId={t.id} label={displayPath(t)} />
                </TokenSpecCell>
                <TokenSpecCell className="text-mono-xs tabular-nums text-fg-subtle whitespace-nowrap">
                  {formatMultiple(value, 8)}
                </TokenSpecCell>
                <TokenSpecCell className="text-mono-xs tabular-nums text-fg-muted whitespace-nowrap">
                  {formatDimWithPx(value)}
                </TokenSpecCell>
                <TokenSpecCell className="min-w-12rem">
                  {renderSpacingBar(t.id, value)}
                </TokenSpecCell>
              </TokenSpecRow>
            )
          })}
        </TokenSpecTable>
      )}
    </div>
  )
}
