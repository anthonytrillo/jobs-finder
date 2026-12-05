export function whatsappShareUrl(pageUrl: string): string {
  const withoutHash = pageUrl.split("#")[0] ?? pageUrl;
  const clean = withoutHash.split("?")[0] ?? withoutHash;
  const text = `Ofertas de trabajo en La Plata, directo a tu mail y gratis: ${clean}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
