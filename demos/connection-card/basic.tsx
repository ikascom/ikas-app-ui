"use client"

import * as React from "react"
import { ReceiptTextIcon, SendIcon } from "lucide-react"

import { ConnectionCard, type Connection } from "@/components/ikas/connection-card"

/** Stands in for your server, which asks the service: keys shorter than 12 characters are refused. */
async function check(key: string) {
  await new Promise((resolve) => setTimeout(resolve, 900))
  if (key.length < 12) throw new Error("Anahtar kabul edilmedi. Panelden yeniden kopyalayıp yapıştırın; hiçbir şey kaydedilmedi.")
}

export default function ConnectionCardBasic() {
  const [sms, setSms] = React.useState<Connection | null>({
    account: "Örnek Mağaza Ltd.",
    checkedAt: "2 saat önce sınandı",
    // Only the last 4 characters of a key ever reach the browser.
    values: { sender: "ORNEKMGZ", key: "4821" },
  })
  const [invoice, setInvoice] = React.useState<Connection | null>(null)

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <ConnectionCard
        name="SMS hizmeti"
        description="Sipariş mesajları için"
        icon={<SendIcon />}
        fields={[
          { id: "sender", label: "Gönderici adı" },
          { id: "key", label: "API anahtarı", secret: true },
        ]}
        connection={sms}
        onConnect={async (values) => {
          await check(values.key)
          setSms({ account: "Örnek Mağaza Ltd.", checkedAt: "az önce sınandı", values: { ...values, key: values.key.slice(-4) } })
        }}
        onTest={async () => {
          await new Promise((resolve) => setTimeout(resolve, 900))
          setSms((current) => current && { ...current, checkedAt: "az önce sınandı" })
        }}
        onDisconnect={() => setSms(null)}
      />
      <ConnectionCard
        name="Fatura hizmeti"
        description="Siparişlerinize otomatik fatura kesmek için"
        icon={<ReceiptTextIcon />}
        fields={[
          { id: "user", label: "Kullanıcı kodu" },
          { id: "key", label: "API anahtarı", secret: true, hint: "Fatura panelinizde Ayarlar, Entegrasyonlar altında." },
        ]}
        connection={invoice}
        onConnect={async (values) => {
          await check(values.key)
          setInvoice({ account: "Örnek Mağaza Ltd.", checkedAt: "az önce sınandı", values: { ...values, key: values.key.slice(-4) } })
        }}
        onTest={async () => {
          await new Promise((resolve) => setTimeout(resolve, 900))
          setInvoice((current) => current && { ...current, checkedAt: "az önce sınandı" })
        }}
        onDisconnect={() => setInvoice(null)}
      />
    </div>
  )
}
