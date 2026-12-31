"use client";

import { MessagePage } from "@/components/MessagePage";

export default function ErrorPage() {
  return <MessagePage title="No pudimos cargar la página" text="Es un problema temporal de nuestro lado. Inténtalo de nuevo en un momento.">
    <button className="button button--blue" type="button" onClick={() => window.location.reload()}>Reintentar</button>
  </MessagePage>;
}
