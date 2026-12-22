import type { Plan, PlanUsageProps } from "@/components/ikas/plan-usage"

export const plans: Plan[] = [
  { id: "start", name: "Başlangıç", price: 249, yearlyPrice: 207.5, limit: 1000, features: ["2 otomatik akış", "E-posta desteği"] },
  { id: "growth", name: "Büyüme", price: 649, yearlyPrice: 540, limit: 10000, features: ["Sınırsız akış", "SMS gönderimi", "A/B deneyi"] },
  { id: "pro", name: "Profesyonel", price: 1890, yearlyPrice: 1575, limit: 50000, features: ["Sınırsız akış", "SMS gönderimi", "A/B deneyi", "Size ayrılan uzman"] },
]

/** Stands in for your server, which knows what is already paid for this month (₺80 of it is left). */
export const getDueToday: PlanUsageProps["getDueToday"] = (plan, cycle) => (cycle === "yearly" ? (plan.yearlyPrice ?? plan.price) * 12 - 80 : Math.round((plan.price * 10) / 31) - 80)

export const atLimit = "Kampanya e-postaları durur. Sipariş ve kargo e-postaları gitmeye devam eder."
