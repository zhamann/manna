import { expect, it } from "vitest"
import { illustrationFor, ILLUSTRATIONS } from "./illustrations"

const drawings = import.meta.glob("../../public/illustrations/*.svg", {
  query: "?url",
})
it.each(ILLUSTRATIONS)("ships the %s illustration", (name) => {
  expect(drawings).toHaveProperty([
    "../../public/illustrations/" + name + ".svg",
  ])
})
it("prefers a title match to an ingredient and permits an override or no drawing", () => {
  const recipe = { title: "Banana bread", ingredients: ["2 apples"] }
  expect(illustrationFor(recipe)).toBe("banana")
  expect(illustrationFor({ ...recipe, illustration: "bread" })).toBe("bread")
  expect(illustrationFor({ ...recipe, illustration: "none" })).toBeUndefined()
})
it("falls back to whole ingredient words only", () => {
  expect(
    illustrationFor({ title: "Risotto", ingredients: ["6 mushrooms"] })
  ).toBe("mushroom")
  expect(
    illustrationFor({ title: "Pineapple rice", ingredients: ["1 pineapple"] })
  ).toBeUndefined()
})
