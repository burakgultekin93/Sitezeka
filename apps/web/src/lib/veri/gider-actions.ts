"use server";

// Gider / tedarikçi / ödenecekler server action'ları (V2-S2). { ok, ... } | { ok: false, hata }.
import { sar, sarY, type Sonuc } from "./finans-ortak";
import {
  faturaDagitimiFisle as faturaCekirdek, giderGruplari as gruplarCekirdek, giderGrubuAdlandir as adlandirCekirdek, giderGrubuDurum as durumCekirdek, giderGrubuEkle as grupEkleCekirdek, giderKaydet as kaydetCekirdek, giderOde as odeCekirdek,
  giderOdemeIptal as odemeIptalCekirdek, odenecekler as odenecekCekirdek, tedarikciEkle as ekleCekirdek, tedarikciler as tedarikcilerCekirdek,
  type FaturaFisSonuc, type GiderGirdi, type GiderGrubuOzet, type GiderOdeGirdi, type GiderOdeSonuc, type GiderSonuc, type OdenecekFiltre,
  type OdenecekListesi, type TedarikciOzet,
} from "./gider-yonetim";

export async function tedarikciler(): Promise<Sonuc<{ tedarikciler: TedarikciOzet[] }>> {
  return sar("tedarikciler", async () => ({ tedarikciler: await tedarikcilerCekirdek() }));
}
export async function giderGruplari(): Promise<Sonuc<{ gruplar: GiderGrubuOzet[] }>> {
  return sar("giderGruplari", async () => ({ gruplar: await gruplarCekirdek() }));
}
export async function giderGrubuEkle(g: { ad: string; ustGrupId?: string; altAd?: string; kalemKodu?: "ELEKTRIK" | "SU" | "DOGALGAZ" | "YAKIT" | "DIGER"; hesapKod?: string }): Promise<Sonuc<{ grup: GiderGrubuOzet }>> {
  return sarY("giderGrubuEkle", () => grupEkleCekirdek(g), "gider.gir");
}
export async function giderGrubuAdlandir(g: { id: string; ad: string }): Promise<Sonuc<{ grup: GiderGrubuOzet }>> {
  return sarY("giderGrubuAdlandir", () => adlandirCekirdek(g), "gider.gir");
}
export async function giderGrubuDurum(g: { id: string; aktif: boolean }): Promise<Sonuc<{ grup: GiderGrubuOzet }>> {
  return sarY("giderGrubuDurum", () => durumCekirdek(g), "gider.gir");
}
export async function tedarikciEkle(g: { ad: string; tur: "FIRMA" | "PERSONEL"; giderGrubuId?: string; vergiNoSahte?: string; ibanSahte?: string }): Promise<Sonuc<{ tedarikci: TedarikciOzet }>> {
  return sarY("tedarikciEkle", () => ekleCekirdek(g), "gider.gir");
}
export async function giderKaydet(g: GiderGirdi): Promise<Sonuc<{ sonuc: GiderSonuc }>> {
  return sarY("giderKaydet", async () => ({ sonuc: await kaydetCekirdek(g) }), "gider.gir");
}
export async function giderOde(g: GiderOdeGirdi): Promise<Sonuc<{ sonuc: GiderOdeSonuc }>> {
  return sarY("giderOde", async () => ({ sonuc: await odeCekirdek(g) }), "gider.onayla");
}
export async function giderOdemeIptal(giderOdemeId: string, gerekce: string): Promise<Sonuc<{ tersFisId: string; tersFisNo: number; kalanKurus: number }>> {
  return sarY("giderOdemeIptal", () => odemeIptalCekirdek(giderOdemeId, gerekce), "duzeltme.karar");
}
export async function odenecekler(f?: OdenecekFiltre): Promise<Sonuc<{ liste: OdenecekListesi }>> {
  return sar("odenecekler", async () => ({ liste: await odenecekCekirdek(f) }));
}
/** ADAPTÖR: fatura onayı sonrası çağrılır (bkz. gider-yonetim.ts faturaDagitimiFisle). */
export async function faturaDagitimiFisle(giderId: string): Promise<Sonuc<{ sonuc: FaturaFisSonuc }>> {
  return sarY("faturaDagitimiFisle", async () => ({ sonuc: await faturaCekirdek(giderId) }), "gider.gir");
}
