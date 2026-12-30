// Adapted from the agentify-website template (Apache 2.0), cognizant-ai-labs/agentic-web.
// Mounts the assistant inside the existing page. Load it with:
//   <script type="module" src="site.js"></script>
// The page needs the mount markup from assistant-section.html.
import { App } from "./js/app.js";
import { keepChecked } from "./js/checked.js";
import { PRIVATE_REPLY, screen } from "./js/safe.js";

/**
 * Boots the browser runtime in the page's assistant section.
 *
 * It points the runtime at this folder, so the manifest, network and actions load from
 * the same place as the page. Before each irreversible action, it shows its own
 * confirmation dialog, written for the visitor.
 */
export class AssistantMount {
  /**
   * The first chat message once the visitor has a key: what the assistant can do here.
   */
  static GREETING = "Hello! I'm Arithnexa, your maths helper. Type a sum and your answer, like this: 47 × 6 = 242. I'll check it and show you how it works.";

  /** The first chat message while the chat has no AI yet. */
  static ASLEEP = "Hello! I'm Arithnexa, your maths helper. I'm asleep right now. Please ask a grown-up to wake me up in the box above. Until then, you can check sums and practise at the top of this page.";

  /**
   * The confirmation dialog's words for each irreversible action. Name each button after
   * what it does, so that "Cancel" never has two meanings. With no irreversible action,
   * leave this empty.
   */
  static DIALOGS = {
    erase_mistake_record: {
      title: "Erase the list of mistakes?",
      sentence: "This removes the list below from this device. You can't get it back.",
      confirm: "Yes, erase it",
      decline: "No, keep it",
    },
  };

  /**
   * Boot the runtime and report the result in the status line.
   *
   * :return: The runtime engine, or null when boot failed.
   */
  static async start() {
    const status = document.querySelector("#assistant-status");
    const siteBase = new URL("./", import.meta.url).href;
    try {
      // Load the runtime here, so a missing or broken runtime is reported too.
      const { boot } = await import("./runtime/index.js");
      const booted = await boot("#agent-app", {
        originUrl: siteBase,
        sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
      });
      AssistantMount.engine = booted.engine;
      AssistantMount.defaultReview = booted.engine.onActionConfirm;
      booted.engine.onActionConfirm = AssistantMount.review;
      AssistantMount.defaultConsent = booted.engine.onConsent;
      booted.engine.onConsent = AssistantMount.consent;
      AssistantMount.keepSafe(booted.engine);
      AssistantMount.watchSlowAnswers();
      const needsKey = AssistantMount.needsKey(booted.engine);
      AssistantMount.arrangeSetup(needsKey);
      status.textContent = needsKey
        ? "The chat is asleep. A grown-up can wake it up in the box below. You can still check sums and practise without it."
        : "The chat is ready. Ask me about a sum!";
      AssistantMount.greet(needsKey);
      return booted.engine;
    } catch (error) {
      // The page must keep working without the assistant.
      status.textContent = "The chat could not start. You can still check sums and practise on this page.";
      console.error("Assistant startup failed", error);
      return null;
    }
  }

  /**
   * Tell whether the chat needs the visitor's key before it can answer. This is the same
   * test as the runtime's "API key required" badge in runtime/ui.js.
   *
   * :param engine: The runtime's engine.
   * :return: True when the site uses a real model, does not pay for it, and has no key.
   */
  static needsKey(engine) {
    return !engine.mockLLM
      && !engine.publisherFundedLLM
      && (!engine.byokKey || engine.byokKey === "demo");
  }

  /**
   * Replace the runtime's general first chat message with GREETING, or with ASLEEP. "New chat" keeps the
   * first message, so the greeting stays for the whole visit.
   */
  static greet(needsKey) {
    const first = document.querySelector("#ns-msgs .ns-msg.bot");
    if (first) {
      first.textContent = needsKey ? AssistantMount.ASLEEP : AssistantMount.GREETING;
    }
  }

