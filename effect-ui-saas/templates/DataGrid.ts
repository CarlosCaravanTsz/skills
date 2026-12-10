// Data grid for Effect UI views: the kit's VirtualGrid (headless, windowed rows and columns) drawn with
// saas-base.css `.dg-*` classes. Views never write table markup; they call DataGrid (audit LAY-4).
// VirtualGrid gives roles (table/row/cell), aria-rowcount/colcount/rowindex/colindex, windowing and a
// sticky-safe layout. It has no sorting, selection or arrow keys: sort state lives in your model
// (GridSort + nextSort + sortRows), sort buttons sit in header cells with aria-sort, Tab reaches them.
import { Schema } from "effect"
import type { View } from "effect/ui"
import type { Html } from "effect/ui/html"
import { VirtualGrid } from "effect/ui/kit"

// = DESIGN.md components.table-header.height / table-row.height (px). VirtualGrid sizes are exact.
export const HEAD_HEIGHT = 36
export const ROW_HEIGHT = 40

export const GridSort = Schema.NullOr(Schema.Struct({ id: Schema.String, dir: Schema.Literals(["asc", "desc"]) }))
export type GridSort = typeof GridSort.Type

export interface GridColumn<T, M> {
  readonly id: string
  readonly header: string
  /** Exact width in px. Widths that sum below the container stretch the last gap; above it, the grid scrolls. */
  readonly width: number
  readonly align?: "end"
  /** Body cells get role="rowheader" (one per grid: the id or name). */
  readonly rowHeader?: boolean
  /** Ascending comparator; omit for unsortable columns. */
  readonly compare?: (a: T, b: T) => number
  /** Visually hidden header text (actions column). */
  readonly srOnlyHeader?: boolean
  readonly cell: (h: Html.H<M>, row: T) => View.Input<M>
}

/** Cycle for a header click: none -> asc -> desc -> none. */
export const nextSort = (sort: GridSort, id: string): GridSort =>
  sort?.id !== id ? { id, dir: "asc" } : sort.dir === "asc" ? { id, dir: "desc" } : null

export const sortRows = <T, M>(rows: ReadonlyArray<T>, columns: ReadonlyArray<GridColumn<T, M>>, sort: GridSort): ReadonlyArray<T> => {
  const compare = sort && columns.find((c) => c.id === sort.id)?.compare
  if (!sort || !compare) return rows
  const sign = sort.dir === "asc" ? 1 : -1
  return [...rows].sort((a, b) => sign * compare(a, b))
}

const ariaSort = (sort: GridSort, id: string) =>
  sort?.id === id ? (sort.dir === "asc" ? "ascending" : "descending") : "none"

const SortIcon = <M>(h: Html.H<M>, dir: "asc" | "desc" | "none") =>
  h.el("svg")
    .attrs({ class: "dg-sort-icon", viewBox: "0 0 16 16", width: "14", height: "14", "aria-hidden": "true", "data-dir": dir })
    .children(
      h.el("path").attrs({ class: "up", d: "M5 6.5 8 3.5l3 3", fill: "none", stroke: "currentColor", "stroke-width": "1.5", "stroke-linecap": "round", "stroke-linejoin": "round" }),
      h.el("path").attrs({ class: "down", d: "m5 9.5 3 3 3-3", fill: "none", stroke: "currentColor", "stroke-width": "1.5", "stroke-linecap": "round", "stroke-linejoin": "round" })
    )

export const DataGrid = <T, M>(h: Html.H<M>, options: {
  /** Distinct per grid under one parent. */
  readonly key: string
  /** Accessible name, e.g. the section heading text. */
  readonly label: string
  readonly columns: ReadonlyArray<GridColumn<T, M>>
  /** Already filtered and sorted (sortRows). */
  readonly rows: ReadonlyArray<T>
  readonly getId: (row: T) => string
  readonly sort: GridSort
  readonly onSort: (sort: GridSort) => M
  /** Shown instead of the grid when rows is empty. */
  readonly empty?: View.Input<M>
}) => {
  const { columns, rows, sort } = options
  if (rows.length === 0 && options.empty !== undefined) return h.div.class("dg-viewport dg-empty-state").children(options.empty)
  return VirtualGrid(h, {
    key: options.key,
    props: {
      rows: { count: rows.length, size: ROW_HEIGHT, initialCount: 30, firstPosition: 2, setSize: rows.length + 1 },
      columns: { count: columns.length, size: 120, sizes: columns.map((c) => c.width), initialCount: columns.length }
    },
    view: (grid) =>
      grid.viewport(h.div.class("dg-viewport").attr("aria-label", options.label)).children(
        grid.grid(h.div.class("dg").attr("aria-label", options.label)).children(
          h.div.class("dg-head").attr("role", "rowgroup").children(
            h.div.class("dg-row").attr("role", "row").attr("aria-rowindex", "1").style({ display: "flex", blockSize: `${HEAD_HEIGHT}px` }).children(
              grid.columns.map((index) => {
                const column = columns[index]!
                const cell = grid.cell({ element: h.div.key(column.id).class("dg-head-cell").attr("role", "columnheader"), index })
                  .attr("data-align", column.align)
                if (column.srOnlyHeader) return cell.children(h.span.class("sr-only").children(column.header))
                if (!column.compare) return cell.children(column.header)
                const dir = sort?.id === column.id ? sort.dir : "none"
                return cell.attr("aria-sort", ariaSort(sort, column.id)).children(
                  h.button.class("dg-sort").attr("type", "button").on("click", options.onSort(nextSort(sort, column.id))).children(
                    column.header,
                    SortIcon(h, dir)
                  )
                )
              })
            )
          ),
          grid.body(h.div.class("dg-body")).children(
            grid.rows.map((rowIndex) => {
              const row = rows[rowIndex]!
              const id = options.getId(row)
              return grid.row({ element: h.div.key(id).class("dg-row"), index: rowIndex }).children(
                grid.columns.map((index) => {
                  const column = columns[index]!
                  return grid.cell({ element: h.div.key(column.id).class(column.align === "end" ? "dg-cell num" : "dg-cell"), index })
                    .attr("role", column.rowHeader ? "rowheader" : undefined)
                    .attr("data-align", column.align)
                    .children(column.cell(h, row))
                })
              )
            })
          )
        )
      )
  })
}
