import Image from "next/image";
import Link from "next/link";

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-container site-footer__inner">
        <div>
          <div className="site-footer__brand"><span className="site-brand__logo"><Image src="/copa-atahualpa.jpg" alt="" width={48} height={48} /></span><strong>COPA ATAHUALPA</strong></div>
          <p>El torneo se vive en cada encuentro.</p>
        </div>
        <nav aria-label="Navegación del pie de página">
          <Link href="/">Inicio</Link>
          <Link href="/standings" prefetch={false}>Posiciones</Link>
          <Link href="/matches/today" prefetch={false}>Partidos de hoy</Link>
          <Link href="/matches" prefetch={false}>Próximos partidos</Link>
          <Link href="/matches/previous" prefetch={false}>Resultados</Link>
          <Link href="/playoffs" prefetch={false}>Eliminatorias</Link>
          <Link href="/history" prefetch={false}>Historial</Link>
        </nav>
      </div>
      <div className="site-container site-footer__bottom">
        <span>© 2027 Copa Atahualpa</span>
        <span>Desarrollado por AKHSELdev</span>
      </div>
    </footer>
  );
}
