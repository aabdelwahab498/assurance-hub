import { useEffect } from "react";
import { useUiStore } from "@/stores/ui-store";

/** Applies the persisted theme to <html> after hydration. */
export function useTheme() {
  const theme = useUiStore((s) => s.theme);
  const toggleTheme = useUiStore((s) => s.toggleTheme);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", theme === "dark");
    root.style.colorScheme = theme;
  }, [theme]);

  return { theme, toggleTheme };
}
