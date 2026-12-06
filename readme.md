# ss-stencil-web-components-lib

Libreria de Web Components reutilizables desarrollados con StencilJS para SliceSoft.

## Uso

Los componentes consumen tokens CSS de `@slice-soft/ss-design-system` **2.13.0 o
superior**: cada componente migrado lee solo sus propios tokens
(`--ss-<componente>-*`), que existen desde esa versión (los de checkbox, radio, switch, slider y label desde la 2.9.0; los del resto de los átomos desde la 2.10.0; los de las moléculas desde la 2.11.0; los de los organismos desde la 2.12.0; los estilos visuales desde la 2.13.0). Con una versión anterior
esos componentes se ven sin estilo. Carga `_variables.css` antes de usar la
librería y `_dark.css` después si necesitas modo oscuro; el tema se cambia
con `data-theme="dark"` (o `"light"`) en `<html>` o en cualquier contenedor.

```html
<link rel="stylesheet" href="<ruta a ss-design-system>/css/_variables.css">
<link rel="stylesheet" href="<ruta a ss-design-system>/css/_dark.css">
```

### Estilos visuales

Con `_styles.css` (o un solo estilo, `styles/_<nombre>.css`) cargado después de
`_variables.css`, `data-style` en `<html>` o en cualquier contenedor cambia cómo
se dibujan los componentes de adentro: `brutal`, `glass`, `clay`, `minimal` o
`maximal`; `base` es el look estándar con nombre, para volver a él dentro de una
zona con estilo. Cada estilo se ajusta con unos pocos parámetros
(`--ss-style-<estilo>-<parámetro>`, en el mismo elemento del `data-style`), y
todos sus valores salen de ellos. Se combina y se anida con `data-theme`. Ningún prop depende del
estilo: los mismos `color`, `appearance` y `size` funcionan igual en todos.

```html
<link rel="stylesheet" href="<ruta a ss-design-system>/css/_styles.css">

<body data-style="brutal" style="--ss-style-brutal-offset: 6px">
  <section data-style="base">…</section>
</body>
```

La librería no depende de dónde vengan esos archivos: tu build, el paquete o
cualquier servidor, siempre que respeten el esquema de variables de
ss-design-system.

La versión con la que se prueba la librería está en `test/tokens.config.json`.
Los tests no usan la red ni los valores de ninguna marca real: leen una copia
versionada de ss-design-system en `test/tokens/design-system/` (la estructura),
que se actualiza con `npm run tokens:sync` copiando un build local
(`../ss-design-system/dist/css`, o `-- --from <ruta>/dist/css`), y encima la
marca genérica de pruebas `test/brands/test-base/`.

```bash
npm install @slice-soft/ss-stencil-web-components-lib
```

Con un bundler (Vite, Astro, Next.js, webpack), importa los componentes, no el
loader: el loader arma la ruta de cada chunk en tiempo de ejecución y el bundler
nunca los emite.

```ts
// Todos los componentes
import '@slice-soft/ss-stencil-web-components-lib/all';

// O solo los que usa la página
import '@slice-soft/ss-stencil-web-components-lib/components/ss-button';
```

Sin bundler, desde el CDN: ver [docs/distribution.md](docs/distribution.md).

## Desarrollo local

```bash
git clone https://github.com/slice-soft/ss-stencil-web-components-lib.git
cd ss-stencil-web-components-lib
npm install
npm start
```

`src/index.html` es una página vacía que solo carga los tokens y la librería. El
playground es local y no se versiona: si existe `src/playground.html` (ignorado
por git), `npm start` lo sirve en su lugar. Incluye búsqueda, enlaces directos a
los ejemplos y controles de tema y marca de prueba; toma la versión de los tokens
de `test/tokens.config.json`. La última versión versionada está en el historial
(`git show 6268ae5:src/index.html`). Si trabajas por SSH, inicia el servidor en el host remoto y abre
un túnel desde tu equipo:

```bash
# Host remoto
npm start -- --address 127.0.0.1 --port 3434 --no-open

# Equipo local
ssh -N -L 3434:127.0.0.1:3434 usuario@host
```

Abre `http://127.0.0.1:3434` en tu navegador.

## Scripts

```bash
npm run build
npm test
npm run lint
```

## Documentacion

| Archivo | Que contiene |
| --------- | -------------- |
| `docs/status.md` | Que existe hoy, que sigue y que esta bloqueado. Se actualiza en cada iteracion |
| `docs/conventions.md` | Reglas propias de este repo y las trampas detras de cada una |
| `docs/atoms.md` | Inventario de atomos y la regla de encapsulacion |
| `docs/distribution.md` | Consumo desde HTML, React, Angular y Vue |
| `docs/pending-token-proposals.md` | Tokens acordados y propuestas pendientes |
| `MOLECULES_ARCHITECTURE.md` | Registro de diseno de la capa de moleculas. Es historico: no refleja el estado actual |

## Salidas

- `dist`: loader ESM/CJS y bundles lazy-loaded.
- `dist-custom-elements`: componentes standalone.
- `docs-readme`: documentacion generada por componente.
- `docs-vscode`: metadata para autocompletado.
- `www`: demo local de Stencil.

La fuente de verdad de tokens es `@slice-soft/ss-design-system`; los tokens legacy locales fueron retirados del codigo fuente.

## Comunidad

- 💬 **Preguntas y conversación:** [SliceSoft Discord](https://discord.gg/JTTXyX5cEQ), canal `#help-libs`
- 🐛 **Bugs, ideas y propuestas:** [abre un issue](https://github.com/slice-soft/ss-stencil-web-components-lib/issues/new/choose)
- 📜 **Gobernanza:** las reglas de todos los proyectos de SliceSoft viven en [ss-community](https://github.com/slice-soft/ss-community)
