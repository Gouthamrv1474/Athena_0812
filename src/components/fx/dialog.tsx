"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Button, Icon, PlainButton } from "./ui";

/** Native <dialog>, driven by `open`. `onClose` fires for Esc, backdrop-less close() and the X button. */
export function Dialog({
  open,
  onClose,
  title,
  danger,
  footer,
  children,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  /** Red warning variant (compact, no header bar). */
  danger?: boolean;
  footer: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  const ref = React.useRef<HTMLDialogElement>(null);
  React.useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      className={cn(
        "fx-dialog max-h-[calc(100dvh-2rem)] open:flex open:flex-col w-[min(32rem,calc(100%-2rem))] rounded-fx-xl bg-white text-ink-800 shadow-fx-card",
        danger && "w-[min(30.625rem,calc(100%-2rem))] rounded-fx-lg border-2 border-danger-border bg-danger-bg",
        className,
      )}
    >
      {danger ? (
        <>
          <div className="flex items-start gap-3 px-4 pt-4 pb-2">
            <Icon name="error-circle" />
            <div className="flex-1">
              <h2 className="text-sm leading-5 font-semibold text-danger-ink">{title}</h2>
              <div className="text-xs leading-4 text-danger-text">{children}</div>
            </div>
          </div>
          <div className="flex justify-end gap-3 px-4 pt-2 pb-4">{footer}</div>
        </>
      ) : (
        <>
          <div className="flex items-center justify-between gap-3 border-b border-line-200 bg-surface-sunken px-6 py-5">
            <h2 className="flex items-center gap-3 text-base leading-6 font-bold text-ink-900">
              <span className="size-2 rounded-full bg-info-500" />
              {title}
            </h2>
            <PlainButton onClick={onClose} aria-label="Close" className="size-auto p-1">
              <Icon name="close-grey" />
            </PlainButton>
          </div>
          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-6">{children}</div>
          <div className="flex justify-end gap-3 border-t border-line-200 bg-surface-sunken px-6 py-4">{footer}</div>
        </>
      )}
    </dialog>
  );
}

export { Button as DialogButton };
