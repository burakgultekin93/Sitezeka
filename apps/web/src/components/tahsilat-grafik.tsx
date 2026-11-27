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
    <div role="img" aria-label="Son 6 ay borçlandırılan ve tahsil edilen tutar grafiği" className="h-64 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={veri} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barGap={4}>
          <CartesianGrid vertical={false} stroke="#e4e4e7" />
          <XAxis dataKey="ay" tickLine={false} axisLine={false} tick={{ fill: "#52525b", fontSize: 12 }} />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={56}
            tick={{ fill: "#52525b", fontSize: 12 }}
            tickFormatter={(v: number) => `${Math.round(v / 100000)} bin`}
          />
          <Tooltip
            cursor={{ fill: "#f4f4f5" }}
            formatter={(v) => paraBicim(Number(v))}
            contentStyle={{ borderRadius: 10, border: "1px solid #e4e4e7", fontSize: 13 }}
          />
          <Bar dataKey="tahakkuk" name="Borçlandırılan" fill="#d4d4d8" radius={[4, 4, 0, 0]} isAnimationActive={false} />
          <Bar dataKey="tahsil" name="Tahsil edilen" fill="#0f4c5c" radius={[4, 4, 0, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
