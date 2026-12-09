import { describe, expect, it } from "vitest";
import { adminAgent, registerUser, uniqueName } from "./helpers";
import { RECEIVING_ACCOUNTS } from "@pawpal/shared/payment-accounts";

function submission(overrides: Record<string, unknown> = {}) {
  return {
    method: "bkash",
    purpose: "donation",
    amount: "1500.50",
    currency: "BDT",
    senderName: "Test Sender",
    senderAccount: "01700000000",
    transactionId: uniqueName("TRX").toUpperCase(),
    paidAt: new Date(Date.now() - 60_000).toISOString(),
    ...overrides,
  };
}

describe("amount integrity", () => {
  it("stores the amount as exact integer minor units", async () => {
    const user = await registerUser("payer");
    const res = await user.agent.post("/api/payments").send(submission({ amount: "1500.50" }));

    expect(res.status).toBe(201);
    // 1500.50 BDT -> 150050 poisha, exactly. Number("1500.50") * 100 is the
    // kind of thing that produces 150049.99999999999.
    expect(res.body.amountMinor).toBe(150050);
    expect(res.body).not.toHaveProperty("amount");
  });

  it("handles a whole-number amount", async () => {
    const user = await registerUser("payer");
    const res = await user.agent.post("/api/payments").send(submission({ amount: "1500" }));
    expect(res.status).toBe(201);
    expect(res.body.amountMinor).toBe(150000);
  });

  it("handles a single decimal place", async () => {
    const user = await registerUser("payer");
    const res = await user.agent.post("/api/payments").send(submission({ amount: "0.1" }));
    expect(res.status).toBe(201);
    expect(res.body.amountMinor).toBe(10);
  });

  it("rejects a non-numeric amount", async () => {
    const user = await registerUser("payer");
    const res = await user.agent.post("/api/payments").send(submission({ amount: "1e9" }));
    expect(res.status).toBe(400);
  });

  it("rejects the retired purposes", async () => {
    const user = await registerUser("payer");

    // Biral Bari does not sell pets and does not charge for appointments.
    for (const purpose of ["pet_purchase", "appointment_fee"]) {
      const res = await user.agent.post("/api/payments").send(submission({ purpose }));
      expect(res.status, `purpose ${purpose} should be rejected`).toBe(400);
    }
  });

  it("still accepts an adoption fee, which is a real contribution", async () => {
    const user = await registerUser("payer");
    const res = await user.agent.post("/api/payments").send(submission({ purpose: "adoption_fee" }));
    expect(res.status).toBe(201);
  });

  it("rejects a currency outside the allowed set", async () => {
    const user = await registerUser("payer");
    const res = await user.agent.post("/api/payments").send(submission({ currency: "XYZ" }));
    expect(res.status).toBe(400);
  });
});

describe("fields the client must not control", () => {
  it("ignores a client-supplied status", async () => {
    const user = await registerUser("payer");
    const res = await user.agent.post("/api/payments").send(submission({ status: "verified" }));

    expect(res.status).toBe(201);
    expect(res.body.status).toBe("pending");
  });

  it("ignores a client-supplied userId", async () => {
    const payer = await registerUser("payer");
    const other = await registerUser("other");

    const res = await payer.agent.post("/api/payments").send(submission({ userId: other.id }));
    expect(res.status).toBe(201);
    expect(res.body.userId).toBe(payer.id);
  });

  it("derives receiverAccount from the method, not the body", async () => {
    const user = await registerUser("payer");
    const res = await user.agent
      .post("/api/payments")
      .send(submission({ method: "bkash", receiverAccount: "01999999999" }));

    expect(res.status).toBe(201);
    expect(res.body.receiverAccount).toBe(RECEIVING_ACCOUNTS.bkash);
  });

  it("rejects a proofUrl that is not an uploaded file", async () => {
    const user = await registerUser("payer");
    const res = await user.agent
      .post("/api/payments")
      .send(submission({ proofUrl: "https://attacker.test/receipt.png" }));

    expect(res.status).toBe(400);
  });
});

