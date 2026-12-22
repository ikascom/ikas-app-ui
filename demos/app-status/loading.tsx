"use client"

import { AppStatus } from "@/components/ikas/app-status"

export default function AppStatusLoading() {
  return <AppStatus className="w-full max-w-xl" loading parts={[]} summary="" />
}
