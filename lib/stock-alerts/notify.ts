import { prisma } from "@/lib/db";
import type { StockNotification } from "@prisma/client";
import { publishBackInStock } from "./publisher";
import { resolveAlertProduct, type ResolvedAlertProduct } from "./product";

export interface SendResult {
  ok: boolean;
  message: string;
}

/**
 * Emails the customer that the product is available and marks the request as
 * NOTIFIED, but only once Kafka has accepted the message (so a failure leaves it
 * PENDING and the scheduler retries). The eventId is derived from the request, so
 * a retry after a half-finished attempt does not send a second email.
 */
export async function sendBackInStock(
  notification: StockNotification,
  knownProduct?: ResolvedAlertProduct | null
): Promise<SendResult> {
  const product = knownProduct ?? (await resolveAlertProduct(notification.productId, notification.branch));
  if (!product) return { ok: false, message: "El producto no se encontró en el catálogo." };
  if (product.quantity <= 0) return { ok: false, message: "El producto sigue agotado." };

  const result = await publishBackInStock(
    {
      id: notification.id,
      stamp: notification.updatedAt.toISOString(),
      customerEmail: notification.customerEmail,
      customerName: notification.customerName,
    },
    product
  );
  if (!result.ok) return { ok: false, message: result.message };

  await prisma.stockNotification.update({
    where: { id: notification.id },
    data: { status: "NOTIFIED", notifiedAt: new Date() },
  });
  return { ok: true, message: "Aviso enviado al cliente." };
}
