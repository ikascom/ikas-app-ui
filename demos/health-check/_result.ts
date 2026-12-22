import type { HealthResult } from "@/components/ikas/health-check"

export const result: HealthResult = {
  scanned: "650 ürün, bugün 09:00",
  issues: [
    {
      id: "alt",
      title: "Görsel açıklaması eksik",
      effect: "Aramada görselleriniz çıkmaz, ekran okuyucular ürünü tanıtamaz.",
      severity: "warning",
      points: 14,
      affected: ["Seramik kupa", "Yuvarlak güneş gözlüğü"],
      total: 41,
      fixable: true,
    },
    {
      id: "price",
      title: "Eski fiyat yeni fiyattan düşük",
      effect: "Vitrinde indirim yerine zam görünür.",
      severity: "danger",
      points: 18,
      affected: ["Deri kayışlı saat", "Günlük sırt çantası"],
      fixable: true,
    },
    {
      id: "barcode",
      title: "Barkod eksik",
      effect: "Pazaryerleri bu ürünleri kabul etmez.",
      severity: "warning",
      points: 8,
      affected: ["Basic oversize tişört", "Keten gömlek", "Seramik kupa"],
      total: 17,
      help: "Barkodu yalnız siz bilirsiniz, ürün sayfasından girin.",
    },
  ],
  passed: ["başlık uzunluğu", "stok kodu", "kategori"],
}
