"use client";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { paraBicim } from "@/lib/format";

export interface GrafikNokta {
  ay: string; // kısa ay adı
  tahakkuk: number; // kuruş
  tahsil: number; // kuruş
}

export function TahsilatGrafik({ veri }: { veri: GrafikNokta[] }) {
  return (
    <div role="img" aria-label="Son 6 ay borçlandırılan (doğan) ve tahsil edilen (nakit esaslı) tutar grafiği" className="h-64 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={veri} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barGap={4}>
          <CartesianGrid vertical={false} stroke="var(--color-border)" />
          <XAxis dataKey="ay" tickLine={false} axisLine={false} tick={{ fill: "var(--color-muted-foreground)", fontSize: 12 }} />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={56}
            tick={{ fill: "var(--color-muted-foreground)", fontSize: 12 }}
            tickFormatter={(v: number) => `${Math.round(v / 100000)} bin`}
          />
          <Tooltip
            cursor={{ fill: "var(--color-muted)" }}
            formatter={(v) => paraBicim(Number(v))}
            contentStyle={{ borderRadius: 10, border: "1px solid var(--color-border)", background: "var(--color-card)", color: "var(--color-foreground)", fontSize: 13 }}
          />
          <Bar dataKey="tahakkuk" name="Borçlandırılan (doğan)" fill="var(--color-grafik-ikincil)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
          <Bar dataKey="tahsil" name="Tahsil edilen (nakit)" fill="var(--color-primary)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
