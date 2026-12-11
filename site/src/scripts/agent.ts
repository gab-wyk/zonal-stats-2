/**
 * Agent branding in the browser (lib/agent.ts): read and write the agent's details in localStorage, and
 * write the locked "Prepared by ..." line into every [data-agent-line] on the page with textContent.
 * No network: this file makes no request of any kind.
 */
import { AGENT_KEY, agentLine, cleanAgent, type Agent } from "../lib/agent";

export function loadAgent(): Agent | null {
  try {
    return cleanAgent(JSON.parse(localStorage.getItem(AGENT_KEY) ?? "null"));
  } catch {
    return null;
  }
}

function saveAgent(raw: Record<keyof Agent, string | undefined>): Agent | null {
  const a = cleanAgent(raw);
  try {
    if (a) localStorage.setItem(AGENT_KEY, JSON.stringify(a));
    else localStorage.removeItem(AGENT_KEY);
  } catch {
    // Storage blocked (private mode): the line still shows for this visit.
  }
  return a;
}

/** Show or hide the locked line on every sheet. */
export function applyAgent(a: Agent | null, root: ParentNode = document): void {
  for (const el of root.querySelectorAll<HTMLElement>("[data-agent-line]")) {
    const text = el.querySelector<HTMLElement>("[data-agent-text]") ?? el;
    text.textContent = a ? agentLine(a) : "";
    el.hidden = !a;
  }
  document.documentElement.toggleAttribute("data-branded", Boolean(a));
}

/**
 * The branding panel (components/AgentPanel.astro): three inputs, no form, no names, so nothing can be
 * submitted. `after` runs once the sheets change (the report re-fits its pages).
 */
export function initAgentPanel(after: () => void = () => {}): void {
  const panel = document.querySelector<HTMLElement>("[data-agent-panel]");
  const field = (k: keyof Agent) => panel?.querySelector<HTMLInputElement>(`[data-agent-field="${k}"]`);
  const current = loadAgent();
  if (panel && current) {
    for (const k of ["name", "agency", "phone"] as const) {
      const f = field(k);
      if (f) f.value = current[k];
    }
  }
  applyAgent(current);
  after();
  if (!panel) return;
  const update = () => {
    applyAgent(
      saveAgent({ name: field("name")?.value, agency: field("agency")?.value, phone: field("phone")?.value }),
    );
    after();
  };
  panel.addEventListener("input", update);
  panel.querySelector<HTMLButtonElement>("[data-agent-clear]")?.addEventListener("click", () => {
    for (const k of ["name", "agency", "phone"] as const) {
      const f = field(k);
      if (f) f.value = "";
    }
    update();
  });
}
