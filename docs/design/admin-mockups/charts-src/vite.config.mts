import { defineConfig } from 'vite'
import { fileURLToPath } from 'node:url'
import { readFileSync, writeFileSync } from 'node:fs'

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url))

// Never empty or bundle the siblings of this prototype. Only write the finished page.
export default defineConfig({
  root: here('.'),
  publicDir: false,
  envDir: false,
  oxc: { jsx: { runtime: 'automatic' } },
  define: { 'process.env.NODE_ENV': '"production"' },
  build: {
    write: false, emptyOutDir: false, modulePreload: false,
    lib: { entry: here('main.tsx'), formats: ['iife'], name: 'OverviewCharts' },
    cssCodeSplit: false, minify: 'oxc',
  },
  plugins: [{
    name: 'single-offline-chart-page',
    enforce: 'pre',
    load(id) {
      // The shared Counter imports all admin styles. Keep only its digit strips.
      if (id.replaceAll('\\', '/').endsWith('/admin/kit/kit.css')) return ''
    },
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        let css = '', js = ''
        for (const file of Object.values(bundle)) {
          if (file.type === 'chunk') js += file.code
          else if (file.fileName.endsWith('.css')) css += file.source
          else throw new Error('Unexpected external asset ' + file.fileName)
        }
        if (!css || !js) throw new Error('Missing CSS or JS')
        const notices = readFileSync(here('../../../../THIRD_PARTY_NOTICES.md'), 'utf8')
        const license = notices.slice(notices.indexOf('MIT + Commons Clause'))
        const html = `<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; form-action 'none'">
<title>Overview charts · Jojo Usafi</title>
<!-- React Bits adaptations. See THIRD_PARTY_NOTICES.md
${license} -->
<style>${css}</style></head>
<body><div id="root"></div><script>${js.replace(/<\/script/gi, '<\\/script')}</script></body></html>`
        writeFileSync(here('../charts.html'), html)
      }
    }
  }]
})
