import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { FiyatEkle } from "@/components/platform/ozel-yetkiler";
import { paraBicim } from "@/lib/format";
import { tarihTR } from "@/lib/platform/bicim";
import { db } from "@/lib/db";
import { kademeCoz } from "@sitezeka/hesap";
import { BILINEN_PLANLAR } from "@/lib/platform/ozel-yetki";

export const dynamic = "force-dynamic";

export default async function FiyatlarSayfasi() {
  const [satirlar, planlarDb] = await Promise.all([
    db.planFiyat.findMany({ orderBy: [{ planKodu: "asc" }, { donem: "asc" }, { gecerlilikBaslangic: "desc" }], take: 100 }),
    db.plan.findMany({ where: { aktif: true, kod: { not: "PILOT" } }, select: { kod: true, ad: true }, orderBy: { kod: "asc" } }),
  ]);
  // Plan tablosu boşsa bilinen planlar listelenir; ilk fiyat satırı eklenirken plan da oluşturulur.
  const planlar = planlarDb.length ? planlarDb : Object.entries(BILINEN_PLANLAR).map(([kod, ad]) => ({ kod, ad }));
  const simdi = new Date();
  const gecerli = new Set<string>();
  const etkin = new Set<string>();
  for (const r of satirlar) { const a = `${r.planKodu}|${r.donem}`; if (!gecerli.has(a) && r.gecerlilikBaslangic <= simdi) { gecerli.add(a); etkin.add(r.id); } }
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">Fiyatlar</h1>
      <Card>
        <CardHeader><CardTitle>Fiyat satırları (geçmiş silinmez)</CardTitle></CardHeader>
        <CardContent>
          <Table data-testid="fiyat-tablosu">
            <THead><TR><TH>Plan</TH><TH>Dönem</TH><TH align="right">Daire başı</TH><TH align="right">Taban</TH><TH>Kademe</TH><TH>Geçerlilik</TH><TH>Durum</TH></TR></THead>
            <TBody>{satirlar.length === 0 && <TR><TD colSpan={7}>Henüz fiyat satırı yok. Aşağıdan ilk satırı ekleyin.</TD></TR>}{satirlar.map((r) => (
              <TR key={r.id} data-testid="fiyat-satiri"><TD>{r.planKodu}</TD><TD>{r.donem === "YILLIK" ? "Yıllık" : "Aylık"}</TD><TD align="right">{paraBicim(r.daireBasiKurus)}</TD><TD align="right">{paraBicim(r.tabanKurus)}</TD>
                <TD>{kademeCoz(r.kademeJson).map((k) => `${k.ustDaire ?? "∞"}:%${k.indirimYuzde}`).join(" · ") || "—"}</TD><TD>{tarihTR(r.gecerlilikBaslangic.toISOString())}</TD><TD>{etkin.has(r.id) ? "Geçerli" : r.gecerlilikBaslangic > simdi ? "Planlı" : "Eski"}</TD></TR>
            ))}</TBody>
          </Table>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Özel yetkiler</CardTitle></CardHeader>
        <CardContent><FiyatEkle planlar={planlar} /></CardContent>
      </Card>
    </div>
  );
}
