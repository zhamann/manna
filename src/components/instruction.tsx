import type { StepPart } from "@/lib/ingredients"

export function Instruction({ parts }: { parts: StepPart[] }) {
  return (
    <>
      {parts.map(({ text, amount }) =>
        amount ? (
          <strong key={text} className="font-semibold">
            {amount} {text}
          </strong>
        ) : (
          text
        )
      )}
    </>
  )
}
