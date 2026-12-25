import { defineRouteMiddleware } from "@astrojs/starlight/route-data"

export const onRequest = defineRouteMiddleware(({ locals }) => {
  const route = locals.starlightRoute
  const items = route.toc?.items
  if (items?.length === 1 && items[0]?.slug === "_top" && items[0].children.length === 0) {
    route.toc = undefined
  }
})
