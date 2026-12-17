import { expect, it } from "vitest"
import { inlineIngredients, splitIngredient } from "./ingredients"

it.each([
  ["1 1/2 cups flour", "1 1/2 cups", "flour"],
  ["1½ cups flour", "1½ cups", "flour"],
  ["1 ½ cups flour", "1 ½ cups", "flour"],
  ["250g butter", "250g", "butter"],
  ["1 egg, beaten", "1", "egg, beaten"],
  ["Salt to taste", undefined, "Salt to taste"],
])("splits %s without dropping text", (line, amount, name) => {
  expect(splitIngredient(line)).toEqual({ amount, name })
})

it("distinguishes preparing the pan from adding an ingredient", () => {
  expect(
    inlineIngredients(
      ["⅓ cup melted butter"],
      ["Butter a pan.", "Stir in the melted butter."]
    )[1]
  ).toContainEqual({ amount: "⅓ cup", text: "melted butter" })
})

it("adds the measures to each matched ingredient, preserving punctuation", () => {
  expect(
    inlineIngredients(
      [
        "⅓ cup melted butter",
        "¾ cup brown sugar",
        "1 egg, beaten",
        "1 tsp vanilla extract",
      ],
      ["Stir in the melted butter, then the brown sugar, egg and vanilla."]
    )
  ).toEqual([
    [
      { text: "Stir in " },
      { amount: "⅓ cup", text: "melted butter" },
      { text: ", then " },
      { amount: "¾ cup", text: "brown sugar" },
      { text: ", " },
      { amount: "1", text: "egg" },
      { text: " and " },
      { amount: "1 tsp", text: "vanilla" },
      { text: "." },
    ],
  ])
})

it.each([
  { ingredients: ["3 cups flour"], steps: ["Add half the flour."] },
  {
    ingredients: ["2 cups all-purpose flour"],
    steps: ["Add all-purpose flour.", "Mix in the flour."],
  },
  { ingredients: ["1 egg"], steps: ["Mix in the egg mixture."] },
  { ingredients: ["3 cups flour"], steps: ["Add 2 cups flour."] },
  {
    ingredients: ["3 cups flour"],
    steps: ["Add flour.", "Fold in the flour."],
  },
  { ingredients: ["3 cups flour, divided"], steps: ["Add flour."] },
  { ingredients: ["1 cup sugar", "2 tbsp sugar"], steps: ["Add the sugar."] },
  { ingredients: ["1 tsp salt"], steps: ["Mix salted butter with water."] },
  { ingredients: ["2 tbsp butter"], steps: ["Spread peanut butter on toast."] },
])("leaves uncertain quantities alone in $steps", ({ ingredients, steps }) => {
  expect(inlineIngredients(ingredients, steps)).toEqual(
    steps.map((text) => [{ text }])
  )
})
