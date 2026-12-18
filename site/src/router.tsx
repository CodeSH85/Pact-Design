import { Suspense, lazy, useEffect } from 'react'
import {
  createRootRoute,
  createRoute,
  createRouter,
  redirect,
  useNavigate
} from '@tanstack/react-router'
import { Button } from '@pact-design/react'
import { RootLayout } from './components/layout/RootLayout'
import { DocFooter } from './components/layout/DocFooter'

const LandingPage = lazy(() =>
  import('./components/landing/LandingPage').then((m) => ({ default: m.LandingPage }))
)
const SpecDoc = lazy(() =>
  import('./components/mdx/SpecDoc').then((m) => ({ default: m.SpecDoc }))
)
const TokenPreviewer = lazy(() =>
  import('./components/tokens/TokenPreviewer').then((m) => ({ default: m.TokenPreviewer }))
)
const ComponentPlayground = lazy(() =>
  import('./components/playground/ComponentPlayground').then((m) => ({ default: m.ComponentPlayground }))
)

function RouteFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex-1 flex items-center justify-center py-2xl text-body-sm text-fg-subtle"
    >
      載入頁面中…
    </div>
  )
}

function NotFoundPage() {
  const navigate = useNavigate()

  useEffect(() => {
    document.title = '找不到頁面 | Pact Design'
  }, [])

  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-md py-2xl text-center">
      <span className="text-mono-sm text-fg-primary">404</span>
      <h1 className="m-0 text-heading-lg text-fg">找不到此頁面</h1>
      <p className="m-0 text-body-md text-fg-subtle max-w-md">
        此路徑不存在或已移動。請返回首頁或從文件導覽重新選擇章節。
      </p>
      <div className="flex items-center gap-sm">
        <Button color="primary" size="sm" onClick={() => navigate({ to: '/' })}>
          返回首頁
        </Button>
        <Button variant="subtle" color="neutral" size="sm" onClick={() => navigate({ to: '/introduction' })}>
          前往文件
        </Button>
      </div>
    </div>
  )
}

const rootRoute = createRootRoute({
  component: RootLayout,
  notFoundComponent: NotFoundPage
})

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: function IndexPage() {
    return (
      <Suspense fallback={<RouteFallback />}>
        <LandingPage />
      </Suspense>
    )
  }
})

const introductionRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/introduction',
  component: function IntroductionPage() {
    return (
      <Suspense fallback={<RouteFallback />}>
        <SpecDoc id="introduction" />
      </Suspense>
    )
  }
})

const principlesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/principles',
  component: function PrinciplesPage() {
    return (
      <Suspense fallback={<RouteFallback />}>
        <SpecDoc id="principles" />
      </Suspense>
    )
  }
})

const foundationRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/foundations/$id',
  component: function FoundationPage() {
    const { id } = foundationRoute.useParams()
    return (
      <Suspense fallback={<RouteFallback />}>
        <SpecDoc id={id} />
      </Suspense>
    )
  }
})

const tokensRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/tokens',
  component: function TokensPage() {
    return (
      <Suspense fallback={<RouteFallback />}>
        <TokenPreviewer />
      </Suspense>
    )
  }
})

const playgroundRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/playground',
  beforeLoad: () => {
    throw redirect({ to: '/tokens' })
  }
})

const componentsIndexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/components',
  beforeLoad: () => {
    throw redirect({ to: '/components/playground' })
  }
})

const componentDocRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/components/$id',
  component: function ComponentDocPage() {
    const { id } = componentDocRoute.useParams()
    return (
      <Suspense fallback={<RouteFallback />}>
        <SpecDoc category="components" id={id} />
      </Suspense>
    )
  }
})

const componentPlaygroundRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/components/playground',
  component: function ComponentPlaygroundPage() {
    useEffect(() => {
      document.title = '元件 Playground | Pact Design'
    }, [])

    return (
      <div className="flex-1 flex flex-col gap-xl">
        <header className="flex flex-col gap-xs pb-md border-b border-default">
          <span className="text-mono-xs text-fg-primary">元件</span>
          <h1 className="text-heading-xl text-fg">Playground</h1>
          <p className="text-body-md text-fg-subtle m-none">
            在單一畫面中集中檢視並實際操作 Pact Design 的所有互動元件與狀態表現。
          </p>
        </header>

        <Suspense fallback={<RouteFallback />}>
          <ComponentPlayground />
        </Suspense>

        <DocFooter currentId="components-playground" />
      </div>
    )
  }
})

const routeTree = rootRoute.addChildren([
  indexRoute,
  introductionRoute,
  principlesRoute,
  foundationRoute,
  tokensRoute,
  playgroundRoute,
  componentsIndexRoute,
  componentPlaygroundRoute,
  componentDocRoute
])

export const router = createRouter({
  routeTree,
  basepath: import.meta.env.BASE_URL
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
