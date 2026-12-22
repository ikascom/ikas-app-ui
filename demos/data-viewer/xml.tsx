"use client"

import { DataViewer } from "@/components/ikas/data-viewer"
import { products } from "@/demos/_products"

const items = Array.from({ length: 24 }, (_, index) => {
  const product = products[index % products.length]
  const sku = `TDR-${1001 + index}`
  const images = index % 2 ? "" : `\n      <gorseller>\n        <gorsel>https://example.com/${sku}-1.jpg</gorsel>\n        <gorsel>https://example.com/${sku}-2.jpg</gorsel>\n      </gorseller>`
  return `    <urun kod="${sku}">\n      <ad>${product.title}</ad>\n      <kategori>${product.group}</kategori>\n      <fiyat>${product.price}</fiyat>\n      <stok>${(index * 7) % 60}</stok>${images}\n    </urun>`
})

const text = `<?xml version="1.0" encoding="UTF-8"?>
<katalog tarih="2026-12-22">
  <tedarikci>
    <ad>Örnek Tedarikçi</ad>
    <paraBirimi>TRY</paraBirimi>
  </tedarikci>
  <urunler>
${items.join("\n")}
  </urunler>
</katalog>
`

export default function DataViewerXml() {
  return <DataViewer file={{ kind: "xml", name: "tedarikci-urunler.xml", text }} className="max-w-5xl" />
}
