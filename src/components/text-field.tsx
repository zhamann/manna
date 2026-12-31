import { useId } from "react"

import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"

export function TextField({
  label,
  error,
  multiline = false,
  ...props
}: React.ComponentProps<typeof Input> & {
  name: string
  label: string
  error: string | undefined
  multiline?: boolean
}) {
  const id = useId()
  const invalid = error ? true : undefined
  return (
    <Field data-invalid={invalid}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {multiline ? (
        <Textarea
          id={id}
          name={props.name}
          placeholder={props.placeholder}
          defaultValue={props.defaultValue}
          aria-invalid={invalid}
        />
      ) : (
        <Input {...props} id={id} aria-invalid={invalid} />
      )}
      <FieldError>{error}</FieldError>
    </Field>
  )
}
