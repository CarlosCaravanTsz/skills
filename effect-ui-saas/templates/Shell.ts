// App shell view functions for Effect UI: sidebar nav (NavigationLinks), mobile nav (Drawer),
// toast list (ToastProvider parts). Classes come from saas-base.css and kit-parts.css.
// Root.ts shows how they fit together.
import type { Html } from "effect/ui/html"
import { Drawer, NavigationLinks, type ToastProvider } from "effect/ui/kit"
import { Icon, type IconName } from "./Icon.ts"

export interface NavItem {
  readonly href: string
  readonly label: string
  readonly icon: IconName
  readonly count?: number
}

// Two lists under one parent need distinct keys: "desktop" and "mobile".
export const Nav = <M>(h: Html.H<M>, key: string, items: ReadonlyArray<NavItem>, current: string) =>
  NavigationLinks(h, {
    key,
    props: { orientation: "vertical" },
    view: (nav) =>
      nav.root(h.nav.attr("aria-label", key === "mobile" ? "Main (mobile)" : "Main")).children(
        nav.list(h.ul.class("nav-list")).children(
          items.map((item) =>
            nav.item(h.li.key(item.href)).children(
              nav.link({ element: h.a.class("nav-link").attr("href", item.href), active: item.href === current }).children(
                Icon(h, item.icon),
                item.label,
                item.count !== undefined && h.span.class("nav-count").children(String(item.count))
              )
            )
          )
        )
      )
  })

// Mobile navigation. `onChange` maps open/close requests to the caller's message.
export const MobileNav = <M>(h: Html.H<M>, options: {
  readonly open: boolean
  readonly brand: string
  readonly items: ReadonlyArray<NavItem>
  readonly current: string
  readonly onChange: (open: boolean) => M
}) =>
  Drawer(h, {
    props: { open: options.open, swipeDirection: "left" },
    onEmit: {
      RequestedOpen: () => options.onChange(true),
      RequestedClose: () => options.onChange(false),
      Settled: () => undefined,
      Snapped: () => undefined
    },
    view: (drawer) =>
      h.div.class("mobile-only").children(
        drawer.trigger(h.button.class("btn btn-ghost btn-icon").attr("aria-label", "Open navigation")).children(Icon(h, "menu")),
        drawer.portal(h.div)?.children(
          drawer.backdrop(h.div.class("drawer-backdrop")),
          drawer.viewport(h.div.class("drawer-viewport")).children(
            drawer.popup(h.div.class("drawer-popup")).children(
              h.div.class("drawer-header").children(
                drawer.title(h.h2).children(options.brand),
                drawer.close(h.button.class("btn btn-ghost btn-icon").attr("aria-label", "Close navigation")).children(Icon(h, "close"))
              ),
              Nav(h, "mobile", options.items, options.current)
            )
          )
        )
      )
  })

type ToastParts = Parameters<NonNullable<Parameters<typeof ToastProvider>[1]["view"]>>[0]

// Toast list for ToastProvider's `view`. Draws every toast, closing ones included.
export const ToastList = <M>(h: Html.H<M>, toastProvider: ToastParts) =>
  toastProvider.viewport(h.div.class("toast-viewport")).children(
    toastProvider.toasts.map((toast) =>
      toastProvider.root({ element: h.div.class("toast"), toast }).children(
        h.div(
          toastProvider.title({ element: h.div.class("toast-title"), toast }).children(toast.title),
          toast.description !== undefined &&
            toastProvider.description({ element: h.p.class("toast-description"), toast }).children(toast.description)
        ),
        toastProvider.close({ element: h.button.class("btn btn-ghost btn-icon").attr("aria-label", "Dismiss"), toast }).children(Icon(h, "close"))
      )
    )
  )
