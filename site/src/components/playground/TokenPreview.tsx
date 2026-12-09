import { useState, type CSSProperties, type ReactNode } from 'react'
import { toCssVarName } from '@pact-design/tokens/utils/token.js'
import {
  Button,
  Checkbox,
  Menu,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  TooltipTrigger,
  type MenuItemData
} from '@pact-design/react'
import { RiMoonLine, RiSideBarFill, RiSideBarLine, RiSunLine } from '@remixicon/react'
import type { ThemeMode, Token } from '../../types/tokens'

interface SemanticColorPair {
  role: string
  bg: Token
  on: Token
  subtle?: Token
  onSubtle?: Token
  border?: Token
}

interface PreviewSectionProps {
  id: string
  title: string
  note?: string
  children: ReactNode
}

function PreviewSection({ id, title, note, children }: PreviewSectionProps) {
  return (
    <section
      id={`pv-${id}`}
      className="flex flex-col gap-md p-sm sm:p-md rounded-sm bg-subtle border-sm border-default"
    >
      <header className="flex flex-col gap-3xs pb-xs border-b border-subtle">
        <h2 className="text-heading-xs text-fg m-0">{title}</h2>
        {note && <p className="text-caption-md text-fg-subtle m-0">{note}</p>}
      </header>
      {children}
    </section>
  )
}

export interface TokenPreviewProps {
  tokens: Map<string, Token>
  theme: ThemeMode
  sidebarCollapsed: boolean
  onToggleSidebar: () => void
  onThemeChange: (theme: ThemeMode) => void
  onJump: (id?: string) => void
}

