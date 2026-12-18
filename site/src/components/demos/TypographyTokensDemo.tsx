import { formatTokenValue, parseTokenRef } from '@pact-design/tokens/utils/token.js'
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

export function TypographyStylesDemo() {
  const { byType, displayPath, fontStyle, val } = useTokenCatalogData()
  const typos = byType('typography')

  if (typos.length === 0) return null

  return (
    <TokenSpecTable
      title="System · 複合字體樣式"
      description="點擊 Token 名稱可複製對應 CSS 變數（含字體家族、字級、行高、字重與字距）。"
      columns={[
        { key: 'token', header: 'Token', className: 'w-48' },
        { key: 'spec', header: '規格', className: 'w-56' },
        { key: 'example', header: '視覺預覽' }
      ]}
    >
      {typos.map((t) => {
        const isMono = t.path.includes('mono')
        const sample = isMono
          ? 'ID-2026-0048 · v2.1.0 · 0O1lI · 12.05 ms'
          : '設計系統讓產品保持一致 The quick brown fox'
        return (
          <TokenSpecRow key={t.id}>
            <TokenSpecCell className="whitespace-nowrap">
              <TokenCodeChip tokenId={t.id} label={displayPath(t)} />
            </TokenSpecCell>
            <TokenSpecCell className="text-mono-xs text-fg-subtle whitespace-nowrap">
              {formatTokenValue('typography', val(t.id) ?? {}, t.web)}
            </TokenSpecCell>
            <TokenSpecCell>
              <div style={fontStyle(t.id)} className="text-fg truncate max-w-16rem sm:max-w-26rem">
                {sample}
              </div>
            </TokenSpecCell>
          </TokenSpecRow>
        )
      })}
    </TokenSpecTable>
  )
}

export function TypographyTabularDemo() {
  const { byType, fontStyle, leafName } = useTokenCatalogData()
  const typos = byType('typography')
  const pickTypo = (role: string, size: string): string | undefined =>
    typos.find((t) => t.path.includes(role) && leafName(t) === size)?.id ??
    typos.find((t) => t.path.includes(role))?.id

  const monoSmId = pickTypo('mono', 'sm')
  const bodySmId = pickTypo('body', 'sm')

  return (
    <div className="flex flex-col gap-xs my-xs">
      <h3 className="text-label-md font-medium text-fg m-0">
        等寬字體與對齊數字排版對照（mono vs .tabular-nums）
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-xs">
        <button
          type="button"
          onClick={() => monoSmId && void copyTokenText(cssVarExpr(monoSmId))}
          title={monoSmId ? `點擊複製 ${cssVarExpr(monoSmId)}` : undefined}
          className="flex flex-col items-start gap-xs p-sm rounded-xs bg-layer-2 border-sm border-subtle hover:border-strong text-left cursor-pointer"
        >
          <span className="text-label-xs font-medium text-fg">
            1. 等寬字體 <code className="text-mono-xs">font.mono.sm</code>
          </span>
          <div style={fontStyle(monoSmId)} className="flex flex-col text-fg">
            <span>ID-2026-0011 · v1.0.4</span>
            <span>ID-2026-8840 · v12.8.0</span>
            <span>SHA-256: 0O1lI-9f4e2c8a</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => bodySmId && void copyTokenText(cssVarExpr(bodySmId))}
          title={bodySmId ? `點擊複製 ${cssVarExpr(bodySmId)}` : undefined}
          className="flex flex-col items-start gap-xs p-sm rounded-xs bg-layer-2 border-sm border-subtle hover:border-strong text-left cursor-pointer"
        >
          <span className="text-label-xs font-medium text-fg">
            2. 無襯線 + <code className="text-mono-xs">.tabular-nums</code>（垂直對齊）
          </span>
          <div style={fontStyle(bodySmId)} className="flex flex-col tabular-nums text-fg">
            <span>11,111.10 · 12.05 ms (99.1%)</span>
            <span>88,888.85 · 98.40 ms (84.5%)</span>
            <span>20,409.00 · 10.00 ms (100.0%)</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => bodySmId && void copyTokenText(cssVarExpr(bodySmId))}
          title={bodySmId ? `點擊複製 ${cssVarExpr(bodySmId)}` : undefined}
          className="flex flex-col items-start gap-xs p-sm rounded-xs bg-layer-2 border-sm border-subtle hover:border-strong text-left cursor-pointer"
        >
          <span className="text-label-xs font-medium text-fg">
            3. 一般比例數字（未加 <code className="text-mono-xs">.tabular-nums</code>）
          </span>
          <div style={fontStyle(bodySmId)} className="flex flex-col text-fg-subtle">
            <span>11,111.10 · 12.05 ms (99.1%)</span>
            <span>88,888.85 · 98.40 ms (84.5%)</span>
            <span>20,409.00 · 10.00 ms (100.0%)</span>
          </div>
        </button>
      </div>
    </div>
  )
}

