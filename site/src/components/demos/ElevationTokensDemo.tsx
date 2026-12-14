import { dimensionToPx, formatTokenValue, parseTokenRef } from '@pact-design/tokens/utils/token.js'
import {
  TokenCodeChip,
  TokenSpecCell,
  TokenSpecRow,
  TokenSpecTable,
  copyTokenText,
  cssVarExpr,
  formatDimWithPx,
  useTokenCatalogData
} from './token-showcase-shared'

const Z_ROLES: Record<string, string> = {
  base: '預設文件流',
  docked: '固定表頭 / 凍結欄位',
  dropdown: '下拉選單 / 自動完成',
  sticky: '浮動工具列 / Sticky Header',
  drawer: '側邊屬性面板 Drawer',
  modal: '對話框視窗 Modal',
  popover: '情境彈出面板 Popover',
  toast: '全域通知 Toast'
}

export function BorderTokensDemo() {
  const { displayPath, inFile, isSystem, val, v } = useTokenCatalogData()
  const borderTokens = inFile('border')
  const sysRadii = borderTokens.filter((t) => t.path.includes('radius') && isSystem(t))
  const globalRadii = borderTokens.filter((t) => t.path.includes('radius') && !isSystem(t))
  const sysWidths = borderTokens.filter((t) => t.type === 'dimension' && t.path.includes('width') && !t.path.includes('focus') && isSystem(t))
  const globalWidths = borderTokens.filter((t) => t.type === 'dimension' && t.path.includes('width') && !t.path.includes('focus') && !isSystem(t))
  const styles = borderTokens.filter((t) => t.type === 'strokeStyle' && !t.path.includes('focus'))

  return (
    <div className="flex flex-col gap-md my-xs">
      {sysRadii.length > 0 && (
        <TokenSpecTable
          title="System · 語意圓角（pd.system.radius.*）"
          columns={[
            { key: 'token', header: 'Token', className: 'w-44' },
            { key: 'ref', header: '參照', className: 'w-36' },
            { key: 'value', header: '數值', className: 'w-40' },
            { key: 'example', header: '視覺預覽', className: 'w-36' }
          ]}
        >
          {sysRadii.map((t) => (
            <TokenSpecRow key={t.id}>
              <TokenSpecCell className="whitespace-nowrap">
                <TokenCodeChip tokenId={t.id} label={displayPath(t)} />
              </TokenSpecCell>
              <TokenSpecCell className="text-mono-xs text-fg-subtle whitespace-nowrap">
                {parseTokenRef(t.node.$value)?.replace(/^pd\.global\./, '') ?? '—'}
              </TokenSpecCell>
              <TokenSpecCell className="text-mono-xs tabular-nums text-fg-muted whitespace-nowrap">
                {formatDimWithPx(val(t.id))}
              </TokenSpecCell>
              <TokenSpecCell>
                <div
                  style={{ borderRadius: v(t.id) }}
                  className="w-12 h-9 bg-layer-2 border-md border-primary-strong"
                />
              </TokenSpecCell>
            </TokenSpecRow>
          ))}
        </TokenSpecTable>
      )}

      {globalRadii.length > 0 && (
        <TokenSpecTable
          title="Global · 圓角原始尺度（pd.global.radius.*）"
          columns={[
            { key: 'token', header: 'Token', className: 'w-44' },
            { key: 'value', header: '數值', className: 'w-40' },
            { key: 'example', header: '視覺預覽' }
          ]}
        >
          {globalRadii.map((t) => (
            <TokenSpecRow key={t.id}>
              <TokenSpecCell className="whitespace-nowrap">
                <TokenCodeChip tokenId={t.id} label={displayPath(t)} />
              </TokenSpecCell>
              <TokenSpecCell className="text-mono-xs tabular-nums text-fg-muted whitespace-nowrap">
                {formatDimWithPx(val(t.id))}
              </TokenSpecCell>
              <TokenSpecCell>
                <div
                  style={{ borderRadius: v(t.id) }}
                  className="w-12 h-9 bg-layer-2 border-md border-primary-strong"
                />
              </TokenSpecCell>
            </TokenSpecRow>
          ))}
        </TokenSpecTable>
      )}

      {(sysWidths.length > 0 || globalWidths.length > 0) && (
        <TokenSpecTable
          title="邊框寬度（Border Width · System & Global）"
          columns={[
            { key: 'token', header: 'Token', className: 'w-48' },
            { key: 'tier', header: '層級', className: 'w-24' },
            { key: 'value', header: '數值', className: 'w-28' },
            { key: 'example', header: '視覺預覽' }
          ]}
        >
          {[...sysWidths, ...globalWidths].map((t) => {
            const px = dimensionToPx(val(t.id)) ?? 0
            return (
              <TokenSpecRow key={t.id}>
                <TokenSpecCell className="whitespace-nowrap">
                  <TokenCodeChip tokenId={t.id} label={displayPath(t)} />
                </TokenSpecCell>
                <TokenSpecCell className="text-mono-xs text-fg-subtle">
                  {isSystem(t) ? 'system' : 'global'}
                </TokenSpecCell>
                <TokenSpecCell className="text-mono-xs tabular-nums text-fg-muted whitespace-nowrap">
                  {formatDimWithPx(val(t.id))}
                </TokenSpecCell>
                <TokenSpecCell className="min-w-10rem">
                  {px > 0 ? (
                    <div
                      style={{ borderTopWidth: v(t.id) }}
                      className="w-full border-t-solid border-primary-strong"
                    />
                  ) : (
                    <span className="text-mono-xs text-fg-subtle">none (0px)</span>
                  )}
                </TokenSpecCell>
              </TokenSpecRow>
            )
          })}
        </TokenSpecTable>
      )}

      {styles.length > 0 && (
        <TokenSpecTable
          title="Global · 邊框線條樣式（Border Style）"
          columns={[
            { key: 'token', header: 'Token', className: 'w-48' },
            { key: 'value', header: '數值', className: 'w-28' },
            { key: 'example', header: '視覺預覽' }
          ]}
        >
          {styles.map((t) => (
            <TokenSpecRow key={t.id}>
              <TokenSpecCell className="whitespace-nowrap">
                <TokenCodeChip tokenId={t.id} label={displayPath(t)} />
              </TokenSpecCell>
              <TokenSpecCell className="text-mono-xs text-fg-muted">
                {String(val(t.id) ?? '')}
              </TokenSpecCell>
              <TokenSpecCell>
                <div
                  style={{ borderStyle: v(t.id), borderWidth: '3px' }}
                  className="w-28 h-8 rounded-xs bg-layer-2 border-primary-strong"
                />
              </TokenSpecCell>
            </TokenSpecRow>
          ))}
        </TokenSpecTable>
      )}
    </div>
  )
}

