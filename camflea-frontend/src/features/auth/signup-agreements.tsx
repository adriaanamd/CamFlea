import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

import { agreements } from "@/features/legal/agreements";

export function SignupAgreements() {
  return (
    <fieldset className="grid gap-1.5">
      <legend className="sr-only">Student agreements</legend>
      {agreements.map(({ key, title, lines }) => (
        <div
          key={key}
          className="flex min-h-11 items-center gap-2 rounded-xl border border-transparent px-1.5 text-sm hover:bg-muted/50"
        >
          <label className="flex min-h-11 shrink-0 cursor-pointer items-center gap-2.5">
            <input
              type="checkbox"
              required
              name={key}
              aria-label={"I agree to the " + title}
              className="h-5 w-5 shrink-0 accent-[var(--cf-green)]"
            />
            <span>I agree to the</span>
          </label>
          <Dialog>
            <DialogTrigger
              type="button"
              className="inline-flex min-h-11 items-center text-left font-semibold underline underline-offset-2"
            >
              {title}
            </DialogTrigger>
            <DialogContent className="max-h-[85dvh] overflow-y-auto">
              <DialogTitle>{title}</DialogTitle>
              <DialogDescription>{lines[0]}</DialogDescription>
              {lines.slice(1).map((line, index) => (
                <p key={index} className="break-words text-sm leading-relaxed">
                  {line}
                </p>
              ))}
            </DialogContent>
          </Dialog>
        </div>
      ))}
    </fieldset>
  );
}
