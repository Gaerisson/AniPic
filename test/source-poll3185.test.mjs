import { test } from "node:test";
import assert from "node:assert/strict";
import { sourceTestPollDone } from "../src/source-poll.js";

test("polling continues while the tracked source test runs", () => {
  assert.equal(
    sourceTestPollDone({ job: { id: "a", state: "running" } }, "a"),
    false,
  );
});
test("polling stops when the tracked test finishes", () => {
  assert.equal(
    sourceTestPollDone({ job: { id: "a", state: "done" } }, "a"),
    true,
  );
});
test("polling stops when the tracked test is gone or replaced", () => {
  // Previously the page polled every 1.5 s forever in this case.
  assert.equal(sourceTestPollDone({ job: null }, "a"), true);
  assert.equal(
    sourceTestPollDone({ job: { id: "b", state: "running" } }, "a"),
    true,
  );
});
