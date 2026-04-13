import Link from "next/link";
import { Disclaimer } from "@/components/disclaimer";

export const dynamic = "force-dynamic";

export default function MethodologyPage() {
  return (
    <main className="page-shell">
      <section className="hero">
        <div className="stack">
          <Link href="/" className="link">
            Volver al dashboard
          </Link>
          <span className="eyebrow">Metodología</span>
          <h1 className="headline" style={{ fontSize: "clamp(2rem, 3vw, 3.2rem)" }}>
            Cómo CivicShield detecta señales de riesgo informacional.
          </h1>
          <p className="subhead">
            La plataforma trabaja con cobertura real de Google News y con documentos públicos cargados en el
            sistema. Cada señal visible debe tener evidencia guardada y una regla explicable.
          </p>
          <Disclaimer />
        </div>
      </section>

      <section className="content-grid">
        <div className="panel">
          <div className="panel-inner stack">
            <h2 className="section-title">Pipeline</h2>
            <p className="section-copy">
              1. Descubrimiento por Google News RSS.
              <br />
              2. Fetch limitado del medio original.
              <br />
              3. Clasificación temática.
              <br />
              4. Reglas determinísticas por artículo, cluster y soporte documental.
              <br />
              5. Persistencia de señales y evidencia.
            </p>
            <div className="divider" />
            <h2 className="section-title">Lo que sí puede afirmar</h2>
            <p className="section-copy">
              Que una cobertura presenta señales de cautela, que falta atribución clara, que el estado procesal
              no es visible o que un tema se está amplificando de forma repetitiva entre medios.
            </p>
            <h2 className="section-title">Lo que no puede afirmar</h2>
            <p className="section-copy">
              No declara falsedad, culpabilidad, mala fe ni sentencia moral o judicial sobre un candidato o un
              medio.
            </p>
          </div>
        </div>

        <div className="panel">
          <div className="panel-inner stack">
            <h2 className="section-title">Fuentes aceptadas</h2>
            <p className="section-copy">
              Noticias desde Google News RSS y medios originales, planes de gobierno, páginas oficiales,
              entrevistas formales y documentos públicos verificables.
            </p>
            <h2 className="section-title">Regla de prudencia</h2>
            <p className="section-copy">
              Si una señal no tiene evidencia clara, no se muestra. Si un documento no es trazable, no entra al
              sistema.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
