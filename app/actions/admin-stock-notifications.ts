"use server";

import { prisma } from "@/lib/db";
import { isAuthenticated } from "@/lib/admin-auth";
import { sendBackInStock } from "@/lib/stock-alerts/notify";
import { productKey, resolveAlertProduct } from "@/lib/stock-alerts/product";
import { StockNotificationStatus } from "@prisma/client";

type NotificationWithCounts = {
  notifications: Array<{
    id: string;
    productId: string;
    branch: string | null;
    customerName: string | null;
    customerEmail: string;
    status: StockNotificationStatus;
    notifiedAt: Date | null;
    createdAt: Date;
  }>;
  /** Live product data keyed by productKey(productId, branch); missing key = product not found in the catalog. */
  products: Record<string, NotificationProduct>;
  total: number;
  pendingCount: number;
  notifiedCount: number;
  cancelledCount: number;
  failedCount: number;
};

export type NotificationProduct = {
  name: string;
  slug: string;
  branch: string | null;
  quantity: number;
};

/** Looks up each distinct (product, branch) once; we only store the product id with the request. */
async function resolveProducts(
  items: Array<{ productId: string; branch: string | null }>
): Promise<Record<string, NotificationProduct>> {
  const unique = [...new Map(items.map((i) => [productKey(i.productId, i.branch), i])).entries()].slice(0, 100);
  const entries = await Promise.all(
    unique.map(async ([key, item]) => {
      const product = await resolveAlertProduct(item.productId, item.branch);
      return product ? ([key, { name: product.name, slug: product.slug, branch: product.branch ?? null, quantity: product.quantity }] as const) : null;
    })
  );
  return Object.fromEntries(entries.filter((e): e is NonNullable<typeof e> => e !== null));
}

export async function getPendingStockNotificationCount(): Promise<number> {
  if (!(await isAuthenticated())) return 0;
  return prisma.stockNotification.count({ where: { status: "PENDING" } });
}

export async function getAdminStockNotifications(
  status?: StockNotificationStatus
): Promise<NotificationWithCounts> {
  if (!(await isAuthenticated())) throw new Error("Unauthorized");

  const where = status ? { status } : {};

  const [notifications, total, pendingCount, notifiedCount, cancelledCount, failedCount] =
    await Promise.all([
      prisma.stockNotification.findMany({
        where,
        orderBy: { createdAt: "desc" },
      }),
      prisma.stockNotification.count({ where: {} }),
      prisma.stockNotification.count({ where: { status: "PENDING" } }),
      prisma.stockNotification.count({ where: { status: "NOTIFIED" } }),
      prisma.stockNotification.count({ where: { status: "CANCELLED" } }),
      prisma.stockNotification.count({ where: { status: "FAILED" } }),
    ]);

  const products = await resolveProducts(notifications);

  return {
    notifications,
    products,
    total,
    pendingCount,
    notifiedCount,
    cancelledCount,
    failedCount,
  };
}

export async function updateStockNotificationStatus(
  id: string,
  newStatus: StockNotificationStatus
): Promise<{ success: boolean; message: string }> {
  if (!(await isAuthenticated())) {
    return { success: false, message: "No autorizado" };
  }

  try {
    const notification = await prisma.stockNotification.findUnique({
      where: { id },
    });

    if (!notification) {
      return { success: false, message: "Notificación no encontrada" };
    }

    // "Notified" means the customer really got the email: publish it (this also
    // sets the status) and report why when it cannot be sent.
    if (newStatus === "NOTIFIED") {
      const sent = await sendBackInStock(notification);
      return { success: sent.ok, message: sent.message };
    }

    await prisma.stockNotification.update({
      where: { id },
      data: { status: newStatus },
    });

    return { success: true, message: "Estado actualizado correctamente" };
  } catch (error) {
    console.error("Error updating stock notification:", error);
    return { success: false, message: "Error al actualizar el estado" };
  }
}
