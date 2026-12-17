import { IconChevronLeft, IconSearch } from "@tabler/icons-react"
import { cn } from "cn"

import { AppSidebar } from "@/components/app-sidebar"
import { SidebarSwipe } from "@/components/sidebar-swipe"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  SidebarInset,
  SidebarProvider,
  useSidebar,
} from "@/components/ui/sidebar"
import type { SectionWithRecipes } from "@/server/library"

function SearchButton({ compact = false }: { compact?: boolean }) {
  const { toggleSidebar } = useSidebar()
  return (
    <Button
      variant="ghost"
      onClick={toggleSidebar}
      aria-label="Search recipes and browse sections"
      className="text-base"
    >
      <IconSearch className="size-5" />
      {!compact && <span className="max-sm:hidden">Search</span>}
    </Button>
  )
}

export function AppShell({
  sections,
  activeRecipeId,
  collapsedSectionIds,
  actions,
  hero,
  children,
}: {
  sections: SectionWithRecipes[]
  activeRecipeId?: number
  collapsedSectionIds: number[]
  actions?: React.ReactNode
  hero?: React.ReactNode
  children?: React.ReactNode
}) {
  const current =
    activeRecipeId &&
    sections.find((section) =>
      section.recipes.some((recipe) => recipe.id === activeRecipeId)
    )
  return (
    <SidebarProvider defaultOpen={false}>
      <SidebarSwipe />
      <AppSidebar
        sections={sections}
        activeRecipeId={activeRecipeId}
        collapsedSectionIds={collapsedSectionIds}
      />
      <SidebarInset className="@container min-w-0">
        <header className="sticky top-0 z-10 grid h-16 shrink-0 grid-cols-[1fr_auto_1fr] items-center bg-background px-2 @2xl:h-22 @2xl:px-10">
          <div className="min-w-0">
            {current ? (
              <a
                className={cn(
                  buttonVariants({ variant: "ghost" }),
                  "max-w-full text-base"
                )}
                href={`/#section-${current.id}`}
              >
                <IconChevronLeft />
                <span className="truncate max-sm:sr-only">{current.name}</span>
              </a>
            ) : (
              <SearchButton />
            )}
          </div>
          <a href="/" className="type-display text-3xl @2xl:text-4xl">
            Manna
          </a>
          <div className="flex items-center justify-end @2xl:gap-3">
            {current && <SearchButton compact />}
            {actions}
          </div>
        </header>
        {hero}
        {children}
      </SidebarInset>
    </SidebarProvider>
  )
}
