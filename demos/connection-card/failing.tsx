"use client"

import * as React from "react"
import { TruckIcon } from "lucide-react"

import { ConnectionCard, type Connection } from "@/components/ikas/connection-card"

const saved: Connection = {
  account: "Örnek Mağaza Ltd.",
  checkedAt: "en son dün 18:30'da çalıştı",
  values: { customer: "104 882", key: "7730" },
  error: "Kargo hizmeti dünden beri yanıt vermiyor. Yeni gönderiler bekletiliyor, mevcut gönderiler etkilenmedi.",
}

export default function ConnectionCardFailing() {
  const [connection, setConnection] = React.useState<Connection | null>(saved)
  const tries = React.useRef(0)

  return (
    <ConnectionCard
      className="w-full max-w-md"
      name="Kargo hizmeti"
      description="Gönderi ve takip numarası için"
      icon={<TruckIcon />}
      fields={[
        { id: "customer", label: "Müşteri numarası" },
        { id: "key", label: "API anahtarı", secret: true },
      ]}
      connection={connection}
      onConnect={async (values) => {
        await new Promise((resolve) => setTimeout(resolve, 900))
        setConnection({ account: "Örnek Mağaza Ltd.", checkedAt: "az önce sınandı", values: { ...values, key: values.key.slice(-4) } })
      }}
      // The first test still fails, the second one works.
      onTest={async () => {
        await new Promise((resolve) => setTimeout(resolve, 900))
        tries.current += 1
        if (tries.current === 1) throw new Error("Hizmet 10 saniye içinde yanıt vermedi. Birkaç dakika sonra yeniden sınayın.")
        setConnection((current) => current && { ...current, checkedAt: "az önce sınandı", error: undefined })
      }}
      onDisconnect={() => setConnection(null)}
    />
  )
}
