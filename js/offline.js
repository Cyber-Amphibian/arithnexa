// Works with no internet: keeps the page on this device, shows whether it is online, and
// can connect the assistant to a Nedra model that runs on this same computer.
import { getSelectedByokProfile, saveTabByokSetup, upsertByokProfile } from "../runtime/byok.js";

const LOCAL = "http://127.0.0.1:8081/v1";
const $ = (id) => document.getElementById(id);

function showConnection() {
  const local = getSelectedByokProfile()?.router === LOCAL;
  document.documentElement.dataset.connection = navigator.onLine ? "online" : "offline";
  $("connection").textContent = navigator.onLine ? "Online" : "Offline: still working";
  $("local-status").textContent = local ? "Ready. The chat uses the AI on this computer, and messages stay here." : "";
}

async function useThisComputer() {
  const status = $("local-status");
  status.textContent = "Looking for Nedra on this computer…";
  let model;
  try {
    const answer = await fetch(`${LOCAL}/models`, { signal: AbortSignal.timeout(8000) });
    model = (await answer.json()).data[0].id;
  } catch {
    status.textContent = "I couldn't find an AI on this computer. Open Nedra Mini first and wait until it is ready. Then press the button again. If the browser asks to reach apps on this device, choose Allow.";
    return;
  }
  const setup = { key: "local", router: LOCAL, model };
  upsertByokProfile({ id: "nedra-local", name: "Nedra on this computer", ...setup });
  saveTabByokSetup(setup);
  location.hash = "assistant";
  location.reload();
}

$("use-local").addEventListener("click", useThisComputer);
addEventListener("online", showConnection);
addEventListener("offline", showConnection);
showConnection();
$("network-url").textContent = new URL("arithnexa", document.baseURI).href.replace(/index\.html$/, "");
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch((e) => console.error("Offline copy not saved", e));
