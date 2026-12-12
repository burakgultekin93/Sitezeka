// WEB-2: Doku Yönetim tanıtım sitesi (herkese açık). Kök alanda "/" buraya yeniden yazılır (middleware.ts); yerelde /tanitim ile görülür.
// Metin: docs/pazarlama/tanitim-sitesi.md. Fiyat: PlanFiyat (veritabanı). Satır içi betik YOK (CSP nonce).
import type { Metadata } from "next";
import { ArrowRight, BarChart3, CalendarClock, ChevronDown, DatabaseBackup, FileSpreadsheet, History, Landmark, MapPin, Receipt, Scale, ShieldCheck, Smartphone, Sparkles, Users, Wallet } from "lucide-react";
import { kokAlan, uygulamaUrl } from "@/lib/alan";
import { tanitimFiyatlari } from "@/lib/veri/fiyat-oku";
import { Gorunum } from "@/components/tanitim/gorunum";
import { PlakaIkon } from "@/components/tanitim/plaka-ikon";
import { TarayiciCercevesi, TelefonCercevesi } from "@/components/tanitim/cerceve";
import { FiyatBolumu } from "@/components/tanitim/fiyat-bolumu";
import s from "@/components/tanitim/tanitim.module.css";

export const dynamic = "force-dynamic";

const BASLIK = "Doku Yönetim | Site ve Apartman Yönetim Yazılımı";
const ACIKLAMA = "Aidat, banka eşleştirme, gider, muhasebe ve sakin portalı tek yerde. Yapay zekâ destekli site yönetim yazılımı. 30 gün ücretsiz, kart gerekmez.";

export function generateMetadata(): Metadata {
  const kok = kokAlan();
  return {
    title: BASLIK,
    description: ACIKLAMA,
    keywords: ["site yönetim yazılımı", "apartman yönetim programı", "aidat takip programı", "site yönetimi muhasebe programı", "apartman aidat takibi"],
    metadataBase: kok ? new URL(`https://${kok}`) : undefined,
    alternates: kok ? { canonical: "/" } : undefined,
    robots: kok ? { index: true, follow: true } : { index: false, follow: false }, // kök alan aranabilir; yerel/uygulama önizlemesi kapalı
    openGraph: { type: "website", locale: "tr_TR", siteName: "Doku Yönetim", title: "Doku Yönetim: Ay sonu artık bir dert değil", description: "Site ve apartman yöneticileri için aidat, gider, hukuk ve sakin iletişimi tek ekranda. Veriler Türkiye'de. 30 gün ücretsiz deneyin." },
  };
}

const DERTLER = [
  { acı: "Aidat takibi", sor: "Kim ödedi, kim geciktirdi, kimin ne kadar borcu var? Ay sonu hep aynı hesap.", coz: "Her daire için borç kalem kalem tutulur. Gecikme tazminatı hesaplanır, tahsilat borca otomatik düşer. Bakiye tek yerden okunur." },
  { acı: "Excel karmaşası", sor: "Bir dosya sizde, bir dosya muhasebecide, üçüncüsü kimde belli değil.", coz: "Tek kayıt, tek doğru. Banka ekstresini yükleyin, hareketler dairelerle eşleşsin; siz onaylayın. İsterseniz mevcut Excel'inizi içe aktarın." },
  { acı: "Sakin şikâyeti", sor: "\"Borcum ne kadar?\" \"Ödedim, görünmüyor.\" Telefon susmuyor.", coz: "Sakin kendi ekstresini görür, ödeme bildirimini kendisi gönderir, duyuruları ve belgeleri portaldan alır. Siz bildirimi onaylarsınız." },
  { acı: "Hukuki belirsizlik", sor: "Genel kurul çağrısı kaç gün önce? İhtar nasıl yazılır? Hata yapmaktan korkuyorsunuz.", coz: "Süre ve nisap kontrolleri yerleşik. İhtar ve tutanak taslakları hazır. Her metin taslaktır; son karar ve hukuki görüş sizin ve avukatınızındır." },
];

