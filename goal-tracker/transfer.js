(function (root) {
  "use strict";

  // Large enough for 5,000 entries with escaped titles, bounded before parsing.
  const maxLength = 8 * 1024 * 1024;
  const itemFields = ["id", "level", "date", "title", "time", "parentId", "done"];

  function preview(text, store) {
    if (typeof text !== "string") throw new Error("Paste a plan first.");
    if (text.length > maxLength) throw new Error("This plan is too large to import.");
    if (!text.trim()) throw new Error("Paste a plan first.");
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error("Paste the full plan text copied from Goal Tracker.");
    }
    if (!data || data.version !== 1 || !Array.isArray(data.items)) {
      throw new Error("This text is not a Goal Tracker plan.");
    }
    if (data.items.length > 5000) throw new Error("A plan can hold up to 5,000 entries.");
    if (data.items.some(item => !item || itemFields.some(field => !Object.hasOwn(item, field)))) {
      throw new Error("An entry is incomplete. Copy the plan again.");
    }
    // Validate every entry and link in isolation before changing the user's store.
    const scratch = root.PlannerModel.open({ storage: null });
    scratch.replace(data);
    const incoming = scratch.snapshot();
    const counts = { day: 0, week: 0, month: 0 };
    for (const item of incoming.items) counts[item.level]++;
    store.reload();
    const current = store.snapshot();
    return { incoming, counts, previousText: JSON.stringify(current), previousCount: current.items.length };
  }

  function applyPreview(pending, store) {
    store.reload();
    if (JSON.stringify(store.snapshot()) !== pending.previousText) {
      throw new Error("Your plan changed after the preview. Preview it again before replacing it.");
    }
    store.replace(pending.incoming);
  }

  function quantity(count, one, many) {
    return count + " " + (count === 1 ? one : many);
  }

  function attach(trigger) {
    const dialog = document.createElement("dialog");
    dialog.id = "transfer-dialog";
    dialog.setAttribute("aria-labelledby", "transfer-title");
    dialog.innerHTML = `
      <div class="edit-heading">
        <h2 id="transfer-title">Transfer plan</h2>
        <button type="button" class="close" aria-label="Close transfer" data-transfer="close">×</button>
      </div>
      <section data-panel="choose">
        <p>Copy your plan on one device, then paste it into Goal Tracker on the other.</p>
        <div class="form-actions">
          <button type="button" class="secondary" data-transfer="import">Import a plan</button>
          <button type="button" class="primary" data-transfer="copy">Copy this plan</button>
        </div>
      </section>
      <section data-panel="export" hidden>
        <label class="field">Plan text<textarea rows="4" readonly data-text="export" spellcheck="false"></textarea></label>
        <p data-info="copy" role="status"></p>
        <div class="form-actions"><button type="button" class="secondary" data-transfer="back">Back</button></div>
      </section>
      <section data-panel="import" hidden>
        <label class="field">Paste plan text<textarea rows="5" data-text="import" spellcheck="false" autocomplete="off" autocapitalize="off"></textarea></label>
        <div class="form-actions">
          <button type="button" class="secondary" data-transfer="back">Back</button>
          <button type="button" class="primary" data-transfer="preview">Preview plan</button>
        </div>
      </section>
      <section data-panel="confirm" hidden>
        <h3>Review imported plan</h3>
        <p data-info="counts"></p>
        <p data-info="replace"></p>
        <div class="form-actions">
          <button type="button" class="secondary" data-transfer="import">Back</button>
          <button type="button" class="primary" data-transfer="replace">Replace this device’s plan</button>
        </div>
      </section>
      <p class="form-error" data-info="error" role="alert" hidden></p>
    `;
    document.body.append(dialog);
    const get = selector => dialog.querySelector(selector);
    const pasteArea = get('[data-text="import"]');
    const copyArea = get('[data-text="export"]');
    const errorBox = get('[data-info="error"]');
    const panels = dialog.querySelectorAll("[data-panel]");
    let pending = null;
    let copyAttempt = 0;

    function error(message) {
      errorBox.textContent = message;
      errorBox.hidden = !message;
    }

    function show(name) {
      copyAttempt++;
      error("");
      for (const panel of panels) panel.hidden = panel.dataset.panel !== name;
    }

    function clear() {
      copyAttempt++;
      pending = null;
      pasteArea.value = "";
      copyArea.value = "";
      error("");
    }

    async function copy(store) {
      store.reload();
      const text = JSON.stringify(store.snapshot());
      if (text.length > maxLength) throw new Error("This plan is too large to transfer.");
      show("export");
      copyArea.value = text;
      const status = get('[data-info="copy"]');
      status.textContent = "Select and copy the plan text, then paste it on your other device.";
      const current = copyAttempt;
      try {
        await root.navigator.clipboard.writeText(text);
        if (current === copyAttempt) status.textContent = "Plan copied. On your other device, choose Transfer plan and then Import a plan.";
      } catch {
        if (current === copyAttempt) {
          copyArea.focus();
          copyArea.select();
          copyArea.setSelectionRange(0, text.length);
        }
      }
    }

    trigger.addEventListener("click", () => {
      clear();
      show("choose");
      dialog.showModal();
    });
    dialog.addEventListener("close", clear);
    pasteArea.maxLength = maxLength + 1;
    pasteArea.addEventListener("paste", event => {
      if (event.clipboardData && event.clipboardData.getData("text/plain").length > maxLength) {
        event.preventDefault();
        error("This plan is too large to import.");
      }
    });
    dialog.addEventListener("click", async event => {
      const action = event.target.closest("[data-transfer]")?.dataset.transfer;
      if (!action) return;
      try {
        if (action === "close") return dialog.close();
        if (action === "back") {
          clear();
          show("choose");
          return get('[data-transfer="import"]').focus();
        }
        const bridge = root.goalTrackerTransfer;
        if (!bridge?.store) throw new Error("Open your saved planner before transferring it.");
        if (action === "copy") return await copy(bridge.store);
        if (action === "import") {
          pending = null;
          show("import");
          return pasteArea.focus();
        }
        if (action === "preview") {
          pending = preview(pasteArea.value, bridge.store);
          const { day, week, month } = pending.counts;
          get('[data-info="counts"]').textContent = [
            quantity(day, "daily task", "daily tasks"),
            quantity(week, "weekly goal", "weekly goals"),
            quantity(month, "monthly goal", "monthly goals")
          ].join(", ") + ".";
          get('[data-info="replace"]').textContent = "This will replace the plan on this device. Your current plan contains " +
            quantity(pending.previousCount, "entry", "entries") + ".";
          show("confirm");
          return get('[data-panel="confirm"] [data-transfer="import"]').focus();
        }
        if (action === "replace" && pending) {
          applyPreview(pending, bridge.store);
          pending = null;
          dialog.close();
          if (bridge.onImport) bridge.onImport();
          else bridge.refresh();
        }
      } catch (problem) {
        error(problem.message);
      }
    });
  }

  root.PlannerTransfer = { preview, applyPreview };
  if (typeof document !== "undefined") {
    const trigger = document.getElementById("plan-transfer");
    if (trigger) attach(trigger);
  }
})(globalThis);
