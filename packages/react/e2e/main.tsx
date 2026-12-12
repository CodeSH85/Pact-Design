import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@pact-design/react/styles.css'
import {
  Breadcrumb,
  BreadcrumbLink,
  Breadcrumbs,
  Button,
  Disclosure,
  DisclosureGroup,
  FileTrigger,
  Form,
  FormActions,
  FormSection,
  Modal,
  Popover,
  SearchField,
  Separator,
  TextField,
  Tooltip,
  TooltipTrigger
} from '@pact-design/react'

function ButtonFixture() {
  const [clicks, setClicks] = useState(0)
  const [disabledClicks, setDisabledClicks] = useState(0)

  return (
    <main>
      <h1>Button Fixture</h1>
      <Button data-testid="action-btn" onClick={() => setClicks((c) => c + 1)}>
        Increment
      </Button>
      <Button data-testid="disabled-btn" disabled onClick={() => setDisabledClicks((c) => c + 1)}>
        Disabled
      </Button>
      <Button data-testid="link-btn" href="#section-target">
        Enabled Link
      </Button>
      <Button data-testid="disabled-link-btn" href="#blocked" disabled onClick={() => setDisabledClicks((c) => c + 1)}>
        Disabled Link
      </Button>
      <output data-testid="click-count">{clicks}</output>
      <output data-testid="disabled-click-count">{disabledClicks}</output>
      <div id="section-target">Target</div>
    </main>
  )
}

function SeparatorFixture() {
  return (
    <main>
      <h1>Separator Fixture</h1>
      <Separator data-testid="sep-horizontal" />
      <div style={{ display: 'flex', height: 24 }}>
        <span>Left</span>
        <Separator data-testid="sep-vertical" orientation="vertical" emphasis="strong" />
        <span>Right</span>
      </div>
      <Separator data-testid="sep-decorative" decorative />
    </main>
  )
}

function FileTriggerFixture() {
  const [selectedNames, setSelectedNames] = useState<string[]>([])

  return (
    <main>
      <h1>FileTrigger Fixture</h1>
      <FileTrigger
        accept=".txt,.json"
        multiple
        label="Upload Spec"
        onFilesChange={(files) => {
          setSelectedNames(files ? Array.from(files).map((f) => f.name) : [])
        }}
      />
      <output data-testid="selected-files">{selectedNames.join(',')}</output>
    </main>
  )
}

function BreadcrumbsFixture() {
  const [clicked, setClicked] = useState('')

  return (
    <main>
      <h1>Breadcrumbs Fixture</h1>
      <Breadcrumbs
        items={[
          { id: 'home', label: 'Home', href: '#home' },
          { id: 'disabled', label: 'Archived', href: '#archived', disabled: true },
          { id: 'current', label: 'Button' }
        ]}
        onItemClick={setClicked}
      />
      <Breadcrumbs aria-label="Composed Breadcrumb">
        <Breadcrumb id="root">
          <BreadcrumbLink href="#root">Root</BreadcrumbLink>
        </Breadcrumb>
        <Breadcrumb id="leaf">
          <BreadcrumbLink>Leaf</BreadcrumbLink>
        </Breadcrumb>
      </Breadcrumbs>
      <output data-testid="breadcrumb-clicked">{clicked}</output>
    </main>
  )
}

function FieldsAndFormFixture() {
  const [name, setName] = useState('')
  const [query, setQuery] = useState('initial')
  const [submittedQuery, setSubmittedQuery] = useState('')
  const [clearedCount, setClearedCount] = useState(0)
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({
    username: 'Username is already taken'
  })
  const [submitted, setSubmitted] = useState(false)

  return (
    <main>
      <h1>Fields and Form Fixture</h1>
      <h2>Profile Form</h2>
      <Form
        validationErrors={serverErrors}
        onSubmit={(event) => {
          event.preventDefault()
          setSubmitted(true)
        }}
      >
        <FormSection title="Account" description="User credentials">
          <TextField
            name="username"
            label="Username"
            description="Public handle"
            clearable
            value={name}
            onValueChange={setName}
            onClear={() => setClearedCount((c) => c + 1)}
          />
          <SearchField
            name="search"
            label="Filter items"
            value={query}
            onValueChange={setQuery}
            onSubmit={setSubmittedQuery}
            onClear={() => setClearedCount((c) => c + 1)}
          />
        </FormSection>
        <FormActions>
          <Button
            variant="subtle"
            onClick={() => setServerErrors({ username: 'Server rejected handle' })}
          >
            Trigger Server Error
          </Button>
          <Button type="submit" color="primary">
            Submit Form
          </Button>
        </FormActions>
      </Form>
      <output data-testid="submitted-query">{submittedQuery}</output>
      <output data-testid="cleared-count">{clearedCount}</output>
      <output data-testid="form-submitted">{submitted ? 'yes' : 'no'}</output>
    </main>
  )
}

function DisclosureFixture() {
  const [controlledOpen, setControlledOpen] = useState(false)

  return (
    <main>
      <h1>Disclosure Fixture</h1>
      <h2>Accordion Examples</h2>
      <Disclosure
        id="standalone"
        title="Standalone Section"
        open={controlledOpen}
        onOpenChange={setControlledOpen}
      >
        Standalone content body
      </Disclosure>

      <DisclosureGroup defaultValue={['first']} data-testid="single-group">
        <Disclosure id="first" title="First Item">First panel body</Disclosure>
        <Disclosure id="second" title="Second Item">Second panel body</Disclosure>
        <Disclosure id="third" title="Disabled Item" disabled>Disabled panel body</Disclosure>
      </DisclosureGroup>

      <DisclosureGroup multiple defaultValue={['m1']} data-testid="multi-group">
        <Disclosure id="m1" title="Multi One">Multi panel 1</Disclosure>
        <Disclosure id="m2" title="Multi Two">Multi panel 2</Disclosure>
      </DisclosureGroup>
    </main>
  )
}

function OverlayInteropFixture() {
  return (
    <main>
      <h1>Overlay Interop Fixture</h1>
      <Modal
        trigger={<Button data-testid="modal-trigger">Open Modal</Button>}
        title="Confirm Action"
        description="Modal triggered by core-powered Button"
      >
        <p>Modal body text</p>
      </Modal>
      <Popover trigger={<Button data-testid="popover-trigger">Open Popover</Button>}>
        <p>Popover body text</p>
      </Popover>
      <TooltipTrigger delay={0} closeDelay={0}>
        <Button data-testid="tooltip-trigger">Hover Tooltip</Button>
        <Tooltip>Tooltip text</Tooltip>
      </TooltipTrigger>
    </main>
  )
}

const FIXTURES: Record<string, () => React.JSX.Element> = {
  button: ButtonFixture,
  separator: SeparatorFixture,
  'file-trigger': FileTriggerFixture,
  breadcrumbs: BreadcrumbsFixture,
  'fields-form': FieldsAndFormFixture,
  disclosure: DisclosureFixture,
  'overlay-interop': OverlayInteropFixture
}

function App() {
  const params = new URLSearchParams(window.location.search)
  const fixtureName = params.get('fixture') ?? 'button'
  const dir = params.get('dir') === 'rtl' ? 'rtl' : 'ltr'
  document.documentElement.dir = dir

  const Fixture = FIXTURES[fixtureName] ?? ButtonFixture
  return <Fixture />
}

createRoot(document.getElementById('root')!).render(<App />)
