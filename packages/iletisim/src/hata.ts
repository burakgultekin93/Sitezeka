export class IletisimHatasi extends Error {
  constructor(mesaj: string) {
    super(mesaj);
    this.name = "IletisimHatasi";
  }
}
/** Şablonda bilinmeyen ya da verisi eksik parametre. */
export class ParametreHatasi extends IletisimHatasi {
  constructor(mesaj: string, readonly eksik: string[], readonly bilinmeyen: string[]) {
    super(mesaj);
    this.name = "ParametreHatasi";
  }
}
