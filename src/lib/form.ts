export const formTexts = (form: FormData, name: string) =>
  form.getAll(name).filter((value) => typeof value === "string")

export const formText = (form: FormData, name: string) =>
  formTexts(form, name).join("")
