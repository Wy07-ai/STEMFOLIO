/** LaTeX selalu ditulis dengan tag ini supaya backslash tidak rusak (MDD 4.6). */
export function tex(
  strings: TemplateStringsArray,
  ...values: unknown[]
): string {
  return String.raw(strings, ...values);
}
