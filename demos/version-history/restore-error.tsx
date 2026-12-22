"use client"

import * as React from "react"

import { VersionHistory, type HistoryVersion, type VersionChange } from "@/components/ikas/version-history"

type Message = { subject: string; body: string }

const saved: HistoryVersion<Message>[] = [
  { id: "m3", time: "Bugün 10.12", by: "Derya K.", value: { subject: "Sepetinizde ürün kaldı", body: "Seçtiğiniz ürünler sizi bekliyor. Siparişi bugün tamamlarsanız yarın yola çıkar." } },
  { id: "m2", name: "Yaz metni", time: "3 Kasım 09.40", by: "Kaan A.", published: true, value: { subject: "Bir şey mi unuttunuz?", body: "Sepetinizdeki ürünler duruyor. Beden ya da renk değiştirmek isterseniz sepetinizi açın." } },
  { id: "m1", time: "12 Ekim 16.05", by: "Kaan A.", value: { subject: "Sepetinizde ürün kaldı", body: "Sepetinizi tamamlayın." } },
]

const diff = (current: Message, older: Message): VersionChange[] =>
  [
    { id: "subject", label: "Konu", before: current.subject, after: older.subject },
    { id: "body", label: "Metin", before: current.body, after: older.body },
  ].filter((change) => change.before !== change.after)

/** An e-mail text. The first attempt to go back fails, the error is shown in place and the second one works. */
export default function VersionHistoryRestoreError() {
  const [versions, setVersions] = React.useState(saved)
  const tries = React.useRef(0)

  return (
    <VersionHistory
      className="max-w-6xl"
      versions={versions}
      diff={diff}
      renderPreview={(message) => (
        <span className="flex size-full items-center justify-center [container-type:size]">
          <span className="flex aspect-4/5 w-[min(100cqw,80cqh)] flex-col gap-[0.8em] overflow-hidden rounded-[0.4em] bg-card p-[1.4em] text-[calc(min(100cqw,80cqh)/22)] leading-[1.5] shadow-card">
            <span className="text-[1.2em] font-semibold">{message.subject}</span>
            <span>{message.body}</span>
          </span>
        </span>
      )}
      onRestore={async (version) => {
        await new Promise((resolve) => setTimeout(resolve, 700))
        if (++tries.current === 1) throw new Error("Metin şu an başka biri tarafından düzenleniyor. Birazdan tekrar deneyin.")
        setVersions((all) => [{ id: `m${all.length + 1}`, time: "Şimdi", by: "Siz", value: version.value }, ...all])
      }}
    />
  )
}
