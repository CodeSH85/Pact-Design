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
  xs: 'Ultra-Compact · 內嵌動作 / 樹狀節點',
  sm: 'Compact · 高密度資料列 / 緊湊工具列',
  md: 'Default · 標準控制項 / 資料表格列',
  lg: 'Comfortable · 表單對話框控制項',
  xl: 'Spacious · 頂部主要操作列'
}

const ICON_ROLE_LABELS: Record<string, string> = {
  xs: '展開箭頭 / 狀態徽章內嵌圖示',
  sm: '高密度工具列 / 表格列動作（配 control.xs–sm）',
  md: '標準按鈕與側欄導覽圖示（配 control.md–lg）',
  lg: '頂部主工具列 / 對話框標題圖示（配 control.xl）',
  xl: '空白狀態 / 區塊引導圖示'
}

export function SizingControlDemo() {
  const { displayPath, inFile, val, v } = useTokenCatalogData()
  const controlHeights = inFile('sizing').filter((t) => t.type === 'dimension' && t.path.includes('control'))

  if (controlHeights.length === 0) return null

  return (
    <TokenSpecTable
      title="System · 控制項高度（pd.system.size.control.*）"
      columns={[
        { key: 'token', header: 'Token', className: 'w-44' },
        { key: 'value', header: '數值', className: 'w-36' },
        { key: 'role', header: '密度定位' },
        { key: 'example', header: '視覺預覽', className: 'w-52' }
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
      title="System · 圖示尺寸（pd.system.size.icon.*）"
      columns={[
        { key: 'token', header: 'Token', className: 'w-44' },
        { key: 'value', header: '數值', className: 'w-36' },
        { key: 'role', header: '應用場景' },
        { key: 'example', header: '視覺預覽', className: 'w-28' }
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
          title="System · 基礎尺寸（pd.system.size.*）"
          columns={[
            { key: 'token', header: 'Token', className: 'w-44' },
            { key: 'ref', header: '參照', className: 'w-36' },
            { key: 'value', header: '數值', className: 'w-36' },
            { key: 'example', header: '視覺預覽' }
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
          title="Global · 尺寸原始尺度（pd.global.size.*）"
          description="80px 以下以實際等比例方塊呈現，超過 80px 的容器寬度尺度以水平長條示意。"
          columns={[
            { key: 'token', header: 'Token', className: 'w-44' },
            { key: 'multiple', header: '倍數 (8px)', className: 'w-24' },
            { key: 'value', header: '數值', className: 'w-40' },
            { key: 'example', header: '視覺預覽' }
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
