import { IconPlayerPlay } from "@tabler/icons-react"
import { cn } from "cn"
import { useSyncExternalStore } from "react"

import { buttonVariants } from "@/components/ui/button"
import { savedStep } from "@/lib/cook-progress"

interface Progress {
  recipeId: number
  stepCount: number
}

const noSubscription = () => () => {}

const useSavedStep = ({ recipeId, stepCount }: Progress) =>
  useSyncExternalStore(
    noSubscription,
    () => savedStep(recipeId, stepCount),
    () => undefined
  )

export function ResumeCooking(progress: Progress) {
  if (useSavedStep(progress) === undefined) return null
  return (
    <a
      href={`/recipes/${progress.recipeId}/cook`}
      className={cn(
        buttonVariants({ variant: "ghost", size: "sm" }),
        "font-sans"
      )}
    >
      <IconPlayerPlay />
      Resume
    </a>
  )
}

export function StartCooking(progress: Progress) {
  const step = useSavedStep(progress)
  if (progress.stepCount === 0) return null
  return (
    <a
      href={`/recipes/${progress.recipeId}/cook`}
      className={cn(
        buttonVariants({ size: "lg" }),
        "h-12 px-7 text-base max-sm:w-full"
      )}
    >
      {step === undefined ? "Start cooking" : `Resume at step ${step + 1}`}
    </a>
  )
}
