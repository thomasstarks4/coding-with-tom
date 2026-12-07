import test from "node:test";
import assert from "node:assert/strict";
import "../../../public/goal-tracker/model.js";
import "../../../public/goal-tracker/transfer.js";

const { preview, applyPreview } = globalThis.PlannerTransfer;
const open = () => globalThis.PlannerModel.open({ storage: null });

test("transfer previews counts without saving, then replaces on confirmation and supports undo", () => {
  const from = open();
  const month = from.add({ level: "month", title: "Build a portfolio", date: "2026-12-01" });
  const week = from.add({ level: "week", title: "Publish a project", date: "2026-12-07", parentId: month.id });
  from.add({ level: "day", title: "Edit photos", date: "2026-12-08", parentId: week.id, time: "18:00", done: true });
  const to = open();
  to.add({ level: "day", title: "Existing entry", date: "2026-12-07" });
  const before = to.snapshot();
  const exportedText = JSON.stringify(from.snapshot());
  const pending = preview(exportedText, to);
  assert.deepEqual(pending.counts, { day: 1, week: 1, month: 1 });
  assert.equal(pending.previousCount, 1);
  assert.deepEqual(to.snapshot(), before);
  applyPreview(pending, to);
  assert.deepEqual(to.snapshot(), from.snapshot());
  assert.equal(to.get(month.id).done, true);
  assert.equal(to.undo(), true);
  assert.deepEqual(to.snapshot(), before);
});

test("bad input, oversized input and broken relationships leave the plan unchanged", () => {
  const store = open();
  const item = store.add({ level: "day", title: "Keep me", date: "2026-12-07" });
  const existing = store.snapshot();
  for (const bad of [
    "",
    "truncated{",
    " ".repeat(8 * 1024 * 1024 + 1),
    '{"version":2,"items":[]}',
    JSON.stringify({ version: 1, items: [{ level: "day" }] }),
    JSON.stringify({ version: 1, items: [{ ...item, parentId: "missing" }] })
  ]) {
    assert.throws(() => preview(bad, store));
    assert.deepEqual(store.snapshot(), existing);
  }
});

test("explicitly importing empty data can clear the plan, but a stale preview cannot replace newer changes", () => {
  const store = open();
  store.add({ level: "day", title: "First", date: "2026-12-07" });
  const empty = '{"version":1,"items":[]}';
  const pending = preview(empty, store);
  store.add({ level: "day", title: "Second", date: "2026-12-07" });
  assert.throws(() => applyPreview(pending, store), /changed after the preview/i);
  assert.equal(store.all().length, 2);
  applyPreview(preview(empty, store), store);
  assert.deepEqual(store.all(), []);
});
