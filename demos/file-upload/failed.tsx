"use client"

import * as React from "react"

import { FileUpload, type FileUploadTools } from "@/components/ikas/file-upload"

export default function FileUploadFailed() {
  const [file, setFile] = React.useState<File | null>(null)
  const attempts = React.useRef(0)

  /** The first try fails, "Tekrar dene" succeeds. */
  async function sendFile(_: File, { onProgress }: FileUploadTools) {
    attempts.current += 1
    for (const percent of [10, 35, 60]) {
      await new Promise((resolve) => setTimeout(resolve, 400))
      onProgress(percent)
    }
    if (attempts.current === 1) throw new Error("Dosya yüklenemedi, bağlantı yarıda kesildi. Dosyanız duruyor, tekrar deneyebilirsiniz.")
    onProgress(100)
  }

  return <FileUpload label="Barkod listesini yükleyin" extensions={[".csv", ".xlsx"]} maxSize={10} value={file} onValueChange={setFile} onUpload={sendFile} className="max-w-md" />
}
