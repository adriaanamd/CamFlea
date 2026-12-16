import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

export function ThemeSwitch() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);
  return (
    <button
      type="button"
      className="rounded-full p-2 hover:bg-black/10"
      aria-label="Dark mode"
      aria-pressed={dark}
      onClick={() => {
        document.documentElement.classList.toggle("dark", !dark);
        setDark(!dark);
        try {
          localStorage.setItem("camflea-theme", dark ? "light" : "dark");
        } catch {
          /* The current tab still works without persistence. */
        }
      }}
    >
      {dark ? <Sun size={19} /> : <Moon size={19} />}
    </button>
  );
}
