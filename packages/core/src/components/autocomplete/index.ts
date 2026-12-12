import {
  createStringFilter,
  type CollectionItemEntry,
  type StringFilterOptions
} from '../../kernel/collection.ts'
import { buildPartIds } from '../../kernel/dom.ts'

export interface AutocompleteIds {
  inputId: string
  listboxId: string
}

export function createAutocompleteIds(baseId: string): AutocompleteIds {
  const parts = buildPartIds(baseId, ['input', 'listbox'] as const)
  return {
    inputId: parts.input,
    listboxId: parts.listbox
  }
}

export function filterAutocompleteItems<T extends CollectionItemEntry>(
  items: readonly T[],
  query: string,
  filterFn?: (textValue: string, query: string) => boolean,
  options?: StringFilterOptions
): T[] {
  if (!query) return [...items]
  const predicate = filterFn ?? createStringFilter(options).contains
  return items.filter((item) => predicate(item.textValue, query))
}
