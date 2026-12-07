import test from "node:test";
import assert from "node:assert/strict";
import "../../../public/goal-tracker/model.js";

const model = globalThis.PlannerModel;

function memoryStorage() {
  const data = new Map();
  return {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value)
  };
}

function makeHierarchy(store) {
  const month = store.add({ level: "month", title: "Write a book", date: "2027-01-02" });
  const week = store.add({ level: "week", title: "Draft chapter one", date: "2026-12-31",
    parentId: month.id });
  const first = store.add({ level: "day", title: "Outline", date: "2026-12-31",
    parentId: week.id, time: "09:30" });
  const second = store.add({ level: "day", title: "Write", date: "2027-01-01", parentId: week.id });
  return { month, week, first, second };
}

test("calendar arithmetic across leap years, daylight saving changes, and New Year", () => {
  assert.equal(model.periodStart("week", "2027-01-03"), "2026-12-28");
  assert.equal(model.weekday("2026-12-07"), 0);
  assert.equal(model.daysInMonth("2028-02-12"), 29);
  assert.equal(model.shift("month", "2028-01-31", 1), "2028-02-29");
  assert.equal(model.shift("week", "2027-03-13", 1), "2027-03-20");
  assert.equal(model.addDays("2027-11-07", 1), "2027-11-08");
  assert.equal(model.today(new Date(2026, 11, 7, 0, 15)), "2026-12-07");
  assert.throws(() => model.periodStart("month", "2027-02-29"));
});

test("week may belong to either overlapping month and weekly schedule includes the full week", () => {
  const store = model.open({ storage: null });
  const { month, week, second } = makeHierarchy(store);
  const december = store.add({ level: "month", title: "December", date: "2026-12-01" });
  store.add({ level: "month", title: "February", date: "2027-02-01" });
  assert.deepEqual(store.parentsFor("week", week.date).map(entry => entry.id), [month.id, december.id]);
  assert.deepEqual(store.parentsFor("day", second.date).map(entry => entry.id), [week.id]);
  assert.equal(store.itemsFor("week", second.date)[0].id, week.id);
  assert.equal(store.get(week.id).date, "2026-12-28");
  assert.throws(() => store.update(week.id, { parentId: week.id, done: true }));
  assert.throws(() => store.update(second.id, { parentId: month.id }));
});

test("leaf completion rolls up and checking a parent updates every leaf", () => {
  const store = model.open({ storage: null });
  const { month, week, first, second } = makeHierarchy(store);
  store.toggle(first.id);
  assert.deepEqual(store.progress(month.id), { done: 1, total: 2, complete: false });
  store.toggle(week.id);
  assert.equal(store.get(second.id).done, true);
  assert.equal(store.get(month.id).done, true);
  store.toggle(month.id);
  assert.equal(store.get(first.id).done, false);
  assert.equal(store.get(second.id).done, false);
});

test("moving or deleting a parent keeps the tasks and undo restores their links", () => {
  const store = model.open({ storage: null });
  const { month, week, first, second } = makeHierarchy(store);
  store.update(week.id, { date: "2027-03-01" });
  assert.equal(store.get(week.id).parentId, null);
  assert.equal(store.get(first.id).parentId, null);
  assert.equal(store.get(second.id).parentId, null);
  store.undo();
  assert.equal(store.children(month.id)[0].id, week.id);
  store.remove(week.id);
  assert.equal(store.get(first.id).parentId, null);
  assert.equal(store.get(week.id), null);
  assert.equal(store.undo(), true);
  assert.equal(store.get(first.id).parentId, week.id);
  assert.equal(store.canUndo(), false);
});

test("keeps the previous planner when a write or import fails", () => {
  const storage = memoryStorage();
  const store = model.open({ storage });
  const item = store.add({ level: "day", date: "2026-12-07", title: "Save a task" });
  const before = store.snapshot();
  const duplicate = { version: 1, items: [item, item] };
  assert.throws(() => store.replace(duplicate));
  storage.setItem = () => { throw new Error("Disk full"); };
  assert.throws(() => store.toggle(item.id), /could not save/);
  assert.deepEqual(store.snapshot(), before);
  assert.deepEqual(model.open({ storage }).snapshot(), before);
  const clone = model.open({ storage: null });
  clone.replace(before);
  assert.deepEqual(clone.snapshot(), before);
});

test("reads changes from another tab before writing and does not undo another tab's edit", () => {
  const storage = memoryStorage();
  const a = model.open({ storage });
  const b = model.open({ storage });
  const first = a.add({ level: "day", date: "2026-12-07", title: "Task A" });
  const second = b.add({ level: "day", date: "2026-12-07", title: "Task B" });
  assert.equal(a.undo(), false);
  assert.deepEqual(a.all().map(item => item.id), [first.id, second.id]);
  a.toggle(first.id);
  assert.equal(b.reload(), true);
  assert.equal(b.get(first.id).done, true);
});

test("preserves malformed stored data and avoids reseeding a saved empty planner", () => {
  const storage = memoryStorage();
  storage.setItem(model.storageKey, "broken");
  assert.throws(() => model.open({ storage }), /Could not read/);
  assert.equal(storage.getItem(model.storageKey), "broken");
  storage.setItem(model.storageKey, JSON.stringify({ version: 1, items: [] }));
  const seed = [{ id: "sample", level: "day", date: "2026-12-07", title: "Example" }];
  assert.deepEqual(model.open({ storage, seed }).all(), []);
});
