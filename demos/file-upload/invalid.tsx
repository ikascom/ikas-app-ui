"use client"

import * as React from "react"

import { FileUpload, type UploadedFile } from "@/components/ikas/file-upload"

export default function FileUploadInvalid() {
  const [file, setFile] = React.useState<UploadedFile | null>({ name: "tedarikci-aralik.csv", size: 42_000 })
  const [error, setError] = React.useState<string | undefined>("Dosyada “Stok kodu” sütunu yok. Sütunu ekleyip dosyayı yeniden seçin.")

  /** The app reads the file itself and says what is wrong with its content. */
  async function read(next: File | null) {
    setFile(next)
    setError(undefined)
    if (!next) return
    const [header = ""] = (await next.text()).split("\n")
    if (!header.includes("Stok kodu")) setError("Dosyada “Stok kodu” sütunu yok. Sütunu ekleyip dosyayı yeniden seçin.")
  }

  return <FileUpload label="Tedarikçi dosyasını yükleyin" extensions={[".csv"]} maxSize={5} value={file} onValueChange={read} error={error} className="max-w-md" />
}
