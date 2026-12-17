import { IconChevronDown } from "@tabler/icons-react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { RecipeSummary } from "@/server/library"

export function RecentRecipes({
  title,
  recipes,
}: {
  title: string
  recipes: RecipeSummary[]
}) {
  if (!recipes.length) return null
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" />}>
        {title}
        <IconChevronDown />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-64">
        {recipes.map((recipe) => (
          <DropdownMenuItem
            key={recipe.id}
            render={<a href={`/recipes/${recipe.id}`} />}
          >
            {recipe.title}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
