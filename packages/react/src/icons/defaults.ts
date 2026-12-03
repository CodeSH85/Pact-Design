import { type ComponentType } from 'react'
import {
  RiAlertLine,
  RiArrowDownSLine,
  RiArrowLeftDoubleLine,
  RiArrowLeftSLine,
  RiArrowRightDoubleLine,
  RiArrowRightSLine,
  RiArrowUpSLine,
  RiCalendarLine,
  RiCheckLine,
  RiCheckboxCircleLine,
  RiCloseLine,
  RiErrorWarningLine,
  RiExpandUpDownLine,
  RiInformationLine,
  RiMoreLine,
  RiSearchLine,
  RiSubtractLine,
  RiUpload2Line
} from '@remixicon/react'
import { type PactIconName, type PactIconProps } from './types.ts'

export const defaultIcons: Record<PactIconName, ComponentType<PactIconProps>> = {
  chevronDown: RiArrowDownSLine,
  chevronUp: RiArrowUpSLine,
  chevronRight: RiArrowRightSLine,
  chevronLeft: RiArrowLeftSLine,
  chevronsLeft: RiArrowLeftDoubleLine,
  chevronsRight: RiArrowRightDoubleLine,
  sort: RiExpandUpDownLine,
  moreHorizontal: RiMoreLine,
  check: RiCheckLine,
  indeterminate: RiSubtractLine,
  close: RiCloseLine,
  clear: RiCloseLine,
  search: RiSearchLine,
  calendar: RiCalendarLine,
  upload: RiUpload2Line,
  info: RiInformationLine,
  success: RiCheckboxCircleLine,
  warning: RiAlertLine,
  danger: RiErrorWarningLine
}
