export const TEMA_ANAHTAR = "sz-tema";

/** Sayfa boyanmadan önce kayıtlı temayı uygular (renk yanıp sönmesin). Kök layout <head> içine konur. */
export const TEMA_BETIGI = `try{var t=localStorage.getItem("${TEMA_ANAHTAR}");if(t&&t!=="deniz")document.documentElement.setAttribute("data-tema",t)}catch(e){}`;
