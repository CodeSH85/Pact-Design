import { useEffect, useState } from 'react'
import { dimensionToPx, parseTokenRef } from '@pact-design/tokens/utils/token.js'
import { useCurrentBreakpoint } from '@pact-design/react'
import { StatusPill } from '../ui/StatusPill'
import {
  TokenCodeChip,
  TokenSpecCell,
  TokenSpecRow,
  TokenSpecTable,
  formatDimWithPx,
  useTokenCatalogData
} from './token-showcase-shared'

const BREAKPOINT_ROLES: Record<string, string> = {
  sm: '大尺寸手機與橫向手持裝置',
  md: '直向平板與雙欄表單版面',
  lg: '橫向平板、小型筆電與固定側欄工作區',
  xl: '標準桌面螢幕與三欄文件版面',
  '2xl': '寬螢幕與高密度多欄儀表板'
}

const CONTAINER_ROLES: Record<string, string> = {
  xs: '精簡屬性面板、迷你卡片與側邊欄區塊',
  sm: '側邊抽屜、單欄表單卡片與浮動面板',
  md: '標準對話框、雙欄控制群組與列表卡片',
  lg: '寬版對話框與複合篩選工具列',
  xl: '主工作區次級區塊與雙欄資訊面板',
  '2xl': '長文閱讀容器與寬版資料表卡片',
  '3xl': '半螢幕多欄工作面板與大型檢視器'
}

