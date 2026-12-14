# amigo-invisible

Web de amigo invisible con estética de videojuego arcade: fichas públicas, acceso con código personal, sorteo privado, revelación animada y cuenta atrás para la entrega.

Next.js 16 (App Router, Cache Components) · Drizzle + Postgres (Supabase en producción, PGlite en local) · Tailwind 4 · Motion · Vitest · Playwright.

## Arrancar en local

```bash
pnpm install
pnpm codes      # crea la BD local (.data/pglite) y muestra un código por participante
pnpm dev        # http://localhost:3000
```

En local no hace falta Docker ni variables de entorno: sin `DATABASE_URL` se usa PGlite (Postgres embebido) y un pepper de desarrollo. Los códigos generados así **solo sirven en tu máquina**.

> PGlite no admite dos procesos a la vez: para `pnpm codes` con la BD local, para antes `pnpm dev`.

## Personalizar

| Qué | Dónde |
| --- | --- |
| Participantes (nombre, foto, encuadre, color y, opcionalmente, apodo y frase) | `src/content/characters.ts` |
| Quién es admin | `isAdmin: true` en su ficha |
| Fotos | `public/characters/<id>.jpg` (retrato ~600×800) y `image` en la ficha |
| Nombre, fecha/hora, zona horaria, lugar, presupuesto | `src/content/event.ts` |
| Parejas que no pueden tocarse | `exclusions` en `src/content/event.ts` |

El `id` de cada ficha enlaza con la base de datos: no lo cambies después de repartir códigos. Cambiar el contenido requiere volver a desplegar.

## Cómo funciona

1. Cualquiera ve el selector y todas las fichas.
2. Cada uno pulsa su foto → «Iniciar sesión» → mete su código. Queda vinculado y con sesión (cookie de 30 días). El mismo código sirve en otros dispositivos.
3. Cuando todos están vinculados, el admin entra en `/admin` y pulsa «Generar sorteo» (una sola vez, atómico).
4. Cada uno entra en `/revelar` y descubre a quién regala. Desde entonces ve «🎁 Te ha tocado» en esa ficha. Nadie más lo ve, ni el admin.
5. El día del evento (zona horaria del evento) se abre `/entrega`. El admin inicia sesión en la tele y pulsa «¡A repartir!» → 3, 2, 1.

Si alguien pierde o comparte su código: `/admin` → «Regenerar código». El anterior y todas sus sesiones dejan de funcionar; el nuevo se muestra una sola vez.

## Publicar (Vercel + Supabase)

1. **Supabase**: crea un proyecto (plan Free). En *Connect* copia la cadena de conexión del **pooler en modo transacción** (puerto 6543).
2. **Secreto de códigos**: genera uno y guárdalo en tu gestor de contraseñas:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
   ```
3. **Migraciones** (desde tu máquina, con las variables en el entorno o en `.env.local`):
   ```bash
   DATABASE_URL="postgres://..." pnpm db:migrate
   ```
   Activa RLS en todas las tablas: la API REST de Supabase (clave anon) no puede leer nada. La web se conecta con el rol propietario.
4. **Códigos de verdad** (mismo `DATABASE_URL` y mismo `CODE_PEPPER` que tendrá Vercel):
   ```bash
   DATABASE_URL="postgres://..." CODE_PEPPER="..." pnpm codes
   ```
   Envía cada código por WhatsApp en privado. `pnpm codes --id javi` regenera uno; `pnpm codes --all --force`, todos.
5. **Vercel**: importa el repo y define `DATABASE_URL` y `CODE_PEPPER` (Production). Despliega.

Cuidado:
- Si cambias `CODE_PEPPER`, todos los códigos dejan de valer.
- Supabase Free pausa los proyectos tras ~1 semana sin actividad. Entra en la web unos días antes del evento o reactívalo desde el panel.
- Quien tenga acceso directo a la base de datos puede ver las asignaciones (tabla `assignments`).
- El admin podría regenerar el código de alguien, entrar como esa persona y ver su asignación (se le cerrarían las sesiones, así que se notaría). El admin tiene que ser de confianza.
- El límite de intentos (5 fallos / 15 min) es por participante y por IP: nadie puede dejar fuera a otro desde su conexión.
- `EVENT_NOW_OVERRIDE` solo existe para los tests y se ignora si hay `DATABASE_URL`.

## Scripts

| Script | Qué hace |
| --- | --- |
| `pnpm dev` / `build` / `start` | Next.js |
| `pnpm lint` · `pnpm typecheck` | ESLint · tipos (incluye `next typegen`) |
| `pnpm test` | Vitest: dominio (sorteo, códigos, fechas) e integración con PGlite en memoria |
| `pnpm e2e` | Playwright: compila, siembra una BD limpia en `e2e/.data` y recorre el flujo completo. Deja capturas en `test-results/screens` |
| `pnpm codes` | Genera/regenera códigos |
| `pnpm db:migrate` | Aplica migraciones en `DATABASE_URL` |
| `pnpm db:generate` | Nueva migración tras cambiar `src/server/db/schema.ts` |

## Estructura

```
src/content/        datos estáticos (fichas, evento)
src/domain/         lógica pura: sorteo, códigos, fechas
src/server/db/      esquema Drizzle, cliente (postgres | PGlite), migraciones
src/server/services sesiones, login, rate limit, sorteo atómico, revelación
src/server/session  cookie + guardas (getViewer)
src/app/            páginas (/, /revelar, /admin, /entrega) y server actions
src/components/     UI (selector, revelación, entrega, admin)
specs/              especificación del cambio
```
