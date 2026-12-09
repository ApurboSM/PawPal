/**
 * AniRBan Trust's receiving accounts — the single source of truth.
 *
 * These numbers decide where people send money, so they live in shared code and
 * are read by both the UI (to display) and the API (to stamp onto a payment
 * row). The API previously took `receiverAccount` from the request body, which
 * meant a crafted submission could record a receiving account the trust does
 * not own, on the one field whose whole purpose is to be the historical anchor.
 *
 * They are printed on the "Help Us Help Cats" poster in Robbie Bobbie Cat Café.
 * A stale number here means money lands in the wrong place — re-check with the
 * trust whenever they change.
 *
 * Rocket and Upay are placeholders kept only so older payments still render;
 * the trust does not list them, so they are not offered for new payments.
 */
export const RECEIVING_ACCOUNTS = {
  bkash: "01753049010",
  rocket: "01XXXXXXXXX-X",
  nagad: "01729202309",
  upay: "01XXXXXXXXX",
  bank: "1058658089001",
} as const satisfies Record<string, string>;

export type ReceivingMethod = keyof typeof RECEIVING_ACCOUNTS;

/** Methods a new payment may be submitted against. */
export const ACTIVE_METHODS: readonly ReceivingMethod[] = ["bkash", "nagad", "bank"];

export function receivingAccountFor(method: string): string | null {
  return RECEIVING_ACCOUNTS[method as ReceivingMethod] ?? null;
}
