import type { BoardStage } from "@/components/ikas/board-layout"

export type Job = {
  id: string
  customer: string
  product: "kapusonlu" | "bere" | "canta" | "kartlik" | "kilif"
  /** What to make. */
  detail: string
  /** Id of the stage it is in. */
  stage: string
  person: string
  due: { label: string; when: "late" | "soon" | "later" }
}

export const people: Record<string, string> = { DK: "Derya K.", KA: "Kaan A.", ST: "Selin T." }

export const stages: BoardStage[] = [
  { id: "new", label: "Yeni" },
  { id: "design", label: "Tasarım" },
  { id: "making", label: "Üretim", limit: 6 },
  { id: "check", label: "Kontrol" },
  { id: "ready", label: "Kargoya hazır" },
]

const job = (id: string, customer: string, product: Job["product"], detail: string, stage: string, person: string, label: string, when: Job["due"]["when"]): Job => ({ id, customer, product, detail, stage, person, due: { label, when } })

export const quietDay: Job[] = [
  job("1052", "Elif Y.", "kilif", "Üzerine: Ada 5 yaşında", "new", "DK", "27 Ara", "later"),
  job("1051", "Mert K.", "kapusonlu", "40 adet, ön ve arka baskı", "new", "KA", "29 Ara", "later"),
  job("1048", "Ceren P.", "kartlik", "Köşeye baskı: C.P.", "design", "DK", "Yarın", "soon"),
  job("1044", "Barış S.", "canta", "Logo dosyası bekleniyor", "design", "ST", "2 gün gecikti", "late"),
  job("1046", "Emre Y.", "bere", "Kıvrımına nakış: E.Y.", "making", "KA", "Bugün", "soon"),
  job("1041", "Zeynep D.", "kilif", "12 adet, tek renk", "check", "ST", "26 Ara", "later"),
]

export const busyWeek: Job[] = [
  ...quietDay,
  job("1059", "Can Ö.", "kilif", "Üzerine: İyi ki doğdun", "new", "ST", "30 Ara", "later"),
  job("1058", "Ayşe Ç.", "bere", "Kıvrımına nakış: A.Ç.", "new", "DK", "30 Ara", "later"),
  job("1057", "Deniz U.", "kartlik", "Köşeye baskı: 12.06", "new", "KA", "30 Ara", "later"),
  job("1055", "Selim B.", "kapusonlu", "15 adet, sırta numara", "new", "KA", "28 Ara", "later"),
  job("1053", "Naz E.", "canta", "Askıya isim: Naz", "new", "ST", "28 Ara", "later"),
  job("1049", "Oya T.", "kilif", "6 adet, ön yüze logo", "design", "DK", "Yarın", "soon"),
  job("1047", "Kerem A.", "bere", "Kıvrımına nakış: K.A.", "design", "ST", "26 Ara", "later"),
  job("1045", "Pelin G.", "kapusonlu", "8 adet, göğse logo", "making", "KA", "Yarın", "soon"),
  job("1043", "Umut R.", "kilif", "24 adet, iki renk", "making", "KA", "1 gün gecikti", "late"),
  job("1042", "İrem V.", "kartlik", "Köşeye baskı: İ&V", "making", "DK", "Bugün", "soon"),
  job("1040", "Tolga M.", "canta", "10 adet, ön cebe logo", "making", "ST", "26 Ara", "later"),
  job("1039", "Melis H.", "bere", "Kıvrımına nakış: M.H.", "making", "DK", "27 Ara", "later"),
  job("1038", "Arda F.", "kapusonlu", "30 adet, ön baskı", "making", "KA", "3 gün gecikti", "late"),
  job("1037", "Sude N.", "kilif", "Üzerine: Canım annem", "check", "ST", "Bugün", "soon"),
  job("1036", "Bora L.", "kartlik", "Köşeye baskı: B.L.", "check", "DK", "Yarın", "soon"),
  job("1035", "Ece J.", "bere", "3 adet, isim nakışı", "ready", "ST", "Bugün", "soon"),
  job("1034", "Onat Ç.", "canta", "Askıya isim: Onat", "ready", "KA", "Bugün", "soon"),
  job("1033", "Lale İ.", "kilif", "2 adet, tek renk", "ready", "DK", "26 Ara", "later"),
]
