"use client";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { kisaAy, paraBicim } from "@/lib/format";
import type { IleriTarihliSonuc } from "@/lib/veri/ileri-tarihli";

/** Aylara göre vadesi gelecek tutar: koyu = kesin (borçlandırılmış), açık = tahmin. Yalnız çizim; toplamlar hesap motorundan gelir. */
export function IleriGrafik({ sonuc }: { sonuc: IleriTarihliSonuc }) {
  const veri = sonuc.aylar.map((a) => ({
    ay: `${kisaAy(a)} ${a.slice(2, 4)}`,
    kesin: sonuc.sutunToplamlari[a]?.kesinKurus ?? 0,
    tahmin: sonuc.sutunToplamlari[a]?.tahminKurus ?? 0,
  }));
  return (
    <div role="img" aria-label="Aylara göre vadesi gelecek tutarlar: kesin ve tahmin" className="h-52 w-full min-w-0" data-testid="ileri-grafik">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={veri} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="#e4e4e7" />
          <XAxis dataKey="ay" tickLine={false} axisLine={false} tick={{ fill: "#52525b", fontSize: 12 }} />
          <YAxis tickLine={false} axisLine={false} width={48} tick={{ fill: "#52525b", fontSize: 12 }} tickFormatter={(v: number) => `${Math.round(v / 100000)} bin`} />
          <Tooltip cursor={{ fill: "#f4f4f5" }} formatter={(v) => paraBicim(Number(v))} contentStyle={{ borderRadius: 10, border: "1px solid #e4e4e7", fontSize: 13 }} />
          <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="kesin" name="Kesin" stackId="a" fill="#0f4c5c" isAnimationActive={false} />
          <Bar dataKey="tahmin" name="Tahmin" stackId="a" fill="#a8c5cc" radius={[4, 4, 0, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
