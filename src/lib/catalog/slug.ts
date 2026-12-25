/**
 * Plain, client-safe slug helper — kept out of actions.ts because a
 * "use server" file may only export async functions (Next.js Server Actions
 * requirement), and this needs to run synchronously in the browser as the
 * user types a product name.
 */
export function slugify(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}
