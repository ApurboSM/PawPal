import { z } from "zod";

/**
 * A number the user types into an `<input type="number" />`.
 *
 * The DOM hands back a string even when the input is numeric, so the schema has
 * to accept both. `z.coerce.number()` would do the coercion, but in Zod 4 its
 * *input* type is `unknown`, which leaks into react-hook-form's generics and
 * makes `field.value` unusable. Spelling the union out keeps the input type
 * `string | number` and the output type `number`.
 */
export const numberFromInput = (rule: z.ZodNumber) =>
  z
    .union([z.string(), z.number()])
    .transform((value) => (typeof value === "number" ? value : Number(value)))
    .pipe(rule);
