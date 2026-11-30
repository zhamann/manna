import { cn } from "cn"

import { AppSidebar } from "@/components/app-sidebar"
import { SidebarSwipe } from "@/components/sidebar-swipe"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import type { SectionWithRecipes } from "@/server/library"

const sidebarWidth: React.CSSProperties & { "--sidebar-width": string } = {
  "--sidebar-width": "18rem",
}

export function AppShell({
  sections,
  activeRecipeId,
  collapsedSectionIds,
  sidebarOpen,
  actions,
  hero,
  children,
}: {
  sections: SectionWithRecipes[]
  activeRecipeId?: number
  collapsedSectionIds: number[]
  sidebarOpen: boolean
  actions?: React.ReactNode
  hero?: React.ReactNode
  children?: React.ReactNode
}) {
  return (
    <SidebarProvider
      defaultOpen={sidebarOpen}
      className="surface-canvas bg-fixed"
      style={sidebarWidth}
    >
      <SidebarSwipe />
      <AppSidebar
        sections={sections}
        activeRecipeId={activeRecipeId}
        collapsedSectionIds={collapsedSectionIds}
      />
      <SidebarInset className="min-w-0">
        <header
          className={cn(
            "flex h-14 shrink-0 items-center gap-2 px-3 max-md:sticky max-md:top-0 max-md:z-10 max-md:bg-canvas md:h-16 md:px-4",
            !hero && "max-md:rounded-b-4xl"
          )}
        >
          <SidebarTrigger />
          <div className="ml-auto flex items-center gap-2">{actions}</div>
        </header>
        {hero && (
          <div className="max-md:rounded-b-4xl max-md:surface-hero">{hero}</div>
        )}
        {children}
      </SidebarInset>
    </SidebarProvider>
  )
}