export function TypographyWeightsDemo() {
  const { all, displayPath, isSystem, val, v } = useTokenCatalogData()
  const systemWeights = all.filter((t) => t.type === 'fontWeight' && isSystem(t))
  const globalWeights = all.filter((t) => t.type === 'fontWeight' && !isSystem(t))

  return (
    <div className="flex flex-col gap-md my-xs">
      {systemWeights.length > 0 && (
        <TokenSpecTable
          title="System · 語意字重"
          columns={[
            { key: 'token', header: 'Token', className: 'w-48' },
            { key: 'ref', header: '參照', className: 'w-44' },
            { key: 'value', header: '數值', className: 'w-24' },
            { key: 'example', header: '視覺預覽' }
          ]}
        >
          {systemWeights.map((t) => (
            <TokenSpecRow key={t.id}>
              <TokenSpecCell className="whitespace-nowrap">
                <TokenCodeChip tokenId={t.id} label={displayPath(t)} />
              </TokenSpecCell>
              <TokenSpecCell className="text-mono-xs text-fg-subtle whitespace-nowrap">
                {parseTokenRef(t.node.$value)?.replace(/^pd\.global\./, '') ?? '—'}
              </TokenSpecCell>
              <TokenSpecCell className="text-mono-xs tabular-nums text-fg-muted">
                {String(val(t.id) ?? '')}
              </TokenSpecCell>
              <TokenSpecCell>
                <span style={{ fontWeight: v(t.id), fontSize: '20px' }} className="text-fg">
                  Ag 永 · 設計系統讓產品保持一致
                </span>
              </TokenSpecCell>
            </TokenSpecRow>
          ))}
        </TokenSpecTable>
      )}

      {globalWeights.length > 0 && (
        <TokenSpecTable
          title="Global · 字重原始尺度"
          columns={[
            { key: 'token', header: 'Token', className: 'w-48' },
            { key: 'value', header: '數值', className: 'w-24' },
            { key: 'example', header: '視覺預覽' }
          ]}
        >
          {globalWeights.map((t) => (
            <TokenSpecRow key={t.id}>
              <TokenSpecCell className="whitespace-nowrap">
                <TokenCodeChip tokenId={t.id} label={displayPath(t)} />
              </TokenSpecCell>
              <TokenSpecCell className="text-mono-xs tabular-nums text-fg-muted">
                {String(val(t.id) ?? '')}
              </TokenSpecCell>
              <TokenSpecCell>
                <span style={{ fontWeight: v(t.id), fontSize: '20px' }} className="text-fg">
                  Ag 永 · 設計系統讓產品保持一致
                </span>
              </TokenSpecCell>
            </TokenSpecRow>
          ))}
        </TokenSpecTable>
      )}
    </div>
  )
}

export function TypographySizesDemo() {
  const { all, displayPath, isSystem, val, v } = useTokenCatalogData()
  const fontSizes = all.filter((t) => t.type === 'dimension' && t.id.includes('font.size') && !isSystem(t))

  if (fontSizes.length === 0) return null

  return (
    <TokenSpecTable
      title="Global · 字級原始尺度"
      columns={[
        { key: 'token', header: 'Token', className: 'w-48' },
        { key: 'value', header: '數值', className: 'w-40' },
        { key: 'example', header: '視覺預覽' }
      ]}
    >
      {fontSizes.map((t) => (
        <TokenSpecRow key={t.id}>
          <TokenSpecCell className="whitespace-nowrap">
            <TokenCodeChip tokenId={t.id} label={displayPath(t)} />
          </TokenSpecCell>
          <TokenSpecCell className="text-mono-xs tabular-nums text-fg-muted whitespace-nowrap">
            {formatDimWithPx(val(t.id))}
          </TokenSpecCell>
          <TokenSpecCell>
            <span style={{ fontSize: v(t.id), lineHeight: 1.15 }} className="text-fg block">
              Aa 字體尺度
            </span>
          </TokenSpecCell>
        </TokenSpecRow>
      ))}
    </TokenSpecTable>
  )
}
