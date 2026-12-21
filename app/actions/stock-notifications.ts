"use server";

import { prisma } from "@/lib/db";
import type { StockNotification } from "@prisma/client";
import { resolveAlertProduct } from "@/lib/stock-alerts/product";
import { publishStockAlertConfirmed, publishStockAlertRequested } from "@/lib/stock-alerts/publisher";

/** Emails the owner and the customer about a new request. Never blocks or fails the signup. */
async function announceSubscription(record: StockNotification): Promise<void> {
  try {
    const product = await resolveAlertProduct(record.productId, record.branch);
    const fallback = { name: "un producto", slug: "", branch: record.branch };
    const target = product ?? fallback;
    const sub = {
      id: record.id,
      stamp: record.updatedAt.toISOString(),
      customerEmail: record.customerEmail,
      customerName: record.customerName,
    };
    await Promise.race([
      Promise.allSettled([publishStockAlertRequested(sub, target), publishStockAlertConfirmed(sub, target)]),
      new Promise((resolve) => setTimeout(resolve, 8000)),
    ]);
  } catch (error) {
    console.error("[stock-alerts] announcing subscription failed:", error instanceof Error ? error.message : error);
  }
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface NotifyResult {
  success: boolean;
  message: string;
}

export async function subscribeToStockNotification(
  productId: string,
  customerName: string | undefined,
  customerEmail: string,
  branch?: string
): Promise<NotifyResult> {
  try {
    const normalizedEmail = customerEmail.trim().toLowerCase();

    if (!EMAIL_REGEX.test(normalizedEmail)) {
      return { success: false, message: "Correo electrónico inválido" };
    }

    if (!productId || productId.trim() === "") {
      return { success: false, message: "ID de producto inválido" };
    }

    const existing = await prisma.stockNotification.findUnique({
      where: {
        productId_customerEmail: {
          productId,
          customerEmail: normalizedEmail,
        },
      },
    });

    if (existing) {
      if (existing.status === "NOTIFIED") {
        return {
          success: false,
          message: "Ya te notificamos sobre este producto. Revisa tu correo.",
        };
      }

      if (existing.status === "PENDING") {
        return {
          success: false,
          message: "Ya estás en la lista de espera para este producto.",
        };
      }

      // Re-activate if CANCELLED or FAILED
      const reactivated = await prisma.stockNotification.update({
        where: { id: existing.id },
        data: {
          status: "PENDING",
          customerName: customerName?.trim() || existing.customerName,
          notifiedAt: null,
        },
      });
      await announceSubscription(reactivated);

      return {
        success: true,
        message: "Te avisaremos por correo cuando este producto vuelva a estar disponible.",
      };
    }

    const created = await prisma.stockNotification.create({
      data: {
        productId,
        branch: branch || null,
        customerName: customerName?.trim() || undefined,
        customerEmail: normalizedEmail,
        status: "PENDING",
      },
    });
    await announceSubscription(created);

    return {
      success: true,
      message: "Te avisaremos por correo cuando este producto vuelva a estar disponible.",
    };
  } catch (error) {
    console.error("Error creating stock notification:", error);
    return {
      success: false,
      message: "Error al procesar tu solicitud. Intenta de nuevo.",
    };
  }
}
