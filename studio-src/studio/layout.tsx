import "./studio.css";
import { headers } from "next/headers";
import { studioAccessEnabled } from "@/lib/studio/access";
import { notFound } from "next/navigation";
import Link from "next/link";

export default async function StudioLayout({ children }: { children: React.ReactNode }) {
  const h = await headers();
  const host = h.get("host");
  if (!studioAccessEnabled(host ?? undefined)) notFound();
  return <html lang="en">
    <head><title>know_uganda Studio</title></head>
    <body>
      <div className="studio-shell">
        <header><strong>know_uganda Studio</strong><nav aria-label="Studio">
          <Link href="/studio">Dashboard</Link><Link href="/studio/guides">Guides</Link>
          <Link href="/studio/translate">Translate</Link><Link href="/studio/review">Review queue</Link><Link href="/studio/test">Test</Link><Link href="/studio/publish">Publish</Link><Link href="/studio/history">History</Link>
        </nav></header>
        <main className="studio-main">{children}</main>
      </div>
    </body>
  </html>;
}
