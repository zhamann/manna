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
import { useEffect, useEffectEvent, useRef, useState } from "react"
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

type View =
  { kind: "step"; parts: StepPart[] } | { kind: "done" } | { kind: "empty" }

function viewAt(steps: StepPart[][], current: number): View {
  const parts = steps[current]
  if (parts) return { kind: "step", parts }
  return { kind: steps.length > 0 ? "done" : "empty" }
}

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
  const view = viewAt(steps, current)
  const cooking = view.kind === "step"
  const href = `/recipes/${id}`

  useEffect(
    () => saveStep(id, cooking ? current : undefined),
    [id, cooking, current]
  )
  useStepKeys((move) =>
    setCurrent((step) => Math.min(Math.max(step + move, 0), steps.length))
  )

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
        {canKeepScreenAwake() ? (
          <KeepAwakeButton />
        ) : (
          <span className="size-10" />
        )}
      </header>
      <div className="flex min-h-0 flex-1 items-center gap-12">
        <main key={current} className="h-full min-w-0 flex-1 overflow-y-auto">
          <div className="mx-auto flex min-h-full max-w-3xl flex-col items-center justify-center gap-6 py-6 text-center">
            {view.kind === "step" ? (
              <>
                <Engraving
                  subject={illustration}
                  className="w-32 md:w-44 [@media(max-height:650px)]:hidden"
                />
                <StepsDrawer
                  steps={steps}
                  current={current}
                  onSelect={setCurrent}
                />
                <p
                  className="type-display text-[2.15rem] leading-[1.14] text-balance whitespace-pre-line md:text-5xl"
                  aria-live="polite"
                >
                  <Instruction parts={view.parts} />
                </p>
                {ingredients.length > 0 && (
                  <IngredientsDrawer ingredients={ingredients} />
                )}
              </>
            ) : (
              <>
                <h2 className="type-display text-5xl">
                  {view.kind === "done" ? "All done" : "No steps yet"}
                </h2>
                {view.kind === "done" ? (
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
        {cooking && ingredients.length > 0 && (
          <aside className="hidden max-h-full w-72 overflow-y-auto py-6 lg:block">
            <h2 className="mb-3 type-display text-3xl">Ingredients</h2>
            <IngredientList ingredients={ingredients} />
          </aside>
        )}
      </div>
      {view.kind !== "empty" && (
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
          {cooking && (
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

function StepsDrawer({
  steps,
  current,
  onSelect,
}: {
  steps: StepPart[][]
  current: number
  onSelect: (step: number) => void
}) {
  return (
    <Drawer>
      <DrawerTrigger
        render={<Button variant="ghost" className="type-book text-xl italic" />}
      >
        Step {current + 1} of {steps.length}
        <IconChevronDown />
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Method</DrawerTitle>
        </DrawerHeader>
        <ol className="mx-auto w-full max-w-3xl divide-y overflow-y-auto px-6 pb-6">
          {numbered(steps).map(({ entry: parts, number }) => (
            <li key={number}>
              <DrawerClose
                render={
                  <Button
                    variant="ghost"
                    className="h-auto w-full items-start justify-start gap-4 py-3 text-left type-book text-xl font-normal whitespace-normal"
                    aria-current={number === current + 1 ? "step" : undefined}
                    onClick={() => onSelect(number - 1)}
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
  )
}

function IngredientsDrawer({ ingredients }: { ingredients: string[] }) {
  return (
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
          <IngredientList ingredients={ingredients} />
        </div>
      </DrawerContent>
    </Drawer>
  )
}

function IngredientList({ ingredients }: { ingredients: string[] }) {
  return (
    <ul className="divide-y type-book text-xl">
      {numbered(ingredients).map(({ entry: ingredient, number }) => (
        <li key={number} className="py-3">
          {ingredient}
        </li>
      ))}
    </ul>
  )
}

function KeepAwakeButton() {
  const [on, setOn] = useState(false)
  const isMobile = useIsMobile()
  const wakeLock = useRef<ScreenWakeLock>(null)

  useEffect(() => {
    const lock = screenWakeLock(setOn)
    wakeLock.current = lock
    return () => {
      lock.stop()
      wakeLock.current = null
    }
  }, [])

  async function turnOn() {
    const held = await wakeLock.current?.enable()
    if (!isMobile) return
    if (held) toast.success("The screen will stay on while you cook")
    else toast.error("Couldn’t keep the screen on")
  }

  function turnOff() {
    wakeLock.current?.disable()
    if (isMobile) toast("The screen can turn off again")
  }

  return (
    <Button
      variant="ghost"
      size="icon-lg"
      aria-label="Keep awake"
      aria-pressed={on}
      onClick={on ? turnOff : turnOn}
    >
      {on ? <IconSun className="size-5" /> : <IconSunOff className="size-5" />}
    </Button>
  )
}

const MOVES = new Map([
  ["ArrowDown", 1],
  ["ArrowRight", 1],
  ["PageDown", 1],
  [" ", 1],
  ["ArrowLeft", -1],
  ["ArrowUp", -1],
  ["PageUp", -1],
])

function useStepKeys(onMove: (move: number) => void) {
  const move = useEffectEvent(onMove)
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const step = MOVES.get(event.key)
      if (step === undefined || isMeantElsewhere(event)) return
      event.preventDefault()
      move(step)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])
}

function isMeantElsewhere(event: KeyboardEvent) {
  const pressesControl =
    event.key === " " &&
    event.target instanceof Element &&
    event.target.closest("button,a") !== null
  return (
    pressesControl ||
    event.altKey ||
    event.metaKey ||
    event.ctrlKey ||
    event.defaultPrevented ||
    document.querySelector('[role="dialog"]') !== null
  )
}

function numbered<T>(entries: T[]) {
  return entries.map((entry, index) => ({ number: index + 1, entry }))
}
