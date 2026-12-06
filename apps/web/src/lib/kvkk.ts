// KVKK metinleri: docs/hukuk/kvkk altındaki markdown dosyalarından okunur (metin koda kopyalanmaz).
import "server-only";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { DEMO_SITE_ADI, aktifBaglam, demoModuAcik } from "@/lib/oturum";
import { db } from "@/lib/db";
import { BUGUN } from "@/lib/veri/daireler";
import { tarihBicim } from "@/lib/format";

export interface KvkkMetin {
  kod: string; // url parçası
  no: string; // KV-1 ...
  baslik: string;
  kim: string;
  dosya: string;
  /** Dosyadan yalnız bu başlıkla başlayan bölüm alınır (yoksa tüm dosya). */
  bolum?: string;
}

export const KVKK_METINLER: KvkkMetin[] = [
  { kod: "aydinlatma", no: "KV-1", baslik: "Kişisel verilerin işlenmesi hakkında aydınlatma metni (sakin)", kim: "Sakin, yönetici", dosya: "aydinlatma-metni.md" },
  { kod: "yonetici-aydinlatma", no: "KV-2", baslik: "Doku Yönetim kullanıcı (yönetici) aydınlatma metni", kim: "Yönetici", dosya: "yerlesim.md", bolum: "## 3. " },
  { kod: "riza", no: "KV-3/4/5", baslik: "Açık rıza metinleri (komşu rehberi, ticari ileti, özel nitelikli veri)", kim: "Sakin", dosya: "acik-riza.md", bolum: "## 3. " },
  { kod: "basvuru", no: "KV-6", baslik: "KVKK başvuru bilgilendirmesi ve form metni", kim: "Sakin", dosya: "yerlesim.md", bolum: "## 4. " },
  { kod: "basvuru-yanit", no: "KV-7", baslik: "Başvuru yanıt şablonları", kim: "Yönetici", dosya: "basvuru-yanit.md" },
  { kod: "saklama-imha", no: "KV-8", baslik: "Saklama ve imha politikası", kim: "Yönetici", dosya: "saklama-imha.md" },
  { kod: "veri-isleme", no: "KV-9", baslik: "Veri işleme sözleşmesi (yönetim ve Doku Yönetim)", kim: "Yönetici", dosya: "veri-isleyen-sozlesmesi.md" },
];

export const KVKK_HERKESE_ACIK = ["aydinlatma", "yonetici-aydinlatma", "basvuru", "riza"];

function klasor(): string {
  let d = process.cwd();
  for (let i = 0; i < 5; i++) {
    const a = path.join(d, "docs", "hukuk", "kvkk");
    if (existsSync(a)) return a;
    d = path.dirname(d);
  }
  throw new Error("docs/hukuk/kvkk bulunamadı");
}

export function kvkkBul(kod: string): KvkkMetin | undefined {
  return KVKK_METINLER.find((m) => m.kod === kod);
}

/** Markdown kaynağını okur; "bolum" varsa bir sonraki "## " başlığına kadar keser. */
export function kvkkOku(m: KvkkMetin): string {
  let t = readFileSync(path.join(klasor(), m.dosya), "utf8");
  if (m.bolum) {
    const bas = t.indexOf("\n" + m.bolum);
    if (bas >= 0) {
      const sonra = t.indexOf("\n## ", bas + 4);
      t = t.slice(bas + 1, sonra < 0 ? undefined : sonra);
    }
  }
  return t;
}

/** Gösterimde doldurulan demo site bilgileri (kaynak markdown değişmez). Burada olmayan yer tutucular "[doldurulacak: alan]" görünür (md.tsx). */
export function kvkkDegerler(siteAdi: string = DEMO_SITE_ADI): Record<string, string> {
  return {
    site_adi: siteAdi,
    surum: "0.1 (taslak)",
    yururluk_tarihi: tarihBicim(BUGUN),
    yazilim_adi: "Doku Yönetim",
    sitezeka_unvan: "Doku Yönetim (demo)",
    // Sahte demo değerleri (Siteye adres/e-posta alanı yok; pilotta site kaydından gelecek).
    site_adres: "Örnek Mah. Demo Sk. No: 1, Örnekşehir (sahte adres)",
    basvuru_eposta: "kvkk@ornek-site.test",
    sitezeka_basvuru_eposta: "kvkk@sitezeka.test",
    sitezeka_iletisim: "destek@sitezeka.test",
    sitezeka_adres: "Örnek İş Merkezi, Demo Cd. No: 2, Örnekşehir (sahte adres)",
    kep_adresi: "ornek-site@hs01.kep.tr.test",
    yonetici_ad: "Demo Yönetici",
    veri_sorumlusu_temsilci: "Demo Yönetici",
    yetkili_mahkeme: "Örnekşehir Mahkemeleri",
  };
}

/** Yaklaşık okuma süresi (dakika, en az 1); dakikada 200 sözcük. */
export function okumaSuresiDk(metin: string): number {
  const soz = metin.replace(/<!--[\s\S]*?-->/g, "").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(soz / 200));
}

/**
 * PIL-A: ekranda kullanılacak değerler. DEMO_MODE açık: eskisi gibi (Kalevar + sahte iletişim bilgileri).
 * DEMO_MODE=false: site adı gerçek siteden (oturumdaki aktif site; oturum yoksa — /giris/kvkk herkese açık — tek/ilk site);
 * sahte adres/e-posta/KEP YAZILMAZ, bu yer tutucular "[doldurulacak: alan]" görünür (gerçek bilgiyi avukat/yönetici doldurur).
 */
export async function kvkkDegerlerGetir(): Promise<Record<string, string>> {
  if (demoModuAcik()) return kvkkDegerler();
  let siteId: string | null = null;
  try { siteId = (await aktifBaglam()).siteId; } catch { /* oturum yok */ }
  const site = siteId ? await db.site.findUnique({ where: { id: siteId }, select: { ad: true } }) : await db.site.findFirst({ orderBy: { olusturma: "asc" }, select: { ad: true } });
  return { site_adi: site?.ad ?? "[site adı]", surum: "0.1 (taslak)", yururluk_tarihi: tarihBicim(BUGUN), yazilim_adi: "Doku Yönetim" };
}
