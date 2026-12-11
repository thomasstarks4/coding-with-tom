/* The same planner runs in a browser or in Capacitor's local WebView. */
(() => {
  "use strict";

  const model = window.PlannerModel;
  const byId = id => document.getElementById(id);
  const levels = ["day", "week", "month"];
  const names = { day: "Day", week: "Week", month: "Month" };
  const agendaNames = { day: "Daily tasks", week: "Weekly goals", month: "Monthly goals" };
  const singular = { day: "task", week: "weekly goal", month: "monthly goal" };
  const emptyHeadings = { day: "A clear page.", week: "An open week.", month: "An open month." };
  const emptyPrompts = {
    day: "Start with one thing you want to do.",
    week: "What would you like to finish this week?",
    month: "What would you like to work toward this month?"
  };
  const quickDrafts = new Map();
  const dialog = byId("editor");
  let store;
  let level = "day";
  let date = model.today();
  let editing = null;
  let returnFocus = null;
  let toastTimer = null;

  function node(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function button(action, className, text) {
    const element = node("button", className, text);
    element.type = "button";
    element.dataset.action = action;
    return element;
  }

  function icon(name) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    const use = document.createElementNS(svg.namespaceURI, "use");
    svg.setAttribute("class", "ico");
    svg.setAttribute("aria-hidden", "true");
    use.setAttribute("href", "#i-" + name);
    svg.append(use);
    return svg;
  }

  function draftKey() {
    return level + "/" + model.periodStart(level, date);
  }

  const formatters = new Map();
  function format(key, options) {
    const cacheKey = JSON.stringify(options);
    if (!formatters.has(cacheKey)) {
      formatters.set(cacheKey, new Intl.DateTimeFormat(undefined, { ...options, timeZone: "UTC" }));
    }
    return formatters.get(cacheKey).format(new Date(key + "T12:00:00Z"));
  }

  function weekLabel(key) {
    const start = model.periodStart("week", key);
    const end = model.addDays(start, 6);
    const includeYear = start.slice(0, 4) !== end.slice(0, 4);
    const leftFormat = { month: "short", day: "numeric" };
    if (includeYear) leftFormat.year = "numeric";
    const left = format(start, leftFormat);
    const right = start.slice(0, 7) === end.slice(0, 7)
      ? format(end, { day: "numeric" }) + ", " + end.slice(0, 4)
      : format(end, { month: "short", day: "numeric", year: "numeric" });
    return left + " – " + right;
  }

  function periodLabel(view, key) {
    if (view === "week") return weekLabel(key);
    if (view === "month") return format(key, { month: "long", year: "numeric" });
    return format(key, { month: "long", day: "numeric", year: "numeric" });
  }

  function notify(message, undo = false) {
    clearTimeout(toastTimer);
    byId("toast-message").textContent = message;
    byId("toast-undo").hidden = !undo;
    byId("toast").hidden = false;
    toastTimer = setTimeout(() => { byId("toast").hidden = true; }, undo ? 8000 : 6000);
  }

  function navigate(nextLevel, nextDate, addToHistory = true) {
    model.periodStart(nextLevel, nextDate);
    // Check that the entire displayed calendar is in range before changing the route.
    if (nextDate < "0002-01-01" || nextDate > "9998-12-31") {
      throw new Error("Choose a date between years 0002 and 9998.");
    }
    const newHash = "#" + nextLevel + "/" + nextDate;
    if (addToHistory && location.hash !== newHash) history.pushState(null, "", newHash);
    const moved = level !== nextLevel || date !== nextDate;
    level = nextLevel;
    date = nextDate;
    render();
    if (moved) {
      window.PlannerMotion?.transitionIn(byId("calendar").firstElementChild);
      window.PlannerMotion?.transitionIn(byId("items"));
    }
  }

  function readRoute() {
    if (dialog.open) dialog.close();
    const match = /^#(day|week|month)\/(\d{4}-\d{2}-\d{2})$/.exec(location.hash);
    try {
      if (match) { navigate(match[1], match[2], false); return; }
    } catch { /* A malformed shared link opens the current day. */ }
    navigate("day", model.today(), false);
  }

  function weekStrip(occupied) {
    const grid = node("div", "week-strip");
    const start = model.periodStart("week", date);
    const now = model.today();
    for (let i = 0; i < 7; i++) {
      const key = model.addDays(start, i);
      const cell = calendarButton(key, "week-day", occupied, now);
      cell.append(node("span", "week-day-name", format(key, { weekday: "short" })),
        node("span", "week-number", Number(key.slice(8))));
      grid.append(cell);
    }
    return grid;
  }

  function calendarButton(key, classes, occupied, now) {
    const cell = button("open-day", classes);
    cell.dataset.date = key;
    const count = occupied.get(key) || 0;
    const label = format(key, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
    cell.setAttribute("aria-label", "Open " + label + (count ? ", " + countLabel(count, "task") : ""));
    if (key === date) {
      cell.classList.add("selected");
      if (level === "day") cell.setAttribute("aria-current", "date");
    }
    if (now === key) cell.classList.add("day-today");
    if (count) cell.classList.add("has-items");
    return cell;
  }

  function monthGrid(occupied) {
    const grid = node("div", "month-grid");
    const first = model.periodStart("month", date);
    const start = model.periodStart("week", first);
    const cellCount = Math.ceil((model.weekday(first) + model.daysInMonth(date)) / 7) * 7;
    const now = model.today();
    for (let i = 0; i < 7; i++) {
      grid.append(node("span", "weekday-name", format(model.addDays(start, i), { weekday: "short" })));
    }
    for (let i = 0; i < cellCount; i++) {
      const key = model.addDays(start, i);
      const cell = calendarButton(key, "month-day", occupied, now);
      if (key.slice(0, 7) !== first.slice(0, 7)) cell.classList.add("outside");
      cell.textContent = Number(key.slice(8));
      grid.append(cell);
    }
    return grid;
  }

  function countLabel(count, noun) {
    return count + " " + noun + (count === 1 ? "" : "s");
  }

  function render() {
    const entries = store.itemsFor(level, date);
    const occupied = new Map();
    for (const item of store.all()) {
      if (item.level === "day") occupied.set(item.date, (occupied.get(item.date) || 0) + 1);
    }
    for (const tab of document.querySelectorAll("[data-level]")) {
      if (tab.dataset.level === level) tab.setAttribute("aria-current", "page");
      else tab.removeAttribute("aria-current");
    }
    byId("add-label").textContent = level === "day" ? "Add task" : "Add goal";
    const dayTitle = date === model.today() ? "Today’s" : format(date, { weekday: "long" }) + "’s";
    const header = level === "day" ? dayTitle : level === "week" ? "Weekly" : "Monthly";
    byId("period-title").replaceChildren(header + " ", node("em", "", "plan"));
    byId("period-kicker").textContent = level === "day" ? format(date, { weekday: "long", month: "long", day: "numeric" }) : periodLabel(level, date);
    byId("calendar-title").textContent = format(date, { month: "long", year: "numeric" });
    byId("jump-date").value = date;
    document.querySelector('[data-action="previous"]').setAttribute("aria-label", "Previous " + level);
    document.querySelector('[data-action="next"]').setAttribute("aria-label", "Next " + level);
    byId("calendar").replaceChildren(level === "month" ? monthGrid(occupied) : weekStrip(occupied));
    byId("agenda-title").textContent = agendaNames[level];
    byId("item-count").textContent = String(entries.length);
    byId("item-count").setAttribute("aria-label", countLabel(entries.length, level === "day" ? "task" : "goal"));
    const quick = byId("quick-title");
    quick.placeholder = level === "day" ? "Write a task…" : "Write a " + singular[level] + "…";
    quick.setAttribute("aria-label", "New " + singular[level] + " title");
    quick.value = quickDrafts.get(draftKey()) || "";
    byId("quick-submit").disabled = !quick.value.trim();
    byId("quick-submit").setAttribute("aria-label", "Save " + singular[level]);
    byId("quick-submit").title = "Save " + singular[level];
    renderAgenda(entries);
    renderProgress(entries);
    renderRelated();
    renderOverview();
  }

  function renderAgenda(entries) {
    const container = byId("items");
    container.replaceChildren();
    if (!entries.length) {
      const empty = node("div", "empty");
      const icon = node("span", "paper-icon");
      icon.setAttribute("aria-hidden", "true");
      empty.append(icon, node("h3", "", emptyHeadings[level]), node("p", "", emptyPrompts[level]));
      container.append(empty);
      return;
    }
    if (level === "day") {
      appendGroup(container, "Scheduled", entries.filter(item => item.time));
      appendGroup(container, "Anytime", entries.filter(item => !item.time));
    } else {
      appendGroup(container, "", entries);
    }
  }

  function appendGroup(container, heading, entries) {
    if (!entries.length) return;
    const group = node("div", "item-group");
    if (heading) group.append(node("h3", "", heading));
    for (const item of entries) {
      const row = node("div", "item-row");
      const toggle = button("toggle", "toggle-item");
      toggle.dataset.id = item.id;
      toggle.setAttribute("aria-pressed", String(item.done));
      toggle.setAttribute("aria-label", (item.done ? "Mark as open: " : "Mark complete: ") + item.title);
      toggle.append(node("span", "toggle-shape"));
      const content = node("div", "item-content");
      const title = button("edit", "item-title" + (item.done ? " is-done" : ""), item.title);
      title.dataset.id = item.id;
      title.setAttribute("aria-label", "Edit " + item.title);
      const meta = node("div", "item-meta");
      if (item.time) meta.append(node("span", "", timeLabel(item.time)));
      if (store.children(item.id).length) {
        const progress = store.progress(item.id);
        meta.append(node("span", "", progress.done + " of " + progress.total + " steps complete"));
      }
      const parent = item.parentId && store.get(item.parentId);
      if (parent) {
        const link = button("open-item", "parent-link", names[parent.level] + " goal · " + parent.title);
        link.dataset.id = parent.id;
        meta.append(link);
      }
      content.append(title);
      if (meta.childElementCount) content.append(meta);
      row.append(toggle, content);
      group.append(row);
    }
    container.append(group);
  }

  function timeLabel(value) {
    return new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit", timeZone: "UTC" })
      .format(new Date("2000-01-01T" + value + ":00Z"));
  }

  function renderProgress(entries) {
    const count = entries.filter(item => item.done).length;
    const percentage = entries.length ? Math.round(100 * count / entries.length) : 0;
    byId("progress-title").textContent = names[level] + " progress";
    byId("progress-number").textContent = String(percentage);
    const track = document.querySelector(".progress-track");
    track.setAttribute("aria-valuenow", String(percentage));
    track.firstElementChild.style.width = percentage + "%";
    byId("progress-note").textContent = entries.length
      ? count + " of " + countLabel(entries.length, level === "day" ? "task" : "goal") + " complete"
      : "No " + (level === "day" ? "tasks" : "goals") + " planned yet";
    window.PlannerLandscape?.setProgress(percentage / 100);
  }

  function renderRelated() {
    const wrap = byId("related");
    wrap.replaceChildren();
    for (const target of levels.filter(view => view !== level)) {
      const link = button("open-period", "related-link");
      link.dataset.view = target;
      const copy = node("span");
      copy.append(node("strong", "", agendaNames[target]), node("small", "", periodLabel(target, date)));
      const mark = node("span", "related-mark");
      mark.append(icon(target === "month" ? "peak" : target === "week" ? "flag" : "day"));
      const arrow = node("span", "chevron");
      arrow.setAttribute("aria-hidden", "true");
      link.append(mark, copy, arrow);
      wrap.append(link);
    }
  }

  function renderOverview() {
    const wrap = byId("overview");
    wrap.replaceChildren();
    byId("overview-card").hidden = level === "day";
    if (level === "day") return;
    if (level === "month") {
      byId("overview-title").textContent = "Weeks this month";
      const first = model.periodStart("month", date);
      const last = model.addDays(first, model.daysInMonth(first) - 1);
      for (let key = model.periodStart("week", first); key <= last; key = model.addDays(key, 7)) {
        const link = button("open-period", "related-link");
        link.dataset.view = "week";
        link.dataset.date = key < first ? first : key;
        const goalCount = store.itemsFor("week", key).length;
        let taskCount = 0;
        for (let i = 0; i < 7; i++) taskCount += store.itemsFor("day", model.addDays(key, i)).length;
        const copy = node("span");
        copy.append(node("strong", "", weekLabel(key)),
          node("small", "", countLabel(goalCount, "weekly goal") + " · " + countLabel(taskCount, "task")));
        const icon = node("span", "chevron");
        icon.setAttribute("aria-hidden", "true");
        link.append(copy, icon);
        wrap.append(link);
      }
      return;
    }
    byId("overview-title").textContent = "Weekly schedule";
    const start = model.periodStart("week", date);
    for (let i = 0; i < 7; i++) {
      const key = model.addDays(start, i);
      const items = store.itemsFor("day", key);
      if (!items.length) continue;
      const group = node("div", "overview-week");
      const dayLink = button("open-day", "overview-day", format(key, { weekday: "long", month: "short", day: "numeric" }));
      dayLink.dataset.date = key;
      group.append(dayLink);
      for (const item of items) {
        const prefix = item.time ? timeLabel(item.time) : "Anytime";
        const link = button("open-item", "overview-item", prefix + " · " + item.title + (item.done ? " · Complete" : ""));
        link.dataset.id = item.id;
        group.append(link);
      }
      wrap.append(group);
    }
    if (!wrap.childElementCount) wrap.append(node("p", "overview-note", "No daily tasks this week."));
  }

  function renderParents(selectedParent) {
    const select = byId("edit-parent");
    select.replaceChildren(new Option("No linked goal", ""));
    const key = byId("edit-date").value;
    if (editing.level === "month" || !key || !byId("edit-date").validity.valid) return;
    const candidates = store.parentsFor(editing.level, key);
    for (const item of candidates) {
      select.add(new Option(item.title + " · " + periodLabel(item.level, item.date), item.id));
    }
    if (candidates.some(parent => parent.id === selectedParent)) select.value = selectedParent;
  }

  function updateDateHint() {
    const key = byId("edit-date").value;
    const hint = byId("date-hint");
    hint.hidden = editing.level === "day" || !key || !byId("edit-date").validity.valid;
    if (!hint.hidden) hint.textContent = "Planning for " + periodLabel(editing.level, key) + ".";
  }

  function openEditor(item = null) {
    editing = { id: item ? item.id : null, level: item ? item.level : level };
    const scope = editing.level;
    byId("editor-heading").textContent = (item ? "Edit " : "Add ") + singular[scope];
    byId("edit-title").value = item ? item.title : quickDrafts.get(draftKey()) || "";
    byId("edit-options").open = Boolean(item && (item.time || item.parentId));
    byId("options-label").textContent = scope === "month" ? "Schedule" : "Schedule & link";
    // Weekly and monthly goals store the start of the period. Keep the day the user selected.
    byId("edit-date").value = item && item.date !== model.periodStart(scope, date) ? item.date : date;
    byId("edit-time").value = item ? item.time : "";
    byId("time-field").hidden = scope !== "day";
    byId("date-label").textContent = scope === "day" ? "Date" : "Date in this " + scope;
    byId("parent-field").hidden = scope === "month";
    byId("parent-label").textContent = scope === "day" ? "Linked weekly goal" : "Linked monthly goal";
    byId("save").textContent = item ? "Save changes" : (scope === "day" ? "Add task" : "Add goal");
    byId("delete").hidden = !item;
    byId("delete-confirm").hidden = true;
    byId("editor-error").hidden = true;
    byId("edit-title").setCustomValidity("");
    renderParents(item && item.parentId);
    updateDateHint();
    const linked = byId("linked-items");
    linked.replaceChildren();
    const children = item ? store.children(item.id) : [];
    if (children.length) {
      linked.append(node("p", "child-list-heading", scope === "week" ? "Linked tasks" : "Linked weekly goals"));
      const list = node("div", "child-list");
      for (const child of children) {
        const link = button("open-item", "child-link", child.title + " · " + periodLabel(child.level, child.date));
        link.dataset.id = child.id;
        list.append(link);
      }
      linked.append(list);
    }
    if (!dialog.open) {
      returnFocus = document.activeElement;
      dialog.showModal();
      window.PlannerMotion?.transitionIn(byId("edit-form"));
    }
    byId("edit-title").focus();
  }

  function showError(error) {
    const message = error.message || "The planner could not save this change.";
    if (!dialog.open) { notify(message); return; }
    byId("editor-error").textContent = message;
    byId("editor-error").hidden = false;
  }

  function changed(message, refresh = true) {
    if (refresh) render();
    notify(message, store.canUndo());
    window.dispatchEvent(new Event("goaltracker:change"));
  }

  function focusItem(id, action = "edit") {
    // IDs have already passed the model's strict validation.
    const control = document.querySelector('[data-action="' + action + '"][data-id="' + id + '"]');
    (control || byId("add")).focus({ preventScroll: true });
  }

  function handleAction(control) {
    const id = control.dataset.id;
    switch (control.dataset.action) {
      case "add": openEditor(); break;
      case "edit": openEditor(store.get(id)); break;
      case "open-item": {
        const item = store.get(id);
        if (item) {
          navigate(item.level, item.date);
          openEditor(item);
        }
        break;
      }
      case "open-day":
        navigate("day", control.dataset.date);
        byId("calendar").querySelector(".selected")?.focus({ preventScroll: true });
        break;
      case "open-period": navigate(control.dataset.view, control.dataset.date || date); break;
      case "previous": navigate(level, model.shift(level, date, -1)); break;
      case "next": navigate(level, model.shift(level, date, 1)); break;
      case "today": navigate(level, model.today()); break;
      case "close": dialog.close(); break;
      case "toggle": {
        const item = store.toggle(id);
        changed(item.done ? "Marked complete." : "Marked as open.");
        focusItem(id, "toggle");
        if (item.done) window.PlannerMotion?.complete(document.querySelector('[data-action="toggle"][data-id="' + id + '"]'));
        break;
      }
      case "delete":
        byId("delete-question").textContent = store.children(editing.id).length ?
          "Delete this goal? Its linked items will stay in your plan." : "Delete this " + singular[editing.level] + "?";
        byId("delete-confirm").hidden = false;
        byId("delete-confirm").querySelector("button").focus();
        break;
      case "keep": byId("delete-confirm").hidden = true; byId("delete").focus(); break;
      case "delete-confirm":
        store.remove(editing.id);
        dialog.close();
        changed("Deleted from your plan.");
        break;
      case "undo":
        if (store.undo()) changed("Change undone.");
        else notify("Undo is no longer available.");
        break;
      case "dismiss": byId("toast").hidden = true; break;
    }
  }

  document.addEventListener("click", event => {
    const control = event.target.closest("button");
    if (!control || !store || control.closest("#transfer-dialog")) return;
    try {
      if (control.dataset.level) navigate(control.dataset.level, date);
      else if (control.dataset.action) handleAction(control);
    } catch (error) { showError(error); }
  });

  byId("quick-title").addEventListener("input", event => {
    const value = event.target.value;
    if (value) quickDrafts.set(draftKey(), value);
    else quickDrafts.delete(draftKey());
    byId("quick-submit").disabled = !value.trim();
  });
  byId("quick-add").addEventListener("submit", event => {
    event.preventDefault();
    const title = byId("quick-title").value.trim();
    if (!store || !title) return;
    try {
      const item = store.add({ level, date, title });
      quickDrafts.delete(draftKey());
      changed(level === "day" ? "Task added." : "Goal added.");
      const row = document.querySelector('[data-action="edit"][data-id="' + item.id + '"]')?.closest(".item-row");
      if (row) window.PlannerMotion?.transitionIn(row);
      byId("quick-title").focus({ preventScroll: true });
    } catch (error) { showError(error); }
  });
  byId("jump-date").addEventListener("change", event => {
    if (!event.target.value || !store) return;
    try { navigate(level, event.target.value); }
    catch (error) { event.target.value = date; showError(error); }
  });
  document.querySelector("[data-home]").addEventListener("click", event => {
    event.preventDefault();
    if (store) navigate("day", model.today());
  });
  document.querySelector(".skip").addEventListener("click", event => {
    event.preventDefault();
    byId("quick-title").focus();
  });

  byId("edit-date").addEventListener("change", () => {
    try { renderParents(byId("edit-parent").value); updateDateHint(); }
    catch (error) { showError(error); }
  });
  byId("edit-title").addEventListener("input", () => byId("edit-title").setCustomValidity(""));
  byId("edit-form").addEventListener("submit", event => {
    event.preventDefault();
    const title = byId("edit-title").value.trim();
    if (!title) {
      byId("edit-title").setCustomValidity("Enter a title.");
      byId("edit-title").reportValidity();
      return;
    }
    try {
      const key = byId("edit-date").value;
      const input = { title, level: editing.level, date: key,
        time: editing.level === "day" ? byId("edit-time").value : "",
        parentId: byId("edit-parent").value || null };
      const item = editing.id ? store.update(editing.id, input) : store.add(input);
      if (!editing.id) quickDrafts.delete(draftKey());
      dialog.close();
      navigate(item.level, key);
      changed("Saved to your plan.", false);
      focusItem(item.id);
    } catch (error) { showError(error); }
  });

  dialog.addEventListener("close", () => {
    editing = null;
    if (returnFocus && returnFocus.isConnected && document.activeElement === document.body) returnFocus.focus();
  });
  window.addEventListener("hashchange", () => { if (store) readRoute(); });
  window.addEventListener("storage", event => {
    if (!store || (event.key !== model.storageKey && event.key !== null)) return;
    try {
      if (store.reload()) {
        if (dialog.open) dialog.close();
        render();
        notify("Your plan changed in another tab.");
      }
    } catch (error) { showError(error); }
  });

  try {
    store = model.open();
    readRoute();
    window.goalTrackerTransfer = { store, refresh: render, onImport: () => changed("Plan imported.") };
    window.GoalTracker = { store, navigate, refresh: render, notify };
    window.dispatchEvent(new Event("goaltracker:ready"));
    window.PlannerMotion?.entrance(document.querySelectorAll(".hero-copy, .calendar-panel, .agenda, .progress-card"));
  } catch (error) {
    byId("period-title").textContent = "Your plan could not be opened";
    byId("items").append(node("p", "empty", error.message));
    document.querySelectorAll("main button, main input, .masthead button").forEach(control => { control.disabled = true; });
    byId("storage-status").textContent = "Device storage unavailable";
  }
})();
