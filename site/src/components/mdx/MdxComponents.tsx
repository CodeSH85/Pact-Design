import type { ComponentPropsWithoutRef } from 'react'
import type { useMDXComponents } from '@mdx-js/react'
import {
  Alert,
  AlertActions,
  AlertDescription,
  AlertHeader,
  AlertTitle,
  Autocomplete,
  AutocompleteItem,
  AutocompleteListBox,
  AutocompleteSearchField,
  Badge,
  Breadcrumb,
  BreadcrumbLink,
  BreadcrumbSeparator,
  Breadcrumbs,
  Button,
  Calendar,
  CalendarCell,
  CalendarGrid,
  CalendarGridBody,
  CalendarGridHeader,
  CalendarHeaderCell,
  CalendarHeading,
  Checkbox,
  CheckboxGroup,
  Chip,
  ComboBox,
  ComboBoxItem,
  ComboBoxListBox,
  ComboBoxPopover,
  ComboBoxSection,
  ComboBoxValue,
  DateField,
  DateInput,
  DatePicker,
  DateSegment,
  Disclosure,
  DisclosureGroup,
  DisclosureHeader,
  DisclosureIcon,
  DisclosurePanel,
  FieldButton,
  FieldDescription,
  FieldError,
  FieldGroup,
  FileTrigger,
  Form,
  FormActions,
  FormSection,
  Input,
  Label,
  ListBox,
  ListBoxHeader,
  ListBoxItem,
  ListBoxSection,
  ListBoxSeparator,
  Menu,
  MenuHeader,
  MenuItem,
  MenuList,
  MenuPopover,
  MenuSection,
  MenuSeparator,
  MenuTrigger,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalDialog,
  ModalFooter,
  ModalHeader,
  ModalTrigger,
  Pagination,
  Panel,
  PanelBody,
  PanelFooter,
  PanelGroup,
  PanelHeader,
  PanelResizeHandle,
  Popover,
  PopoverContent,
  PopoverDialog,
  PopoverTrigger,
  Radio,
  RadioGroup,
  ResizableTableContainer,
  SearchField,
  Select,
  SelectHeader,
  SelectItem,
  SelectListBox,
  SelectPopover,
  SelectSection,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
  Separator,
  Sheet,
  SheetBackdrop,
  SheetBody,
  SheetCloseButton,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetOverlay,
  SheetPanel,
  SheetTrigger,
  Slider,
  SliderFill,
  SliderOutput,
  SliderThumb,
  SliderTrack,
  Switch,
  Tab,
  TabList,
  TabPanel,
  TabPanels,
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableColumnResizer,
  TableFooter,
  TableHeader,
  TableLoadMoreItem,
  TableRow,
  Tabs,
  TextField,
  Toast,
  ToastContent,
  ToastList,
  ToastRegion,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  TooltipTrigger,
  Tree,
  TreeCollection,
  TreeHeader,
  TreeItem,
  TreeItemContent,
  TreeSection,
  Virtualizer
} from '@pact-design/react'
import {
  AlertClosableDemo,
  BadgeVisibilityDemo,
  ChipClosableDemo
} from '../demos/FeedbackDemos'
import {
  PaginationControlledDemo,
  TablePaginatedDemo,
  TableResizableDemo,
  TableSortableDemo,
  TableVirtualDemo,
  VirtualizerListDemo,
  VirtualizerTableDemo
} from '../demos/DataDisplayDemos'
import {
  ColorGlobalPaletteDemo,
  ColorSemanticDemo,
  ColorSurfaceDemo,
  ColorTextBorderDemo,
  OpacityTokensDemo
} from '../demos/ColorTokensDemo'
import {
  BorderTokensDemo,
  ElevationShadowDemo,
  ElevationZIndexDemo,
  FocusRingDemo
} from '../demos/ElevationTokensDemo'
import { MotionDurationDemo, MotionEasingDemo } from '../demos/MotionTokensDemo'
import { LayoutBreakpointDemo, LayoutContainerDemo } from '../demos/LayoutTokensDemo'
import { SizingControlDemo, SizingIconDemo, SizingScaleDemo } from '../demos/SizingTokensDemo'
import { SpacingPaddingDemo, SpacingScaleDemo } from '../demos/SpacingTokensDemo'
import {
  TypographySizesDemo,
  TypographyStylesDemo,
  TypographyTabularDemo,
  TypographyWeightsDemo
} from '../demos/TypographyTokensDemo'
import { CodeBlock } from './CodeBlock'
import { CodeDemo } from './CodeDemo'
import { ComponentPreview } from './ComponentPreview'
import { TokenPreviewerLink } from '../tokens/TokenPreviewerLink'