const OZELLIKLER = [
  { ikon: Wallet, baslik: "Aidat ve tahsilat", metin: "Sabit, arsa payı veya m² esasıyla borçlandırın; makbuz ve ekstre otomatik çıksın." },
  { ikon: Landmark, baslik: "Banka eşleştirme", metin: "Ekstreyi yükleyin; yapay zekâ her hareketi bir daireyle eşleştirir, nedenini gösterir, siz toplu onaylarsınız." },
  { ikon: Receipt, baslik: "Gider ve fatura", metin: "Faturanın fotoğrafını yükleyin, bilgiler okunsun; gideri dairelere dağıtın." },
  { ikon: BarChart3, baslik: "Muhasebe ve 13 rapor", metin: "Çift taraflı kayıt, mizan, defterler ve hazır raporlar; Excel'e tek tıkla." },
  { ikon: CalendarClock, baslik: "Gecikme tazminatı", metin: "Ayarladığınız kurala göre kalem ve gün bazında hesaplanır; nasıl hesaplandığı açıkça görünür." },
  { ikon: Smartphone, baslik: "Sakin portalı", metin: "Ekstre, ödeme bildirimi, belgeler ve duyurular sakinin cebinde." },
  { ikon: Scale, baslik: "Genel kurul ve hukuk", metin: "Çağrı süresi, nisap, oy ve tutanak; ihtar ve icra takibi için taslaklar." },
  { ikon: Sparkles, baslik: "Yapay zekâ asistan", metin: "\"Bu ay kimler borçlu?\" diye sorun. Ay sonu paketini hazırlasın; siz kontrol edip onaylayın." },
];

const EKRANLAR = [
  { src: "/tanitim/banka.jpg", baslik: "Banka eşleştirme", metin: "Her hareket için öneri ve \"Neden?\" açıklaması. Yüksek güvenlileri tek seferde onaylarsınız." },
  { src: "/tanitim/borclandir.jpg", baslik: "Borçlandırma", metin: "Aidat ve ek kalemleri tüm dairelere önizleyerek dağıtın." },
  { src: "/tanitim/genel-kurul.jpg", baslik: "Genel kurul", metin: "Çağrı süresi ve nisap kontrolü, oy ve tutanak taslağı." },
  { src: "/tanitim/raporlar.jpg", baslik: "Raporlar", metin: "Gelir-gider, bilanço ve mizan; Excel ve yazdırma hazır." },
  { src: "/tanitim/iletisim.jpg", baslik: "Sakin iletişimi", metin: "Mesajı önce siz görürsünüz; onayınız olmadan hiçbir şey gitmez." },
  { src: "/tanitim/bilgi.jpg", baslik: "Hukuk bilgi bankası", metin: "Sık sorulan hukuki konularda sade anlatımlı, taslak niteliğinde notlar." },
];

const ADIMLAR = [
  { n: 1, baslik: "Kayıt olun", metin: "E-posta ve şifre yeter. Kart bilgisi istemiyoruz." },
  { n: 2, baslik: "Sitenizi hızla kurun", metin: "Site adı, blok sayısı, aidat kuralı. Sihirbaz adım adım yönlendirir." },
  { n: 3, baslik: "Dairelerinizi ekleyin", metin: "Tek tek girin ya da Excel'den aktarın. Aktarım ücretsizdir." },
];

const GUVEN = [
  { ikon: MapPin, baslik: "Veriler Türkiye'de", metin: "İstanbul'daki veri merkezinde tutulur." },
  { ikon: DatabaseBackup, baslik: "Günlük şifreli yedek", metin: "Her gün yedeklenir, yedekler şifrelenir." },
  { ikon: ShieldCheck, baslik: "KVKK araçları", metin: "Aydınlatma metni, açık rıza ve başvuru takibi için hazır araçlar. Yapay zekâya isim gönderilmez; daire kodu gibi maskeli veri kullanılır." },
  { ikon: Users, baslik: "Rol ve yetki", metin: "Kim neyi görsün, kim neyi onaylasın siz belirlersiniz. Yönetici, muhasebeci, kurul üyesi, görüntüleyici." },
  { ikon: History, baslik: "Her değişiklik kayıtlı", metin: "Kayıt silinmez; düzeltme ters kayıtla yapılır. Kim, ne zaman, ne yaptı görünür." },
];

