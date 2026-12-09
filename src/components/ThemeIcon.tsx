import { Moon, Sun } from "lucide-react";

export function ThemeIcon({ dark }: { dark: boolean }) {
  return (
    <span className="theme-icon" aria-hidden="true">
      <Sun data-active={!dark} />
      <Moon data-active={dark} />
    </span>
  );
}
