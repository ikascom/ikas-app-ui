"use client"

import * as React from "react"
import { toast } from "sonner"

import { foldText } from "@/lib/store-format"
import { Button } from "@/components/ui/button"
import { ResourcePickerDialog, type ResourceItem, type ResourceQuery, type ResourceSelection } from "@/components/ikas/resource-picker"
import { categories, products } from "@/demos/_products"

const PAGE = 20
const catalog: ResourceItem[] = Array.from({ length: 9 }, (_, series) =>
  products.map(({ id, title, group, image, price }) => ({ id: `${id}-${series}`, title: `${title} ${series + 1}`, group, image, price }))
).flat()

/** Stands in for your API route. */
async function fetchProducts(query: ResourceQuery, offset: number) {
  await new Promise((resolve) => setTimeout(resolve, 600))
  const group = categories.find((category) => category.id === query.groupId)?.title
  const found = catalog.filter((item) => foldText(item.title).includes(foldText(query.text)) && (!group || item.group === group))
  return { items: found.slice(offset, offset + PAGE), total: found.length }
}

/** A large catalog: the server searches, the picker shows one page at a time and remembers the picks. */
export default function ResourcePickerServerSearch() {
  const [open, setOpen] = React.useState(false)
  const [value, setValue] = React.useState<ResourceSelection>({ "kilif-8": [] })
  const [page, setPage] = React.useState<{ items: ResourceItem[]; total: number }>({ items: [], total: 0 })
  const [status, setStatus] = React.useState<"loading" | "error" | "ready">("loading")
  const query = React.useRef<ResourceQuery>({ text: "", groupId: null })

  async function search(next: ResourceQuery) {
    query.current = next
    setStatus("loading")
    try {
      const result = await fetchProducts(next, 0)
      if (query.current !== next) return
      setPage(result)
      setStatus("ready")
    } catch {
      if (query.current === next) setStatus("error")
    }
  }

  async function loadMore() {
    const current = query.current
    const result = await fetchProducts(current, page.items.length)
    if (query.current === current) setPage({ items: [...page.items, ...result.items], total: result.total })
  }

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        Ürünleri düzenle ({Object.keys(value).length})
      </Button>
      <ResourcePickerDialog
        open={open}
        onOpenChange={setOpen}
        value={value}
        onValueChange={(next) => {
          setValue(next)
          toast.success(`${Object.keys(next).length} ürün kaydedildi`)
        }}
        items={page.items}
        // The saved picks, loaded with the page: they may not be in the first results.
        selectedItems={catalog.filter((item) => item.id === "kilif-8")}
        groups={categories}
        onSearch={search}
        loading={status === "loading"}
        error={status === "error"}
        onRetry={() => search(query.current)}
        onLoadMore={page.items.length < page.total ? loadMore : undefined}
      />
    </>
  )
}
