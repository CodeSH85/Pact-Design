import { useState } from 'react'
import { formatTokenValue, parseTokenRef, toCssVarName } from '@pact-design/tokens/utils/token.js'
import { Button } from '@pact-design/react'
import { RiPlayLine, RiRestartLine } from '@remixicon/react'
import type { Token, TokenValue } from '../../types/tokens'
import {
  TokenCodeChip,
  TokenSpecCell,
  TokenSpecTable,
  useTokenCatalogData
} from './token-showcase-shared'

interface MotionTrackRowProps {
  token: Token
  label: string
  resolvedVal: TokenValue | undefined
  isDuration: boolean
  showRef?: boolean
  forceActive: boolean
}

function MotionTrackRow({
  token,
  label,
  resolvedVal,
  isDuration,
  showRef = false,
  forceActive
}: MotionTrackRowProps) {
  const [hovered, setHovered] = useState(false)
  const [toggled, setToggled] = useState(false)
  const active = hovered || toggled || forceActive
  const vCss = `var(${toCssVarName(token.id)})`
  const ref = parseTokenRef(token.node.$value)?.replace(/^pd\.global\./, '')

  return (
    <tr
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="hover:bg-layer-1-hover last:[&_td]:border-b-0"
    >
      <TokenSpecCell className="whitespace-nowrap">
        <TokenCodeChip tokenId={token.id} label={label} />
      </TokenSpecCell>
      {showRef && (
        <TokenSpecCell className="text-mono-xs text-fg-subtle whitespace-nowrap">
          {ref ?? '—'}
        </TokenSpecCell>
      )}
      <TokenSpecCell className="text-mono-xs tabular-nums text-fg-muted whitespace-nowrap">
        {formatTokenValue(token.type, resolvedVal)}
      </TokenSpecCell>
      <TokenSpecCell className="min-w-12rem">
        <button
          type="button"
          aria-pressed={active}
          aria-label={`切換 ${label} 動態預覽`}
          onClick={() => setToggled((prev) => !prev)}
          style={{ containerType: 'inline-size' }}
          className="relative w-full h-6 rounded-full bg-layer-2 border-sm border-default overflow-hidden p-3xs flex items-center cursor-pointer focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-focus focus-visible:outline-offset-2"
        >
          <span
            aria-hidden="true"
            className="w-4 h-4 rounded-full bg-primary-solid"
            style={{
              transform: active ? 'translateX(calc(100cqw - 100% - 4px))' : 'translateX(0)',
              transitionProperty: 'transform',
              transitionDuration: isDuration ? vCss : '320ms',
              transitionTimingFunction: isDuration
                ? `var(${toCssVarName('pd.system.motion.easing.$root')}, ease)`
                : vCss
            }}
          />
        </button>
      </TokenSpecCell>
    </tr>
  )
}

