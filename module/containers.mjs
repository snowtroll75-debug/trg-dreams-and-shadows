/**
 * This book's containers (TRG Prime 3.721.132, R-0210; Graham, 30 December
 * 2026). What each holds, by name, as registerContainer takes it: see the top
 * of the core's module/containers.mjs. An older core has no such call, and
 * they are plain gear there.
 */
const PAPERS = /\b(scrolls?|maps?|letters?|papers?|parchment|vellum|warrants?|documents?|charts?|notes?|writs?|deeds?)\b/i;

export const CONTAINERS = Object.freeze({
  "Dead-Drop Capsule": { lbs: null, only: { label: "Tiny items", size: "tiny" } },
  "Waterproof Document Tube": { lbs: null, only: { label: "maps, letters and similar papers", name: PAPERS } },
  // "Tiny items with a combined weight of up to 2 lbs"
  "False-Bottom Satchel": { lbs: 2, only: { label: "Tiny items", size: "tiny" } },
  "Cartographer's Field Case": { lbs: null, only: { label: "Tiny items, such as maps and notes", size: "tiny" } }
});

export function registerContainers(api, moduleId) {
  for (const [name, spec] of Object.entries(CONTAINERS)) api.registerContainer?.(name, spec, moduleId);
}
