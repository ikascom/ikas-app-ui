import type { ReportNavGroup } from "@/components/ikas/report-layout"

export const groups: ReportNavGroup[] = [
  {
    label: "Satış",
    items: [
      { id: "summary", label: "Satış özeti" },
      { id: "product", label: "Ürüne göre" },
      { id: "city", label: "Şehre göre" },
    ],
  },
  {
    label: "Müşteri",
    items: [
      { id: "returning", label: "Yeni ve tekrar gelen" },
      { id: "coupon", label: "Kupon kullanımı" },
    ],
  },
]

/** `seed` only shapes the made-up numbers below. */
export const reports: Record<string, { title: string; description: string; column: string; rows: string[]; seed: number }> = {
  summary: { title: "Satış özeti", description: "İndirim ve iade düşülmüş net satış.", column: "Kanal", rows: ["Web sitesi", "Mobil", "Örnek Pazaryeri", "Mağaza"], seed: 3 },
  product: { title: "Ürüne göre satış", description: "Net satışı en yüksek ürünler.", column: "Ürün", rows: ["Keten gömlek", "Hafif koşu ayakkabısı", "Basic oversize tişört", "Günlük sırt çantası"], seed: 7 },
  city: { title: "Şehre göre satış", description: "Teslimat adresine göre.", column: "Şehir", rows: ["İstanbul", "Ankara", "İzmir", "Bursa"], seed: 11 },
  returning: { title: "Yeni ve tekrar gelen", description: "İlk siparişini verenler ve geri dönenler.", column: "Grup", rows: ["Tekrar gelen", "Yeni müşteri"], seed: 5 },
  coupon: { title: "Kupon kullanımı", description: "Kuponlu siparişlerin net satışı.", column: "Kupon", rows: ["HOSGELDIN10", "SEPET50", "KARGO"], seed: 9 },
}

export type Grain = "day" | "week" | "month"

const grains: Record<Grain, { points: number; days: number; label: (index: number) => string }> = {
  day: { points: 14, days: 1, label: (index) => `${index + 8} Ara` },
  week: { points: 8, days: 7, label: (index) => `${index + 44}. hafta` },
  month: { points: 6, days: 30, label: (index) => ["Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"][index] },
}

export type ReportData = {
  net: number
  orders: number
  points: { date: string; net: number }[]
  rows: { id: string; orders: number; net: number; share: number }[]
}

/** Stands in for your server. The same report and grain always give the same numbers. */
export function readReport(id: string, grain: Grain): ReportData {
  const { seed, rows } = reports[id]
  const { points, days, label } = grains[grain]
  const series = Array.from({ length: points }, (_, index) => ({ date: label(index), net: Math.round((5200 + index * 130 + Math.sin(index * 1.1 + seed) * 1400 + seed * 90) * days) }))
  const net = series.reduce((sum, point) => sum + point.net, 0)
  const orders = Math.round(net / (480 + seed * 12))
  const weights = rows.map((_, index) => 1 / (index + 1.4))
  const weightSum = weights.reduce((sum, weight) => sum + weight, 0)
  return { net, orders, points: series, rows: rows.map((name, index) => ({ id: name, orders: Math.round((orders * weights[index]) / weightSum), net: Math.round((net * weights[index]) / weightSum), share: weights[index] / weightSum })) }
}
