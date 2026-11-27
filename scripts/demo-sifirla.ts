// pnpm demo:sifirla — dev.db silinmez; demo sitesinin TÜM kayıtları (banka onayları, faturalar/giderler,
// takvim kayıtları, taslak mesajlar, genel kurul oyları/kararları, denetim izi...) siteId'ye göre silinip seed ile yeniden yazılır.
import { adim, envHazirla, kontrolCalistir, calistir, seedCalistir, tamam } from "./demo-ortak";

adim(".env");
envHazirla();
adim("Prisma: migrate deploy");
calistir("pnpm", ["exec", "prisma", "migrate", "deploy"]);
seedCalistir(); // seed.ts temizle() ile siteId bazlı siler, sonra yazar
kontrolCalistir();
tamam("Demo sıfırlandı.");
