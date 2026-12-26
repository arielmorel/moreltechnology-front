import { prisma } from "@/lib/db";
import { sendBackInStock } from "./notify";
import { productKey, resolveAlertProduct } from "./product";

const MAX_PENDING_PER_RUN = 500;

export interface PollSummary {
  products: number;
  inStock: number;
  notified: number;
  failed: number;
}

let running = false;

/**
 * Checks stock (owned by NovusBill) for every product that has PENDING requests and
 * emails the waiting customers of the ones that are available again. Only products
 * with pending requests are queried, so the load stays proportional to the waitlist.
 */
export async function processStockAlerts(): Promise<PollSummary> {
  const summary: PollSummary = { products: 0, inStock: 0, notified: 0, failed: 0 };
  if (running) return summary;
  running = true;

  try {
    const pending = await prisma.stockNotification.findMany({
      where: { status: "PENDING" },
      orderBy: { createdAt: "asc" },
      take: MAX_PENDING_PER_RUN,
    });

    const groups = new Map<string, typeof pending>();
    for (const n of pending) {
      const key = productKey(n.productId, n.branch);
      groups.set(key, [...(groups.get(key) ?? []), n]);
    }
    summary.products = groups.size;

    for (const subscribers of groups.values()) {
      const first = subscribers[0];
      const product = await resolveAlertProduct(first.productId, first.branch);
      if (!product || product.quantity <= 0) continue;

      summary.inStock++;
      for (const subscriber of subscribers) {
        const result = await sendBackInStock(subscriber, product);
        if (result.ok) summary.notified++;
        else summary.failed++;
      }
    }

    return summary;
  } finally {
    running = false;
  }
}
