import type { ReactNode } from "react";
import { Dialog } from "@/components/ui";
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
