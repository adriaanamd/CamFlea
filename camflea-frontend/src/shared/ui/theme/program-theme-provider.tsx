import { useEffect } from "react";
import { getProgramTheme } from "@/shared/lib/program-theme";

export function ProgramThemeProvider({ program }: { program?: string | null | undefined }) {
  const theme = getProgramTheme(program);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset["programTheme"] = theme;
    return () => {
      if (root.dataset["programTheme"] === theme) delete root.dataset["programTheme"];
    };
  }, [theme]);

  return null;
}
