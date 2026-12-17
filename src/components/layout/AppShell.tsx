import type { ReactNode } from "react";
import { AssistantWidget } from "@/features/assistant";
import { AppHeader } from "./AppHeader";

/** 루트 레이아웃에서 한 번만 감싼다. 각 페이지는 본문만 그리면 된다. */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <>
      <AppHeader />
      <main className="flex-1">{children}</main>
      <AssistantWidget />
    </>
  );
}
