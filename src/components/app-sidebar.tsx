import { IconFolderPlus, IconPlus, IconSettings } from "@tabler/icons-react"
import * as React from "react"

import { MannaMark } from "@/components/manna-mark"
import { SearchForm } from "@/components/search-form"
import { SectionActions } from "@/components/section-actions"
import { SectionDialog } from "@/components/section-dialog"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { Empty, EmptyDescription, EmptyHeader } from "@/components/ui/empty"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar"
import { storeCollapsedSections } from "@/lib/collapsed-sections"
import { nextHue } from "@/lib/hues"
import { filterSections } from "@/lib/search"
import type { SectionWithRecipes } from "@/server/library"

function focusMobilePanel(header: HTMLDivElement | null) {
  header
    ?.closest<HTMLElement>('[data-slot="sidebar"][data-mobile="true"]')
    ?.focus({ preventScroll: true })
}

export function AppSidebar({
  sections,
  activeRecipeId,
  collapsedSectionIds,
}: {
  sections: SectionWithRecipes[]
  activeRecipeId?: number
  collapsedSectionIds: number[]
}) {
  const { open: sidebarOpen, isMobile } = useSidebar()
  const [query, setQuery] = React.useState("")
  const [collapsed, setCollapsed] = React.useState(
    () => new Set(collapsedSectionIds)
  )
  const activeRef = React.useRef<HTMLAnchorElement>(null)

  React.useEffect(() => {
    if (sidebarOpen) activeRef.current?.scrollIntoView({ block: "nearest" })
  }, [sidebarOpen])

  const searching = query.trim() !== ""
  const visibleSections = filterSections(sections, query)
  const recipeCounts = new Map(sections.map((s) => [s.id, s.recipes.length]))

  function setSectionOpen(id: number, open: boolean) {
    const next = new Set(collapsed)
    if (open) next.delete(id)
    else next.add(id)
    setCollapsed(next)
    storeCollapsedSections(next)
  }

  return (
    <Sidebar inert={!isMobile && !sidebarOpen ? true : undefined}>
      <SidebarHeader ref={focusMobilePanel}>
        <SidebarMenu>
          <SidebarMenuItem className="flex items-center">
            <SidebarMenuButton
              size="lg"
              className="gap-3 px-2"
              render={<a href="/" />}
            >
              <div className="flex aspect-square size-9 items-center justify-center">
                <MannaMark className="size-5" />
              </div>
              <span className="type-display text-2xl">Manna</span>
            </SidebarMenuButton>
            <SidebarTrigger />
          </SidebarMenuItem>
        </SidebarMenu>
        <SearchForm
          focused={sidebarOpen && !isMobile}
          value={query}
          onValueChange={setQuery}
        />
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          {searching && visibleSections.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyDescription>No recipes match “{query}”.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <SidebarMenu>
              {visibleSections.map((section) => (
                <Collapsible
                  key={section.id}
                  open={searching || !collapsed.has(section.id)}
                  onOpenChange={(open) =>
                    !searching && setSectionOpen(section.id, open)
                  }
                  className="group/collapsible"
                >
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      className="gap-2.5 font-semibold"
                      render={<CollapsibleTrigger />}
                    >
                      <span
                        data-hue={section.color}
                        className="size-2.5 shrink-0 rounded-full bg-swatch ring-2 ring-sidebar-accent"
                      />
                      <span className="truncate">{section.name}</span>
                    </SidebarMenuButton>
                    <SidebarMenuBadge className="opacity-60 max-md:hidden md:group-focus-within/menu-item:opacity-0 md:group-hover/menu-item:opacity-0 md:group-has-[[data-sidebar=menu-action][aria-expanded=true]]/menu-item:opacity-0">
                      {recipeCounts.get(section.id)}
                    </SidebarMenuBadge>
                    <SectionActions
                      section={section}
                      recipeCount={recipeCounts.get(section.id) ?? 0}
                    />
                    <CollapsibleContent>
                      <SidebarMenuSub>
                        {section.recipes.map((recipe) => {
                          const active = recipe.id === activeRecipeId
                          return (
                            <SidebarMenuSubItem key={recipe.id}>
                              <SidebarMenuSubButton
                                isActive={active}
                                className="h-auto min-h-7 py-1"
                                render={
                                  <a
                                    ref={active ? activeRef : undefined}
                                    href={`/recipes/${recipe.id}`}
                                  />
                                }
                              >
                                {recipe.title}
                              </SidebarMenuSubButton>
                            </SidebarMenuSubItem>
                          )
                        })}
                        <SidebarMenuSubItem>
                          <SidebarMenuSubButton
                            render={
                              <a href={`/recipes/new?section=${section.id}`} />
                            }
                          >
                            <IconPlus />
                            <span>Add recipe</span>
                          </SidebarMenuSubButton>
                        </SidebarMenuSubItem>
                      </SidebarMenuSub>
                    </CollapsibleContent>
                  </SidebarMenuItem>
                </Collapsible>
              ))}
            </SidebarMenu>
          )}
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SectionDialog
              trigger={<SidebarMenuButton />}
              color={nextHue(sections.map((section) => section.color))}
            >
              <IconFolderPlus />
              <span>New section</span>
            </SectionDialog>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton render={<a href="/settings" />}>
              <IconSettings />
              <span>Settings</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
