"use client"

import * as React from "react"
import { BackpackIcon, CircleCheckIcon, CoffeeIcon, ShirtIcon, WatchIcon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { ChangeReview, type Change } from "@/components/ikas/change-review"
import { EmptyState } from "@/components/ikas/empty-state"
import { FileUpload } from "@/components/ikas/file-upload"
import { ImportMapper, guessMapping, missingFields, type ImportColumn, type ImportField } from "@/components/ikas/import-mapper"
import { PageHeader } from "@/components/ikas/page"
import { WizardLayout } from "@/components/ikas/wizard-layout"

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
]

const changes: Change[] = [
  { id: "1", kind: "money", title: "Basic oversize tişört", media: <ShirtIcon />, field: "Satış fiyatı", before: 449, after: 494 },
  { id: "2", kind: "money", title: "Günlük sırt çantası", media: <BackpackIcon />, field: "Satış fiyatı", before: 1299, after: 1429 },
  { id: "3", kind: "money", title: "Deri kayışlı saat", media: <WatchIcon />, field: "Satış fiyatı", before: 2450, after: 269.5, warning: "Fiyat %89 düşüyor. Ondalık ayırıcıyı kontrol edin." },
  { id: "4", kind: "money", title: "Seramik kupa", media: <CoffeeIcon />, field: "Satış fiyatı", before: 219, after: 241 },
]

/** These stand in for your server: it reads the file, compares the prices and writes them. */
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
const readFile = () => wait(700)
const comparePrices = () => wait(700)
async function writePrices(batch: Change[], onProgress: (done: number) => void) {
  for (let done = 1; done <= batch.length; done++) {
    await wait(450)
    onProgress(done)
  }
}

/** A supplier's price list in three steps. Nothing changes in the store before the last one. */
export default function WizardLayoutPriceImport() {
  const [step, setStep] = React.useState(0)
  const [file, setFile] = React.useState<File | null>(null)
  const [mapping, setMapping] = React.useState(() => guessMapping(columns, fields))
  const [updated, setUpdated] = React.useState(0)

  function restart() {
    setStep(0)
    setFile(null)
    setMapping(guessMapping(columns, fields))
  }

  /** What differs from step to step. The layout itself stays one element, so it can tell that the step changed. */
  const content = [
    {
      title: "Dosyanızı seçin",
      description: "Mağazanızda hiçbir şey son adıma kadar değişmez.",
      nextLabel: "Sütunları eşle",
      nextDisabled: !file,
      onNext: async () => {
        await readFile()
        setStep(1)
      },
      body: (
        <div className="flex flex-col items-start gap-3">
          <FileUpload label="Fiyat listenizi yükleyin" extensions={[".csv", ".xlsx"]} maxSize={10} value={file} onValueChange={setFile} />
          {!file && (
            <Button type="button" variant="link" className="py-1" onClick={() => setFile(new File(["Ürün Adı;stok_kodu;PSF\n".repeat(900)], "ornek-fiyat-listesi.csv"))}>
              Örnek dosyayla dene
            </Button>
          )}
        </div>
      ),
    },
    {
      title: "Sütunları eşleyin",
      description: "Tanıdığımız sütunları eşledik, kalanları siz seçin.",
      nextLabel: "Değişiklikleri gör",
      nextDisabled: missingFields(fields, mapping).length > 0,
      onNext: async () => {
        await comparePrices()
        setStep(2)
      },
      body: <ImportMapper columns={columns} fields={fields} value={mapping} onValueChange={setMapping} />,
    },
    {
      title: "Değişiklikleri kontrol edin",
      description: "Şüpheli görünen fiyatları seçimin dışında bıraktık.",
      body: (
        <ChangeReview
          changes={changes}
          onApply={async (picked, onProgress) => {
            await writePrices(picked, onProgress)
            setUpdated(picked.length)
            setStep(3)
          }}
        />
      ),
    },
    {
      title: "Aktarım tamamlandı",
      body: (
        <EmptyState
          media={<CircleCheckIcon className="text-success" />}
          title={`${updated} ürünün fiyatı güncellendi`}
          description="Eski fiyatlar 30 gün saklanır, bu sürede geri dönebilirsiniz."
          actions={
            <>
              <Button type="button" onClick={() => toast("Ürünler açılıyor")}>
                Ürünleri gör
              </Button>
              <Button type="button" variant="outline" onClick={restart}>
                Yeni dosya aktar
              </Button>
            </>
          }
        />
      ),
    },
  ][step]

  const { body, ...texts } = content
  const finished = step === 3

  return (
    <div className="flex w-full max-w-2xl flex-col gap-6">
      <PageHeader title="Fiyat listesi aktar" back={{ label: "Aktarımlara dön", onClick: () => toast("Aktarımlara dönülüyor") }} />
      <WizardLayout
        steps={[
          { id: "file", label: "Dosya", note: step > 0 && file ? file.name : "CSV ya da Excel" },
          { id: "map", label: "Eşleme", note: step > 1 ? `${Object.keys(mapping).length} sütun eşlendi` : "Sütunları tanıtın" },
          { id: "review", label: "Kontrol", note: finished ? "Fiyatlar güncellendi" : "Farkları görün" },
        ]}
        current={step}
        onStepSelect={finished ? undefined : setStep}
        onBack={step > 0 && !finished ? () => setStep(step - 1) : undefined}
        {...texts}
      >
        {body}
      </WizardLayout>
    </div>
  )
}
