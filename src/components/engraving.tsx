import type { Illustration } from "@/lib/illustrations"

export function Engraving({
  subject,
  className,
}: {
  subject?: Illustration
  className: string
}) {
  if (!subject) return null
  const style: React.CSSProperties & { "--drawing": string } = {
    "--drawing": `url(/illustrations/${subject}.svg)`,
  }
  return (
    <span
      aria-hidden="true"
      className={`block engraving shrink-0 ${className}`}
      style={style}
    />
  )
}
