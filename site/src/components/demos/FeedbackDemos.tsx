import { useState } from 'react'
import { RiAddLine, RiMailLine, RiNotification3Line, RiSubtractLine } from '@remixicon/react'
import { Alert, Badge, Button, Chip, Switch } from '@pact-design/react'

export function AlertClosableDemo() {
  const [open, setOpen] = useState(true)

  return (
    <div className="flex flex-col gap-sm w-full">
      {open ? (
        <Alert
          color="warning"
          title="API Rate Limit Approaching"
          closable
          isOpen={open}
          onClose={() => setOpen(false)}
          action={
            <Button size="xs" variant="subtle" color="neutral" onClick={() => setOpen(false)}>
              Acknowledge
            </Button>
          }
        >
          Workspace requests have reached 85% of the hourly quota.
        </Alert>
      ) : (
        <div className="flex items-center justify-between gap-sm px-md py-sm rounded-sm border border-subtle bg-layer-1 text-body-sm text-fg-muted">
          <span>Alert dismissed.</span>
          <Button size="xs" variant="subtle" color="neutral" onClick={() => setOpen(true)}>
            Show Alert
          </Button>
        </div>
      )}
    </div>
  )
}

export function BadgeVisibilityDemo() {
  const [count, setCount] = useState(4)
  const [visible, setVisible] = useState(true)

  return (
    <div className="flex flex-wrap items-center gap-x-3xl gap-y-xl py-xs">
      <div className="flex items-center gap-xl">
        <Badge content={count} color="primary" invisible={!visible}>
          <Button variant="subtle" color="neutral" icon aria-label={`${count} unread messages`}>
            <RiMailLine />
          </Button>
        </Badge>

        <div className="flex items-center gap-2xs">
          <Button
            variant="subtle"
            color="neutral"
            size="xs"
            icon
            aria-label="Decrease count"
            onClick={() => setCount((c) => Math.max(0, c - 1))}
          >
            <RiSubtractLine />
          </Button>
          <Button
            variant="subtle"
            color="neutral"
            size="xs"
            icon
            aria-label="Increase count"
            onClick={() => setCount((c) => c + 1)}
          >
            <RiAddLine />
          </Button>
        </div>
      </div>

      <Badge dot color="danger" invisible={!visible}>
        <Button variant="subtle" color="neutral" icon aria-label="Notifications">
          <RiNotification3Line />
        </Button>
      </Badge>

      <Switch checked={visible} onCheckedChange={setVisible}>
        Show badges
      </Switch>
    </div>
  )
}

const INITIAL_CHIP_FILTERS = [
  { id: 'f1', label: 'Active', color: 'success' as const },
  { id: 'f2', label: 'High Risk', color: 'danger' as const },
  { id: 'f3', label: 'Rev 2.4', color: 'neutral' as const },
  { id: 'f4', label: 'RoHS-3', color: 'info' as const }
]

export function ChipClosableDemo() {
  const [items, setItems] = useState(INITIAL_CHIP_FILTERS)

  return (
    <div className="flex flex-wrap items-center gap-xs">
      {items.map((item) => (
        <Chip
          key={item.id}
          color={item.color}
          size="sm"
          onClose={() => setItems((prev) => prev.filter((x) => x.id !== item.id))}
          closeLabel={`移除 ${item.label}`}
        >
          {item.label}
        </Chip>
      ))}
      {items.length < INITIAL_CHIP_FILTERS.length && (
        <Button
          variant="subtle"
          color="neutral"
          size="xs"
          onClick={() => setItems(INITIAL_CHIP_FILTERS)}
        >
          重設標籤
        </Button>
      )}
    </div>
  )
}
