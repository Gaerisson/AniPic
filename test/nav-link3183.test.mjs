import { test } from "node:test";
import assert from "node:assert/strict";
import { handleNavClick } from "../src/nav-click.js";

const click = (extra = {}) => {
  const e = { button: 0, prevented: false, ...extra };
  e.preventDefault = () => (e.prevented = true);
  return e;
};

test("a link without handler keeps its native hash navigation", () => {
  // The SPA sync alert button (#sync) had no onClick and did nothing.
  const e = click();
  handleNavClick(e, undefined);
  assert.equal(e.prevented, false);
});
test("a link with handler is routed in-app", () => {
  const e = click();
  let called = 0;
  handleNavClick(e, () => called++);
  assert.equal(e.prevented, true);
  assert.equal(called, 1);
});
test("modified clicks still open a new tab", () => {
  const e = click({ ctrlKey: true });
  let called = 0;
  handleNavClick(e, () => called++);
  assert.equal(e.prevented, false);
  assert.equal(called, 0);
});
