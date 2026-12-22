"use client"

import * as React from "react"

import { ResourceField, type ResourceTarget } from "@/components/ikas/resource-picker"
import { categories, products } from "@/demos/_products"

/** The whole answer to "which products?": store the value with the rule it belongs to. */
export default function ResourcePickerField() {
  const [target, setTarget] = React.useState<ResourceTarget>({
    scope: "products",
    categories: ["aksesuar"],
    products: { kapusonlu: ["kapusonlu-Bordo / S", "kapusonlu-Bordo / M"], canta: [], kartlik: ["kartlik-Taba", "kartlik-Yeşil"] },
  })

  return (
    <div className="w-full max-w-md rounded-xl bg-card p-5 shadow-card">
      <ResourceField items={products} categories={categories} total={650} value={target} onValueChange={setTarget} />
    </div>
  )
}