  /**
   * Keep the setup box for grown-ups open while the chat has no AI, and closed after that.
   * The part for an AI provider's key opens only when someone asks for it, or when the
   * runtime opens it to report a problem.
   *
   * :param needsKey: Whether the chat still needs an AI.
   */
  static arrangeSetup(needsKey) {
    const box = document.querySelector("#grown-ups");
    const online = document.querySelector("#online-ai");
    online.open = false;
    box.open = needsKey;
    online.addEventListener("toggle", () => { if (online.open) box.open = true; });
  }

  /**
   * Put the safety rules around the chat. A message about danger, or with private details,
   * gets a fixed reply and never reaches the AI, also when no AI is set up or while another
   * answer is on its way. The AI's own answers are checked against the page's marking.
   *
   * :param engine: The runtime's engine.
   */
  static keepSafe(engine) {
    const chat = document.querySelector("#agent-app [data-ns-slot=chat]");
    const input = chat.querySelector("#ns-input");
    const guard = (event) => {
      const sends = event.type === "click" ? event.target.closest("#ns-send") : event.target === input && event.key === "Enter" && !event.isComposing;
      const reply = sends && screen(input.value);
      if (!reply) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      AssistantMount.bubble("user", reply === PRIVATE_REPLY ? "(I hid this message to keep you safe.)" : input.value.trim());
      AssistantMount.bubble("bot", reply);
      input.value = "";
    };
    // Capture runs before the runtime's own listeners on the button and the input.
    chat.addEventListener("click", guard, true);
    chat.addEventListener("keydown", guard, true);

    const run = engine.runTurn.bind(engine);
    engine.runTurn = async (text, options) => {
      // Forms in the chat do not go through the input, so check here too.
      const reply = screen(`${text} ${JSON.stringify(options?.interaction?.values ?? "")}`);
      if (reply) throw new Error(reply);
      App.page.hear(text);
      let result;
      try {
        result = await run(text, options);
      } catch (error) {
        // A small model can go round in circles until its steps run out. The page's code can
        // still answer, or say what it can't check.
        if (!/gave no answer/.test(error?.message)) throw error;
        result = { text: "" };
        engine.history.push({ role: "user", content: text }, { role: "assistant", content: "" });
      }
      // Small models sometimes forget to make the sheet for "give me practice for that".
      if (!App.page.said.length && App.page.lastMistake && /practi[cs]e.*\b(that|this|it)\b/i.test(text)) App.page.practise("last_mistake");
      const kept = keepChecked(result.text, App.page.said, text, App.page.level);
      if (kept !== result.text) {
        const last = engine.history.at(-1);
        if (last?.role === "assistant") last.content = result.text ? last.content.replace(result.text, () => kept) : kept;
        result.text = kept;
      }
      return result;
    };
  }

  /**
   * After ten seconds, say that the AI is still thinking and for how long, so nobody takes
   * a slow computer for a broken page.
   */
  static watchSlowAnswers() {
    let since = 0;
    let last = null;
    setInterval(() => {
      const status = document.querySelector("#ns-msgs .ns-turn-status");
      if (!status) return;
      if (status !== last) {
        last = status;
        since = Date.now();
      }
      const seconds = Math.round((Date.now() - since) / 1000);
      if (seconds < 10) return;
      let line = status.querySelector(".slow");
      if (!line) {
        line = document.createElement("div");
        line.className = "slow";
        // The status is read aloud when it changes. A clock would never stop talking.
        line.setAttribute("aria-hidden", "true");
        status.append(line);
      }
      line.textContent = `Still thinking (${seconds} seconds). An AI on your own computer can take a minute or two.${App.page.marked ? " Your answer is already below the chat." : ""}`;
    }, 1000);
  }

  /** Add one message to the chat, as plain text. */
  static bubble(who, text) {
    const box = document.querySelector("#ns-msgs");
    const message = document.createElement("div");
    message.className = `ns-msg ${who}`;
    message.textContent = text;
    box.append(message);
    box.scrollTop = box.scrollHeight;
  }

