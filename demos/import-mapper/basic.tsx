"use client"

import * as React from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { ImportMapper, guessMapping, missingFields, type ImportColumn, type ImportField } from "@/components/ikas/import-mapper"

const columns: ImportColumn[] = [
  { name: "Ürün Adı", samples: ["Keten gömlek", "Seramik kupa"] },
  { name: "stok_kodu", samples: ["KG-001", "SK-014"] },
  { name: "PSF", samples: ["899,00", "219,00"] },
  { name: "Miktar", samples: ["24", "130"] },
  { name: "Raf", samples: ["A3", "C1"] },
]

const fields: ImportField[] = [
  { id: "title", label: "Ürün adı", required: true, aliases: ["ad", "title"] },
  { id: "sku", label: "SKU", required: true, aliases: ["stok kodu", "ürün kodu"] },
  { id: "price", label: "Satış fiyatı", required: true, aliases: ["fiyat", "price"] },
  { id: "stock", label: "Stok", aliases: ["adet", "miktar", "qty"] },
  { id: "barcode", label: "Barkod", aliases: ["ean", "gtin"] },
]

export default function ImportMapperBasic() {
  const [mapping, setMapping] = React.useState(() => guessMapping(columns, fields))
  const ready = missingFields(fields, mapping).length === 0

  return (
    <Card className="w-full max-w-xl">
      <CardContent className="flex flex-col gap-4">
        <ImportMapper columns={columns} fields={fields} value={mapping} onValueChange={setMapping} />
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => setMapping(guessMapping(columns, fields))}>
            Eşlemeyi sıfırla
          </Button>
          <Button type="button" disabled={!ready} onClick={() => toast.success("248 ürün için önizleme hazır")}>
            248 satırı önizle
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
