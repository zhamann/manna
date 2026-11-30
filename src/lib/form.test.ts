import { describe, expect, it } from "vitest"

import { textField } from "./form"

describe("textField", () => {
  it("reads text, and nothing from a missing field or a file", () => {
    const form = new FormData()
    form.set("name", "Soup")
    form.set("photo", new File(["x"], "photo.jpg"))
    expect(textField(form, "name")).toBe("Soup")
    expect(textField(form, "missing")).toBe("")
    expect(textField(form, "photo")).toBe("")
  })
})
