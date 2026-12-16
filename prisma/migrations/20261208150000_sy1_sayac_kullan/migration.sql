-- SY-1: sayaç kullanımı site ayarı. Mevcut siteler true (davranış değişmez); yeni kurulum kodda false verir.
ALTER TABLE "SiteAyar" ADD COLUMN "sayacKullan" BOOLEAN NOT NULL DEFAULT true;
