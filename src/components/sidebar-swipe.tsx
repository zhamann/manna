import { useEffect } from "react"

import { useSidebar } from "@/components/ui/sidebar"
import { readSwipe, type Point } from "@/lib/swipe"

const TEXT_ENTRY = "input, textarea, select, [contenteditable]"

function scrollsSideways(target: Element | null, direction: "left" | "right") {
  for (let el = target; el; el = el.parentElement) {
    const { overflowX } = getComputedStyle(el)
    if (overflowX !== "auto" && overflowX !== "scroll") continue
    if (
      direction === "right"
        ? el.scrollLeft > 0
        : el.scrollLeft + el.clientWidth < el.scrollWidth
    )
      return true
  }
  return false
}

export function SidebarSwipe() {
  const { isMobile, openMobile, setOpenMobile } = useSidebar()

  useEffect(() => {
    if (!isMobile) return
    let start: Point | undefined
    let target: Element | null = null

    function onTouchStart(event: TouchEvent) {
      const touch = event.touches[0]
      target = event.target instanceof Element ? event.target : null
      start =
        touch && event.touches.length === 1 && !target?.closest(TEXT_ENTRY)
          ? { x: touch.clientX, y: touch.clientY }
          : undefined
    }

    function onTouchMove(event: TouchEvent) {
      const touch = event.touches[0]
      if (!start || !touch) return
      const swipe = readSwipe(start, { x: touch.clientX, y: touch.clientY })
      if (!swipe) return
      start = undefined
      if (swipe === "scroll" || scrollsSideways(target, swipe)) return
      if (swipe === (openMobile ? "left" : "right")) setOpenMobile(!openMobile)
    }

    function onTouchEnd() {
      start = undefined
    }

    document.addEventListener("touchstart", onTouchStart, { passive: true })
    document.addEventListener("touchmove", onTouchMove, { passive: true })
    document.addEventListener("touchend", onTouchEnd)
    document.addEventListener("touchcancel", onTouchEnd)
    return () => {
      document.removeEventListener("touchstart", onTouchStart)
      document.removeEventListener("touchmove", onTouchMove)
      document.removeEventListener("touchend", onTouchEnd)
      document.removeEventListener("touchcancel", onTouchEnd)
    }
  }, [isMobile, openMobile, setOpenMobile])

  return null
}
