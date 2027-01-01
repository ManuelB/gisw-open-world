type Child = Node | string | null | undefined | false;
type Props = Record<string, unknown>;

/** Creates an element. Text always goes in as text, never as HTML, because names and chat come from strangers. */
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === false) continue;
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value as EventListener);
    else if (key === 'class') node.className = String(value);
    else if (key in node && key !== 'list') (node as Props)[key] = value;
    else node.setAttribute(key, value === true ? '' : String(value));
  }
  node.append(...children.filter((c): c is Node | string => !!c || c === ''));
  return node;
}
export const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

const PREFIX = 'gisw-open-world:';
export function load(key: string): string | null {
  try { return localStorage.getItem(PREFIX + key); } catch { return null; }
}
export function save(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(PREFIX + key); else localStorage.setItem(PREFIX + key, value);
  } catch { /* Storage can be blocked. Then it only holds for this visit. */ }
}

export function toast(text: string, ms = 4200): void {
  const node = el('div', { class: 'toast' }, text);
  $('toasts').append(node);
  setTimeout(() => node.remove(), ms);
}
