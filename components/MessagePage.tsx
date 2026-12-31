import Image from "next/image";
import type { ReactNode } from "react";

/** Full page message. Reads nothing from the database, so it works when the database is down. */
export function MessagePage({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return <main className="message-page">
    <span className="site-brand__logo"><Image src="/copa-atahualpa.jpg" alt="Copa Atahualpa" width={96} height={96} loading="eager" /></span>
    <h1>{title}</h1>
    <p>{text}</p>
    <div>{children}</div>
  </main>;
}
