"use client";

export default function GlobalError() {
  return <html lang="es"><body style={{ fontFamily: "Arial, sans-serif", padding: 32, textAlign: "center" }}>
    <title>Copa Atahualpa</title>
    <h1>No pudimos cargar la página</h1>
    <p>Es un problema temporal. Inténtalo de nuevo en un momento.</p>
    <button type="button" onClick={() => window.location.reload()}>Reintentar</button>
  </body></html>;
}