export function MotionDurationDemo() {
  const { displayPath, inFile, isSystem, val } = useTokenCatalogData()
  const [playingSys, setPlayingSys] = useState(false)
  const [playingGlobal, setPlayingGlobal] = useState(false)

  const durations = inFile('motion').filter((t) => t.type === 'duration')
  const sysDurations = durations.filter(isSystem)
  const globalDurations = durations.filter((t) => !isSystem(t))

  if (durations.length === 0) return null

  return (
    <div className="flex flex-col gap-md my-xs">
      {sysDurations.length > 0 && (
        <TokenSpecTable
          title="System · 轉場時間（pd.system.motion.duration.*）"
          description="將滑鼠移至或點擊任一列，或點擊「同步預覽」同時比較各級轉場速度。"
          action={(
            <Button
              variant="subtle"
              color="neutral"
              size="xs"
              onClick={() => setPlayingSys((prev) => !prev)}
            >
              {playingSys ? <RiRestartLine /> : <RiPlayLine />}
              {playingSys ? '重置位置' : '同步預覽'}
            </Button>
          )}
          columns={[
            { key: 'token', header: 'Token', className: 'w-48' },
            { key: 'ref', header: '參照', className: 'w-40' },
            { key: 'value', header: '數值', className: 'w-24' },
            { key: 'example', header: '動態預覽（Hover / 點擊）' }
          ]}
        >
          {sysDurations.map((t) => (
            <MotionTrackRow
              key={t.id}
              token={t}
              label={displayPath(t)}
              resolvedVal={val(t.id)}
              isDuration
              showRef
              forceActive={playingSys}
            />
          ))}
        </TokenSpecTable>
      )}

      {globalDurations.length > 0 && (
        <TokenSpecTable
          title="Global · 時間刻度原始尺度（pd.global.motion.duration.*）"
          action={(
            <Button
              variant="subtle"
              color="neutral"
              size="xs"
              onClick={() => setPlayingGlobal((prev) => !prev)}
            >
              {playingGlobal ? <RiRestartLine /> : <RiPlayLine />}
              {playingGlobal ? '重置位置' : '同步預覽'}
            </Button>
          )}
          columns={[
            { key: 'token', header: 'Token', className: 'w-48' },
            { key: 'value', header: '數值', className: 'w-24' },
            { key: 'example', header: '動態預覽（Hover / 點擊）' }
          ]}
        >
          {globalDurations.map((t) => (
            <MotionTrackRow
              key={t.id}
              token={t}
              label={displayPath(t)}
              resolvedVal={val(t.id)}
              isDuration
              forceActive={playingGlobal}
            />
          ))}
        </TokenSpecTable>
      )}
    </div>
  )
}

export function MotionEasingDemo() {
  const { displayPath, inFile, isSystem, val } = useTokenCatalogData()
  const [playingSys, setPlayingSys] = useState(false)
  const [playingGlobal, setPlayingGlobal] = useState(false)

  const easings = inFile('motion').filter((t) => t.type === 'cubicBezier')
  const sysEasings = easings.filter(isSystem)
  const globalEasings = easings.filter((t) => !isSystem(t))

  if (easings.length === 0) return null

  return (
    <div className="flex flex-col gap-md my-xs">
      {sysEasings.length > 0 && (
        <TokenSpecTable
          title="System · 緩動曲線（pd.system.motion.easing.*）"
          description="以 320ms 統一時長比較各曲線的加減速體感（Hover 或點擊同步預覽）。"
          action={(
            <Button
              variant="subtle"
              color="neutral"
              size="xs"
              onClick={() => setPlayingSys((prev) => !prev)}
            >
              {playingSys ? <RiRestartLine /> : <RiPlayLine />}
              {playingSys ? '重置位置' : '同步預覽'}
            </Button>
          )}
          columns={[
            { key: 'token', header: 'Token', className: 'w-48' },
            { key: 'ref', header: '參照', className: 'w-40' },
            { key: 'value', header: '曲線參數', className: 'w-56' },
            { key: 'example', header: '動態預覽（Hover / 點擊）' }
          ]}
        >
          {sysEasings.map((t) => (
            <MotionTrackRow
              key={t.id}
              token={t}
              label={displayPath(t)}
              resolvedVal={val(t.id)}
              isDuration={false}
              showRef
              forceActive={playingSys}
            />
          ))}
        </TokenSpecTable>
      )}

      {globalEasings.length > 0 && (
        <TokenSpecTable
          title="Global · 緩動曲線原始尺度（pd.global.motion.easing.*）"
          action={(
            <Button
              variant="subtle"
              color="neutral"
              size="xs"
              onClick={() => setPlayingGlobal((prev) => !prev)}
            >
              {playingGlobal ? <RiRestartLine /> : <RiPlayLine />}
              {playingGlobal ? '重置位置' : '同步預覽'}
            </Button>
          )}
          columns={[
            { key: 'token', header: 'Token', className: 'w-48' },
            { key: 'value', header: '曲線參數', className: 'w-56' },
            { key: 'example', header: '動態預覽（Hover / 點擊）' }
          ]}
        >
          {globalEasings.map((t) => (
            <MotionTrackRow
              key={t.id}
              token={t}
              label={displayPath(t)}
              resolvedVal={val(t.id)}
              isDuration={false}
              forceActive={playingGlobal}
            />
          ))}
        </TokenSpecTable>
      )}
    </div>
  )
}