const SSS = [
  ["Deneme bitince ne olur?", "Verileriniz silinmez. Hesabınız salt-okunur olur; her şeyi görür, Excel'e dışa aktarabilirsiniz. Devam etmek isterseniz plan seçip kaldığınız yerden sürdürürsünüz."],
  ["Kart bilgisi gerekir mi?", "Deneme için hayır. Ücretli plana geçerken ödeme bilgisi istenir."],
  ["Verilerim nerede tutuluyor?", "Türkiye'de, İstanbul'daki veri merkezinde. Her gün şifreli yedek alınır."],
  ["Mevcut Excel dosyamı aktarabilir miyim?", "Evet. Daire, malik ve borç bilgilerini Excel'den içe aktarırsınız; şablon hazırdır. Veri taşıma ücretsizdir. Başka bir yazılımdan geçiyorsanız dışa aktardığınız dosya çoğunlukla işinizi görür; takıldığınızda yardım ederiz."],
  ["Sakinler ücret öder mi?", "Hayır. Sakin portalı sakinler için ücretsizdir; ücret yalnız siteniz (daire sayısı) üzerinden hesaplanır."],
  ["İptal edebilir miyim?", "Evet, istediğiniz zaman. Aylık planda sonraki ay ücret alınmaz. Yıllık planı istediğiniz an iptal edebilirsiniz. Kullandığınız aylar aylık plan fiyatından hesaplanır, kalan tutar iade edilir. Verinizi dışa aktarabilirsiniz."],
  ["Destek nasıl alırım?", "E-posta ile yazın; en kısa sürede dönüş yaparız. Adres: support@dokuyonetim.com"],
  ["Birden fazla sitem var, kullanabilir miyim?", "Evet, her site ayrı kurulur. Yönetim firmaları için çok siteli koşulları görüşme ile belirleriz."],
  ["Yapay zekâ benim yerime para işlemi yapar mı?", "Hayır. Eşleştirme ve taslakları önerir; tahsilat, mahsup ve gönderim yalnız sizin onayınızla olur."],
  ["Hukuki metinler bağlayıcı mı?", "İhtar, tutanak ve bilgi metinleri taslaktır. Sitenizin durumuna göre uyarlamanız ve gerekirse avukatınıza danışmanız gerekir."],
] as const;

const DUGME = "inline-flex h-14 items-center justify-center gap-2 rounded-xl bg-[#14B8C4] px-7 text-base font-bold text-[#0B2149] shadow-[0_10px_30px_-8px_rgba(20,184,196,.7)] transition hover:bg-[#7FE3E8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";
const BASLIKSINIFI = "text-balance text-3xl font-extrabold tracking-tight sm:text-4xl";

