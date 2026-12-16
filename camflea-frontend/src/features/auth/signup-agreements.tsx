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
    <fieldset className="grid gap-2">
      <legend className="sr-only">Student agreements</legend>
      {agreements.map(({ key, title, lines }) => (
        <div key={key} className="flex items-center gap-2 text-sm">
          <input type="checkbox" required name={key} aria-label={"I agree to the " + title} />
          <span>
            I agree to the{" "}
            <Dialog>
              <DialogTrigger type="button" className="underline font-semibold">
                {title}
              </DialogTrigger>
              <DialogContent className="max-h-[80dvh] overflow-y-auto">
                <DialogTitle>{title}</DialogTitle>
                <DialogDescription>{lines[0]}</DialogDescription>
                {lines.slice(1).map((line, index) => (
                  <p key={index} className="text-sm leading-relaxed">
                    {line}
                  </p>
                ))}
              </DialogContent>
            </Dialog>
          </span>
        </div>
      ))}
    </fieldset>
  );
}