export function TokenPreview({
  tokens,
  theme,
  sidebarCollapsed,
  onToggleSidebar,
  onThemeChange,
  onJump
}: TokenPreviewProps) {
  const [sampleEmail, setSampleEmail] = useState('hello@pactdesign.dev')
  const [sampleCompact, setSampleCompact] = useState(true)
  const [sampleApca, setSampleApca] = useState(true)

  const all = [...tokens.values()]
  const has = (id?: string): id is string => !!id && tokens.has(id)
  const v = (id?: string, fallback = ''): string =>
    has(id) ? `var(${toCssVarName(id)}${fallback ? `, ${fallback}` : ''})` : fallback
  const byType = (type: string): Token[] => all.filter((t) => t.type === type)
  const cleanPath = (t: Token): string[] => t.path.filter((seg) => seg !== '$root')
  const leafName = (t: Token): string => cleanPath(t).at(-1) ?? ''

  const typos = byType('typography')
  const pickTypo = (role: string, size: string): string | undefined =>
    typos.find((t) => t.path.includes(role) && leafName(t) === size)?.id ??
    typos.find((t) => t.path.includes(role))?.id

  const fontStyle = (id?: string): CSSProperties => {
    if (!has(id)) return {}
    const n = toCssVarName(id)
    return {
      font: `var(${n})`,
      letterSpacing: `var(${n}-letter-spacing)`
    }
  }

  const onSolidToken = tokens.get('pd.system.color.fg.on-solid')
  const pairs: SemanticColorPair[] = byType('color')
    .filter(
      (t) =>
        t.path[1] === 'system' &&
        t.path[2] === 'color' &&
        t.path[3] === 'bg' &&
        t.path.length === 7 &&
        t.path[5] === 'solid' &&
        t.path[6] === '$root'
    )
    .map((t): SemanticColorPair | null => {
      const role = t.path[4]
      if (!role || !onSolidToken) return null
      return {
        role,
        bg: t,
        on: onSolidToken,
        subtle: tokens.get(`pd.system.color.bg.${role}.subtle.$root`),
        onSubtle: tokens.get(`pd.system.color.fg.${role}.strong`),
        border: tokens.get(`pd.system.color.border.${role}.subtle`)
      }
    })
    .filter((p): p is SemanticColorPair => p !== null)

  const pairFor = (name: string): SemanticColorPair | undefined =>
    pairs.find((p) => p.role === name)

  const headingId = pickTypo('heading', 'md') ?? pickTypo('heading', 'sm')
  const headingXsId = pickTypo('heading', 'xs')
  const bodySmId = pickTypo('body', 'sm')
  const labelId = pickTypo('label', 'sm') ?? pickTypo('label', 'md')
  const labelXsId = pickTypo('label', 'xs') ?? pickTypo('label', 'sm')

  const renderBadge = (p: SemanticColorPair | undefined) => {
    if (!p) return null
    const name = p.role
    const bgCss = p.subtle ? v(p.subtle.id) : v(p.bg.id)
    const fgCss = p.onSubtle ? v(p.onSubtle.id) : v(p.on.id)
    const borderCss = p.border ? v(p.border.id) : 'transparent'
    const jumpId = p.subtle?.id ?? p.bg.id
    return (
      <span
        key={name}
        onClick={(e) => {
          e.stopPropagation()
          onJump(jumpId)
        }}
        title={jumpId}
        style={{
          ...fontStyle(labelXsId),
          background: bgCss,
          color: fgCss,
          borderColor: borderCss
        }}
        className="inline-flex items-center px-2xs py-3xs rounded-2xs border-sm cursor-pointer"
      >
        {name}
      </span>
    )
  }

  const renderAlert = (p: SemanticColorPair | undefined, title: string, text: string) => {
    if (!p) return null
    const bgCss = p.subtle ? v(p.subtle.id) : v(p.bg.id)
    const borderCss = p.border ? v(p.border.id) : 'transparent'
    const titleCss = p.onSubtle ? v(p.onSubtle.id) : v(p.bg.id)
    const jumpId = p.subtle?.id ?? p.bg.id

    return (
      <div
        key={title}
        onClick={() => onJump(jumpId)}
        title={jumpId}
        style={{
          background: bgCss,
          borderColor: borderCss
        }}
        className="flex items-start gap-xs px-sm py-xs rounded-xs border-sm cursor-pointer"
      >
        <span
          style={{
            background: v(p.bg.id),
            color: v(p.on.id)
          }}
          className="inline-flex items-center justify-center w-4 h-4 rounded-2xs text-label-xs font-bold shrink-0 mt-0.5"
        >
          !
        </span>
        <div className="flex flex-col gap-3xs">
          <strong style={{ ...fontStyle(labelId), color: titleCss }}>{title}</strong>
          <span className="text-body-sm text-fg">{text}</span>
        </div>
      </div>
    )
  }

  const sampleMenuItems: MenuItemData[] = [
    {
      type: 'group',
      label: 'Jump to Token',
      items: [
        { label: 'pd.system.color.bg.primary.solid', shortcut: 'Color', onClick: () => onJump('pd.system.color.bg.primary.solid.$root') },
        { label: 'pd.system.color.bg', shortcut: 'Background', onClick: () => onJump('pd.system.color.bg.$root') },
        { label: 'pd.system.elevation.lg', shortcut: 'Shadow', onClick: () => onJump('pd.system.elevation.lg') }
      ]
    },
    { type: 'separator' },
    {
      label: 'Inspect Danger Token',
      color: 'danger',
      onClick: () => onJump('pd.system.color.bg.danger.solid.$root')
    }
  ]

  return (
    <div className="flex-1 min-w-0 flex flex-col min-h-0 overflow-hidden bg-default">
      {/* Preview Toolbar */}
      <div className="flex flex-wrap items-center gap-xs sm:gap-sm px-sm sm:px-md py-xs bg-subtle border-b border-default shrink-0">
        <TooltipTrigger>
          <Button
            variant="subtle"
            color="neutral"
            size="xs"
            onPress={onToggleSidebar}
            aria-expanded={!sidebarCollapsed}
            className="hidden lg:inline-flex"
          >
            {sidebarCollapsed ? <RiSideBarLine /> : <RiSideBarFill />}
            {sidebarCollapsed ? '展開側欄' : '收合側欄'}
          </Button>
          <Tooltip>收合或展開左側編輯器 (⌘B / Ctrl+B)</Tooltip>
        </TooltipTrigger>

        <ToggleButtonGroup
          aria-label="預覽主題"
          selectionMode="single"
          disallowEmptySelection
          selectedKeys={new Set([theme])}
          onSelectionChange={(keys) => {
            const next = [...keys][0]
            if (next === 'light' || next === 'dark') {
              onThemeChange(next)
            }
          }}
        >
          <ToggleButton id="light" size="xs" variant="solid" color="primary">
            <RiSunLine />
            <span>
              淺色<span className="hidden sm:inline">主題 Light</span>
            </span>
          </ToggleButton>
          <ToggleButton id="dark" size="xs" variant="solid" color="primary">
            <RiMoonLine />
            <span>
              深色<span className="hidden sm:inline">主題 Dark</span>
            </span>
          </ToggleButton>
        </ToggleButtonGroup>

        <span className="hidden md:inline text-caption-md text-fg-subtle">
          切換主題將同步預覽與左側編輯器（點擊預覽元素可跳轉至對應 token；完整規格視覺化請見「設計基礎」各章節）
        </span>
      </div>

      {/* Preview Canvas */}
      <div
        data-canvas={theme}
        className="flex-1 min-h-0 overflow-y-auto p-sm sm:p-md flex flex-col gap-lg"
      >
        <PreviewSection
          id="ui"
          title="UI 範例"
          note="以 System token 與 React Aria 元件組合而成的互動範例（點擊區塊可定位左側 token）"
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-sm">
            <div className="flex flex-col gap-sm p-md rounded-sm bg-muted border-sm border-default shadow-elevation-xs">
              <div className="flex flex-col gap-3xs">
                <span
                  onClick={() => onJump(labelXsId)}
                  title={labelXsId}
                  className="text-label-xs text-fg-subtle uppercase cursor-pointer w-fit"
                >
                  Workspace · Compact UI
                </span>
                <h3
                  onClick={() => onJump(headingId)}
                  title={headingId}
                  className="text-heading-md text-fg m-0 cursor-pointer w-fit"
                >
                  專案設定 Project Settings
                </h3>
                {headingXsId && (
                  <div
                    onClick={() => onJump(headingXsId)}
                    title={headingXsId}
                    className="text-heading-xs font-medium text-fg cursor-pointer w-fit"
                  >
                    高密度、緊湊且直截了當的介面配置
                  </div>
                )}
                <p
                  onClick={() => onJump(bodySmId)}
                  title={bodySmId}
                  className="text-body-sm text-fg-subtle m-0 cursor-pointer"
                >
                  減少非必要的留白與視覺裝飾，專注於清晰的資訊階層與快速操作。
                </p>
              </div>

              <TextField
                size="md"
                label="電子郵件 Email"
                description="圖說與輔助標註 (Caption)：變更將即時套用至所有連線工作階段。"
                value={sampleEmail}
                onChange={setSampleEmail}
              />

              <div className="flex flex-col gap-xs pt-2xs border-t border-subtle">
                <Checkbox
                  checked={sampleCompact}
                  onCheckedChange={setSampleCompact}
                  label="啟用高密度緊湊模式 (Compact Density)"
                  description="使用 4px 基準網格與 28px–32px 控制項高度。"
                />
                <Checkbox
                  checked={sampleApca}
                  onCheckedChange={setSampleApca}
                  label="強制執行 APCA Lc 對比度檢測"
                  description="即時驗證淺色與深色主題下的字體與背景對比。"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2xs pt-2xs">
                <Button variant="solid" color="primary" size="sm" onPress={() => onJump('pd.system.color.bg.primary.solid.$root')}>
                  Primary
                </Button>
                <Button variant="subtle" color="neutral" size="sm" onPress={() => onJump('pd.system.color.bg.neutral.subtle.$root')}>
                  Subtle Neutral
                </Button>
                <Button variant="subtle" color="info" size="sm" onPress={() => onJump('pd.system.color.bg.info.subtle.$root')}>
                  Subtle Info
                </Button>
                <Button variant="solid" color="danger" size="sm" onPress={() => onJump('pd.system.color.bg.danger.solid.$root')}>
                  Danger
                </Button>
                <Menu triggerLabel="更多操作" items={sampleMenuItems} />
              </div>
            </div>

            <div className="flex flex-col gap-xs">
              <div className="flex flex-col gap-xs p-md rounded-sm bg-muted border-sm border-default shadow-elevation-xs">
                <h4
                  onClick={() => onJump(labelId)}
                  className="text-label-sm text-fg m-0 cursor-pointer"
                >
                  狀態提示 Alerts
                </h4>
                {renderAlert(pairFor('success'), '儲存成功', '設定變更已即時同步。')}
                {renderAlert(pairFor('warning'), '額度提醒', '儲存空間使用率已達 85%。')}
                {renderAlert(pairFor('danger'), '連線異常', '無法連線至遠端節點，請檢查網路狀態。')}
                {renderAlert(pairFor('info'), '快捷鍵', '按下 ⌘B 可快速收合左側編輯面板。')}
              </div>

              <div className="flex flex-col gap-xs p-md rounded-sm bg-muted border-sm border-default shadow-elevation-xs">
                <h4
                  onClick={() => onJump(labelId)}
                  className="text-label-sm text-fg m-0 cursor-pointer"
                >
                  語意色按鈕與標籤 Semantic Roles &amp; Badges
                </h4>
                <div className="flex flex-wrap gap-2xs">
                  {pairs.map((p) => {
                    const name = p.role
                    return (
                      <button
                        key={name}
                        type="button"
                        onClick={() => onJump(p.bg.id)}
                        title={p.bg.id}
                        style={{
                          ...fontStyle(labelId),
                          background: v(p.bg.id),
                          color: v(p.on.id),
                          borderColor: v(p.bg.id)
                        }}
                        className="h-control-sm px-sm rounded-xs border-sm inline-flex items-center cursor-pointer"
                      >
                        {name}
                      </button>
                    )
                  })}
                </div>
                <div className="flex flex-wrap gap-2xs">
                  {pairs.map((p) => renderBadge(p))}
                </div>
              </div>
            </div>
          </div>
        </PreviewSection>
      </div>
    </div>
  )
}
