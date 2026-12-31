import Link from "next/link";
import { MessagePage } from "@/components/MessagePage";

export const metadata = { title: "Página no encontrada" };

export default function NotFound() {
  return <MessagePage title="Página no encontrada" text="El enlace puede estar mal escrito o la página ya no existe.">
    <Link className="button button--blue" href="/" prefetch={false}>Ir al inicio</Link>
    <Link className="button button--light" href="/matches" prefetch={false}>Próximos partidos</Link>
  </MessagePage>;
}
