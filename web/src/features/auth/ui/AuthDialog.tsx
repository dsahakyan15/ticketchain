import type { ReactNode } from "react";
import { Dialog } from "@/shared/ui";
export default function AuthDialog({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  return (
    <Dialog open title={title} onClose={close}>
      {children}
    </Dialog>
  );
}
