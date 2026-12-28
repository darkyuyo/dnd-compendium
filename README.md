# D&D Compendium

Compendio privado de referencia para tu mesa de **Dungeons & Dragons** (reglas 2024).

App en **Next.js + TypeScript** con interfaz en **español e inglés**. El contenido sale de tus PDFs (Manual del Jugador, Manual de Monstruos, Guía del Dungeon Master, Eberron, Aventuras en Faerûn, Arcana Unleashed, Héroes de Faerûn, Ravenloft y Monstruos del Multiverso) y del SRD 5.2.1.


## Qué incluye

| Sección | Descripción |
|---------|-------------|
| Monstruos | Stat blocks con búsqueda y filtro por tipo. Incluye los 503 del Manual de Monstruos |
| Objetos mágicos | 420 objetos con filtros por rareza, tipo, sintonización y fuente |
| Guía del DM | Resúmenes: encuentros, viajes, trampas, tesoro, bastiones, planos… |
| Eberron | Artificiero, especies, marcas, monstruos y resúmenes de casas, campañas y aeronaves |
| Faerûn | 40 monstruos, objetos mágicos y resúmenes para el DM de los Valles, Valle del Viento Helado, Calimshan, Moonshae y Puerta de Baldur |
| Arcana Unleashed | 8 subclases, 10 trasfondos, 29 dotes, 33 conjuros, 52 objetos mágicos, 19 criaturas y resúmenes para el DM |
| Héroes de Faerûn | 8 subclases, 18 trasfondos, 34 dotes, 19 conjuros, equipo y resúmenes para jugadores: regiones, dioses, magia de círculo y facciones |
| Ravenloft | Resúmenes para el DM: 16 dominios, sus señores oscuros y guías (bastiones, tarokka, crear dominios…) |
| Conjuros | Listado completo con filtros (nivel, escuela) |
| Clases | 12 clases con rasgos por nivel |
| Especies | Atributos y rasgos raciales |
| Orígenes | Trasfondos de personaje |
| Dotes | Dotes de origen, generales, etc. |
| Armas / Equipo | Tablas de armas y equipo de aventurero |
| Guías | Cómo jugar y crear personaje |

## Arrancar

Requisitos: Node.js 20+.

```bash
npm install
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000). Por defecto entra en `/es`. Cambia idioma con el botón **EN / ES** del header.

### Cuentas y personajes

1. **Registro** / **Entrar** en el header.
2. Ve a **Personajes** → crear hoja.
3. Rellena la ficha (combate / magia), sube una **foto**, y añade conjuros, armas, armaduras y equipo desde el compendio (botón **Info** abre la ficha).

**Local:** usuarios y personajes en `data/` (gitignored). Fotos en `public/uploads/`.

### Mesas online

En **Mesas**, el DM crea una mesa, comparte el enlace de invitación y elige uno de sus mapas. Los jugadores entran con su personaje y mueven su ficha y a los aliados; el DM mueve todas, coloca aliados y enemigos (buscándolos en el compendio, a mano o con sus propios personajes) y oculta zonas. Los puntos de golpe de los personajes se guardan en su hoja; los de los enemigos solo los ve el DM. Todos pueden dibujar áreas sobre el mapa (círculo, cono, rectángulo o trazo libre), que se borran solas a los 10 segundos o se quedan hasta que alguien las borre. También hay una regla para medir distancias (solo la ve quien mide), un botón para señalar un punto a toda la mesa y un indicador de quién está conectado; estos dos últimos necesitan la actualización en directo. Hay dados de 4 a 20 caras con animación e historial, y combate por turnos: cada jugador tira su iniciativa, el DM tira por el resto y puede cambiar el orden. Los resultados los decide el servidor.

- Necesita Supabase: ejecuta `supabase/schema.sql` en el SQL Editor (se puede repetir sin riesgo).
- `SUPABASE_ANON_KEY` activa la actualización en directo, y en Supabase Realtime debe estar permitido el acceso público a canales. Sin ella, la mesa se actualiza cada 3 segundos.
- Lo oculto no llega a los jugadores: `src/lib/tableView.ts` filtra los datos y el servidor pinta de negro las zonas ocultas en la imagen que reciben.
- Pruebas: `npm test`.

**Producción (Vercel):** hace falta Postgres. Crea una DB gratis en [Neon](https://neon.tech), copia el connection string y añádelo en Vercel → **Settings → Environment Variables**:

```env
DATABASE_URL=postgresql://...
AUTH_SECRET=una-cadena-larga-aleatoria
```

Sin `DATABASE_URL`, el registro en Vercel fallará (el filesystem serverless no permite guardar `data/`).

Para producción:

```bash
npm run build
npm start
```

## Contenido y PDFs

Los datos viven en `content/` (JSON + guías MDX). Campos bilingües:

```json
{ "es": "Bola de fuego", "en": "Fireball" }
```

Si falta un idioma, la UI muestra el otro y marca “Sin traducir”.

### Pipeline (rellenar / regenerar desde tus libros)

1. Coloca (o apunta) tus PDFs. Por defecto el extractor busca:
   - `D:\Descargas\Manual del Jugador 2024.pdf`
   - `D:\Descargas\Manual de Monstruos - Ingles.pdf`

   Opcional en `.env.local`:

   ```env
   PHB_PDF_PATH=D:\ruta\al\Manual del Jugador 2024.pdf
   MM_PDF_PATH=D:\ruta\al\Manual de Monstruos - Ingles.pdf
   ```

2. Extrae texto crudo:

   ```bash
   npm run extract:phb
   ```

   Sale en `raw/phb/` (ignorado por git).

3. Genera el JSON con los scripts de cada libro (ver [`scripts/README.md`](scripts/README.md)) y valida:

   ```bash
   npm run content:validate
   ```

   No uses `npm run parse:all`: es el primer parser y sobrescribe datos ya corregidos.

### Calidad del parseo

| Fuente | Calidad típica |
|--------|----------------|
| PHB (ES) | Buena en conjuros, clases, dotes, especies |
| MM | 330 monstruos del SRD 5.2.1 (texto oficial en español e inglés) y 173 transcritos del libro |
| Ravenloft | Bestiario transcrito; los dominios y las guías son resúmenes propios, solo en español |

Para merges manuales o validación fina, ver [`scripts/README.md`](scripts/README.md).

## Scripts

| Comando | Qué hace |
|---------|----------|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` / `npm start` | Build y servidor de producción |
| `npm run lint` | ESLint |
| `npm run extract:phb` | PDF PHB → `raw/phb/` |
| `npm run content:validate` | Valida todo el JSON con Zod y los enlaces de los resúmenes |

## Estructura útil

```
content/          # Datos de la app (JSON + guías)
messages/         # Textos de UI (es.json / en.json)
raw/              # Texto extraído de PDFs (gitignored)
scripts/          # Extracción y parseo
src/app/[locale]/ # Rutas /es/... y /en/...
```

## Notas

- No hace falta `.env` para usar la web en local.
- Comparte la app en LAN con `npm start` en un PC de la mesa si quieres; evita desplegarla en público con el contenido de los manuales.
