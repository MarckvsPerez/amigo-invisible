# amigo-invisible-v1 · Amigo invisible con selector de luchadores

Status: done (revisado; hallazgos W1, W2, S1 y U1 corregidos, S2 y U2 documentados en Risks)

## Why
Marc quiere una web de amigo invisible para su grupo, barata de alojar y divertida: un selector de personajes al estilo de los juegos de lucha, fichas con bromas y sugerencias, acceso con un código personal, sorteo privado y una cuenta atrás para la entrega. Fuente: `Conversacion_amigo_invisible.md` (RF-01..RF-26).

## Scope
- In: selector y fichas públicas, acceso por personaje + código reutilizable, sesión por cookie, vinculación, sala de espera, administración (sorteo, regenerar código, iniciar entrega), sorteo atómico con exclusiones, revelación individual animada con tag privado, contador y `/entrega` en pantalla compartida.
- Out: edición de fichas desde la web, subida de fotos, sincronización de la entrega entre móviles, revelación simultánea, notificaciones, i18n (solo español).

## Decisions closed (§13 del documento)
- Admin: `isAdmin: true` en la ficha estática de Marc; su código abre `/admin`.
- Revelación individual; entrega en pantalla compartida.
- Exclusiones opcionales por pares en `src/content/event.ts`.

## Requirements

### R1. Selector público (RF-01..04)
- Given ninguna sesión, when abro `/`, then veo todas las miniaturas y puedo abrir cualquier ficha con foto, nombre, mote, descripción, bromas, sugerencias y estado (vinculado / pendiente).

### R2. Acceso por código (RF-05, RF-07..11, RF-13)
- Given el código correcto del personaje elegido, when lo introduzco, then se crea sesión (cookie HttpOnly), el personaje queda vinculado y aparece como «Tu personaje».
- Given un código incorrecto o de otro personaje, when lo introduzco, then se rechaza con mensaje genérico y no cambia ningún estado.
- Given 5 fallos en 15 minutos para un personaje desde un mismo cliente (IP), when vuelvo a intentarlo desde ese cliente, then se bloquea temporalmente; desde otro cliente el dueño sigue pudiendo entrar.
- Given ya vinculado, when entro desde otro dispositivo con el mismo código, then accedo y conservo mi asignación.
- Given sesión iniciada, when cierro sesión, then sigo vinculado y el sorteo no cambia.

### R3. Regenerar código (RF-12)
- Given admin, when regenera el código de X, then el código anterior y todas las sesiones de X dejan de funcionar y el nuevo se muestra una sola vez.

### R4. Sorteo (RF-14..19)
- Given no admin, when intenta sortear, then el servidor lo rechaza.
- Given algún personaje sin vincular, when admin intenta sortear, then se rechaza e indica quién falta.
- Given todos vinculados, when admin sortea, then cada persona regala y recibe exactamente una vez, nadie se asigna a sí mismo y se respetan las exclusiones.
- Given exclusiones imposibles, when admin sortea, then se rechaza sin guardar nada.
- Given sorteo hecho, when se repite (incluso concurrentemente), then se conserva una única asignación.

### R5. Revelación privada (RF-06, RF-20, RF-21)
- Given sorteo hecho y sesión, when pulso «Descubrir a quién regalo», then una animación termina en mi asignación guardada y queda marcada como revelada.
- Given revelada, when vuelvo al selector, then solo yo veo «🎁 Te ha tocado» en ese personaje.
- Given cualquier usuario, when consulta, then el servidor nunca devuelve asignaciones ajenas (ni al admin).

### R6. Contador y entrega (RF-22..26)
- Given cualquier visitante, when abro `/`, then veo la cuenta atrás a la fecha del evento (Europe/Madrid) y el presupuesto.
- Given antes del día del evento, when abro `/entrega`, then veo que aún no está disponible.
- Given el día del evento y admin, when pulsa «¡A repartir!», then se guarda el inicio y la pantalla muestra 3, 2, 1… sin asignaciones.

## Design
- Next.js 16 App Router con Cache Components: shell estático + `<Suspense>` para todo lo que lee cookie o BD. Descartado: desactivar `cacheComponents`, porque es el modelo por defecto de esta versión.
- Persistencia: Drizzle + Postgres. Producción: `postgres` (Supabase) vía `DATABASE_URL`. Local/tests: PGlite (WASM), porque Docker no está disponible. Descartado: SQLite, porque cambia el dialecto respecto a producción.
- Códigos: 16 caracteres Crockford base32 (80 bits), almacenados como HMAC-SHA256 con `CODE_PEPPER`. Descartado: bcrypt, innecesario con códigos de alta entropía.
- Sesión: token aleatorio de 32 bytes en cookie; en BD solo su SHA-256, con caducidad de 30 días.
- Sorteo: función pura con RNG inyectado (backtracking); persistencia con `UPDATE event_state ... WHERE draw_status='pending' RETURNING` dentro de una transacción + `UNIQUE(receiver_id)`.
- Contenido estático en `src/content/`, enlazado a BD por `id` estable.

## Tasks
- [x] T1. Scaffold + contenido + selector · verified by: build + screenshot
- [x] T2. BD, códigos, sesiones, login/logout, rate limit · verified by: Vitest integración
- [x] T3. Admin, sorteo atómico, revelación, tag · verified by: Vitest (sorteo 1000 runs, concurrencia, privacidad) + e2e
- [x] T4. Contador y `/entrega` · verified by: Vitest (zona horaria) + e2e con `EVENT_NOW_OVERRIDE`
- [x] T5. e2e completo, responsive, README · verified by: `pnpm e2e`, screenshots 390/1440/1920

## Risks
- Supabase Free pausa proyectos inactivos: reactivar antes del evento.
- Quien tenga acceso a la BD puede ver las asignaciones (asumido en el documento).
- El admin puede regenerar el código de otra persona, entrar como ella y ver su asignación. La persona lo notaría (sus sesiones se cierran), pero técnicamente es posible: el admin tiene que ser de confianza. Aceptado para v1.
- La concurrencia del sorteo y del login se ha probado en PGlite, que serializa transacciones. En Postgres real la protegen el `UPDATE ... WHERE draw_status='pending'` (bloqueo de fila), `SELECT ... FOR UPDATE` sobre el personaje en el login y las restricciones únicas; no se ha ejecutado contra un Postgres real.
- `CODE_PEPPER` debe ser igual en el entorno donde se generan los códigos y en producción; cambiarlo invalida todos los códigos.
