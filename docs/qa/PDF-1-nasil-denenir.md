# PDF-1: Hesap durumu PDF'leri: nasıl denenir

Sayfa: `/iletisim/hesap-durumu` (menü: Daireler ve Sakinler > Hesap durumu PDF). İzin: `okuma.mali` + `iletisim.gonder`. Demo modunda sahte veriyle çalışır; hiçbir şey dışarı gönderilmez.

1. Sayfayı aç: üstte bilgi şeridi, "Sakine eşlik mesajı" paneli (3 metin, TASLAK rozeti), süzgeç, liste. Liste malik satırları + kiracısı olan dairelerin kiracı satırları.
2. Süzgeç: "Yalnız borcu olanlar", "Blok seç", "Seçtiğim daireler"; malik/kiracı; dönem (varsayılan son 12 ay, sonu boş = güncel).
3. Tek PDF: satırda "PDF indir". Dosya adı `A-2_malik_hesap-durumu_2026-11.pdf` (kişi adı yok).
4. Kontrol: PDF'teki "Vadesi gelmiş borç" kutusu = listedeki tutar = Bakiyeler ekranındaki borç (kuruşu kuruşuna; malik için gecikme tazminatı dahil).
5. Kiracı PDF'si: gecikme tazminatı satırı/kolonu yok, kutuda "Yalnız ana tutar". Malik PDF'sinde tazminat ayrı satır/kolon ve altta yöntem dipnotu.
6. ZIP: satırları seç (ya da "Görünen N satırı seç"), "Seçilenleri ZIP olarak indir". İlerleme çubuğu; sonunda `hesap-durumu_2026-11.zip`, içinde seçilen sayıda PDF.
7. Mesaj: bir metni düzenle, "Kopyala" (düzenlenmiş hali panoya), "Kaydet" (site için saklanır, sayfa yenilenince durur), "Varsayılana dön". Satırda "Mesajı kopyala": dairenin tonuna göre ({ad} birinci ad, {daire}, {site} dolu).
8. Denetim: her indirme DenetimIzi'ne "HesapDurumuPdf" olarak (kim, kaç PDF, tarih; içerik yok) yazılır.
9. Test: `pnpm --filter web test` (pdf1-duman), `pnpm test:e2e:izole pdf1`.
