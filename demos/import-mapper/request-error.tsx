"use client"

import * as React from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Banner } from "@/components/ikas/banner"
import { ImportMapper, guessMapping, missingFields, type ImportColumn, type ImportField } from "@/components/ikas/import-mapper"

/** Two columns share a header and one has none: each is still its own column. */
const columns: ImportColumn[] = [
  { name: "SKU", samples: ["KG-001", "SK-014"] },
  { name: "Fiyat", samples: ["899,00", "219,00"] },
  { name: "Fiyat", samples: ["640,00", "150,00"] },
  { name: "", samples: ["", ""] },
]

const fields: ImportField[] = [
  { id: "sku", label: "SKU", required: true },
  { id: "price", label: "Satış fiyatı", required: true, aliases: ["fiyat"] },
  { id: "cost", label: "Alış fiyatı", aliases: ["maliyet"] },
]

/** The request fails once: the reason shows, the choices stay, the same button tries again. */
export default function ImportMapperRequestError() {
  const [mapping, setMapping] = React.useState(() => guessMapping(columns, fields))
  const [state, setState] = React.useState<"idle" | "sending" | "failed">("idle")
  const tries = React.useRef(0)

  async function start() {
    setState("sending")
    await new Promise((resolve) => setTimeout(resolve, 900))
    if (++tries.current === 1) return setState("failed")
    setState("idle")
    toast.success("İçe aktarma başladı")
  }

  return (
    <Card className="w-full max-w-xl">
      <CardContent className="flex flex-col gap-4">
        <ImportMapper columns={columns} fields={fields} value={mapping} onValueChange={setMapping} disabled={state === "sending"} />
        {state === "failed" && (
          <Banner status="danger" title="İçe aktarma başlamadı">
            Hiçbir ürün değişmedi. Bağlantınızı kontrol edip tekrar deneyin.
          </Banner>
        )}
        <Button type="button" className="self-end" loading={state === "sending"} disabled={missingFields(fields, mapping).length > 0} onClick={start}>
          {state === "failed" ? "Tekrar dene" : "Fiyatları içe aktar"}
        </Button>
      </CardContent>
    </Card>
  )
}