export const mdxComponents: ReturnType<typeof useMDXComponents> = {
  h2: (props: ComponentPropsWithoutRef<'h2'>) => (
    <h2
      data-doc-heading=""
      className="my-md sm:my-md text-heading-md text-fg-default scroll-mt-14 xl:scroll-mt-xl wrap-break-word"
      {...props}
    />
  ),
  h3: (props: ComponentPropsWithoutRef<'h3'>) => (
    <h3
      data-doc-heading=""
      className="my-sm text-heading-sm font-medium text-fg scroll-mt-14 xl:scroll-mt-xl wrap-break-word"
      {...props}
    />
  ),
  h4: (props: ComponentPropsWithoutRef<'h4'>) => (
    <h4
      data-doc-heading=""
      className="my-xs text-heading-xs font-medium text-fg scroll-mt-14 xl:scroll-mt-xl wrap-break-word"
      {...props}
    />
  ),
  h5: (props: ComponentPropsWithoutRef<'h5'>) => (
    <h5
      data-doc-heading=""
      className="my-xs text-label-sm font-medium text-fg-muted scroll-mt-14 xl:scroll-mt-xl wrap-break-word"
      {...props}
    />
  ),
  p: (props: ComponentPropsWithoutRef<'p'>) => (
    <p className="text-body-md text-fg-muted" {...props} />
  ),
  strong: (props: ComponentPropsWithoutRef<'strong'>) => (
    <strong className="text-fg font-bold" {...props} />
  ),
  a: (props: ComponentPropsWithoutRef<'a'>) => (
    <a className="text-fg-primary hover:text-fg-primary-strong hover:underline" {...props} />
  ),
  ul: (props: ComponentPropsWithoutRef<'ul'>) => (
    <ul className="list-disc pl-xl flex flex-col gap-xs text-body-md text-fg-muted" {...props} />
  ),
  ol: (props: ComponentPropsWithoutRef<'ol'>) => (
    <ol className="m-0 pl-xl flex flex-col gap-xs text-body-md text-fg-default list-decimal" {...props} />
  ),
  li: (props: ComponentPropsWithoutRef<'li'>) => (
    <li className="leading-07 text-body-md" {...props} />
  ),
  hr: ({ className }: ComponentPropsWithoutRef<'hr'>) => (
    <Separator className={className ? `my-xl ${className}` : 'my-xl'} />
  ),
  blockquote: (props: ComponentPropsWithoutRef<'blockquote'>) => (
    <blockquote
      className="m-0 py-sm px-md border-l-lg border-primary-strong bg-layer-1 rounded-r-xs text-fg-muted"
      {...props}
    />
  ),
  code: (props: ComponentPropsWithoutRef<'code'>) => (
    <code
      className="text-mono-sm px-xs py-1px rounded-2xs bg-layer-2 border border-subtle text-fg break-words"
      {...props}
    />
  ),
  pre: ({
    'data-in-demo': inDemo,
    className = '',
    style,
    ...props
  }: ComponentPropsWithoutRef<'pre'> & { 'data-in-demo'?: string }) => {
    if (inDemo === 'true') {
      const { backgroundColor: _bg, ...restStyle } = style ?? {}
      return (
        <pre
          className={`m-0 p-sm sm:p-md bg-layer-1 max-w-full overflow-x-auto text-mono-sm [&_code]:p-0 [&_code]:bg-transparent [&_code]:border-0 [&_code]:break-normal ${className}`.trim()}
          style={restStyle}
          {...props}
        />
      )
    }
    return <CodeBlock className={className} style={style} {...props} />
  },
  table: (props: ComponentPropsWithoutRef<'table'>) => (
    <div className="max-w-full overflow-x-auto border border-default rounded-xs bg-layer-2">
      <table className="w-full border-collapse text-left text-body-sm" {...props} />
    </div>
  ),
  th: (props: ComponentPropsWithoutRef<'th'>) => (
    <th
      className="h-control-sm py-2xs px-xs sm:px-sm bg-layer-2 text-fg-muted text-label-sm border-b border-default whitespace-nowrap"
      {...props}
    />
  ),
  td: (props: ComponentPropsWithoutRef<'td'>) => (
    <td
      className="h-control-md py-xs px-xs sm:px-sm bg-layer-1 border-b border-subtle text-fg align-middle"
      {...props}
    />
  ),
  tr: (props: ComponentPropsWithoutRef<'tr'>) => (
    <tr className="hover:bg-hover last:[&_td]:border-b-0" {...props} />
  ),
  ColorGlobalPaletteDemo,
  ColorSemanticDemo,
  ColorSurfaceDemo,
  ColorTextBorderDemo,
  OpacityTokensDemo,
  BorderTokensDemo,
  ElevationShadowDemo,
  ElevationZIndexDemo,
  FocusRingDemo,
  LayoutBreakpointDemo,
  LayoutContainerDemo,
  MotionDurationDemo,
  MotionEasingDemo,
  SizingControlDemo,
  SizingIconDemo,
  SizingScaleDemo,
  SpacingPaddingDemo,
  SpacingScaleDemo,
  TypographySizesDemo,
  TypographyStylesDemo,
  TypographyTabularDemo,
  TypographyWeightsDemo,
  AlertClosableDemo,
  BadgeVisibilityDemo,
  ChipClosableDemo,
  PaginationControlledDemo,
  TablePaginatedDemo,
  TableResizableDemo,
  TableSortableDemo,
  TableVirtualDemo,
  VirtualizerListDemo,
  VirtualizerTableDemo,
  CodeDemo,
  ComponentPreview,
  TokenPreviewerLink,
  Alert,
  AlertActions,
  AlertDescription,
  AlertHeader,
  AlertTitle,
  Autocomplete,
  AutocompleteItem,
  AutocompleteListBox,
  AutocompleteSearchField,
  Badge,
  Breadcrumb,
  BreadcrumbLink,
  BreadcrumbSeparator,
  Breadcrumbs,
  Button,
  Calendar,
  CalendarCell,
  CalendarGrid,
  CalendarGridBody,
  CalendarGridHeader,
  CalendarHeaderCell,
  CalendarHeading,
  Checkbox,
  CheckboxGroup,
  Chip,
  ComboBox,
  ComboBoxItem,
  ComboBoxListBox,
  ComboBoxPopover,
  ComboBoxSection,
  ComboBoxValue,
  DateField,
  DateInput,
  DatePicker,
  DateSegment,
  Disclosure,
  DisclosureGroup,
  DisclosureHeader,
  DisclosureIcon,
  DisclosurePanel,
  FieldButton,
  FieldDescription,
  FieldError,
  FieldGroup,
  FileTrigger,
  Form,
  FormActions,
  FormSection,
  Input,
  Label,
  ListBox,
  ListBoxHeader,
  ListBoxItem,
  ListBoxSection,
  ListBoxSeparator,
  Menu,
  MenuHeader,
  MenuItem,
  MenuList,
  MenuPopover,
  MenuSection,
  MenuSeparator,
  MenuTrigger,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalDialog,
  ModalFooter,
  ModalHeader,
  ModalTrigger,
  Pagination,
  Panel,
  PanelBody,
  PanelFooter,
  PanelGroup,
  PanelHeader,
  PanelResizeHandle,
  Popover,
  PopoverContent,
  PopoverDialog,
  PopoverTrigger,
  Radio,
  RadioGroup,
  ResizableTableContainer,
  SearchField,
  Select,
  SelectHeader,
  SelectItem,
  SelectListBox,
  SelectPopover,
  SelectSection,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
  Separator,
  Sheet,
  SheetBackdrop,
  SheetBody,
  SheetCloseButton,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetOverlay,
  SheetPanel,
  SheetTrigger,
  Slider,
  SliderFill,
  SliderOutput,
  SliderThumb,
  SliderTrack,
  Switch,
  Tab,
  TabList,
  TabPanel,
  TabPanels,
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableColumnResizer,
  TableFooter,
  TableHeader,
  TableLoadMoreItem,
  TableRow,
  Tabs,
  TextField,
  Toast,
  ToastContent,
  ToastList,
  ToastRegion,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  TooltipTrigger,
  Tree,
  TreeCollection,
  TreeHeader,
  TreeItem,
  TreeItemContent,
  TreeSection,
  Virtualizer
}
