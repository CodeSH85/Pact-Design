import { useCallback, useEffect, useMemo, useState } from 'react'
import { deepCloneJson, isJsonEqual } from '@pact-design/tokens/utils/helper.js'
import * as T from '@pact-design/tokens/utils/token.js'
import { loadTokenCatalog } from '../../utils/tokens-loader'
import {
  Button,
  ModalContent,
  ModalDialog,
  ModalFooter,
  ModalHeader,
  Tab,
  TabList,
  Tabs,
  toast,
  useBreakpoint
} from '@pact-design/react'
import { StatusPill } from '../ui/StatusPill'
import { RiAlertLine, RiCodeLine, RiDownloadLine, RiRestartLine } from '@remixicon/react'
import { CATEGORY_ORDER, TokenEditor } from './TokenEditor'
import { TokenPreview } from './TokenPreview'
import type {
  ResolvedTokenEntry,
  ThemeMode,
  Token,
  TokenFiles,
  TokenIssue,
  TokenLevel
} from '../../types/tokens'

type ActiveModalType = 'css' | 'issues' | 'reset' | null

export function TokenPlayground() {
  const [files, setFiles] = useState<TokenFiles>(() => deepCloneJson(loadTokenCatalog().files))
  const [original] = useState<TokenFiles>(() => deepCloneJson(loadTokenCatalog().files))
  const [revision, setRevision] = useState<number>(0)

  const [theme, setTheme] = useState<ThemeMode>(() => {
    if (typeof document !== 'undefined') {
      const attr = document.documentElement.getAttribute('data-theme')
      return attr === 'dark' ? 'dark' : 'light'
    }
    return 'light'
  })
  const [category, setCategory] = useState<string>('color')
  const [query, setQuery] = useState<string>('')
  const [level, setLevel] = useState<TokenLevel>('all')
  const [selectedShade, setSelectedShade] = useState<Record<string, string>>({})
  const [paletteTools, setPaletteTools] = useState<Set<string>>(() => new Set())
  const isSplitLayout = useBreakpoint('lg')
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false)
  const [mobilePane, setMobilePane] = useState<'editor' | 'preview'>('editor')

  const [activeModal, setActiveModal] = useState<ActiveModalType>(null)
  const [flashedId, setFlashedId] = useState<string | null>(null)

  const showToast = useCallback((message: string, isError = false) => {
    if (isError) {
      toast.danger(message, undefined, { timeout: 2200 })
    } else {
      toast.info(message, undefined, { timeout: 2200 })
    }
  }, [])

  useEffect(() => {
    document.title = 'Token Playground | Pact Design'
  }, [])

  // Sync with site header theme toggle
  useEffect(() => {
    const onSiteThemeChange = (e: Event) => {
      const nextTheme = (e as CustomEvent<{ theme?: ThemeMode }>).detail?.theme
      if (nextTheme === 'light' || nextTheme === 'dark') {
        setTheme(nextTheme)
      }
    }
    window.addEventListener('pact:theme-change', onSiteThemeChange)
    return () => window.removeEventListener('pact:theme-change', onSiteThemeChange)
  }, [])

  const handleThemeChange = useCallback((nextTheme: ThemeMode) => {
    setTheme(nextTheme)
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', nextTheme)
      localStorage.setItem('pact-theme', nextTheme)
      window.dispatchEvent(new CustomEvent<{ theme: ThemeMode }>('pact:theme-change', { detail: { theme: nextTheme } }))
    }
  }, [])

  const originalTokensByTheme = useMemo<Record<ThemeMode, Map<string, Token>>>(() => {
    if (!Object.keys(original).length) {
      return { light: new Map(), dark: new Map() }
    }
    return {
      light: T.flattenTokenFiles(original, 'light').tokens,
      dark: T.flattenTokenFiles(original, 'dark').tokens
    }
  }, [original])

  const derived = useMemo(() => {
    // revision triggers recomputation when token nodes are mutated in place
    void revision
    const lightFlat = T.flattenTokenFiles(files, 'light')
    const darkFlat = T.flattenTokenFiles(files, 'dark')
    const activeFlat = theme === 'dark' ? darkFlat : lightFlat

    const parityIssues: TokenIssue[] = []
    for (const t of lightFlat.tokens.values()) {
      if (T.getThemeFromPath(t.file) === 'light' && !darkFlat.tokens.has(t.id)) {
        parityIssues.push({
          id: t.id,
          file: t.file,
          message: '在深色主題 (*.dark.json) 中缺少對應的同名 token'
        })
      }
    }
    for (const t of darkFlat.tokens.values()) {
      if (T.getThemeFromPath(t.file) === 'dark' && !lightFlat.tokens.has(t.id)) {
        parityIssues.push({
          id: t.id,
          file: t.file,
          message: '在淺色主題 (*.light.json) 中缺少對應的同名 token'
        })
      }
    }

    const tokens = activeFlat.tokens
    const originalTokens = originalTokensByTheme[theme] ?? new Map<string, Token>()
    const issues = [...activeFlat.issues, ...parityIssues]
    const usage = T.buildTokenUsageMap(tokens)
    const resolved = new Map<string, ResolvedTokenEntry>(
      [...tokens.values()].map((t) => [t.id, T.tryResolveToken(t, tokens)])
    )
    const { css, errors } = T.buildPreviewCss(lightFlat.tokens, darkFlat.tokens)
    const errorsById = new Map<string, string>(errors.map((e) => [e.id, e.message]))

    const dirtyFilesList = Object.keys(files).filter((f) => !isJsonEqual(files[f], original[f]))
    const allIssues: TokenIssue[] = [
      ...issues,
      ...errors
    ]

    return {
      tokens,
      originalTokens,
      issues,
      usage,
      resolved,
      css,
      errors,
      errorsById,
      dirtyFilesList,
      allIssues
    }
  }, [files, original, theme, revision, originalTokensByTheme])

  const triggerMutate = useCallback(() => {
    setRevision((r) => r + 1)
  }, [])

  const handleSelectCategory = useCallback((cat: string) => {
    setCategory(cat)
    const editorBody = document.getElementById('playground-editor-body')
    if (editorBody) editorBody.scrollTop = 0
  }, [])

  const handleSelectShade = useCallback((parentId: string, tokenId: string) => {
    setSelectedShade((prev) => ({ ...prev, [parentId]: tokenId }))
  }, [])

  const handleTogglePaletteTools = useCallback((parentId: string) => {
    setPaletteTools((prev) => {
      const next = new Set(prev)
      if (next.has(parentId)) next.delete(parentId)
      else next.add(parentId)
      return next
    })
  }, [])

  const handleJump = useCallback((id?: string) => {
    if (!id) return
    const token = derived.tokens.get(id)
    if (!token) return
    setSidebarCollapsed(false)
    setMobilePane('editor')
    setCategory(T.getCategoryFromPath(token.file))
    setLevel((prevLevel) => (prevLevel !== 'all' && prevLevel !== T.getTierFromPath(token.file) ? 'all' : prevLevel))
    setQuery((prevQuery) => {
      if (!prevQuery) return ''
      const q = prevQuery.toLowerCase()
      const matches = token.id.toLowerCase().includes(q) || T.toCssVarName(token.path).includes(q)
      return matches ? prevQuery : ''
    })
    const parent = token.path.slice(0, -1).join('.')
    setSelectedShade((prev) => ({ ...prev, [parent]: id }))
    setFlashedId(id)

    setTimeout(() => {
      const target = document.querySelector(`[data-id="${CSS.escape(id)}"]`)
      if (target) {
        target.scrollIntoView({ block: 'center', behavior: 'smooth' })
      }
    }, 60)

    setTimeout(() => {
      setFlashedId((cur) => (cur === id ? null : cur))
    }, 1500)
  }, [derived.tokens])

  const handleDownload = useCallback(() => {
    for (const f of derived.dirtyFilesList) {
      const blob = new Blob([T.stringifyTokens(files[f]) + '\n'], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = f.replace(/^tokens\//, '').replaceAll('/', '-')
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    }
  }, [derived.dirtyFilesList, files])

  const handleResetAll = useCallback(() => {
    setActiveModal('reset')
  }, [])

  const confirmResetAll = useCallback(() => {
    setFiles(deepCloneJson(original))
    setRevision((r) => r + 1)
    setActiveModal(null)
    showToast('已重設所有變更')
  }, [original, showToast])

  // Keyboard shortcuts & beforeunload guard
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        if (derived.dirtyFilesList.length > 0) {
          handleDownload()
        }
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault()
        setSidebarCollapsed((prev) => !prev)
      }
    }
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (derived.dirtyFilesList.length > 0) {
        e.preventDefault()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('beforeunload', onBeforeUnload)
    }
  }, [handleDownload, derived.dirtyFilesList.length])

  // Ensure default category is valid once files load
  useEffect(() => {
    const fileKeys = Object.keys(files)
    if (!fileKeys.length) return
    const cats = [...new Set(fileKeys.map(T.getCategoryFromPath))].sort((a, b) => {
      const ia = CATEGORY_ORDER.indexOf(a)
      const ib = CATEGORY_ORDER.indexOf(b)
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b)
    })
    if (cats.length && !cats.includes(category)) {
      setCategory(cats[0])
    }
  }, [files, category])

  const isDirty = derived.dirtyFilesList.length > 0
  const showEditor = isSplitLayout ? !sidebarCollapsed : mobilePane === 'editor'
  const showPreview = isSplitLayout ? true : mobilePane === 'preview'

  return (
    <div className="flex flex-col h-full min-h-0 overflow-hidden bg-subtle rounded-none sm:rounded-xs border-0 sm:border-sm border-default">
      {/* Live Runtime CSS Custom Properties Override */}
      <style id="pact-playground-token-css">{derived.css}</style>

      {/* Playground Action Header */}
      <header className="flex flex-wrap items-center justify-between gap-xs sm:gap-sm px-sm sm:px-md py-xs bg-muted border-b border-default shrink-0">
        <div className="flex items-center gap-xs sm:gap-sm min-w-0">
          <span className="inline-flex items-center justify-center w-6 h-6 rounded-xs bg-primary-solid text-fg-on-solid text-label-sm font-bold shrink-0">
            P
          </span>
          <div className="flex flex-col min-w-0">
            <strong className="text-label-sm sm:text-label-md text-fg truncate">
              Token Playground
            </strong>
            <small className="text-caption-sm text-fg-subtle truncate">
              {derived.tokens.size} tokens · {Object.keys(files).length} 個檔案
            </small>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-xs">
          {derived.allIssues.length > 0 && (
            <Button
              variant="solid"
              color="danger"
              size="xs"
              onPress={() => setActiveModal('issues')}
            >
              <RiAlertLine />
              {derived.allIssues.length} 個問題
            </Button>
          )}

          {isDirty && (
            <StatusPill
              tone="warning"
              size="sm"
              title={derived.dirtyFilesList.join('\n')}
            >
              {derived.dirtyFilesList.length} 未儲存
            </StatusPill>
          )}

          <Button
            variant="subtle"
            color="neutral"
            size="xs"
            onPress={() => setActiveModal('css')}
          >
            <RiCodeLine />
            檢視 CSS
          </Button>
          <Button
            variant="subtle"
            color="neutral"
            size="xs"
            disabled={!isDirty}
            onPress={handleResetAll}
          >
            <RiRestartLine />
            全部重設
          </Button>
          <Button
            variant="solid"
            color="primary"
            size="xs"
            disabled={!isDirty}
            onPress={handleDownload}
          >
            <RiDownloadLine />
            <span>
              下載 JSON<span className="hidden sm:inline"> (⌘S)</span>
            </span>
          </Button>
        </div>
      </header>

      {/* Mobile & Tablet Pane Switcher */}
      <div className="lg:hidden px-sm py-xs bg-subtle border-b border-default shrink-0">
        <Tabs
          variant="segmented"
          size="sm"
          selectedKey={mobilePane}
          onSelectionChange={(key) => setMobilePane(key === 'preview' ? 'preview' : 'editor')}
        >
          <TabList aria-label="切換工作區檢視" className="w-full">
            <Tab id="editor" className="flex-1 justify-center">
              編輯器 Editor
            </Tab>
            <Tab id="preview" className="flex-1 justify-center">
              即時預覽 Preview
            </Tab>
          </TabList>
        </Tabs>
      </div>

      {/* Main Split Workspace */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {showEditor && (
          <TokenEditor
            files={files}
            tokens={derived.tokens}
            originalTokens={derived.originalTokens}
            resolved={derived.resolved}
            errorsById={derived.errorsById}
            usage={derived.usage}
            theme={theme}
            category={category}
            query={query}
            level={level}
            selectedShade={selectedShade}
            paletteTools={paletteTools}
            dirtyFilesList={derived.dirtyFilesList}
            flashedId={flashedId}
            onSelectCategory={handleSelectCategory}
            onQueryChange={setQuery}
            onLevelChange={setLevel}
            onSelectShade={handleSelectShade}
            onTogglePaletteTools={handleTogglePaletteTools}
            onMutate={triggerMutate}
            onToast={showToast}
          />
        )}

        {showPreview && (
          <TokenPreview
            tokens={derived.tokens}
            theme={theme}
            sidebarCollapsed={sidebarCollapsed}
            onToggleSidebar={() => setSidebarCollapsed((prev) => !prev)}
            onThemeChange={handleThemeChange}
            onJump={handleJump}
          />
        )}
      </div>

      {/* CSS Custom Properties Modal */}
      <ModalContent
        size="lg"
        isOpen={activeModal === 'css'}
        onOpenChange={(open) => { if (!open) setActiveModal(null) }}
        className="max-w-[calc(100vw-1rem)] max-h-85dvh flex flex-col overflow-hidden"
      >
        <ModalDialog className="flex-1 min-h-0 overflow-hidden">
          <ModalHeader title="產生的 CSS Custom Properties" />
          <pre className="flex-1 min-h-0 overflow-auto p-md m-0 rounded-xs bg-muted border-sm border-default text-mono-xs text-fg">
            {derived.css}
          </pre>
          <ModalFooter>
            <Button
              variant="subtle"
              color="neutral"
              size="sm"
              onPress={async() => {
                await navigator.clipboard?.writeText(derived.css)
                showToast('已複製 CSS')
              }}
            >
              複製
            </Button>
            <Button
              variant="solid"
              color="primary"
              size="sm"
              onPress={() => setActiveModal(null)}
            >
              關閉
            </Button>
          </ModalFooter>
        </ModalDialog>
      </ModalContent>

      {/* Token Issues Modal */}
      <ModalContent
        size="md"
        isOpen={activeModal === 'issues'}
        onOpenChange={(open) => { if (!open) setActiveModal(null) }}
        className="max-w-[calc(100vw-1rem)] max-h-85dvh flex flex-col overflow-hidden"
      >
        <ModalDialog className="flex-1 min-h-0 overflow-hidden">
          <ModalHeader title={`Token 問題 (${derived.allIssues.length})`} />
          <ul className="flex-1 min-h-0 overflow-auto p-0 m-0 list-none flex flex-col gap-xs">
            {derived.allIssues.map((issue, idx) => (
              <li
                key={`${issue.id}-${idx}`}
                className="flex flex-wrap items-center justify-between gap-xs p-xs rounded-xs bg-muted border-sm border-danger-subtle"
              >
                <div className="flex items-center gap-xs">
                  <Button
                    variant="ghost"
                    color="neutral"
                    size="xs"
                    onPress={() => {
                      setActiveModal(null)
                      handleJump(issue.id)
                    }}
                    className="text-mono-xs text-fg-primary underline px-2xs"
                  >
                    {issue.id}
                  </Button>
                  <span className="text-caption-md text-fg">{issue.message}</span>
                </div>
                {issue.file && (
                  <small className="text-mono-xs text-fg-subtle">{issue.file}</small>
                )}
              </li>
            ))}
          </ul>
          <ModalFooter>
            <Button
              variant="subtle"
              color="neutral"
              size="sm"
              onPress={() => setActiveModal(null)}
            >
              關閉
            </Button>
          </ModalFooter>
        </ModalDialog>
      </ModalContent>

      {/* Reset Confirmation Modal */}
      <ModalContent
        size="sm"
        isOpen={activeModal === 'reset'}
        onOpenChange={(open) => { if (!open) setActiveModal(null) }}
        className="max-w-[calc(100vw-1rem)]"
      >
        <ModalDialog>
          <ModalHeader
            title="重設所有變更"
            description="確定要捨棄所有尚未儲存的 token 變更並還原為原始檔案嗎？"
          />
          <ModalFooter>
            <Button
              variant="ghost"
              color="neutral"
              size="sm"
              onPress={() => setActiveModal(null)}
            >
              取消
            </Button>
            <Button
              variant="solid"
              color="danger"
              size="sm"
              onPress={confirmResetAll}
            >
              確認重設
            </Button>
          </ModalFooter>
        </ModalDialog>
      </ModalContent>
    </div>
  )
}