export function FocusRingDemo() {
  const { displayPath, inFile, val, v } = useTokenCatalogData()
  const borderTokens = inFile('border')
  const focusTokens = borderTokens.filter((t) => t.path.includes('focus'))
  const offsets = borderTokens.filter((t) => t.type === 'dimension' && t.path.includes('offset') && !t.path.includes('focus'))

  const focusColorCss = v('pd.system.color.border.focus.$root', '#3b63fb')
  const focusWidthCss = v('pd.system.border.focus.width', '2px')
  const focusStyleCss = v('pd.system.border.focus.style', 'solid')

  if (focusTokens.length === 0 && offsets.length === 0) return null

  return (
    <div className="flex flex-col gap-md my-xs">
      {focusTokens.length > 0 && (
        <div className="flex flex-col gap-xs">
          <div className="flex flex-wrap items-center justify-between gap-xs sm:gap-sm">
            <h3 className="text-label-md font-medium text-fg m-0">
              System · 焦點環幾何偏移預覽（pd.system.border.focus.*）
            </h3>
            <span className="text-caption-md text-fg-subtle">點擊卡片複製對應 Offset 變數</span>
          </div>
          <div className="flex flex-wrap gap-sm sm:gap-md p-sm sm:p-md rounded-xs bg-layer-2 border border-default">
            {([
              ['pd.system.border.focus.offset.$root', 'offset (+2px)', '獨立按鈕與控制項外擴焦點環', '2px'],
              ['pd.system.border.focus.offset.flush', 'offset.flush (0px)', '輸入框與停靠面板齊平焦點環', '0px'],
              ['pd.system.border.focus.offset.inset', 'offset.inset (-2px)', '表格儲存格與清單內縮焦點環', '-2px']
            ] as const).map(([id, label, desc, fb]) => (
              <button
                key={id}
                type="button"
                onClick={() => void copyTokenText(cssVarExpr(id))}
                title={`點擊複製 ${cssVarExpr(id)}`}
                style={{
                  outline: `${focusWidthCss} ${focusStyleCss} ${focusColorCss}`,
                  outlineOffset: v(id, fb)
                }}
                className="px-md py-xs rounded-sm bg-layer-1 border-sm border-default text-body-sm text-fg text-left cursor-pointer"
              >
                <strong>{label}</strong> · <span className="text-fg-muted">{desc}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {offsets.length > 0 && (
        <TokenSpecTable
          title="Global · Outline Offset 尺度"
          columns={[
            { key: 'token', header: 'Token', className: 'w-48' },
            { key: 'value', header: '數值', className: 'w-28' },
            { key: 'example', header: '視覺預覽' }
          ]}
        >
          {offsets.map((t) => (
            <TokenSpecRow key={t.id}>
              <TokenSpecCell className="whitespace-nowrap">
                <TokenCodeChip tokenId={t.id} label={displayPath(t)} />
              </TokenSpecCell>
              <TokenSpecCell className="text-mono-xs tabular-nums text-fg-muted">
                {formatDimWithPx(val(t.id))}
              </TokenSpecCell>
              <TokenSpecCell>
                <div className="py-2xs px-xs">
                  <div
                    style={{
                      outline: `2px solid ${focusColorCss}`,
                      outlineOffset: v(t.id)
                    }}
                    className="w-20 h-8 rounded-xs bg-layer-2 border-sm border-default"
                  />
                </div>
              </TokenSpecCell>
            </TokenSpecRow>
          ))}
        </TokenSpecTable>
      )}
    </div>
  )
}

export function ElevationShadowDemo() {
  const { byType, cleanPath, displayPath, inFile, val, v } = useTokenCatalogData()
  const shadows = byType('shadow')
  const elevationDims = inFile('elevation').filter((t) => t.type === 'dimension')

  return (
    <div className="flex flex-col gap-md my-xs">
      {shadows.length > 0 && (
        <div className="flex flex-col gap-xs">
          <div className="flex flex-wrap items-center justify-between gap-xs sm:gap-sm">
            <h3 className="text-label-md font-medium text-fg m-0">
              System · 複合陰影與焦點光暈（亮暗主題自適應）
            </h3>
            <span className="text-caption-md text-fg-subtle">點擊卡片複製對應 CSS 變數</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-sm sm:gap-md p-sm sm:p-md rounded-xs bg-base border border-default">
            {shadows.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => void copyTokenText(cssVarExpr(t.id))}
                title={`點擊複製 ${cssVarExpr(t.id)}`}
                style={{ boxShadow: v(t.id) }}
                className="flex flex-col items-start gap-2xs p-md rounded-md bg-layer-2 border-sm border-subtle text-left cursor-pointer transition-transform hover:-translate-y-1px"
              >
                <strong className="text-label-md text-fg">
                  {cleanPath(t).slice(3).join('.')}
                </strong>
                <code className="text-mono-xs text-fg-subtle whitespace-pre-wrap break-all">
                  {formatTokenValue('shadow', val(t.id) ?? {}).replaceAll(' · ', '\n')}
                </code>
              </button>
            ))}
          </div>
        </div>
      )}

      {elevationDims.length > 0 && (
        <TokenSpecTable
          title="Global · 陰影偏移、模糊與擴散尺度（Offset / Blur / Spread）"
          columns={[
            { key: 'token', header: 'Token', className: 'w-52' },
            { key: 'value', header: '數值', className: 'w-40' },
            { key: 'example', header: '視覺預覽' }
          ]}
        >
          {elevationDims.map((t) => {
            const value = val(t.id)
            const px = dimensionToPx(value) ?? 0
            const absPx = Math.abs(px)
            const isNegative = px < 0
            return (
              <TokenSpecRow key={t.id}>
                <TokenSpecCell className="whitespace-nowrap">
                  <TokenCodeChip tokenId={t.id} label={displayPath(t)} />
                </TokenSpecCell>
                <TokenSpecCell className="text-mono-xs tabular-nums text-fg-muted whitespace-nowrap">
                  {formatDimWithPx(value)}
                </TokenSpecCell>
                <TokenSpecCell className="min-w-10rem">
                  {absPx === 0 ? (
                    <span className="text-mono-xs text-fg-subtle">0px</span>
                  ) : (
                    <div className="flex items-center gap-xs">
                      <div
                        className={`h-3 rounded-2xs ${isNegative ? 'bg-warning-solid' : 'bg-primary-solid'}`}
                        style={{ width: `${absPx}px` }}
                      />
                      {isNegative && (
                        <span className="text-caption-sm text-fg-subtle">內縮 spread</span>
                      )}
                    </div>
                  )}
                </TokenSpecCell>
              </TokenSpecRow>
            )
          })}
        </TokenSpecTable>
      )}
    </div>
  )
}

export function ElevationZIndexDemo() {
  const { displayPath, inFile, isSystem, val } = useTokenCatalogData()
  const zIndexTokens = inFile('elevation').filter((t) => t.type === 'number')
  const sysZIndex = zIndexTokens.filter(isSystem)
  const globalZIndex = zIndexTokens.filter((t) => !isSystem(t))

  if (zIndexTokens.length === 0) return null

  const maxZ = Math.max(
    1,
    ...zIndexTokens.map((t) => (typeof val(t.id) === 'number' ? (val(t.id) as number) : 0))
  )

  return (
    <div className="flex flex-col gap-md my-xs">
      {sysZIndex.length > 0 && (
        <TokenSpecTable
          title="System · 圖層堆疊階層（pd.system.elevation.z.*）"
          columns={[
            { key: 'token', header: 'Token', className: 'w-48' },
            { key: 'value', header: 'Z-Index', className: 'w-24' },
            { key: 'ref', header: '參照', className: 'w-44' },
            { key: 'role', header: '圖層用途' },
            { key: 'level', header: '相對高度', className: 'w-40' }
          ]}
        >
          {sysZIndex.map((t) => {
            const key = t.path.at(-1) ?? ''
            const numVal = typeof val(t.id) === 'number' ? (val(t.id) as number) : 0
            const pct = Math.max(4, Math.round((numVal / maxZ) * 100))
            return (
              <TokenSpecRow key={t.id}>
                <TokenSpecCell className="whitespace-nowrap">
                  <TokenCodeChip tokenId={t.id} label={displayPath(t)} />
                </TokenSpecCell>
                <TokenSpecCell className="text-mono-xs tabular-nums font-medium text-fg">
                  {String(numVal)}
                </TokenSpecCell>
                <TokenSpecCell className="text-mono-xs text-fg-subtle whitespace-nowrap">
                  {parseTokenRef(t.node.$value)?.replace(/^pd\.global\./, '') ?? '—'}
                </TokenSpecCell>
                <TokenSpecCell className="text-body-sm text-fg-muted">
                  {Z_ROLES[key] ?? '—'}
                </TokenSpecCell>
                <TokenSpecCell>
                  <div className="h-2.5 w-full rounded-full bg-layer-2 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-primary-solid"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </TokenSpecCell>
              </TokenSpecRow>
            )
          })}
        </TokenSpecTable>
      )}

      {globalZIndex.length > 0 && (
        <TokenSpecTable
          title="Global · Z-Index 原始尺度"
          columns={[
            { key: 'token', header: 'Token', className: 'w-52' },
            { key: 'value', header: '數值', className: 'w-24' },
            { key: 'level', header: '相對層級' }
          ]}
        >
          {globalZIndex.map((t) => {
            const numVal = typeof val(t.id) === 'number' ? (val(t.id) as number) : 0
            const pct = Math.max(3, Math.round((numVal / maxZ) * 100))
            return (
              <TokenSpecRow key={t.id}>
                <TokenSpecCell className="whitespace-nowrap">
                  <TokenCodeChip tokenId={t.id} label={displayPath(t)} />
                </TokenSpecCell>
                <TokenSpecCell className="text-mono-xs tabular-nums text-fg-muted">
                  {String(numVal)}
                </TokenSpecCell>
                <TokenSpecCell className="min-w-10rem">
                  <div className="h-2.5 w-full rounded-full bg-layer-2 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-primary-solid"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </TokenSpecCell>
              </TokenSpecRow>
            )
          })}
        </TokenSpecTable>
      )}
    </div>
  )
}