  /**
   * Ask the visitor to confirm actions before they run. One of this page's actions listed
   * in DIALOGS gets this page's dialog. Anything else, such as a partner site's action,
   * gets the runtime's own dialog.
   *
   * :param items: The actions waiting for confirmation, each with action, origin, effect
   *   and arguments.
   * :return: True when the visitor confirms.
   * :raises Error: The site's reason, when its own check refuses the action, or when a
   *   chat form bundles one of this page's DIALOGS actions with other actions.
   */
  static async review(items) {
    let confirmed = false;
    const pageOrigin = new URL(document.URL).origin;
    // This page's dialog shows one action with its details and runs the site's own check.
    // A chat form that bundles such an action with others would skip both, so nothing
    // runs.
    if (items.length > 1) {
      for (const item of items) {
        if (item.origin === pageOrigin && Object.hasOwn(AssistantMount.DIALOGS, item.action)) {
          throw new Error(`Nothing ran. "${AssistantMount.DIALOGS[item.action].confirm}" needs its own confirmation, so ask the assistant to do that on its own.`);
        }
      }
    }
    // A partner's action can have the same name as one of this page's. It gets the
    // runtime's dialog, which names the partner's origin, and this page's check never runs.
    const own = items.length === 1 && items[0].origin === pageOrigin;
    if (own && Object.hasOwn(AssistantMount.DIALOGS, items[0].action)) {
      const content = AssistantMount.dialogContent(items[0]);
      if (content.refusal) {
        // A dialog would offer a button that cannot work. The runtime runs nothing
        // and gives the agent this reason as an "Error from tool" message.
        throw new Error(content.refusal);
      }
      confirmed = await new Promise(AssistantMount.openDialog.bind(null, content));
    } else {
      confirmed = await AssistantMount.defaultReview(items);
    }
    AssistantMount.keepFocusInChat();
    return confirmed;
  }

  /**
   * Ask the visitor, with the runtime's consent card, whether to contact a partner site.
   * Focus the card while it waits, then put focus back in the chat.
   *
   * :param info: What the card shows, such as the partner's label and host and the request.
   * :return: The card's answer, unchanged: "allow", "always" or "decline". The runtime
   *   declines the call when this returns anything else.
   */
  static async consent(info) {
    // defaultConsent() adds the card at once. The card has no role, and the stylesheet
    // hides the status line while it waits, so name the card and focus its title.
    const answer = AssistantMount.defaultConsent(info);
    AssistantMount.focusConsentCard();
    const decision = await answer;
    // Answering the card removes its buttons, so focus may fall to the page body.
    AssistantMount.keepFocusInChat();
    return decision;
  }

  /**
   * Name the newest consent card after its title, for screen readers. Move focus to that
   * title when focus is in the chat or on the page body, not from the page's own form.
   */
  static focusConsentCard() {
    const cards = document.querySelectorAll("#ns-msgs .ns-consent");
    const card = cards[cards.length - 1];
    const title = card ? card.querySelector(".ns-consent-title") : null;
    if (!title) {
      return;
    }
    card.setAttribute("role", "group");
    card.setAttribute("aria-label", title.textContent);
    // A visitor typing in the page's own form keeps focus, and their keystrokes.
    const active = document.activeElement;
    if (active && active !== document.body && !active.closest("#agent-app")) {
      return;
    }
    // tabIndex -1 lets the title take focus. Enter cannot activate a title, so a stray
    // Enter answers nothing.
    title.tabIndex = -1;
    title.focus();
  }

  /**
   * Work out what the dialog says for one action: its words from DIALOGS, the readable
   * details and the exact call. This is plain data, so tests can check it.
   *
   * :param item: An action waiting for confirmation, with action, origin, effect and
   *   arguments.
   * :return: The title, sentence, button labels, details, exact call text and the
   *   site's refusal, if any.
   */
  static dialogContent(item) {
    let details = {};
    try {
      details = AssistantMount.reviewDetails(item.action, item.arguments) || {};
    } catch (error) {
      // The dialog then opens the exact call, and the visitor decides.
      console.error("Could not add details to the confirmation dialog", error);
    }
    return {
      ...AssistantMount.DIALOGS[item.action],
      details: details,
      refusal: details.refusal,
      exact: `${item.action} on ${item.origin} (${item.effect})\n${JSON.stringify(item.arguments, null, 2)}`,
    };
  }

