import {
  IconBasket,
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconSun,
  IconSunOff,
  IconX,
} from "@tabler/icons-react"
import { cn } from "cn"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"

import { Engraving } from "@/components/engraving"
import { Instruction } from "@/components/instruction"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer"
import { Toaster } from "@/components/ui/sonner"
import { savedStep, saveStep } from "@/lib/cook-progress"
import type { Illustration } from "@/lib/illustrations"
import type { StepPart } from "@/lib/ingredients"
import {
  canKeepScreenAwake,
  screenWakeLock,
  type ScreenWakeLock,
} from "@/lib/wake-lock"
import { useIsMobile } from "@/hooks/use-mobile"

export function CookMode({
  id,
  title,
  ingredients,
  steps,
  illustration,
}: {
  id: number
  title: string
  ingredients: string[]
  steps: StepPart[][]
  illustration?: Illustration
}) {
  const [current, setCurrent] = useState(() => savedStep(id, steps.length) ?? 0)
  const keepAwake = useKeepAwake()
  const isMobile = useIsMobile()
  const step = steps[current]
  const href = `/recipes/${id}`
  const ingredientList = (
    <ul className="divide-y type-book text-xl">
      {numbered(ingredients).map(({ text: ingredient, number }) => (
        <li key={number} className="py-3">
          {ingredient}
        </li>
      ))}
    </ul>
  )

  useEffect(() => saveStep(id, step ? current : undefined), [id, step, current])
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (
        event.altKey ||
        event.metaKey ||
        event.ctrlKey ||
        event.defaultPrevented ||
        document.querySelector('[role="dialog"]')
      )
        return
      if (
        event.key === " " &&
        event.target instanceof Element &&
        event.target.closest("button,a")
      )
        return
      if (["ArrowDown", "ArrowRight", "PageDown", " "].includes(event.key)) {
        event.preventDefault()
        setCurrent((value) => Math.min(value + 1, steps.length))
      } else if (["ArrowLeft", "ArrowUp", "PageUp"].includes(event.key)) {
        event.preventDefault()
        setCurrent((value) => Math.max(0, value - 1))
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [steps.length])

  return (
    <div className="mx-auto flex h-dvh max-w-6xl flex-col px-5 md:px-10">
      <header className="sticky top-0 flex h-18 shrink-0 items-center justify-between gap-4 border-b bg-background">
        <a
          href={href}
          className={cn(buttonVariants({ variant: "ghost", size: "icon-lg" }))}
          aria-label="Exit cook mode"
        >
          <IconX className="size-5" />
        </a>
        <h1 className="truncate type-display text-2xl md:text-3xl">{title}</h1>
        {keepAwake.supported ? (
          <Button
            variant="ghost"
            size="icon-lg"
            aria-label="Keep awake"
            aria-pressed={keepAwake.on}
            onClick={async () => {
              const on = await keepAwake.set(!keepAwake.on)
              if (!isMobile) return
              if (on) toast.success("The screen will stay on while you cook")
              else if (!keepAwake.on) toast.error("Couldn’t keep the screen on")
              else toast("The screen can turn off again")
            }}
          >
            {keepAwake.on ? (
              <IconSun className="size-5" />
            ) : (
              <IconSunOff className="size-5" />
            )}
          </Button>
        ) : (
          <span className="size-10" />
        )}
      </header>
      <div className="flex min-h-0 flex-1 items-center gap-12">
        <main key={current} className="h-full min-w-0 flex-1 overflow-y-auto">
          <div className="mx-auto flex min-h-full max-w-3xl flex-col items-center justify-center gap-6 py-6 text-center">
            {step ? (
              <>
                <Engraving
                  subject={illustration}
                  className="w-32 md:w-44 [@media(max-height:650px)]:hidden"
                />
                <Drawer>
                  <DrawerTrigger
                    render={
                      <Button
                        variant="ghost"
                        className="type-book text-xl italic"
                      />
                    }
                  >
                    Step {current + 1} of {steps.length}
                    <IconChevronDown />
                  </DrawerTrigger>
                  <DrawerContent>
                    <DrawerHeader>
                      <DrawerTitle>Method</DrawerTitle>
                    </DrawerHeader>
                    <ol className="mx-auto w-full max-w-3xl divide-y overflow-y-auto px-6 pb-6">
                      {numbered(steps).map(({ text: parts, number }) => (
                        <li key={number}>
                          <DrawerClose
                            render={
                              <Button
                                variant="ghost"
                                className="h-auto w-full items-start justify-start gap-4 py-3 text-left type-book text-xl font-normal whitespace-normal"
                                aria-current={
                                  number === current + 1 ? "step" : undefined
                                }
                                onClick={() => setCurrent(number - 1)}
                              />
                            }
                          >
                            <span className="italic">{number}</span>
                            <span>
                              <Instruction parts={parts} />
                            </span>
                          </DrawerClose>
                        </li>
                      ))}
                    </ol>
                  </DrawerContent>
                </Drawer>
                <p
                  className="type-display text-[2.15rem] leading-[1.14] text-balance whitespace-pre-line md:text-5xl"
                  aria-live="polite"
                >
                  <Instruction parts={step} />
                </p>
                {ingredients.length > 0 && (
                  <Drawer>
                    <DrawerTrigger
                      render={
                        <Button
                          variant="ghost"
                          size="lg"
                          className="mt-3 text-base lg:hidden"
                        />
                      }
                    >
                      <IconBasket className="size-5" />
                      Ingredients
                    </DrawerTrigger>
                    <DrawerContent>
                      <DrawerHeader>
                        <DrawerTitle>Ingredients</DrawerTitle>
                      </DrawerHeader>
                      <div className="overflow-y-auto px-6 pb-6">
                        {ingredientList}
                      </div>
                    </DrawerContent>
                  </Drawer>
                )}
              </>
            ) : (
              <>
                <h2 className="type-display text-5xl">
                  {steps.length ? "All done" : "No steps yet"}
                </h2>
                {steps.length > 0 ? (
                  <Button variant="ghost" onClick={() => setCurrent(0)}>
                    Start over
                  </Button>
                ) : (
                  <a href={`${href}/edit`} className={cn(buttonVariants())}>
                    Edit recipe
                  </a>
                )}
                <a
                  href={href}
                  className={cn(buttonVariants({ variant: "outline" }))}
                >
                  Back to recipe
                </a>
              </>
            )}
          </div>
        </main>
        {step && ingredients.length > 0 && (
          <aside className="hidden max-h-full w-72 overflow-y-auto py-6 lg:block">
            <h2 className="mb-3 type-display text-3xl">Ingredients</h2>
            {ingredientList}
          </aside>
        )}
      </div>
      {steps.length > 0 && (
        <footer className="flex shrink-0 items-center gap-3 border-t pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <p className="mr-auto hidden text-sm text-muted-foreground md:block">
            Use the arrow keys to move between steps.
          </p>
          <Button
            variant="ghost"
            disabled={current === 0}
            className="h-14 flex-1 text-base md:max-w-44"
            onClick={() => setCurrent(current - 1)}
          >
            <IconChevronLeft />
            Previous
          </Button>
          {step && (
            <Button
              className="h-14 flex-1 text-base md:max-w-44"
              onClick={() => setCurrent(current + 1)}
            >
              {current === steps.length - 1 ? "Finish" : "Next"}
              <IconChevronRight />
            </Button>
          )}
        </footer>
      )}
      <Toaster
        position="bottom-left"
        offset={{ bottom: 88, left: 16 }}
        mobileOffset={{ bottom: 88, left: 16, right: 16 }}
      />
    </div>
  )
}

function useKeepAwake() {
  const [on, setOn] = useState(false)
  const wakeLock = useRef<ScreenWakeLock>(null)

  useEffect(() => {
    const lock = screenWakeLock(setOn)
    wakeLock.current = lock
    return () => {
      lock.stop()
      wakeLock.current = null
    }
  }, [])

  async function set(keepAwake: boolean): Promise<boolean> {
    if (keepAwake) return (await wakeLock.current?.enable()) ?? false
    wakeLock.current?.disable()
    return false
  }

  return { supported: canKeepScreenAwake(), on, set }
}

function numbered<T>(entries: T[]) {
  return entries.map((text, index) => ({ number: index + 1, text }))
}