export default async function TanitimSayfasi() {
  const app = uygulamaUrl();
  const fiyat = await tanitimFiyatlari();
  const katil = `${app}/kayit?plan=PROFESYONEL&donem=aylik`;
  return (
    <div className="min-h-dvh overflow-x-clip bg-white font-sans text-[#0B2149]" data-testid="tanitim">
      <a href="#icerik" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-3 focus:font-semibold">İçeriğe geç</a>

      {/* ===== 1. Hero ===== */}
      <div className={`${s.zemin} relative text-white`}>
        <div className={`${s.izgara} pointer-events-none absolute inset-0`} aria-hidden />
        <header className="relative z-20 mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <a href="#" className="flex min-h-11 items-center gap-2.5" aria-label="Doku Yönetim ana sayfa">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/marka/logo-ikon.png" alt="" width={40} height={40} className="size-10 rounded-xl bg-white p-0.5" />
            <span className="whitespace-nowrap text-base font-bold tracking-tight sm:text-lg">Doku Yönetim</span>
          </a>
          <nav aria-label="Sayfa bölümleri" className="hidden items-center gap-1 md:flex">
            {[["#ozellikler", "Özellikler"], ["#nasil", "Nasıl çalışır"], ["#fiyat", "Fiyat"], ["#sss", "SSS"]].map(([h, e]) => <a key={h} href={h} className="rounded-lg px-3 py-2.5 text-sm font-medium text-white/85 hover:bg-white/10 hover:text-white">{e}</a>)}
          </nav>
          <div className="flex items-center gap-1.5">
            <a href={`${app}/giris`} data-testid="ust-giris" className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-white hover:bg-white/10">Giriş</a>
            <a href={katil} className="inline-flex min-h-11 items-center rounded-lg bg-white px-3.5 text-sm font-bold text-[#0B2149] hover:bg-[#7FE3E8] sm:px-4"><span className="sm:hidden">Başla</span><span className="hidden sm:inline">Ücretsiz başla</span></a>
          </div>
        </header>

        <main id="icerik" className="relative z-10 mx-auto grid max-w-6xl items-center gap-10 px-4 pb-16 pt-8 sm:px-6 md:pb-24 md:pt-14 lg:grid-cols-[1.05fr_1fr] lg:gap-6">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-sm font-medium text-[#7FE3E8]"><Sparkles className="size-4" aria-hidden /> Yapay zekâ taslağı hazırlar, siz onaylarsınız</p>
            <h1 className="mt-5 text-balance text-[2.6rem] font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
              Ay sonu, artık bir <span className={s.metinDegrade}>dert değil.</span>
            </h1>
            <p className="mt-5 max-w-xl text-pretty text-lg leading-relaxed text-white/85">
              Doku Yönetim; aidat takibini, banka eşleştirmeyi, gideri, muhasebeyi ve sakin iletişimini tek ekranda toplar. Yapay zekâ taslağı hazırlar, siz onaylarsınız. Ay sonu işinizi dakikalara yaklaştırmayı hedefler.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a href={katil} data-testid="hero-katil" className={DUGME}>30 gün ücretsiz başla <ArrowRight className="size-5" aria-hidden /></a>
              <a href="#nasil" className="inline-flex h-14 items-center justify-center rounded-xl border border-white/30 px-7 text-base font-semibold text-white hover:bg-white/10">Nasıl çalışır?</a>
            </div>
            <p className="mt-4 text-sm text-white/75">Kart bilgisi gerekmez. İstediğiniz zaman bırakın, verinizi dışa aktarın.</p>
          </div>
          <div className="relative mx-auto w-full max-w-xl lg:max-w-none">
            <div className="absolute -top-14 left-0 z-10 w-36 sm:-left-6 sm:w-44 lg:-left-14 lg:-top-16 lg:w-52"><PlakaIkon /></div>
            <TarayiciCercevesi src="/tanitim/panel.jpg" alt="Doku Yönetim gösterge paneli: bugün yapılacaklar kartları (sahte demo verisi)" egik oncelik className="mt-16 lg:ml-8 lg:mt-20" />
          </div>
        </main>
        <svg className="relative block h-10 w-full text-white sm:h-14" viewBox="0 0 1440 60" preserveAspectRatio="none" aria-hidden><path fill="currentColor" d="M0 60V28C240 0 480 0 720 22s480 30 720 4v34z" /></svg>
      </div>

      {/* ===== 2. Sorun -> çözüm ===== */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24" aria-labelledby="sorun-b">
        <Gorunum><h2 id="sorun-b" className={BASLIKSINIFI}>Tanıdık geliyor mu?</h2></Gorunum>
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {DERTLER.map((d, i) => (
            <Gorunum key={d.acı} gecikme={i * 90}>
              <article className={`${s.kart} h-full rounded-2xl border border-[#d6e0ee] bg-white p-6`}>
                <h3 className="text-sm font-bold uppercase tracking-wider text-[#9a4a05]">{d.acı}</h3>
                <p className="mt-2 text-lg font-semibold leading-snug">{d.sor}</p>
                <div className="mt-4 rounded-xl bg-[#e9f9fa] p-4 text-[15px] leading-relaxed text-[#0B2149]"><span className="font-bold text-[#0b6b73]">Doku Yönetim ile: </span>{d.coz}</div>
              </article>
            </Gorunum>
          ))}
        </div>
      </section>

      {/* ===== Tek düzen (katmanlar birleşir) ===== */}
      <section className={`${s.zemin} text-white`} aria-labelledby="duzen-b">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 md:grid-cols-2 md:py-20">
          <div>
            <h2 id="duzen-b" className={BASLIKSINIFI}>Aidat, gider, hukuk. <span className={s.metinDegrade}>Tek düzende.</span></h2>
            <p className="mt-4 max-w-lg text-lg text-white/85">Ayrı ayrı tuttuğunuz işler üst üste oturur. Her kayıt aynı yerde durur, her değişiklik kayıt altındadır.</p>
          </div>
          <Gorunum birles><div className={`${s.birles} mx-auto w-full max-w-md`} aria-hidden><div>AİDAT</div><div>GİDER</div><div>HUKUK</div></div></Gorunum>
        </div>
      </section>

      {/* ===== 3. Özellikler ===== */}
      <section id="ozellikler" className="mx-auto max-w-6xl scroll-mt-4 px-4 py-16 sm:px-6 md:py-24" aria-labelledby="oz-b">
        <Gorunum><h2 id="oz-b" className={BASLIKSINIFI}>Site yönetiminin tamamı, tek yerde.</h2></Gorunum>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {OZELLIKLER.map((o, i) => (
            <Gorunum key={o.baslik} gecikme={(i % 4) * 70}>
              <article className={`${s.kart} h-full rounded-2xl border border-[#d6e0ee] bg-white p-5`}>
                <span className="inline-flex size-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#0B2149] to-[#14B8C4] text-white"><o.ikon className="size-5" aria-hidden /></span>
                <h3 className="mt-4 text-lg font-bold">{o.baslik}</h3>
                <p className="mt-1.5 text-[15px] leading-relaxed text-[#33496f]">{o.metin}</p>
              </article>
            </Gorunum>
          ))}
        </div>
        <p className="mt-5 text-sm text-[#33496f]">Yapay zekâ çıktıları öneridir; para işlemleri yalnız sizin onayınızla yapılır.</p>

        <h3 className="mt-14 text-xl font-bold">Ekranlardan bir bakış</h3>
        <p className="mt-1 text-sm text-[#33496f]">Görüntüler sahte demo verisiyle hazırlanmıştır.</p>
        <div className={`${s.kaydir} -mx-4 mt-5 flex gap-4 overflow-x-auto px-4 pb-4 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-3`} data-testid="ekranlar">
          {EKRANLAR.map((e) => (
            <figure key={e.src} className="w-[85%] shrink-0 sm:w-auto">
              <div className="overflow-hidden rounded-xl border border-[#d6e0ee] shadow-md">
                <div className="flex h-6 items-center gap-1.5 bg-[#e9eef5] px-3" aria-hidden><i className="size-2 rounded-full bg-[#c3ccd9]" /><i className="size-2 rounded-full bg-[#c3ccd9]" /><i className="size-2 rounded-full bg-[#c3ccd9]" /></div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={e.src} alt={`${e.baslik} ekranı (sahte demo verisi)`} width={1280} height={800} loading="lazy" decoding="async" className="block h-auto w-full" />
              </div>
              <figcaption className="mt-3"><strong className="block">{e.baslik}</strong><span className="text-sm text-[#33496f]">{e.metin}</span></figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* ===== 4. Nasıl çalışır ===== */}
      <section id="nasil" className="scroll-mt-4 bg-[#eef6fb] py-16 md:py-24" aria-labelledby="nasil-b">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Gorunum><h2 id="nasil-b" className={BASLIKSINIFI}>Üç adımda başlayın.</h2></Gorunum>
          <ol className="mt-10 grid gap-5 md:grid-cols-3">
            {ADIMLAR.map((a, i) => (
              <li key={a.n}>
                <Gorunum gecikme={i * 140}>
                  <div className="relative h-full rounded-2xl bg-white p-6 shadow-sm">
                    <span className="flex size-12 items-center justify-center rounded-full bg-[#0B2149] text-xl font-extrabold text-[#7FE3E8]">{a.n}</span>
                    <h3 className="mt-4 text-xl font-bold">{a.baslik}</h3>
                    <p className="mt-1.5 text-[#33496f]">{a.metin}</p>
                  </div>
                </Gorunum>
              </li>
            ))}
          </ol>
          <p className="mt-6 flex items-center gap-2 text-[#33496f]"><FileSpreadsheet className="size-5 shrink-0" aria-hidden />Hazır olduğunuzda ilk borçlandırmayı yapın. 30 gün boyunca her şeyi deneyin.</p>
        </div>
      </section>

      {/* ===== 5. Sakin portalı ===== */}
      <section className={`${s.zemin} text-white`} aria-labelledby="sakin-b">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 md:grid-cols-2 md:py-24">
          <Gorunum>
            <h2 id="sakin-b" className={BASLIKSINIFI}>Telefonunuz artık <span className={s.metinDegrade}>susacak.</span></h2>
            <p className="mt-4 max-w-lg text-lg leading-relaxed text-white/85">Sakin kendi ekstresini görür, ödeme bildirimini kendisi gönderir, duyuruları ve belgeleri portaldan alır. Siz bildirimi onaylarsınız. Sakinler için ücretsizdir.</p>
            <ul className="mt-5 grid gap-2 text-white/90">
              {["Borç kalem kalem, sade Türkçe", "\"Ödedim\" bildirimi: onay sizde", "Telefonun ana ekranına eklenir"].map((t) => <li key={t} className="flex gap-2"><ShieldCheck className="mt-0.5 size-5 shrink-0 text-[#7FE3E8]" aria-hidden />{t}</li>)}
            </ul>
          </Gorunum>
          <Gorunum gecikme={120}><TelefonCercevesi src="/tanitim/sakin-mobil.jpg" alt="Sakin portalı mobil görünümü: güncel borç ve kalemler (sahte demo verisi)" /></Gorunum>
        </div>
      </section>

      {/* ===== 6. Güven ===== */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24" aria-labelledby="guven-b">
        <Gorunum><h2 id="guven-b" className={BASLIKSINIFI}>Verileriniz için sağlam zemin.</h2></Gorunum>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {GUVEN.map((g, i) => (
            <Gorunum key={g.baslik} gecikme={(i % 3) * 80}>
              <div className="flex h-full gap-4 rounded-2xl border border-[#d6e0ee] p-5">
                <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#e9f9fa] text-[#0b6b73]"><g.ikon className="size-5" aria-hidden /></span>
                <div><h3 className="font-bold">{g.baslik}</h3><p className="mt-1 text-[15px] leading-relaxed text-[#33496f]">{g.metin}</p></div>
              </div>
            </Gorunum>
          ))}
        </div>
        <p className="mt-5 text-sm text-[#33496f]">Hukuki metin ve çıktılarımız taslak niteliğindedir; sitenizin özel durumu için avukatınıza danışın.</p>
      </section>

      {/* ===== 7. Fiyat ===== */}
      <section id="fiyat" className={`${s.zemin} scroll-mt-0 py-16 text-white md:py-24`} aria-labelledby="fiyat-b">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="text-center">
            <h2 id="fiyat-b" className={BASLIKSINIFI}>Tek paket. Her şey içinde.</h2>
            <p className="mt-3 text-lg text-white/85">Daire başı ödersiniz. Sakinlerden ücret alınmaz. Gizli kalem yok.</p>
          </div>
          <div className="mt-10"><FiyatBolumu fiyat={fiyat} uygulama={app} /></div>
          <p className="mt-6 text-center text-sm text-white/75">Tüm fiyatlar KDV hariçtir. 30 gün ücretsiz deneme; kart bilgisi gerekmez. Deneme bitince otomatik ücret çekilmez.</p>
        </div>
      </section>

      {/* ===== 8. SSS ===== */}
      <section id="sss" className="mx-auto max-w-3xl scroll-mt-4 px-4 py-16 sm:px-6 md:py-24" aria-labelledby="sss-b">
        <h2 id="sss-b" className={BASLIKSINIFI}>Sık sorulan sorular</h2>
        <div className={`${s.sss} mt-8 divide-y divide-[#d6e0ee] rounded-2xl border border-[#d6e0ee]`}>
          {SSS.map(([q, a]) => (
            <details key={q} className="group px-5">
              <summary className="flex min-h-14 items-center justify-between gap-4 py-4 text-left text-base font-semibold focus-visible:outline-2 focus-visible:outline-[#14B8C4]">{q}<ChevronDown className="size-5 shrink-0 transition-transform group-open:rotate-180" aria-hidden /></summary>
              <p className="pb-5 leading-relaxed text-[#33496f]">{a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* ===== 9. Son çağrı ===== */}
      <section className={`${s.zemin} text-white`} aria-labelledby="son-b">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-16 sm:px-6 md:grid-cols-[1fr_auto] md:py-20">
          <div>
            <h2 id="son-b" className="text-balance text-4xl font-extrabold tracking-tight sm:text-5xl">Bu ay sonu farklı olsun.</h2>
            <p className="mt-3 max-w-xl text-lg text-white/85">30 gün ücretsiz deneyin. Kart gerekmez, taahhüt yok. Verinizi istediğiniz an dışa aktarın.</p>
            <a href={katil} data-testid="son-katil" className={`${DUGME} mt-7`}>30 gün ücretsiz başla <ArrowRight className="size-5" aria-hidden /></a>
          </div>
          <div className="mx-auto w-36 md:w-52"><PlakaIkon /></div>
        </div>
      </section>

      {/* ===== 10. Altbilgi ===== */}
      <footer className="bg-[#07142e] text-white/80">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 text-sm sm:px-6 md:grid-cols-3">
          <div>
            <p className="text-base font-bold text-white">Doku Yönetim</p>
            <p className="mt-2 max-w-xs">Site ve apartman yönetimini tek düzende toplayan yazılım.</p>
          </div>
          <nav aria-label="Ürün ve yasal bağlantılar">
            <p className="font-semibold text-white">Ürün</p>
            <ul className="mt-2 grid gap-1">{[["#ozellikler", "Özellikler"], ["#nasil", "Nasıl çalışır"], ["#fiyat", "Fiyat"], ["#sss", "SSS"]].map(([h, e]) => <li key={h}><a className="inline-flex min-h-9 items-center hover:text-white" href={h}>{e}</a></li>)}</ul>
            <p className="mt-4 font-semibold text-white">Yasal</p>
            <ul className="mt-2 grid gap-1">{[["/yasal/kullanim-kosullari", "Kullanım koşulları"], ["/yasal/kvkk", "KVKK aydınlatma metni"], ["/yasal/cerez", "Çerez politikası"], ["/yasal/mesafeli-satis", "Mesafeli satış ve ön bilgilendirme"]].map(([h, e]) => <li key={h}><a className="inline-flex min-h-9 items-center hover:text-white" href={h}>{e}</a></li>)}</ul>
          </nav>
          <div>
            <p className="font-semibold text-white">İletişim</p>
            <p className="mt-2">Genel: <a data-testid="iletisim-yer" className="underline hover:text-white" href="mailto:info@dokuyonetim.com">info@dokuyonetim.com</a></p>
            <p>Destek: <a className="underline hover:text-white" href="mailto:support@dokuyonetim.com">support@dokuyonetim.com</a></p>
            <p className="mt-2">Yönetim firmaları için görüşme: <a className="underline hover:text-white" href="mailto:info@dokuyonetim.com">info@dokuyonetim.com</a></p>
          </div>
        </div>
        <div className="border-t border-white/10 px-4 py-5 text-center text-xs sm:px-6">© 2026 Doku Yönetim</div>
      </footer>
    </div>
  );
}
