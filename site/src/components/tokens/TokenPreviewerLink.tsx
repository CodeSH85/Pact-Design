import { Link } from '@tanstack/react-router'
import { RiArrowRightLine, RiTableView } from '@remixicon/react'

export function TokenPreviewerLink() {
  return (
    <Link
      to="/tokens"
      className="group flex flex-wrap items-center justify-between gap-md p-md my-xs rounded-sm bg-layer-1 border border-default hover:border-strong hover:bg-layer-1-hover transition-colors no-underline"
    >
      <div className="flex items-center gap-sm min-w-0 flex-1">
        <span
          className="inline-flex items-center justify-center size-xl rounded-xs bg-primary-subtle border border-primary-subtle text-fg-primary shrink-0"
          aria-hidden="true"
        >
          <RiTableView className="w-full" />
        </span>
        <div className="flex flex-col gap-3xs min-w-0">
          <strong className="text-label-md font-semibold text-fg group-hover:text-fg-primary transition-colors">
            瀏覽 Token 列表
          </strong>
        </div>
      </div>

      <span className="inline-flex items-center gap-2xs text-label-sm font-medium text-fg-default shrink-0">
        <RiArrowRightLine className="size-sm" aria-hidden="true" />
      </span>
    </Link>
  )
}