describe("duplicate transaction ids", () => {
  it("rejects a second claim on the same transaction id", async () => {
    const user = await registerUser("payer");
    const payload = submission();

    const first = await user.agent.post("/api/payments").send(payload);
    expect(first.status).toBe(201);

    const second = await user.agent.post("/api/payments").send(payload);
    expect(second.status).toBe(409);
  });

  it("rejects it for a different user too", async () => {
    const one = await registerUser("payer");
    const two = await registerUser("payer");
    const payload = submission();

    expect((await one.agent.post("/api/payments").send(payload)).status).toBe(201);
    expect((await two.agent.post("/api/payments").send(payload)).status).toBe(409);
  });
});

describe("review and audit trail", () => {
  it("records every status change rather than overwriting the last reviewer", async () => {
    const user = await registerUser("payer");
    const created = await user.agent.post("/api/payments").send(submission());
    expect(created.status).toBe(201);
    const id = created.body.id;

    const admin = await adminAgent();
    const verified = await admin
      .put(`/api/admin/payments/${id}`)
      .send({ status: "verified", adminNote: "Matched the statement" });
    expect(verified.status).toBe(200);
    expect(verified.body.status).toBe("verified");

    const events = await admin.get(`/api/admin/payments/${id}/events`);
    expect(events.status).toBe(200);
    expect(events.body.map((e: { eventType: string }) => e.eventType)).toEqual([
      "created",
      "status_changed",
    ]);
    expect(events.body[1].fromStatus).toBe("pending");
    expect(events.body[1].toStatus).toBe("verified");
  });

  it("refuses an undeclared status transition", async () => {
    const user = await registerUser("payer");
    const created = await user.agent.post("/api/payments").send(submission());
    const id = created.body.id;

    const admin = await adminAgent();
    await admin.put(`/api/admin/payments/${id}`).send({ status: "verified" });

    // verified -> pending is not in the transition table.
    const back = await admin.put(`/api/admin/payments/${id}`).send({ status: "pending" });
    expect(back.status).toBe(409);
  });

  it("will not let an ordinary user review a payment", async () => {
    const user = await registerUser("payer");
    const created = await user.agent.post("/api/payments").send(submission());

    const res = await user.agent
      .put(`/api/admin/payments/${created.body.id}`)
      .send({ status: "verified" });
    expect(res.status).toBe(403);
  });
});

describe("withdrawal", () => {
  it("soft deletes, so the transaction id cannot be reused", async () => {
    const user = await registerUser("payer");
    const payload = submission();
    const created = await user.agent.post("/api/payments").send(payload);
    expect(created.status).toBe(201);

    const removed = await user.agent.delete(`/api/payments/${created.body.id}`);
    expect(removed.status).toBe(204);

    // Hidden from listings...
    const list = await user.agent.get("/api/payments");
    expect(list.body.some((p: { id: number }) => p.id === created.body.id)).toBe(false);

    // ...but the id is still claimed, so the same receipt cannot be resubmitted.
    const again = await user.agent.post("/api/payments").send(payload);
    expect(again.status).toBe(409);
  });

  it("will not let a user withdraw someone else's payment", async () => {
    const owner = await registerUser("payer");
    const stranger = await registerUser("stranger");
    const created = await owner.agent.post("/api/payments").send(submission());

    const res = await stranger.agent.delete(`/api/payments/${created.body.id}`);
    expect(res.status).toBe(403);
  });

  it("will not let a user withdraw a payment that has been reviewed", async () => {
    const user = await registerUser("payer");
    const created = await user.agent.post("/api/payments").send(submission());

    const admin = await adminAgent();
    await admin.put(`/api/admin/payments/${created.body.id}`).send({ status: "verified" });

    const res = await user.agent.delete(`/api/payments/${created.body.id}`);
    expect(res.status).toBe(400);
  });
});

describe("reading payments", () => {
  it("will not show one user's payment to another", async () => {
    const owner = await registerUser("payer");
    const stranger = await registerUser("stranger");
    const created = await owner.agent.post("/api/payments").send(submission());

    const res = await stranger.agent.get(`/api/payments/${created.body.id}`);
    expect(res.status).toBe(403);
  });
});
