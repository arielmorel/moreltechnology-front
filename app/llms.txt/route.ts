import { getAllPosts } from "@/lib/blog";
import { SALES_EMAIL, SUPPORT_EMAIL } from "@/lib/contact";

const SITE = "https://moreltechnologyrd.com";

// Regenerate hourly so new blog posts appear without a redeploy.
export const revalidate = 3600;

// llms.txt: a plain-markdown summary of the site for AI assistants and answer engines.
// Facts here mirror what the site already states publicly (JSON-LD, /faq, /politicas/*,
// /tienda/*); keep them in sync when those change.
export async function GET() {
  const posts = getAllPosts()
    .map((post) => `- [${post.title}](${SITE}/blog/${post.slug}): ${post.description}`)
    .join("\n");

  const body = `# Morel Technology

> Tienda de laptops nuevas y usadas certificadas en República Dominicana, con garantía por escrito, financiamiento y envíos a todo el país. Dos sucursales: Santo Domingo y Santiago. Atención y ventas por WhatsApp.

## Datos clave

- Idioma y moneda: español, precios en pesos dominicanos (RD$).
- Marcas: Lenovo, Dell, HP, ASUS, Acer, Apple, Razer.
- Garantía: por escrito, indicada en la ficha de cada equipo; por lo general 12 meses en laptops nuevas y 6 meses en usadas certificadas.
- Pagos: tarjetas de crédito y débito (Visa, MasterCard, American Express), efectivo y transferencia bancaria.
- Financiamiento: disponible con cédula y comprobante de ingresos.
- Envíos: a todas las provincias por MetroPac, Caribe Pack y BM Cargo; delivery por motorizado en Santo Domingo y Santiago.
- Devoluciones: no se realizan devoluciones de dinero; los problemas se gestionan bajo garantía.
- Horario de ambas sucursales: lunes a sábado, 9:00 AM a 7:00 PM.
- Correo de ventas: ${SALES_EMAIL}. Correo de soporte técnico: ${SUPPORT_EMAIL}.

## Sucursales

- [Santo Domingo](${SITE}/tienda/moreltechnology): El Edén de Villa Mella, Calle Ceuta frente a la Calle 7. Tel/WhatsApp: 809-617-5517.
- [Santiago](${SITE}/tienda/mts): Plaza Pamela 3, Carr. Buena Vista. Tel/WhatsApp: 809-421-5517.

## Páginas principales

- [Laptops](${SITE}/laptops): catálogo de laptops por marca y por uso.
- [Catálogo Santo Domingo](${SITE}/catalogo/moreltechnology): inventario con precios y disponibilidad.
- [Catálogo Santiago](${SITE}/catalogo/mts): inventario con precios y disponibilidad.
- [Ofertas](${SITE}/ofertas)
- [Financiamiento](${SITE}/financiamiento)
- [Envíos](${SITE}/envios)
- [Métodos de pago](${SITE}/metodos-de-pago)
- [Preguntas frecuentes](${SITE}/faq)
- [Recomendador de laptops](${SITE}/recomendador)
- [Nosotros](${SITE}/nosotros)
- [Contacto](${SITE}/contacto)

## Políticas

- [Garantía](${SITE}/politicas/garantia)
- [Envíos](${SITE}/politicas/envios)
- [Devoluciones](${SITE}/politicas/devoluciones)

## Guías y reviews (blog)

${posts}
`;

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
