import { useEffect, useState } from 'react'
import { dimensionToPx, parseTokenRef } from '@pact-design/tokens/utils/token.js'
import { Chip, useCurrentBreakpoint } from '@pact-design/react'
import {
  TokenCodeChip,
  TokenSpecCell,
  TokenSpecRow,
  TokenSpecTable,
  formatDimWithPx,
  useTokenCatalogData
} from './token-showcase-shared'

const BREAKPOINT_ROLES: Record<string, string> = {
  sm: '大尺寸手機、橫向手持裝置',
  md: '直向平板、兩欄表單',
  lg: '橫向平板、小型筆電、固定側欄',
  xl: '一般桌面螢幕、三欄版面',
  '2xl': '寬螢幕、多欄儀表板'
}

const CONTAINER_ROLES: Record<string, string> = {
  xs: '屬性檢視器、窄側邊欄中的資訊卡片',
  sm: '側邊抽屜內容、小型確認對話框、篩選卡片',
  md: '一般對話框、兩欄表單',
  lg: '設定面板、帶圖示與按鈕的工具列',
  xl: '次要工作面板、並排預覽',
  '2xl': '長文閱讀區、寬版互動視窗',
  '3xl': '半螢幕工作區、資料檢視器、多欄面板'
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
      <div className="flex flex-wrap items-center justify-between gap-sm px-md py-sm rounded-xs bg-layer-2 border border-default">
        <div className="flex flex-wrap items-center gap-xs">
          <span className="text-label-sm font-medium text-fg">目前視窗</span>
          <Chip color="primary" size="sm" className="font-mono">
            {activeTier}
          </Chip>
          {viewportWidth > 0 && (
            <span className="text-mono-xs tabular-nums text-fg-muted">
              {viewportWidth}px
            </span>
          )}
        </div>
        <span className="text-caption-md text-fg-subtle">
          調整瀏覽器寬度可查看目前的斷點
        </span>
      </div>

      {sysBreakpoints.length > 0 && (
        <TokenSpecTable
          title="視窗斷點"
          columns={[
            { key: 'token', header: 'Token', className: 'w-48' },
            { key: 'ref', header: '參照', className: 'w-44' },
            { key: 'value', header: '最小寬度', className: 'w-28' },
            { key: 'role', header: '使用情境' },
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
                      <Chip color="primary" size="xs">目前</Chip>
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
                  <div className="h-2.5 w-full rounded-full bg-layer-2 overflow-hidden">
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
          title="全域視窗斷點"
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
          title="容器寬度"
          columns={[
            { key: 'token', header: 'Token', className: 'w-48' },
            { key: 'ref', header: '參照', className: 'w-44' },
            { key: 'value', header: '最小寬度', className: 'w-40' },
            { key: 'role', header: '使用情境' },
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

      {globalContainers.length > 0 && (
        <TokenSpecTable
          title="全域容器寬度"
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
