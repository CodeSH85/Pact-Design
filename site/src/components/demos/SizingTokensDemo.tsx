import { dimensionToPx, parseTokenRef } from '@pact-design/tokens/utils/token.js'
import {
  TokenCodeChip,
  TokenSpecCell,
  TokenSpecRow,
  TokenSpecTable,
  formatDimWithPx,
  formatMultiple,
  useTokenCatalogData
} from './token-showcase-shared'

const DENSITY_LABELS: Record<string, string> = {
  xs: '資料列內的操作、樹狀節點',
  sm: '密集的資料列與工具列',
  md: '一般控制項、表格列（預設）',
  lg: '對話框中的表單控制項',
  xl: '頂部主要操作列'
}

const ICON_ROLE_LABELS: Record<string, string> = {
  xs: '展開箭頭、狀態標籤內的圖示',
  sm: '工具列、表格列操作',
  md: '按鈕、側欄導覽',
  lg: '頂部工具列、對話框標題',
  xl: '空狀態、引導區塊'
}

export function SizingControlDemo() {
  const { displayPath, inFile, val, v } = useTokenCatalogData()
  const controlHeights = inFile('sizing').filter((t) => t.type === 'dimension' && t.path.includes('control'))

  if (controlHeights.length === 0) return null

  return (
    <TokenSpecTable
      title="控制項高度"
      columns={[
        { key: 'token', header: 'Token', className: 'w-44' },
        { key: 'value', header: '數值', className: 'w-36' },
        { key: 'role', header: '使用情境' },
        { key: 'example', header: '預覽', className: 'w-52' }
      ]}
    >
      {controlHeights.map((t) => {
        const key = t.path.at(-1) ?? ''
        return (
          <TokenSpecRow key={t.id}>
            <TokenSpecCell className="whitespace-nowrap">
              <TokenCodeChip tokenId={t.id} label={displayPath(t)} />
            </TokenSpecCell>
            <TokenSpecCell className="text-mono-xs tabular-nums text-fg-muted whitespace-nowrap">
              {formatDimWithPx(val(t.id))}
            </TokenSpecCell>
            <TokenSpecCell className="text-body-sm text-fg-muted">
              {DENSITY_LABELS[key] ?? key}
            </TokenSpecCell>
            <TokenSpecCell>
              <div
                style={{ height: v(t.id) }}
                className="px-sm rounded-xs border-sm border-default bg-layer-2 inline-flex items-center gap-xs text-label-sm text-fg whitespace-nowrap"
              >
                <span className="text-mono-xs text-fg-primary">{key}</span>
                <span>Control Button</span>
              </div>
            </TokenSpecCell>
          </TokenSpecRow>
        )
      })}
    </TokenSpecTable>
  )
}

export function SizingIconDemo() {
  const { displayPath, inFile, val, v } = useTokenCatalogData()
  const iconSizes = inFile('sizing').filter((t) => t.type === 'dimension' && t.path.includes('icon'))

  if (iconSizes.length === 0) return null

  return (
    <TokenSpecTable
      title="圖示尺寸"
      columns={[
        { key: 'token', header: 'Token', className: 'w-44' },
        { key: 'value', header: '數值', className: 'w-36' },
        { key: 'role', header: '使用情境' },
        { key: 'example', header: '預覽', className: 'w-28' }
      ]}
    >
      {iconSizes.map((t) => {
        const key = t.path.at(-1) ?? ''
        return (
          <TokenSpecRow key={t.id}>
            <TokenSpecCell className="whitespace-nowrap">
              <TokenCodeChip tokenId={t.id} label={displayPath(t)} />
            </TokenSpecCell>
            <TokenSpecCell className="text-mono-xs tabular-nums text-fg-muted whitespace-nowrap">
              {formatDimWithPx(val(t.id))}
            </TokenSpecCell>
            <TokenSpecCell className="text-body-sm text-fg-muted">
              {ICON_ROLE_LABELS[key] ?? key}
            </TokenSpecCell>
            <TokenSpecCell>
              <div className="p-2xs rounded-xs border-sm border-default bg-layer-2 inline-flex items-center justify-center text-fg">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{ width: v(t.id), height: v(t.id) }}
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="3" />
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                </svg>
              </div>
            </TokenSpecCell>
          </TokenSpecRow>
        )
      })}
    </TokenSpecTable>
  )
}

export function SizingScaleDemo() {
  const { displayPath, inFile, isSystem, val, v } = useTokenCatalogData()
  const sizing = inFile('sizing').filter((t) => t.type === 'dimension')
  const systemSizes = sizing.filter((t) => isSystem(t) && !t.path.includes('control') && !t.path.includes('icon'))
  const globalSizes = sizing.filter((t) => !isSystem(t))

  const renderSizePreview = (id: string, value: ReturnType<typeof val>) => {
    const px = dimensionToPx(value) ?? 0
    if (px <= 80) {
      return (
        <div
          style={{ width: v(id), height: v(id) }}
          className="bg-primary-solid/20 border-sm border-primary-strong rounded-2xs shrink-0"
        />
      )
    }
    return (
      <div className="flex items-center gap-xs w-full overflow-hidden">
        <div
          style={{ width: `min(100%, ${v(id)})` }}
          className="h-3 bg-primary-solid rounded-2xs shrink-0"
        />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-md my-xs">
      {systemSizes.length > 0 && (
        <TokenSpecTable
          title="結構尺寸"
          columns={[
            { key: 'token', header: 'Token', className: 'w-44' },
            { key: 'ref', header: '參照', className: 'w-36' },
            { key: 'value', header: '數值', className: 'w-36' },
            { key: 'example', header: '預覽' }
          ]}
        >
          {systemSizes.map((t) => {
            const value = val(t.id)
            return (
              <TokenSpecRow key={t.id}>
                <TokenSpecCell className="whitespace-nowrap">
                  <TokenCodeChip tokenId={t.id} label={displayPath(t)} />
                </TokenSpecCell>
                <TokenSpecCell className="text-mono-xs text-fg-subtle whitespace-nowrap">
                  {parseTokenRef(t.node.$value)?.replace(/^pd\.global\./, '') ?? '—'}
                </TokenSpecCell>
                <TokenSpecCell className="text-mono-xs tabular-nums text-fg-muted whitespace-nowrap">
                  {formatDimWithPx(value)}
                </TokenSpecCell>
                <TokenSpecCell>
                  {renderSizePreview(t.id, value)}
                </TokenSpecCell>
              </TokenSpecRow>
            )
          })}
        </TokenSpecTable>
      )}

      {globalSizes.length > 0 && (
        <TokenSpecTable
          title="全域尺寸"
          description="80px 以下以實際大小的方塊顯示，超過 80px 以長條顯示。"
          columns={[
            { key: 'token', header: 'Token', className: 'w-44' },
            { key: 'multiple', header: '倍數 (8px)', className: 'w-24' },
            { key: 'value', header: '數值', className: 'w-40' },
            { key: 'example', header: '預覽' }
          ]}
        >
          {globalSizes.map((t) => {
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
                  {renderSizePreview(t.id, value)}
                </TokenSpecCell>
              </TokenSpecRow>
            )
          })}
        </TokenSpecTable>
      )}
    </div>
  )
}
