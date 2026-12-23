/* RED COMMUNICATIONS — notification action handoff.
   Notification actions are processed inside the authenticated RED PWA so
   device credentials never appear in notification payloads or URLs. */
(() => {
  const API = "https://red-brain.nabeeha-s.workers.dev";
  const TOKEN_KEY = "red_device_token";
  const params = new URLSearchParams(window.location.search);
  const openMode = params.get("redOpen");
  const action = params.get("redAction");
  const reminderId = params.get("reminderId");
  const minutes = Math.max(1, Math.min(1440, Number(params.get("minutes") || 10)));

  if (!openMode && !action) return;

  // Remove one-shot notification instructions so refreshing cannot repeat them.
  params.delete("redOpen");
  params.delete("redAction");
  params.delete("reminderId");
  params.delete("minutes");
  const cleanQuery = params.toString();
  history.replaceState({}, "", window.location.pathname + (cleanQuery ? "?" + cleanQuery : "") + window.location.hash);

  function showFeedback(message, isError = false) {
    let node = document.getElementById("red-communications-feedback");
    if (!node) {
      node = document.createElement("div");
      node.id = "red-communications-feedback";
      node.style.cssText = "position:fixed;z-index:9999;left:14px;right:14px;bottom:calc(90px + env(safe-area-inset-bottom));padding:13px 15px;background:#0b1017;border:1px solid #ff394f;color:#e8f0f3;font:10px ui-monospace,monospace;letter-spacing:.06em;box-shadow:0 8px 30px #0009;border-radius:8px";
      document.body.appendChild(node);
    }
    node.textContent = (isError ? "RED // ERROR — " : "RED // ") + message;
    node.style.borderColor = isError ? "#ff394f" : "#7d1f31";
  }

  async function sendReminderAction(kind, id, snoozeMinutes) {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      showFeedback("PAIR THIS DEVICE WITH RED TO MANAGE THIS REMINDER.", true);
      if (typeof window.REDShowPage === "function") window.REDShowPage("systems");
      return;
    }
    if (!id || !/^[0-9a-f-]{36}$/i.test(id)) {
      showFeedback("REMINDER IDENTIFIER IS INVALID.", true);
      return;
    }

    try {
      const response = await fetch(API + "/reminders/" + encodeURIComponent(id) + "/" + kind, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + token
        },
        body: kind === "snooze" ? JSON.stringify({ minutes: snoozeMinutes }) : "{}"
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "REQUEST REJECTED (" + response.status + ")");
      showFeedback(kind === "complete"
        ? "REMINDER MARKED COMPLETE."
        : "REMINDER SNOOZED FOR " + snoozeMinutes + " MINUTES.");
    } catch (error) {
      showFeedback(error.message || "COULD NOT UPDATE THE REMINDER.", true);
    }
  }

  function showActionPanel(id) {
    const panel = document.createElement("section");
    panel.id = "red-notification-action-panel";
    panel.style.cssText = "position:fixed;z-index:9998;left:12px;right:12px;top:calc(14px + env(safe-area-inset-top));max-width:620px;margin:auto;padding:15px;background:linear-gradient(145deg,#151019,#090d13);border:1px solid #a52b40;border-left:3px solid #ff394f;border-radius:10px;box-shadow:0 14px 45px #000b;color:#e8f0f3;font:10px ui-monospace,monospace";
    const heading = document.createElement("div");
    heading.textContent = "RED // ACTION REQUIRED";
    heading.style.cssText = "color:#ff6678;letter-spacing:.18em;margin-bottom:8px;font-weight:700";
    const copy = document.createElement("div");
    copy.textContent = "This reminder is waiting for your action.";
    copy.style.cssText = "color:#b9c8d0;line-height:1.6;margin-bottom:12px";
    const controls = document.createElement("div");
    controls.style.cssText = "display:flex;gap:8px";
    const done = document.createElement("button");
    done.type = "button";
    done.textContent = "✓  MARK DONE";
    const snooze = document.createElement("button");
    snooze.type = "button";
    snooze.textContent = "SNOOZE 10M";
    [done, snooze].forEach(button => {
      button.style.cssText = "flex:1;padding:11px 8px;background:#111923;border:1px solid #753142;border-radius:6px;color:#f1e8eb;font:9px ui-monospace,monospace;letter-spacing:.08em";
    });
    done.addEventListener("click", async () => {
      done.disabled = snooze.disabled = true;
      await sendReminderAction("complete", id, 10);
      panel.remove();
    });
    snooze.addEventListener("click", async () => {
      done.disabled = snooze.disabled = true;
      await sendReminderAction("snooze", id, 10);
      panel.remove();
    });
    controls.append(done, snooze);
    panel.append(heading, copy, controls);
    document.body.appendChild(panel);
  }

  function openMessageReply() {
    if (typeof window.REDShowPage === "function") window.REDShowPage("chat");
    const input = document.getElementById("red-chat-input");
    if (input) {
      input.placeholder = "REPLY TO RED...";
      window.setTimeout(() => input.focus(), 250);
    }
    showFeedback("MESSAGE OPENED. REPLY IN THE RED CHANNEL.");
  }

  if (action === "done" || action === "snooze") {
    sendReminderAction(action === "done" ? "complete" : "snooze", reminderId, minutes);
  } else if (openMode === "action" && reminderId) {
    showActionPanel(reminderId);
  } else if (openMode === "message") {
    openMessageReply();
  }
})();
