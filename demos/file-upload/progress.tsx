"use client"

import * as React from "react"
import { toast } from "sonner"

import { FileUpload, type FileUploadTools, type UploadedFile } from "@/components/ikas/file-upload"

/** Stands in for your own request. Stops as soon as the merchant cancels. */
async function sendFile(file: File, { signal, onProgress }: FileUploadTools) {
  for (let percent = 0; percent <= 100; percent += 4) {
    await new Promise((resolve) => setTimeout(resolve, 120))
    signal.throwIfAborted()
    onProgress(percent)
  }
  await new Promise((resolve) => setTimeout(resolve, 600))
}

export default function FileUploadProgress() {
  // The file saved earlier. A cancelled upload leaves it in place.
  const [file, setFile] = React.useState<UploadedFile | null>({ name: "fiyat-listesi-kasim.csv", size: 184_000 })

  return (
    <FileUpload
      label="Fiyat listenizi yükleyin"
      extensions={[".csv", ".xlsx"]}
      maxSize={10}
      value={file}
      onUpload={sendFile}
      onValueChange={(next) => {
        setFile(next)
        toast.success(next ? "Fiyat listesi yüklendi" : "Fiyat listesi kaldırıldı")
      }}
      className="max-w-md"
    />
  )
}
