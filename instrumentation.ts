export async function register() {
  // Timers and Kafka need the Node.js runtime (not Edge).
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const { startStockAlertScheduler } = await import("./lib/stock-alerts/scheduler");
  startStockAlertScheduler();
}
