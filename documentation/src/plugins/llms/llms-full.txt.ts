import type { APIRoute } from "astro"
import { sidebar } from "../../../sidebar.mjs"
import { entryToMarkdown } from "./entry-to-markdown"
import { getTextPages } from "./pages"

export const prerender = true

const slugsInOrder = sidebar.flatMap((section) => section.items?.map((item) => item.slug) ?? [section.slug])
const order = new Map(slugsInOrder.map((slug, index) => [slug, index]))

export const GET: APIRoute = async (context) => {
  const pages = await getTextPages()
  const slugs = new Set(pages.map(({ id }) => id))
  pages.sort((a, b) => (order.get(a.id) ?? order.size) - (order.get(b.id) ?? order.size))

  const sections = []
  for (const page of pages) {
    const markdown = await entryToMarkdown(page, context, slugs)
    sections.push(`---\nurl: /${page.id}.txt\n---\n\n${markdown}`)
  }

  return new Response(sections.join("\n---\n\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  })
}
