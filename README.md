# LIBREDSS

**Plataforma de Sistema de Soporte a Decisiones (DSS) para la gestión de inventarios en micro y pequeñas empresas comerciales bolivianas.**

LIBREDSS convierte el registro diario de ventas, compras y stock de un comercio en recomendaciones concretas de reabastecimiento: **qué pedir, cuánto y cuándo**. Es un SaaS multiempresa, con funcionamiento offline, pensado para negocios que hoy llevan su inventario en cuadernos u hojas de cálculo.

## Qué hace

- **Clasificación ABC** del catálogo por valor de consumo anual (curva de Pareto).
- **Políticas de reposición** asignadas por producto: revisión continua (**Q**, con EOQ y punto de reorden) o revisión periódica (**P**, con nivel objetivo), según el proveedor y su calendario de visitas.
- **Stock de seguridad** calculado con la variabilidad de la demanda y del tiempo de entrega.
- **Arranque en frío por fases**: mínimos/máximos manuales, recopilación de datos y algoritmo activo cuando hay historial suficiente.
- **Alertas de reabastecimiento**, consolidación de pedidos por proveedor y tope de capital de trabajo por pedido.
- **Registro transaccional inmutable** (ventas, ingresos, mermas, ajustes, ventas perdidas, devoluciones) con idempotencia.
- **Ingesta asistida por IA**: foto del cuaderno o de la factura → datos estructurados, siempre con confirmación humana antes de guardar.
- **Explicaciones en lenguaje natural** de cada recomendación; la IA nunca calcula las políticas, solo redacta.
- **Dashboard** de ventas, valor de inventario y reportes de costos.
- **PWA offline-first**: opera sin conexión con IndexedDB y sincroniza al reconectar.

## Principios de diseño

- **Determinismo primero**: ABC, EOQ, ROP, stock de seguridad y P/Q son funciones puras y verificables (`backend/src/engine/`). La IA solo extrae y redacta.
- **Multiempresa con aislamiento real**: cada fila lleva `empresa_id` y PostgreSQL aplica *Row Level Security* forzado; el inquilino se toma del JWT, nunca del cliente.
- **Capas estrictas en el backend**: `handler → service → repository → db`, validación con Zod en todos los bordes y errores tipados.
- **Bajo costo operativo**: modelo de IA liviano por ID exacto, parseo local primero, caché por hash de imagen y cuotas por empresa.

## Arquitectura

| Capa | Tecnología |
|:---|:---|
| Frontend | React 18, TypeScript, Vite, PWA (Service Worker + IndexedDB) |
| Backend | Node.js 22, TypeScript, Drizzle ORM, Zod, JWT |
| Base de datos | PostgreSQL (Neon) con RLS y `pg_trgm` para emparejar productos |
| IA | Gemini (modelo *lite*) para extracción y texto corto |
| Almacenamiento | S3 o compatible (fotos de cuadernos y facturas) |
| Despliegue | Contenedor único en Railway (ver [`DEPLOY_RAILWAY.md`](DEPLOY_RAILWAY.md)); arquitectura objetivo en AWS Lambda |
| CI/CD | GitHub Actions (typecheck, pruebas, compilación) |

## Estructura del monorepo (`npm workspaces`)

```text
LIBRE_DSS/
├── shared/                 # Contratos y tipos compartidos (@libredss/shared)
├── backend/
│   ├── src/
│   │   ├── engine/         # Motor DSS: ABC, EOQ/ROP, sistema P, stock de seguridad, explicador
│   │   ├── modules/        # auth, productos, proveedores, transacciones, dss, ai, dashboard, usuarios, storage
│   │   ├── db/             # Esquema Drizzle y migraciones SQL (con RLS)
│   │   ├── jobs/           # Cálculo nocturno de parámetros
│   │   └── shared/         # Middleware, errores, utilidades
│   └── tests/              # Pruebas de integración y del motor (Vitest)
├── frontend/
│   └── src/                # pages, components, api, hooks, offline
├── Dockerfile              # Imagen única: API + PWA
├── railway.json
└── .github/workflows/      # CI y CD
```

## Puesta en marcha

**Requisitos:** Node.js 20 o 22+, npm 10+ y una base PostgreSQL (se recomienda [Neon](https://neon.tech)).

```bash
# 1. Instalar dependencias de todos los workspaces
npm install

# 2. Configurar variables de entorno
cp backend/.env.example backend/.env      # completar DATABASE_URL y JWT_SECRET

# 3. Aplicar migraciones (idempotentes)
npm run db:migrate --workspace=backend

# 4. Levantar API y PWA en modo desarrollo
npm run dev
```

### Variables de entorno principales

| Variable | Descripción |
|:---|:---|
| `DATABASE_URL` | Cadena de conexión a PostgreSQL |
| `JWT_SECRET` | Secreto de firma (32+ caracteres en producción) |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Ingesta por IA y explicaciones |
| `AWS_S3_BUCKET`, `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | Almacenamiento de imágenes |
| `CORS_ORIGINS` | Orígenes permitidos (vacío si API y PWA comparten origen) |

La plantilla completa está en [`backend/.env.example`](backend/.env.example). **Nunca** subas un archivo `.env` con credenciales reales.

## Pruebas y calidad

```bash
npm run typecheck                    # todos los workspaces
npm run test                         # Vitest (las de integración usan DATABASE_URL si está definida)
npm run test --workspace=backend
npm run test --workspace=frontend
```

El repositorio exige `typecheck` y pruebas en verde antes de integrar cambios, y cobertura ≥ 85 % en `engine/` y `modules/`.

## Flujo de trabajo

- Ramas `feat/…`, `fix/…`, `chore/…` creadas desde `development` (nunca directo a `main`).
- Commits en formato [Conventional Commits](https://www.conventionalcommits.org/) con alcance: `feat(back): …`, `fix(front): …`.
- Pull request hacia `development`; el CI es bloqueante.

Las reglas completas para quien contribuya (humano o agente) están en [`AGENTS.md`](AGENTS.md).

## Despliegue

Guía paso a paso para Railway + Neon en [`DEPLOY_RAILWAY.md`](DEPLOY_RAILWAY.md).

## Licencia

Distribuido bajo la licencia **GNU GPLv3**. Consulta el archivo [`COPYING`](COPYING).
