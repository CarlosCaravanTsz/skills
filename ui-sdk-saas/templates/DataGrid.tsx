// Data grid: TanStack Table v9 (headless, MIT) rendered with table semantics and styled by saas-base.css `.dg-*`.
// This file is the only place a view may emit <table> markup (audit LAY-4). Views pass columns and data.
// Keyboard: Tab reaches each sortable header button (Enter/Space toggles sort) and each row's own controls.
import type { ReactNode } from "react"
import {
  columnFilteringFeature,
  createFilteredRowModel,
  createSortedRowModel,
  filterFn_equalsString,
  filterFn_includesString,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  sortFn_datetime,
  tableFeatures,
  useTable,
  type CellData,
  type ColumnDef,
  type ColumnFiltersState,
  type RowData,
  type TableFeatures
} from "@tanstack/react-table"

declare module "@tanstack/react-table" {
  // Same type parameters as the core declaration, or TypeScript rejects the merge.
  interface ColumnMeta<in out TFeatures extends TableFeatures, in out TData extends RowData, TValue extends CellData = CellData> {
    /** Right-align numbers and amounts (adds tabular-nums). */
    align?: "end"
    /** Render this column's body cells as <th scope="row"> (one per grid, usually the id or name). */
    rowHeader?: boolean
    /** Accessible name when the header renders no text (actions column). */
    label?: string
  }
}

export const gridFeatures = tableFeatures({
  rowSortingFeature,
  columnFilteringFeature,
  sortedRowModel: createSortedRowModel(),
  filteredRowModel: createFilteredRowModel(),
  sortFns: { alphanumeric: sortFn_alphanumeric, basic: sortFn_basic, datetime: sortFn_datetime },
  filterFns: { equalsString: filterFn_equalsString, includesString: filterFn_includesString }
})

export type GridFeatures = typeof gridFeatures
export type GridColumn<T extends RowData> = ColumnDef<GridFeatures, T, any>

export interface DataGridProps<T extends RowData> {
  /** Accessible name of the grid, e.g. the section heading text. */
  readonly label: string
  /** Stable reference: define at module scope or memoize. */
  readonly columns: ReadonlyArray<GridColumn<T>>
  /** Stable reference: state or memo, never `x ?? []` inline. */
  readonly data: ReadonlyArray<T>
  readonly getRowId: (row: T) => string
  /** Controlled filters, set by toolbar controls (Select, Combobox, Input). */
  readonly columnFilters?: ColumnFiltersState
  /** Shown in the body when no row matches. */
  readonly empty?: ReactNode
  /** Max height before the body scrolls under the sticky header (CSS length). */
  readonly maxHeight?: string
}

const SortIcon = ({ dir }: { dir: false | "asc" | "desc" }) => (
  <svg className="dg-sort-icon" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" data-dir={dir || "none"}>
    <path d="M5 6.5 8 3.5l3 3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="up" />
    <path d="m5 9.5 3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="down" />
  </svg>
)

const NO_FILTERS: ColumnFiltersState = []

export function DataGrid<T extends RowData>({ label, columns, data, getRowId, columnFilters = NO_FILTERS, empty, maxHeight }: DataGridProps<T>) {
  const table = useTable({
    features: gridFeatures,
    columns: columns as Array<GridColumn<T>>,
    data: data as Array<T>,
    getRowId: (row) => getRowId(row),
    state: { columnFilters },
    enableSortingRemoval: true
  })
  const rows = table.getRowModel().rows
  const colCount = table.getAllLeafColumns().length
  return (
    <div className="dg-viewport" role="region" aria-label={label} tabIndex={0} style={maxHeight ? { maxHeight } : undefined}>
      <table className="dg" aria-rowcount={rows.length + 1}>
        <thead className="dg-head">
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id} className="dg-row">
              {group.headers.map((header) => {
                const meta = header.column.columnDef.meta
                const sorted = header.column.getIsSorted()
                const canSort = header.column.getCanSort()
                return (
                  <th
                    key={header.id}
                    scope="col"
                    className="dg-head-cell"
                    data-align={meta?.align}
                    aria-sort={canSort ? (sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : "none") : undefined}
                  >
                    {header.isPlaceholder ? null : canSort ? (
                      <button type="button" className="dg-sort" onClick={header.column.getToggleSortingHandler()}>
                        <table.FlexRender header={header} />
                        <SortIcon dir={sorted} />
                      </button>
                    ) : meta?.label ? (
                      <span className="sr-only">{meta.label}</span>
                    ) : (
                      <table.FlexRender header={header} />
                    )}
                  </th>
                )
              })}
            </tr>
          ))}
        </thead>
        <tbody className="dg-body">
          {rows.length === 0 ? (
            <tr className="dg-row">
              <td className="dg-cell dg-empty" colSpan={colCount}>{empty ?? "No rows match these filters."}</td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr key={row.id} className="dg-row">
                {row.getAllCells().map((cell) => {
                  const meta = cell.column.columnDef.meta
                  const Cell = meta?.rowHeader ? "th" : "td"
                  return (
                    <Cell
                      key={cell.id}
                      scope={meta?.rowHeader ? "row" : undefined}
                      className={meta?.align === "end" ? "dg-cell num" : "dg-cell"}
                      data-align={meta?.align}
                    >
                      <table.FlexRender cell={cell} />
                    </Cell>
                  )
                })}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}
