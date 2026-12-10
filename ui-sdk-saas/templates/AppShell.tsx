// App shell for UI SDK (React adapter): sidebar, topbar, mobile Drawer, ToastRegion.
// Classes come from saas-base.css and ui-sdk-parts.css. Replace NAV, the brand and the icon.
// Next.js: add "use client" as line 1.
import type { ReactNode } from "react"
import { Drawer, DrawerBackdrop, DrawerClose, DrawerContent, DrawerTitle, DrawerTrigger } from "@ui-sdk/react/drawer"
import { Toast, ToastClose, ToastDescription, ToastRegion, ToastTitle } from "@ui-sdk/react/toast"

export interface NavItem {
  readonly href: string
  readonly label: string
  readonly icon?: ReactNode
  readonly count?: number
}

function Nav({ items, current, label }: { items: ReadonlyArray<NavItem>; current: string; label: string }) {
  return (
    <nav aria-label={label}>
      <ul className="nav-list">
        {items.map((item) => (
          <li key={item.href}>
            <a className="nav-link" href={item.href} aria-current={item.href === current ? "page" : undefined}>
              {item.icon}
              {item.label}
              {item.count !== undefined && <span className="nav-count">{item.count}</span>}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}

export function AppShell(props: {
  brand: string
  nav: ReadonlyArray<NavItem>
  current: string
  breadcrumb: ReactNode
  topbarActions?: ReactNode
  sidebarFooter?: ReactNode
  menuIcon: ReactNode
  closeIcon: ReactNode
  children: ReactNode
}) {
  const brand = (
    <div className="brand">
      <span className="brand-mark" aria-hidden="true">{props.brand.slice(0, 1)}</span>
      {props.brand}
    </div>
  )
  return (
    <div className="app">
      <aside className="app-sidebar">
        {brand}
        <Nav items={props.nav} current={props.current} label="Main" />
        {props.sidebarFooter && <div className="nav-footer">{props.sidebarFooter}</div>}
      </aside>
      <div className="app-main">
        <header className="topbar">
          <Drawer side="left" preventEdgeSwipe>
            <DrawerTrigger className="btn btn-ghost btn-icon mobile-only" aria-label="Open navigation">
              {props.menuIcon}
            </DrawerTrigger>
            <DrawerBackdrop className="drawer-backdrop" />
            <DrawerContent className="drawer-popup">
              <div className="drawer-header">
                <DrawerTitle>{props.brand}</DrawerTitle>
                <DrawerClose className="btn btn-ghost btn-icon" aria-label="Close navigation">
                  {props.closeIcon}
                </DrawerClose>
              </div>
              <Nav items={props.nav} current={props.current} label="Main (mobile)" />
            </DrawerContent>
          </Drawer>
          <nav className="breadcrumb" aria-label="Breadcrumb">{props.breadcrumb}</nav>
          <span className="topbar-spacer" />
          {props.topbarActions}
        </header>
        <main className="page">{props.children}</main>
      </div>
      <ToastRegion className="toast-region">
        {() => (
          <Toast className="toast">
            <div>
              <ToastTitle className="toast-title" />
              <ToastDescription className="toast-description" />
            </div>
            <ToastClose className="btn btn-ghost btn-icon" aria-label="Dismiss">
              {props.closeIcon}
            </ToastClose>
          </Toast>
        )}
      </ToastRegion>
    </div>
  )
}
