/** Homepage "This week’s picks" data, shared by the server page and the client carousel. */
export const FLASH_DEALS_SLUGS = [
  "the-seekers-journal",
  "raw-sundarbans-honey-500g",
  "velvet-prayer-mat-maroon",
  "wooden-tasbih-33-beads",
  "medjool-dates-1kg",
] as const;

// product_variants has no compare_at_price column, so the original prices
// from the Figma copy are kept here rather than modeled in the database.
export const COMPARE_AT: Record<string, number> = {
  "the-seekers-journal": 1000,
  "raw-sundarbans-honey-500g": 800,
  "velvet-prayer-mat-maroon": 2100,
  "wooden-tasbih-33-beads": 500,
  "medjool-dates-1kg": 2000,
};

