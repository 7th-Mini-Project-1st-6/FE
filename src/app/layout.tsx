import type { Metadata } from "next";
import { AppShell } from "@/components/layout";
import { SERVICE_DESCRIPTION, SERVICE_NAME } from "@/lib/site";
import { Providers } from "./providers";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: SERVICE_NAME, template: `%s | ${SERVICE_NAME}` },
  description: SERVICE_DESCRIPTION,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <Providers>
          <AppShell>{children}</AppShell>
        </Providers>
      </body>
    </html>
  );
}
