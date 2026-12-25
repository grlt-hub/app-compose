import { getCollection } from "astro:content"

export type SidebarEntry = { label?: string; slug?: string; items?: SidebarEntry[] }

export const sidebarSlugs = (entries: SidebarEntry[]): string[] =>
  entries.flatMap((entry) => (entry.items ? sidebarSlugs(entry.items) : entry.slug ? [entry.slug] : []))

const EXCLUDE = new Set(["/", "sandbox", "404"])

export async function getTextPages() {
  return getCollection("docs", ({ id, data }) => !data.draft && !EXCLUDE.has(id))
}
