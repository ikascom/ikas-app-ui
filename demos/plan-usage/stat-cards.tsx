"use client"

import { formatCount } from "@/lib/store-format"
import { AnimatedNumber } from "@/components/ikas/animated-number"
import { BarList } from "@/components/ikas/bar-list"
import { Meter, RadialMeter } from "@/components/ikas/meter"
import { ProgressBar } from "@/components/ikas/progress-bar"
import { Sparkline } from "@/components/ikas/sparkline"
import { StatCard } from "@/components/ikas/stat-card"

const daily = [22, 25, 21, 28, 31, 27, 34, 36, 33, 41, 38, 44, 43, 47]

/** Six ways to show the same plan. Pick two or three for a page: one number, one limit, one trend. */
export default function PlanUsageStatCards() {
  return (
    <div className="grid w-full max-w-4xl gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {/* A trend: how the pace changes. */}
      <StatCard
        label="Bugün giden e-posta"
        value={<AnimatedNumber value={47} />}
        change={14.6}
        changeLabel="geçen haftaya göre"
        footer={<Sparkline data={daily} highlightColor="var(--chart-1)" aria-label="Günlük gönderim son 14 günde artıyor" />}
      />

      {/* A limit: how much of it is gone. */}
      <StatCard
        label="E-posta hakkı"
        value="96 kaldı"
        footer={<Meter size="sm" className="mt-auto pt-1" value={904} max={1000} status="warning" label="Kullanılan" note="Bu hızla 26 Aralık'ta dolar." />}
      />

      {/* A share: a ring next to its number. */}
      <div className="flex items-center gap-4 rounded-xl bg-card p-5 shadow-card">
        <RadialMeter value={2} max={4} size={76} strokeWidth={7} valueFormat={(value, max) => `${value}/${max}`} className="shrink-0" />
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-[13px] font-medium text-muted-foreground">Otomatik akış</p>
          <p className="text-sm">2 akış çalışıyor, planınızda 2 tane daha açabilirsiniz.</p>
        </div>
      </div>

      {/* Time: where the period stands. */}
      <StatCard
        label="Dönem"
        value="9 gün kaldı"
        footer={<ProgressBar className="mt-auto pt-1" variant="segments" segmentType="pill" value={3} max={4} label="Aralık, 4. hafta" valueFormat={() => "1 Ocak'ta sıfırlanır"} status="neutral" />}
      />

      {/* A split: what used it up. */}
      <StatCard
        label="Hakkı ne kullandı"
        value={formatCount(904)}
        footer={
          <BarList
            className="pt-1"
            aria-label="E-posta türüne göre kullanım"
            data={[
              { name: "Kampanya", value: 612 },
              { name: "Sepet hatırlatma", value: 214 },
              { name: "Hoş geldin", value: 78 },
            ]}
          />
        }
      />

      {/* A comparison: two numbers, one bar each. */}
      <StatCard
        label="Ay sonu tahmini"
        value={`${formatCount(1210)} e-posta`}
        footer={
          <div className="mt-auto flex flex-col gap-2.5 pt-1 text-[13px]">
            <Compare label="Tahmin" value={1210} max={1210} strong />
            <Compare label="Planınız" value={1000} max={1210} />
            <p className="text-muted-foreground">210 e-posta gönderilemeden kalır.</p>
          </div>
        }
      />
    </div>
  )
}

function Compare({ label, value, max, strong }: { label: string; value: number; max: number; strong?: boolean }) {
  return (
    <div className="grid grid-cols-[4.5rem_1fr_auto] items-center gap-3">
      <span className="text-muted-foreground">{label}</span>
      <span aria-hidden className={strong ? "h-2 rounded-full bg-warning" : "h-2 rounded-full bg-foreground/25"} style={{ width: `${(value / max) * 100}%` }} />
      <span className="tabular-nums">{formatCount(value)}</span>
    </div>
  )
}
