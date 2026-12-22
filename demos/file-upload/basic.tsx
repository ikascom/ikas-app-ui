"use client"

import * as React from "react"

import { FileUpload } from "@/components/ikas/file-upload"

export default function FileUploadBasic() {
  const [file, setFile] = React.useState<File | null>(null)

  return <FileUpload label="Tedarikçi dosyasını yükleyin" extensions={[".csv", ".xlsx", ".xml"]} maxSize={10} value={file} onValueChange={setFile} className="max-w-md" />
}
