import { HeadContent, Scripts } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Toaster } from "@/components/ui/sonner";

export function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
        <script
          dangerouslySetInnerHTML={{
            __html:
              'try{document.documentElement.classList.toggle("dark",localStorage.getItem("camflea-theme")==="dark")}catch{}',
          }}
        />
      </head>
      <body className="camflea-body">
        {children}
        <Toaster />
        <Scripts />
      </body>
    </html>
  );
}
