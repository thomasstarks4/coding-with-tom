/* Shared by the website and the Android app. Calendar dates have no timezone. */
(function (root) {
  "use strict";

  const storageKey = "codingwithtom.goal-tracker.v1";
  const levels = ["day", "week", "month"];
  const maxItems = 5000;

  function checkLevel(level) {
    if (!levels.includes(level)) throw new Error("Choose a day, week, or month.");
  }

  function dateText(year, month, day) {
    return String(year).padStart(4, "0") + "-" +
      String(month).padStart(2, "0") + "-" + String(day).padStart(2, "0");
  }

  function keyFromUtc(date) {
    const year = date.getUTCFullYear();
    if (!Number.isInteger(year) || year < 1 || year > 9999) {
      throw new Error("Choose a date between years 0001 and 9999.");
    }
    return dateText(year, date.getUTCMonth() + 1, date.getUTCDate());
  }

  function asUtc(key) {
    if (typeof key !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(key)) {
      throw new Error("Choose a valid date.");
    }
    const date = new Date(key + "T12:00:00Z");
    if (keyFromUtc(date) !== key) throw new Error("Choose a valid date.");
    return date;
  }

  function today(now = new Date()) {
    return dateText(now.getFullYear(), now.getMonth() + 1, now.getDate());
  }

  function addDays(key, count) {
    if (!Number.isSafeInteger(count)) throw new Error("Use a whole number of days.");
    const date = asUtc(key);
    date.setUTCDate(date.getUTCDate() + count);
    return keyFromUtc(date);
  }

  function weekday(key) {
    return (asUtc(key).getUTCDay() + 6) % 7;
  }

  function daysInMonth(key) {
    const date = asUtc(key);
    date.setUTCMonth(date.getUTCMonth() + 1, 0);
    return date.getUTCDate();
  }

  function periodStart(level, key) {
    checkLevel(level);
    asUtc(key);
    if (level === "day") return key;
    if (level === "week") return addDays(key, -weekday(key));
    return key.slice(0, 7) + "-01";
  }

  function shift(level, key, amount) {
    checkLevel(level);
    if (!Number.isSafeInteger(amount)) throw new Error("Use a whole number of periods.");
    if (level !== "month") return addDays(key, amount * (level === "week" ? 7 : 1));
    const date = asUtc(key);
    const day = date.getUTCDate();
    date.setUTCMonth(date.getUTCMonth() + amount, 1);
    const end = daysInMonth(keyFromUtc(date));
    date.setUTCDate(Math.min(day, end));
    return keyFromUtc(date);
  }

  function validParent(child, parent) {
    if (child.level === "day" && parent.level === "week") {
      return periodStart("week", child.date) === parent.date;
    }
    if (child.level === "week" && parent.level === "month") {
      const start = asUtc(child.date).getTime();
      const monthStart = asUtc(parent.date).getTime();
      const dayMs = 86400000;
      return start < monthStart + daysInMonth(parent.date) * dayMs &&
        start + 7 * dayMs > monthStart;
    }
    return false;
  }

  function newId() {
    if (root.crypto && typeof root.crypto.randomUUID === "function") return root.crypto.randomUUID();
    return "g-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
  }

  function cleanItem(item) {
    if (!item || typeof item !== "object") throw new Error("Invalid planner entry.");
    const { id, level, parentId = null, done = false } = item;
    if (typeof id !== "string" || !/^[a-zA-Z0-9_-]{1,128}$/.test(id)) {
      throw new Error("Invalid entry ID.");
    }
    const date = periodStart(level, item.date);
    const title = typeof item.title === "string" ? item.title.trim() : "";
    if (!title || title.length > 200) throw new Error("Enter a title of 1 to 200 characters.");
    const time = item.time === undefined ? "" : item.time;
    if (typeof time !== "string" ||
        (time !== "" && (level !== "day" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)))) {
      throw new Error("Choose a valid time for the daily task.");
    }
    if (typeof done !== "boolean") throw new Error("Invalid completion state.");
    if (parentId !== null && typeof parentId !== "string") throw new Error("Invalid parent goal.");
    return { id, level, date, title, time, parentId, done };
  }

  function checkedItems(snapshot) {
    if (!snapshot || snapshot.version !== 1 || !Array.isArray(snapshot.items)) {
      throw new Error("The planner data format is not supported.");
    }
    if (snapshot.items.length > maxItems) throw new Error("The planner holds up to 5,000 entries.");
    const items = snapshot.items.map(cleanItem);
    const byId = new Map(items.map(item => [item.id, item]));
    if (byId.size !== items.length) throw new Error("Two entries have the same ID.");
    for (const item of items) {
      if (item.parentId === null) continue;
      const parent = byId.get(item.parentId);
      if (!parent || !validParent(item, parent)) {
        throw new Error("Choose a goal that includes this date.");
      }
    }
    return items;
  }

  function copy(items) {
    return items.map(item => ({ ...item }));
  }

  function find(items, id) {
    const item = items.find(entry => entry.id === id);
    if (!item) throw new Error("This entry no longer exists.");
    return item;
  }

  function indexItems(items) {
    const branches = new Map();
    for (const item of items) {
      if (!branches.has(item.parentId)) branches.set(item.parentId, []);
      branches.get(item.parentId).push(item);
    }
    return branches;
  }

  function countLeaves(item, branches) {
    const children = branches.get(item.id) || [];
    if (!children.length) return { done: Number(item.done), total: 1, complete: item.done };
    let done = 0;
    let total = 0;
    for (const child of children) {
      const counts = countLeaves(child, branches);
      done += counts.done;
      total += counts.total;
    }
    return { done, total, complete: done === total };
  }

  function markBranch(item, branches, done) {
    item.done = done;
    for (const child of branches.get(item.id) || []) markBranch(child, branches, done);
  }

  function open(options = {}) {
    const storage = options.storage === undefined ? root.localStorage : options.storage;
    let items = [];
    let branches = new Map();
    let savedText;
    let previous = null;

    function load(next, raw) {
      items = next;
      branches = indexItems(items);
      savedText = raw;
    }

    function reload() {
      if (!storage) return false;
      const raw = storage.getItem(storageKey);
      if (raw === savedText) return false;
      let next = [];
      if (raw !== null) {
        try {
          next = checkedItems(JSON.parse(raw));
        } catch (error) {
          throw new Error("Could not read the saved planner. " + error.message);
        }
      }
      load(next, raw);
      previous = null;
      return true;
    }

    function save(next) {
      // Keep the old in-memory copy if validation or a device write fails.
      const checked = checkedItems({ version: 1, items: next });
      const raw = JSON.stringify({ version: 1, items: checked });
      if (storage) {
        if (storage.getItem(storageKey) !== savedText) {
          throw new Error("The planner changed in another tab. Refresh and try again.");
        }
        try {
          storage.setItem(storageKey, raw);
        } catch (error) {
          throw new Error("The device could not save this change. " + error.message);
        }
      }
      previous = items;
      load(checked, raw);
    }

    reload();
    if ((savedText === null || savedText === undefined) && options.seed && options.seed.length) {
      save(options.seed);
      previous = null;
    }

    function publicItem(item) {
      return { ...item, done: countLeaves(item, branches).complete };
    }

    function get(id) {
      const item = items.find(entry => entry.id === id);
      return item ? publicItem(item) : null;
    }

    function add(input) {
      reload();
      const item = cleanItem({ ...input, id: newId() });
      save([...items, item]);
      return get(item.id);
    }

    function update(id, patch) {
      reload();
      const next = copy(items);
      const item = find(next, id);
      const updated = cleanItem({ ...item, ...patch, id });
      if (updated.parentId && !Object.hasOwn(patch, "parentId")) {
        const parent = find(next, updated.parentId);
        if (!validParent(updated, parent)) updated.parentId = null;
      }
      if (updated.parentId !== null && !validParent(updated, find(next, updated.parentId))) {
        throw new Error("Choose a goal that includes this date.");
      }
      Object.assign(item, updated);
      for (const child of next) {
        if (child.parentId === id && !validParent(child, item)) child.parentId = null;
      }
      if (Object.hasOwn(patch, "done")) markBranch(item, indexItems(next), patch.done);
      save(next);
      return get(id);
    }

    function toggle(id) {
      reload();
      const next = copy(items);
      const item = find(next, id);
      const nextBranches = indexItems(next);
      markBranch(item, nextBranches, !countLeaves(item, nextBranches).complete);
      save(next);
      return get(id);
    }

    function remove(id) {
      reload();
      find(items, id);
      const next = items.filter(item => item.id !== id).map(item =>
        item.parentId === id ? { ...item, parentId: null } : item);
      save(next);
    }

    return {
      get, add, update, toggle, remove, reload,
      all: () => items.map(publicItem),
      itemsFor(level, key) {
        const start = periodStart(level, key);
        const list = items.filter(item => item.level === level && item.date === start);
        if (level === "day") list.sort((a, b) => (a.time || "99").localeCompare(b.time || "99"));
        return list.map(publicItem);
      },
      children: id => (branches.get(id) || []).map(publicItem),
      parentsFor(level, key) {
        const child = { level, date: periodStart(level, key) };
        return items.filter(parent => validParent(child, parent)).map(publicItem);
      },
      progress: id => countLeaves(find(items, id), branches),
      snapshot: () => ({ version: 1, items: copy(items) }),
      replace(snapshot) {
        reload();
        save(checkedItems(snapshot));
      },
      canUndo: () => previous !== null,
      undo() {
        reload();
        if (previous === null) return false;
        save(previous);
        previous = null;
        return true;
      }
    };
  }

  const api = { storageKey, open, today, periodStart, shift, addDays, weekday, daysInMonth };
  root.PlannerModel = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(globalThis);
