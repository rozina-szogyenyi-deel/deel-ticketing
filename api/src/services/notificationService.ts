/**
 * Notification service — stub for MVP.
 *
 * In production this would dispatch to Deel Inbox / email / Slack.
 * For now it just logs to console so the wiring is in place.
 */
export function notify(
  event: string,
  payload: Record<string, unknown>
): void {
  console.log(`[NOTIFY] ${event}`, JSON.stringify(payload));
}
