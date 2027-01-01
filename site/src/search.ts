import { useEffect, useRef } from "react";
import { categories, type Agent } from "./shared";
export const directoryPath = "/directory/";

export function matches(a: Agent, term: string) {
  return (
    !term ||
    [a.name, a.repo, a.description, a.language, categories[a.category]?.[0]]
      .join(" ")
      .toLowerCase()
      .includes(term)
  );
}

export function useSearchShortcut() {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if (
        e.key !== "/" ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement ||
        e.target instanceof HTMLTextAreaElement
      )
        return;
      e.preventDefault();
      input.current?.focus();
    }
    addEventListener("keydown", shortcut);
    return () => removeEventListener("keydown", shortcut);
  }, []);
  return input;
}
