"use client"

import { SendIcon } from "lucide-react"

import { ConnectionCard } from "@/components/ikas/connection-card"

const noop = async () => {}

export default function ConnectionCardLoading() {
  return (
    <ConnectionCard
      loading
      className="w-full max-w-md"
      name="SMS hizmeti"
      description="Sipariş mesajları için"
      icon={<SendIcon />}
      fields={[
        { id: "sender", label: "Gönderici adı" },
        { id: "key", label: "API anahtarı", secret: true },
      ]}
      onConnect={noop}
      onTest={noop}
      onDisconnect={noop}
    />
  )
}
