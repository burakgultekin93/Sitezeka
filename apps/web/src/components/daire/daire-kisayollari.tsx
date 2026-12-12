import { ArrowLeftRight, Building2, FileText, History, Printer, Receipt, UserRound, Wallet } from "lucide-react";
import type { Kisayol } from "@/components/ortak/kisayol-cubugu";

/**
 * KS-1: kısayol öğelerini bağlama göre üretir. Yeni eylem yok: her öğe var olan pencereyi/sayfayı açar.
 * Bir `tikla` verilmemişse öğe hiç eklenmez; izni olmayan öğe de eklenmez (gösterim kontrolü; asıl yetki sunucuda).
 */
export interface DaireKisayolGirdisi {
  kod: string;
  izinVar: (izin: string) => boolean;
  tahsilat?: () => void;
  cari?: () => void;
  borc?: () => void;
  /** Hesap hareketleri: tam bakiye sayfası. */
  hareketler?: boolean;
  /** Daire bağlamında kişi kartı (tek malik ya da kiracı); çok kişide Kişiler sekmesi. */
  kisi?: () => void;
  eskiKisiler?: () => void;
  yaziHref?: string;
  /** Kişi bağlamında dairenin kartını açar. */
  daire?: () => void;
  /** Ekran okuyucu için nesne öneki (satırda daire kodu). */
  nesne?: string;
  /** Eski testler ve bağlantı sayımı için hareket bağlantısının erişilebilir adı. */
  hareketAria?: string;
  /** data-testid öneki: satırda "eylem" (eski testler), kartlarda "kisayol". */
  testOnek?: string;
}

export function kisayollariUret(g: DaireKisayolGirdisi): Kisayol[] {
  const mali = g.izinVar("okuma.mali");
  const kisi = g.izinVar("okuma.kisi");
  const n = g.nesne;
  const t = (ad: string) => `${g.testOnek ?? "kisayol"}-${ad}`;
  const o: (Kisayol | false)[] = [
    !!g.tahsilat && g.izinVar("tahsilat.gir") && { id: "tahsilat", etiket: "Tahsilat gir", ikon: Wallet, onClick: g.tahsilat, vurgu: true, testid: t("tahsilat"), nesne: n },
    !!g.borc && mali && { id: "borc", etiket: "Borç dökümü", ikon: Receipt, onClick: g.borc, testid: t("borc"), nesne: n },
    !!g.cari && mali && { id: "cari", etiket: "Cari hesap ekstresi", ikon: FileText, onClick: g.cari, testid: t("cari"), nesne: n },
    !!g.hareketler && mali && { id: "hareketler", etiket: "Hesap hareketleri", ikon: ArrowLeftRight, href: `/bakiye/${encodeURIComponent(g.kod)}`, testid: t("hareketler"), nesne: n, ariaEtiket: g.hareketAria },
    !!g.kisi && kisi && { id: "kisi", etiket: "Kişi kartı", ikon: UserRound, onClick: g.kisi, testid: t("kisi"), nesne: n },
    !!g.daire && { id: "daire", etiket: "Daire kartı", ikon: Building2, onClick: g.daire, testid: t("daire"), nesne: n },
    !!g.eskiKisiler && kisi && { id: "eski-kisiler", etiket: "Eski malikler ve kiracılar", ikon: History, onClick: g.eskiKisiler, testid: t("eski-kisiler"), nesne: n },
    !!g.yaziHref && mali && kisi && { id: "yazi", etiket: "Borç yazısı yazdır", ikon: Printer, href: g.yaziHref, yeniSekme: true, testid: t("yazi"), nesne: n },
  ];
  return o.filter((x): x is Kisayol => !!x);
}

/**
 * KART-2: kart başlığı altındaki çubuk. Sekmeyle çakışan eylemler (Tahsilat, Borç dökümü, Cari) burada YOKTUR:
 * Tahsilat alt çubukta ve `T` tuşunda, diğerleri sekmelerde. En çok 3 simge + "⋯ Diğer" (hareketler, eski kişiler).
 */
export function kartKisayollariUret(g: DaireKisayolGirdisi): { ogeler: Kisayol[]; diger: Kisayol[] } {
  const hepsi = kisayollariUret({ ...g, tahsilat: undefined, borc: undefined, cari: undefined });
  const ana = ["kisi", "daire", "yazi"];
  return { ogeler: hepsi.filter((o) => ana.includes(o.id)), diger: hepsi.filter((o) => !ana.includes(o.id)) };
}