  /**
   * Give the readable details of one irreversible action, such as items, total, name,
   * email and what undoing it would cost, from the page's own read-only operations, so
   * no rule is copied here. When the operation's own check refuses the call, return
   * {refusal: reason}, and review() opens no dialog.
   *
   * :param action: The action name.
   * :param args: The action's arguments.
   * :return: Details by label, {refusal: reason}, or {} when the action has none.
   */
  static reviewDetails(action, args) {
    if (action === "erase_mistake_record") {
      const check = App.page.checkErase();
      return check.ok ? Object.fromEntries(check.mistakes.map((m) => [m.name, `${m.times} time${m.times === 1 ? "" : "s"}`])) : { refusal: check.reason };
    }
    return {};
  }

  /**
   * Open the confirmation dialog: a question, a plain sentence, the readable details,
   * the exact call under "Technical details", and two buttons.
   *
   * :param content: What the dialog says, from dialogContent().
   * :param resolve: Receives true when the visitor confirms, and false otherwise.
   */
  static openDialog(content, resolve) {
    const dialog = document.createElement("dialog");
    dialog.className = "assistant-review";
    dialog.setAttribute("aria-labelledby", "assistant-review-title");
    const heading = document.createElement("h2");
    heading.id = "assistant-review-title";
    heading.textContent = content.title;
    // Start on the heading, which Enter cannot activate, so a stray Enter confirms nothing.
    heading.tabIndex = -1;
    heading.autofocus = true;
    const sentence = document.createElement("p");
    sentence.textContent = content.sentence;
    dialog.append(heading, sentence);
    const exact = document.createElement("details");
    const exactLabel = document.createElement("summary");
    exactLabel.textContent = "Technical details";
    const exactText = document.createElement("pre");
    exactText.textContent = content.exact;
    exact.append(exactLabel, exactText);
    const entries = Object.entries(content.details);
    if (entries.length) {
      const list = document.createElement("dl");
      for (const [label, value] of entries) {
        const term = document.createElement("dt");
        term.textContent = label;
        const description = document.createElement("dd");
        description.textContent = String(value);
        list.append(term, description);
      }
      dialog.append(list);
    } else {
      // Without readable details, open the exact call, so the visitor still sees it.
      exact.open = true;
    }
    const confirmButton = document.createElement("button");
    confirmButton.textContent = content.confirm;
    confirmButton.addEventListener("click", dialog.close.bind(dialog, "confirm"));
    const declineButton = document.createElement("button");
    declineButton.className = "assistant-decline";
    declineButton.textContent = content.decline;
    declineButton.addEventListener("click", dialog.close.bind(dialog, "decline"));
    // Escape also closes the dialog, without "confirm".
    dialog.addEventListener("close", AssistantMount.finishDialog.bind(null, dialog, resolve));
    dialog.append(exact, confirmButton, declineButton);
    document.body.append(dialog);
    dialog.showModal();
  }

  /**
   * Remove the closed dialog and report the visitor's choice.
   *
   * :param dialog: The dialog that just closed.
   * :param resolve: Receives true when the visitor pressed the confirm button.
   */
  static finishDialog(dialog, resolve) {
    dialog.remove();
    resolve(dialog.returnValue === "confirm");
  }

  /**
   * Put focus back in the chat input when a dialog or the consent card left it on the
   * page body. A chat form disables its controls when it is sent, so focus can fall to
   * the body, and the next Tab would start at the top of the page.
   */
  static keepFocusInChat() {
    if (document.activeElement === document.body || document.activeElement === null) {
      document.querySelector("#ns-input")?.focus();
    }
  }
}

// Boot only in a browser. Node tests import this file to check the dialog's words.
if (typeof window !== "undefined") {
  await AssistantMount.start();
}
