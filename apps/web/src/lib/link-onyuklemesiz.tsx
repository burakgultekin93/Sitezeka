// V3-D4: next/link varsayılanı "kendiliğinden ön yükleme (prefetch)" idi. Üretim derlemesinde ön yüklenmiş (yarım çözülmüş)
// sayfa verisiyle yapılan gezinme / yazma sonrası router güncellemesi, ilgisiz bir sonraki güncellemeye kadar ekrana
// yansımıyordu (e2e: "Temizle" bağlantısı, icra ön bilgi formu...). Ayrıca 0,1 CPU'lu Render demosunda her yazmadan sonra
// ~25 menü bağlantısı yeniden ön yükleniyordu (gereksiz yük).
// next.config.mjs, "next/link" içe aktarmasını bu dosyaya yönlendirir; açıkça `prefetch` verilen yerler etkilenmez.
import * as React from "react";
import NextLink from "next/dist/client/link";

type Ozellikler = React.ComponentProps<typeof NextLink>;

const Link = React.forwardRef<HTMLAnchorElement, Ozellikler>(function Link({ prefetch, ...rest }, ref) {
  return <NextLink ref={ref} prefetch={prefetch ?? false} {...rest} />;
});

export default Link;
