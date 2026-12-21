import { createHash } from "crypto";
import type { KafkaConfig, Producer } from "kafkajs";
import { productUrl } from "@/lib/utils";

/**
 * Publishes "notify me when it's back in stock" emails to NovusNotification over
 * Kafka (contract: novusnotification/EMAIL_CONTRACT.md, source MORELTECHNOLOGY).
 *
 * NovusNotification is fire-and-forget: a successful publish means Kafka accepted
 * the request, not that the SMTP delivery happened. Failures end up in its dead
 * letter topic.
 */

export const NOTIFICATION_REQUESTED_TOPIC = "novuswise.notifications.requested.v1";
const SOURCE = "MORELTECHNOLOGY";
const SITE_URL = "https://moreltechnologyrd.com";

export type PublishResult =
  | { ok: true }
  | { ok: false; reason: "not-configured" | "publish-failed"; message: string };

export interface StockAlertSubscriber {
  /** StockNotification.id: part of the idempotency key. */
  id: string;
  /** StockNotification.updatedAt (ISO): a re-activated request is a new notification. */
  stamp: string;
  customerEmail: string;
  customerName?: string | null;
}

export interface StockAlertProduct {
  name: string;
  slug: string;
  branch?: string | null;
  /** Already formatted, e.g. "RD$ 25,000". */
  price?: string;
}

type EventType = "STOCK_ALERT_REQUESTED" | "STOCK_ALERT_CONFIRMED" | "PRODUCT_BACK_IN_STOCK";

/** RFC 4122 v5-style UUID from a seed, so re-publishing the same request dedupes downstream. */
export function deterministicEventId(seed: string): string {
  const hash = createHash("sha1").update(`moreltechnologyrd:${seed}`).digest();
  hash[6] = (hash[6] & 0x0f) | 0x50;
  hash[8] = (hash[8] & 0x3f) | 0x80;
  const hex = hash.subarray(0, 16).toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

export function absoluteProductUrl(product: Pick<StockAlertProduct, "slug" | "branch">): string {
  return `${SITE_URL}${productUrl(product.slug, product.branch ?? undefined)}`;
}

function trimName(value: string, max: number): string {
  return value.trim().slice(0, max);
}

// --- Kafka producer (lazy singleton) ------------------------------------------

type Globals = typeof globalThis & { __stockAlertProducer?: Promise<Producer> };

export function isKafkaConfigured(): boolean {
  return Boolean(process.env.KAFKA_BROKERS?.trim());
}

function kafkaConfig(): KafkaConfig {
  const mechanism = process.env.KAFKA_SASL_MECHANISM as "plain" | "scram-sha-256" | "scram-sha-512" | undefined;
  return {
    clientId: process.env.KAFKA_CLIENT_ID || "moreltechnologyrd",
    brokers: process.env.KAFKA_BROKERS!.split(",").map((b) => b.trim()).filter(Boolean),
    ssl: process.env.KAFKA_SSL_ENABLED === "true",
    connectionTimeout: 3000,
    requestTimeout: 10000,
    retry: { retries: 2 },
    ...(mechanism
      ? {
          sasl: {
            mechanism,
            username: process.env.KAFKA_SASL_USERNAME ?? "",
            password: process.env.KAFKA_SASL_PASSWORD ?? "",
          } as KafkaConfig["sasl"],
        }
      : {}),
  };
}

function getProducer(): Promise<Producer> {
  const g = globalThis as Globals;
  if (!g.__stockAlertProducer) {
    g.__stockAlertProducer = (async () => {
      const { Kafka } = await import("kafkajs");
      // Idempotent + single in-flight request, and never auto-create topics: a typo
      // must fail loudly (same settings as the contract's reference producer).
      const producer = new Kafka(kafkaConfig()).producer({
        idempotent: true,
        maxInFlightRequests: 1,
        allowAutoTopicCreation: false,
      });
      await producer.connect();
      return producer;
    })().catch((error) => {
      g.__stockAlertProducer = undefined; // retry on the next call
      throw error;
    });
  }
  return g.__stockAlertProducer;
}

async function publish(
  eventType: EventType,
  eventId: string,
  recipient: { email: string; name?: string | null },
  payload: Record<string, string | undefined>
): Promise<PublishResult> {
  if (!isKafkaConfigured()) {
    return { ok: false, reason: "not-configured", message: "Kafka no está configurado (KAFKA_BROKERS)." };
  }

  const event = {
    eventId,
    eventType,
    schemaVersion: 1,
    source: SOURCE,
    tenantId: null,
    channel: "EMAIL",
    recipient: {
      email: recipient.email.trim(),
      ...(recipient.name?.trim() ? { name: trimName(recipient.name, 200) } : {}),
    },
    locale: "es",
    payload: Object.fromEntries(Object.entries(payload).filter(([, v]) => v !== undefined && v !== "")),
    createdAt: new Date().toISOString(),
    correlationId: `stock-alert-${eventId}`,
  };

  try {
    const producer = await getProducer();
    await producer.send({
      topic: NOTIFICATION_REQUESTED_TOPIC,
      acks: -1,
      messages: [{ key: eventId, value: JSON.stringify(event) }],
    });
    return { ok: true };
  } catch (error) {
    // Never log the payload: it carries the customer's email.
    console.error(`[stock-alerts] publishing ${eventType} ${eventId} failed:`, error instanceof Error ? error.message : error);
    return { ok: false, reason: "publish-failed", message: "No se pudo publicar el aviso en Kafka." };
  }
}

// --- Events -------------------------------------------------------------------

/** To the store owner: a customer asked to be told when the product is back. */
export function publishStockAlertRequested(sub: StockAlertSubscriber, product: StockAlertProduct): Promise<PublishResult> {
  const adminEmail = process.env.STOCK_ALERT_ADMIN_EMAIL?.trim();
  if (!adminEmail) {
    return Promise.resolve({
      ok: false,
      reason: "not-configured",
      message: "STOCK_ALERT_ADMIN_EMAIL no está configurado.",
    });
  }
  return publish(
    "STOCK_ALERT_REQUESTED",
    deterministicEventId(`requested:${sub.id}:${sub.stamp}`),
    { email: adminEmail },
    {
      productName: trimName(product.name, 200),
      productUrl: absoluteProductUrl(product),
      customerEmail: sub.customerEmail,
      customerName: sub.customerName ? trimName(sub.customerName, 120) : undefined,
      requestedAt: sub.stamp,
    }
  );
}

/** To the customer: "we'll let you know". */
export function publishStockAlertConfirmed(sub: StockAlertSubscriber, product: StockAlertProduct): Promise<PublishResult> {
  return publish(
    "STOCK_ALERT_CONFIRMED",
    deterministicEventId(`confirmed:${sub.id}:${sub.stamp}`),
    { email: sub.customerEmail, name: sub.customerName },
    {
      userName: sub.customerName ? trimName(sub.customerName, 120) : undefined,
      productName: trimName(product.name, 200),
      productUrl: absoluteProductUrl(product),
    }
  );
}

/** To the customer: the product is available again. */
export function publishBackInStock(sub: StockAlertSubscriber, product: StockAlertProduct): Promise<PublishResult> {
  return publish(
    "PRODUCT_BACK_IN_STOCK",
    deterministicEventId(`back-in-stock:${sub.id}:${sub.stamp}`),
    { email: sub.customerEmail, name: sub.customerName },
    {
      userName: sub.customerName ? trimName(sub.customerName, 120) : undefined,
      productName: trimName(product.name, 200),
      productUrl: absoluteProductUrl(product),
      price: product.price ? trimName(product.price, 40) : undefined,
    }
  );
}
