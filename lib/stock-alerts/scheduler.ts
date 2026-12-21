import { isKafkaConfigured } from "./publisher";
import { processStockAlerts } from "./poller";

const DEFAULT_POLL_MINUTES = 10;
const FIRST_RUN_DELAY_MS = 60_000;

type Globals = typeof globalThis & { __stockAlertScheduler?: boolean };

/**
 * Starts the back-in-stock check for this server process. Runs from
 * instrumentation.ts (Node runtime only). STOCK_ALERT_POLL_MINUTES=0 disables it.
 */
export function startStockAlertScheduler(): void {
  const g = globalThis as Globals;
  if (g.__stockAlertScheduler) return; // dev HMR / repeated register()

  const minutes = Number(process.env.STOCK_ALERT_POLL_MINUTES ?? DEFAULT_POLL_MINUTES);
  if (!Number.isFinite(minutes) || minutes <= 0) return;
  if (!isKafkaConfigured()) {
    console.log("[stock-alerts] KAFKA_BROKERS not set: back-in-stock scheduler disabled.");
    return;
  }
  g.__stockAlertScheduler = true;

  const run = async () => {
    try {
      const s = await processStockAlerts();
      if (s.inStock > 0 || s.failed > 0) {
        console.log(`[stock-alerts] products=${s.products} inStock=${s.inStock} notified=${s.notified} failed=${s.failed}`);
      }
    } catch (error) {
      console.error("[stock-alerts] run failed:", error instanceof Error ? error.message : error);
    }
  };

  setTimeout(() => {
    void run();
    setInterval(() => void run(), minutes * 60_000).unref();
  }, FIRST_RUN_DELAY_MS).unref();

  console.log(`[stock-alerts] scheduler started (every ${minutes} min).`);
}
