import { useEffect, useRef } from "react"
import { Label } from "@/components/ui/label"
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarInput,
} from "@/components/ui/sidebar"
import { IconSearch } from "@tabler/icons-react"

export function SearchForm({
  focused,
  value,
  onValueChange,
}: {
  focused: boolean
  value: string
  onValueChange: (value: string) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (focused) input.current?.focus({ preventScroll: true })
  }, [focused])
  return (
    <form role="search" onSubmit={(event) => event.preventDefault()}>
      <SidebarGroup className="py-0">
        <SidebarGroupContent className="relative">
          <Label htmlFor="search" className="sr-only">
            Search
          </Label>
          <SidebarInput
            ref={input}
            id="search"
            type="search"
            placeholder="Search recipes..."
            className="pl-8"
            value={value}
            onChange={(event) => onValueChange(event.target.value)}
          />
          <IconSearch className="pointer-events-none absolute top-1/2 left-2 size-4 -translate-y-1/2 opacity-50 select-none" />
        </SidebarGroupContent>
      </SidebarGroup>
    </form>
  )
}
