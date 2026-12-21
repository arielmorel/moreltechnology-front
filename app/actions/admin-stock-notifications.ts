"use server";

import { prisma } from "@/lib/db";
import { isAuthenticated } from "@/lib/admin-auth";
import { getProductById } from "@/lib/api";
import { StockNotificationStatus } from "@prisma/client";

type NotificationWithCounts = {
  notifications: Array<{
    id: string;
    productId: string;
    customerName: string | null;
    customerEmail: string;
    status: StockNotificationStatus;
    notifiedAt: Date | null;
    createdAt: Date;
  }>;
  /** Live product data keyed by productId; missing key = product not found in the catalog. */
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
  quantity: number;
};

/** Looks up each distinct product once (we only store the id with the request). */
async function resolveProducts(ids: string[]): Promise<Record<string, NotificationProduct>> {
  const unique = [...new Set(ids)].slice(0, 100);
  const entries = await Promise.all(
    unique.map(async (id) => {
      const product = await getProductById(id).catch(() => null);
      return product
        ? ([id, { name: product.name, slug: product.slug, quantity: product.quantity ?? 0 }] as const)
        : null;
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

  const products = await resolveProducts(notifications.map((n) => n.productId));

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

    await prisma.stockNotification.update({
      where: { id },
      data: {
        status: newStatus,
        ...(newStatus === "NOTIFIED" ? { notifiedAt: new Date() } : {}),
      },
    });

    return { success: true, message: "Estado actualizado correctamente" };
  } catch (error) {
    console.error("Error updating stock notification:", error);
    return { success: false, message: "Error al actualizar el estado" };
  }
}
