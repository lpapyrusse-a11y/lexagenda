import React, { useEffect } from "react";
import clsx from "clsx";
import Button from "@/components/ui/Button";

export type ModalProps = {
  open: boolean;
  title?: string;
  onClose: () => void;
  children?: React.ReactNode;
  footer?: React.ReactNode;
};

export default function Modal({ open, title, onClose, children, footer }: ModalProps) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    if (open) {
      document.addEventListener("keydown", onKey);
    }
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />
      <div className={clsx("relative bg-white rounded-lg shadow-lg border w-full max-w-4xl max-h-[80vh] overflow-y-auto")} role="dialog" aria-modal>
        <div className="sticky top-0 z-10 flex items-center justify-between p-4 border-b bg-white">
          <h3 className="text-lg font-semibold text-primary-700">{title}</h3>
          <Button variant="ghost" aria-label="Fermer" onClick={onClose}>Fermer</Button>
        </div>
        <div className="p-6">{children}</div>
        {footer && <div className="p-4 border-t">{footer}</div>}
      </div>
    </div>
  );
}
