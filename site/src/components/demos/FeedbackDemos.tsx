import { useState } from 'react'
import { RiAddLine, RiMailLine, RiNotification3Line, RiSubtractLine } from '@remixicon/react'
import { Alert, Badge, Button, Switch } from '@pact-design/react'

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
            <Button size="xs" variant="subtle" color="neutral" onPress={() => setOpen(false)}>
              Acknowledge
            </Button>
          }
        >
          Workspace requests have reached 85% of the hourly quota.
        </Alert>
      ) : (
        <div className="flex items-center justify-between gap-sm px-md py-sm rounded-sm border border-subtle bg-layer-1 text-body-sm text-fg-muted">
          <span>Alert dismissed.</span>
          <Button size="xs" variant="subtle" color="neutral" onPress={() => setOpen(true)}>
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
            onPress={() => setCount((c) => Math.max(0, c - 1))}
          >
            <RiSubtractLine />
          </Button>
          <Button
            variant="subtle"
            color="neutral"
            size="xs"
            icon
            aria-label="Increase count"
            onPress={() => setCount((c) => c + 1)}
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

      <Switch isSelected={visible} onChange={setVisible}>
        Show badges
      </Switch>
    </div>
  )
}
