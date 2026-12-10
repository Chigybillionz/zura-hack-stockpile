import assert from "node:assert/strict";
import { test } from "node:test";
import { createTransactionCommitter } from "./tradePinFlow.js";

test("a confirmed transaction is verified, saved, and completed only once", async () => {
  const committer = createTransactionCommitter();
  const events = [];
  let releaseAuthorization;
  const authorizationGate = new Promise((resolve) => {
    releaseAuthorization = resolve;
  });
  const transaction = { id: "tx-1" };

  const commit = () =>
    committer({
      authorize: async () => {
        events.push("verify");
        await authorizationGate;
      },
      save: async () => {
        events.push("save");
        return transaction;
      },
      onComplete: (entry) => {
        events.push(`home:${entry.id}`);
      },
    });

  const firstSubmission = commit();
  const duplicateSubmission = commit();
  releaseAuthorization();

  assert.deepEqual(await Promise.all([firstSubmission, duplicateSubmission]), [true, false]);
  assert.deepEqual(events, ["verify", "save", "home:tx-1"]);
  assert.equal(await commit(), false);
  assert.deepEqual(events, ["verify", "save", "home:tx-1"]);
});

test("a failed save can be retried without treating it as completed", async () => {
  const committer = createTransactionCommitter();
  const saveError = new Error("Save failed");

  await assert.rejects(
    committer({
      authorize: async () => {},
      save: async () => {
        throw saveError;
      },
      onComplete: () => assert.fail("failed saves must not navigate home"),
    }),
    saveError,
  );

  const completed = await committer({
    authorize: async () => {},
    save: async () => ({ id: "tx-2" }),
    onComplete: () => {},
  });

  assert.equal(completed, true);
});
