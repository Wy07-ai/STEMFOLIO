export interface Shortcut {
  id: string;
  group: "Global" | "Catatan";
  /** Satu tombol, urutan `["g","h"]`, atau `mod` + tombol. */
  keys: string[];
  mod?: boolean;
  allowInInput?: boolean;
  description: string;
  run(): void | false;
}

const registry = new Map<string, Shortcut>();
const SEQUENCE_MS = 800;

export function register(...shortcuts: Shortcut[]): () => void {
  for (const item of shortcuts) registry.set(item.id, item);
  return () => {
    for (const item of shortcuts)
      if (registry.get(item.id) === item) registry.delete(item.id);
  };
}

export const listShortcuts = (): Shortcut[] => [...registry.values()];

export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  if (target.tagName === "TEXTAREA" || target.tagName === "SELECT") return true;
  if (target instanceof HTMLInputElement) {
    return !["button", "checkbox", "radio", "range", "submit"].includes(
      target.type,
    );
  }
  return ["textbox", "combobox"].includes(target.getAttribute("role") ?? "");
}

export function createKeyHandler(options: {
  enabled: () => boolean;
  now: () => number;
}) {
  let prefix: { key: string; at: number } | null = null;

  return (event: KeyboardEvent): void => {
    if (
      event.defaultPrevented ||
      event.isComposing ||
      event.repeat ||
      event.altKey
    )
      return;
    // Kalkulator punya papan tombol sendiri; hanya kombinasi mod yang tembus.
    const inCalculator =
      event.target instanceof Element &&
      event.target.closest("[data-scope=calculator]") !== null;
    const mod = event.ctrlKey || event.metaKey;
    const typing = isTypingTarget(event.target);
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    const pending =
      prefix && options.now() - prefix.at <= SEQUENCE_MS ? prefix.key : null;
    prefix = null;

    for (const item of registry.values()) {
      const [first, second] = item.keys;
      if (Boolean(item.mod) !== mod) continue;
      if (!mod && key !== "Escape") {
        if (inCalculator) continue;
        if (typing && !item.allowInInput) continue;
        if (!options.enabled()) continue;
      }
      if (second ? !(pending === first && key === second) : key !== first)
        continue;
      if (item.run() !== false) {
        event.preventDefault();
        return;
      }
    }

    const startsSequence = [...registry.values()].some(
      (s) => s.keys.length > 1 && s.keys[0] === key,
    );
    if (!mod && !typing && !inCalculator && startsSequence)
      prefix = { key, at: options.now() };
  };
}
