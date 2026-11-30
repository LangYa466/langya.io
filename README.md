# langya.io

Personal site of LangYa (AS213876 NOC): a single brutalist, magazine-style page with kinetic type, in Traditional Chinese, Simplified Chinese and English.

Live at <https://langya.io>.

## Stack

- [Astro 7](https://astro.build), static output
- [Tailwind CSS 4](https://tailwindcss.com)
- [Bun](https://bun.sh) for installs and scripts
- Fonts: Anybody (variable width and weight), Noto Serif TC / SC

## Development

```sh
bun install
bun run dev      # http://localhost:4321
bun run check    # astro check (type-checks .astro and .ts)
bun run build    # outputs to dist/
bun run preview  # serves dist/
```

`bun.lock` is not committed.

## Structure

| Path | What it holds |
| --- | --- |
| `src/consts.ts` | Name, site URL, contact links |
| `src/i18n.ts` | All copy for `zh-tw`, `zh-cn`, `en` |
| `src/components/Spread.astro` | The page itself, rendered once per locale |
| `src/scripts/spread.ts` | Pull-and-spring interaction and kinetic letters |
| `src/styles/global.css` | Theme tokens and all styles |
| `src/pages/` | `/` (zh-TW), `/zh-cn/`, `/en/`, `404` |

## Languages

`/` serves Traditional Chinese. On a first visit, a small inline script sends the browser to `/zh-cn/` or `/en/` based on `navigator.languages`; languages other than Chinese fall back to English. Picking a language in the header saves it to `localStorage`, and that choice wins over detection afterwards. Every locale page carries `hreflang` alternates.

## Motion

Blocks can be pulled with rubber-band resistance and spring back on release; the name letters widen and thicken with speed and pointer proximity. With `prefers-reduced-motion: reduce` the script does not run and the page is static.

## Deployment

Cloudflare Pages project `langya-io`, connected to this repository; every push to `main` deploys.

| Setting | Value |
| --- | --- |
| Build command | `bun install && bun run build` |
| Output directory | `dist` |
| `SKIP_DEPENDENCY_INSTALL` | `true` (otherwise Pages installs with npm) |
| `BUN_VERSION` | `1.4.4` |
| Node version | from `.node-version` |

The custom domain `langya.io` points to the project through a proxied CNAME.
