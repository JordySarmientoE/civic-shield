# CivicShield

Dashboard electoral con datos reales y trazables para analizar cobertura de candidatos presidenciales del Perú.

## Qué hace

- Descubre noticias desde Google News RSS.
- Hace fetch limitado del medio original para extraer contexto.
- Guarda evidencia en PostgreSQL.
- Calcula señales de riesgo informacional explicables.
- Contrasta cobertura con documentos reales cargados manualmente.

## Stack

- Next.js 14
- TypeScript
- PostgreSQL
- Google News RSS
- Cheerio para extracción limitada

## Primer uso

1. Instala dependencias:

```bash
npm install
```

2. Levanta Postgres local:

```bash
docker compose up -d
```

3. Configura la base:

```bash
cp .env.example .env
```

4. Carga la lista oficial de candidatos presidenciales publicada por RPP a partir de JNE/ONPE:

```bash
npm run seed:official-candidates
```

5. Agrega o corrige un candidato con fuente real:

```bash
npm run add-candidate -- "Nombre Apellido" "Partido" "Fuente base" "https://fuente-real" "https://sitio-oficial" "Resumen opcional basado en fuente real"
```

6. Agrega documentos reales:

```bash
npm run add-document -- nombre-apellido profile "Perfil oficial" "JNE" "https://fuente-real" - "Extracto breve"
npm run add-document -- nombre-apellido proposal "Plan de gobierno" "Partido" "https://fuente-real" - "Extracto breve"
```

7. Registra claims reales derivados de esos documentos:

```bash
npm run add-claim -- nombre-apellido proposal economia "Reforma tributaria" "Resumen del claim con wording neutral" "https://fuente-real" "Partido"
```

8. Ejecuta la ingesta:

```bash
npm run ingest
```

9. Levanta la app:

```bash
npm run dev
```

## Despliegue en Vercel

Variables recomendadas en Vercel:

- `DATABASE_URL`
- `PGSSLMODE=require`
- `CRON_SECRET`

Cron configurado:

- `vercel.json` ejecuta `/api/ingest` todos los días a las `04:30 UTC`.
- Eso equivale a `11:30 PM` hora de Perú cuando Perú está en UTC-5.

Notas:

- Vercel Cron usa horario UTC y hace un `GET` al endpoint.
- Si `CRON_SECRET` existe, la ruta `app/api/ingest/route.ts` exige `Authorization: Bearer <CRON_SECRET>`.
- En local, puedes seguir llamando la ruta o correr `npm run ingest`.

## Scripts

- `npm run ingest`: descubre noticias, extrae contexto y recalcula señales.
- `npm run reprocess-signals`: vuelve a calcular señales con las reglas actuales.
- `npm run add-candidate`: registra un candidato con fuente real.
- `npm run add-document`: registra documento real.
- `npm run add-claim`: registra propuesta o antecedente documentado.
- `npm run seed:official-candidates`: carga el padrón oficial inicial de candidaturas presidenciales 2026.

## Nota

La plataforma no emite veredictos de verdad o culpabilidad. Las señales son heurísticas explicables sobre la cobertura observada.
