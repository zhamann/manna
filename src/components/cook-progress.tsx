import { IconPlayerPlay } from "@tabler/icons-react"
import { cn } from "cn"
import { useSyncExternalStore } from "react"

import { buttonVariants } from "@/components/ui/button"
import { savedStep } from "@/lib/cook-progress"

export function CookProgress({
  recipeId,
  stepCount,
  compact = false,
}: {
  recipeId: number
  stepCount: number
  compact?: boolean
}) {
  const step = useSyncExternalStore(
    noSubscription,
    () => savedStep(recipeId, stepCount),
    () => undefined
  )
  if (!stepCount || (compact && step === undefined)) return null
  const href = `/recipes/${recipeId}/cook`
  if (compact)
    return (
      <a
        href={href}
        className={cn(
          buttonVariants({ variant: "ghost", size: "sm" }),
          "font-sans"
        )}
      >
        <IconPlayerPlay />
        Resume
      </a>
    )
  return (
    <a
      href={href}
      className={cn(
        buttonVariants({ size: "lg" }),
        "h-12 px-7 text-base max-sm:w-full"
      )}
    >
      {step === undefined ? "Start cooking" : `Resume at step ${step + 1}`}
    </a>
  )
}

const noSubscription = () => () => {}
