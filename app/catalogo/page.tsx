import { redirect } from "next/navigation";

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

// Keep the query string (?q=, ?category=, ...) when sending people to the default
// branch catalog; the WebSite SearchAction in the home JSON-LD points at /catalogo?q=.
export default async function CatalogoPage({ searchParams }: PageProps) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams)) {
    if (Array.isArray(value)) value.forEach((v) => params.append(key, v));
    else if (value !== undefined) params.set(key, value);
  }
  const query = params.toString();
  redirect(`/catalogo/moreltechnology${query ? `?${query}` : ""}`);
}