export function LayoutBreakpointDemo() {
  const { displayPath, inFile, isSystem, leafName, val } = useTokenCatalogData()
  const activeTier = useCurrentBreakpoint()
  const [viewportWidth, setViewportWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 0
  )

  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth)
    onResize()
    window.addEventListener('resize', onResize, { passive: true })
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const layoutTokens = inFile('layout').filter((t) => t.type === 'dimension' && t.path.includes('breakpoint'))
  const sysBreakpoints = layoutTokens.filter(isSystem)
  const globalBreakpoints = layoutTokens.filter((t) => !isSystem(t))

  if (layoutTokens.length === 0) return null

  const maxPx = Math.max(
    1,
    ...layoutTokens.map((t) => dimensionToPx(val(t.id)) ?? 0)
  )

  return (
    <div className="flex flex-col gap-md my-xs">
      <div className="flex flex-wrap items-center justify-between gap-sm px-md py-sm rounded-xs bg-muted border border-default">
        <div className="flex flex-wrap items-center gap-xs">
          <span className="text-label-sm font-medium text-fg">目前視窗狀態</span>
          <StatusPill tone="primary" variant="solid" size="sm" className="font-mono">
            {activeTier}
          </StatusPill>
          {viewportWidth > 0 && (
            <span className="text-mono-xs tabular-nums text-fg-muted">
              {viewportWidth}px
            </span>
          )}
        </div>
        <span className="text-caption-md text-fg-subtle">
          調整瀏覽器視窗寬度即可即時觀察目前命中的斷點區間
        </span>
      </div>

      {sysBreakpoints.length > 0 && (
        <TokenSpecTable
          title="System · 視窗斷點（pd.system.layout.breakpoint.*）"
          description="採行動優先的 min-width 策略；未達 sm 斷點的窄螢幕由基礎樣式承接。"
          columns={[
            { key: 'token', header: 'Token', className: 'w-48' },
            { key: 'ref', header: '參照', className: 'w-44' },
            { key: 'value', header: '最小寬度', className: 'w-28' },
            { key: 'role', header: '適用版面情境' },
            { key: 'example', header: '相對比例', className: 'w-40' }
          ]}
        >
          {sysBreakpoints.map((t) => {
            const key = leafName(t)
            const value = val(t.id)
            const px = dimensionToPx(value) ?? 0
            const pct = Math.max(8, Math.round((px / maxPx) * 100))
            const isActive = activeTier === key

            return (
              <TokenSpecRow key={t.id}>
                <TokenSpecCell className="whitespace-nowrap">
                  <div className="flex items-center gap-2xs">
                    <TokenCodeChip tokenId={t.id} label={displayPath(t)} />
                    {isActive && (
                      <StatusPill tone="primary" size="xs">目前</StatusPill>
                    )}
                  </div>
                </TokenSpecCell>
                <TokenSpecCell className="text-mono-xs text-fg-subtle whitespace-nowrap">
                  {parseTokenRef(t.node.$value)?.replace(/^pd\.global\./, '') ?? '—'}
                </TokenSpecCell>
                <TokenSpecCell className="text-mono-xs tabular-nums font-medium text-fg whitespace-nowrap">
                  {formatDimWithPx(value)}
                </TokenSpecCell>
                <TokenSpecCell className="text-body-sm text-fg-muted">
                  {BREAKPOINT_ROLES[key] ?? '—'}
                </TokenSpecCell>
                <TokenSpecCell className="min-w-9rem">
                  <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-colors ${isActive ? 'bg-primary-solid' : 'bg-primary-solid/45'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </TokenSpecCell>
              </TokenSpecRow>
            )
          })}
        </TokenSpecTable>
      )}

      {globalBreakpoints.length > 0 && (
        <TokenSpecTable
          title="Global · 視窗斷點原始尺度（pd.global.layout.breakpoint.*）"
          columns={[
            { key: 'token', header: 'Token', className: 'w-52' },
            { key: 'value', header: '數值', className: 'w-28' },
            { key: 'example', header: '相對比例' }
          ]}
        >
          {globalBreakpoints.map((t) => {
            const value = val(t.id)
            const px = dimensionToPx(value) ?? 0
            const pct = Math.max(8, Math.round((px / maxPx) * 100))

            return (
              <TokenSpecRow key={t.id}>
                <TokenSpecCell className="whitespace-nowrap">
                  <TokenCodeChip tokenId={t.id} label={displayPath(t)} />
                </TokenSpecCell>
                <TokenSpecCell className="text-mono-xs tabular-nums text-fg-muted whitespace-nowrap">
                  {formatDimWithPx(value)}
                </TokenSpecCell>
                <TokenSpecCell className="min-w-10rem">
                  <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden">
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

export function LayoutContainerDemo() {
  const { displayPath, inFile, isSystem, leafName, val } = useTokenCatalogData()
  const containerTokens = inFile('layout').filter((t) => t.type === 'dimension' && t.path.includes('container'))
  const sysContainers = containerTokens.filter(isSystem)
  const globalContainers = containerTokens.filter((t) => !isSystem(t))

  if (containerTokens.length === 0) return null

  const maxPx = Math.max(
    1,
    ...containerTokens.map((t) => dimensionToPx(val(t.id)) ?? 0)
  )

  return (
    <div className="flex flex-col gap-md my-xs">
      {sysContainers.length > 0 && (
        <TokenSpecTable
          title="System · 容器查詢寬度（pd.system.layout.container.*）"
          description="供獨立卡片、側邊面板與對話框依自身容器寬度進行局部版面調整。"
          columns={[
            { key: 'token', header: 'Token', className: 'w-48' },
            { key: 'ref', header: '參照', className: 'w-44' },
            { key: 'value', header: '最小寬度', className: 'w-40' },
            { key: 'role', header: '適用容器情境' },
            { key: 'example', header: '相對比例', className: 'w-40' }
          ]}
        >
          {sysContainers.map((t) => {
            const key = leafName(t)
            const value = val(t.id)
            const px = dimensionToPx(value) ?? 0
            const pct = Math.max(10, Math.round((px / maxPx) * 100))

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
                <TokenSpecCell className="text-body-sm text-fg-muted">
                  {CONTAINER_ROLES[key] ?? '—'}
                </TokenSpecCell>
                <TokenSpecCell className="min-w-9rem">
                  <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden">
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

      {globalContainers.length > 0 && (
        <TokenSpecTable
          title="Global · 容器寬度原始尺度（pd.global.layout.container.*）"
          columns={[
            { key: 'token', header: 'Token', className: 'w-52' },
            { key: 'value', header: '數值', className: 'w-40' },
            { key: 'example', header: '相對比例' }
          ]}
        >
          {globalContainers.map((t) => {
            const value = val(t.id)
            const px = dimensionToPx(value) ?? 0
            const pct = Math.max(10, Math.round((px / maxPx) * 100))

            return (
              <TokenSpecRow key={t.id}>
                <TokenSpecCell className="whitespace-nowrap">
                  <TokenCodeChip tokenId={t.id} label={displayPath(t)} />
                </TokenSpecCell>
                <TokenSpecCell className="text-mono-xs tabular-nums text-fg-muted whitespace-nowrap">
                  {formatDimWithPx(value)}
                </TokenSpecCell>
                <TokenSpecCell className="min-w-10rem">
                  <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden">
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
