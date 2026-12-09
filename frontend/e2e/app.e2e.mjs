// Prueba E2E (versión original, antes del rediseño) con Chrome headless + DevTools Protocol (sin dependencias extra).
// Uso: npm run test:e2e
//   - Levanta el servidor de Vite en un puerto libre (o usa la URL pasada como 1er argumento).
//   - Chrome: variable CHROME_PATH o las rutas habituales de Windows, macOS y Linux.
//   - Capturas: variable E2E_SHOTS o una carpeta temporal (se imprime al final).
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { dictionaries } from '../src/locales/index.js'
import { knowledgeBase, platformTopics } from '../src/lulu/knowledgeBase.js'
import { answer } from '../src/lulu/engine.js'

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const chromeCandidates = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].filter(Boolean)
const CHROME = chromeCandidates.find((p) => existsSync(p))
if (!CHROME) {
  console.error('No encontré Chrome. Define CHROME_PATH con la ruta del ejecutable.')
  process.exit(1)
}

let viteServer = null
let APP_URL = process.argv[2]
if (!APP_URL) {
  const { createServer } = await import('vite')
  viteServer = await createServer({
    root: join(dirname(fileURLToPath(import.meta.url)), '..'),
    server: { port: 5290, strictPort: false },
    logLevel: 'error',
  })
  await viteServer.listen()
  APP_URL = viteServer.resolvedUrls.local[0]
}
const OUT_DIR = process.env.E2E_SHOTS || mkdtempSync(join(tmpdir(), 'ama-llulla-shots-'))
mkdirSync(OUT_DIR, { recursive: true })
const PORT = 9333

const profile = mkdtempSync(join(tmpdir(), 'al-e2e-'))
const chrome = spawn(CHROME, [
  '--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--no-first-run', '--no-default-browser-check', '--window-size=375,812', 'about:blank',
], { stdio: 'ignore' })

let wsUrl
for (let i = 0; i < 50 && !wsUrl; i++) {
  try {
    const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()
    wsUrl = list.find((t) => t.type === 'page')?.webSocketDebuggerUrl
  } catch { /* aún no arranca */ }
  if (!wsUrl) await sleep(200)
}
const ws = new WebSocket(wsUrl)
await new Promise((r) => ws.addEventListener('open', r))
let nextId = 1
const pending = new Map()
const problems = []
// Modo de las peticiones a Overpass: 'pass' (normal), 'fail' (error de red) o 'hang' (no responde).
let overpassMode = 'pass'
ws.addEventListener('message', (event) => {
  const msg = JSON.parse(event.data)
  if (msg.method === 'Fetch.requestPaused') {
    const { requestId } = msg.params
    if (overpassMode === 'fail') send('Fetch.failRequest', { requestId, errorReason: 'InternetDisconnected' }).catch(() => {})
    else if (overpassMode === 'pass') send('Fetch.continueRequest', { requestId }).catch(() => {})
    return
  }
  if (msg.id && pending.has(msg.id)) {
    pending.get(msg.id)(msg)
    pending.delete(msg.id)
  } else if (msg.method === 'Runtime.exceptionThrown') {
    problems.push(`EXCEPCIÓN: ${msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text}`)
  } else if (msg.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(msg.params.type)) {
    problems.push(`console.${msg.params.type}: ${msg.params.args.map((a) => a.value ?? a.description).join(' ')}`)
  }
})
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const id = nextId++
    pending.set(id, (msg) => (msg.error ? reject(new Error(`${method}: ${msg.error.message}`)) : resolve(msg.result)))
    ws.send(JSON.stringify({ id, method, params }))
  })

async function ev(expression) {
  const res = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
  if (res.exceptionDetails) throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text)
  return res.result.value
}

async function shot(name) {
  const { data } = await send('Page.captureScreenshot', { format: 'png' })
  writeFileSync(join(OUT_DIR, `${name}.png`), Buffer.from(data, 'base64'))
}

const helpers = `window.__t = {
  all(sel) { return [...document.querySelectorAll(sel)] },
  find(sel, text) {
    const el = this.all(sel).find((e) => e.textContent.toLowerCase().includes(text.toLowerCase()))
    if (!el) throw new Error('no encontré ' + sel + ' con "' + text + '"')
    return el
  },
  click(sel, text) { const el = text === undefined ? document.querySelector(sel) : this.find(sel, text); if (!el) throw new Error('no encontré ' + sel); el.click(); return true },
  set(el, value) {
    if (typeof el === 'string') el = document.querySelector(el)
    const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : el.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, value)
    el.dispatchEvent(new Event('input', { bubbles: true }))
    el.dispatchEvent(new Event('change', { bubbles: true }))
    return true
  },
  text(sel) { return this.all(sel).map((e) => e.innerText.replace(/\\s+/g, ' ').trim()) },
}`

await send('Runtime.enable')
await send('Page.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 400, height: 860, deviceScaleFactor: 1, mobile: true })
await send('Page.addScriptToEvaluateOnNewDocument', { source: helpers })

const results = []
function check(name, ok, detail = '') {
  results.push({ name, ok, detail })
  console.log(`${ok ? '✅' : '❌'} ${name}${detail ? ` — ${detail}` : ''}`)
}
async function go(url) {
  await send('Page.navigate', { url })
  await sleep(600)
  for (let i = 0; i < 60; i++) {
    const ready = await ev(`!!document.querySelector('.bottom-nav') && !!window.__t`).catch(() => false)
    if (ready) break
    await sleep(250)
  }
  await sleep(400)
}
const nav = (label) => ev(`__t.click('.nav-item', '${label}')`).then(() => sleep(350))
async function loginAs(email, password = 'Admin123') {
  await ev(`__t.set('input[type=email]', ${JSON.stringify(email)})`)
  await ev(`__t.set('input[type=password]', ${JSON.stringify(password)})`)
  await ev(`__t.click('.auth-form button')`)
  await sleep(250)
}

// ---------- 1. bienvenida e idiomas ----------
await go(APP_URL)
await ev('localStorage.clear()')
await go(APP_URL)
check('bienvenida aparece la primera vez', await ev(`!!document.querySelector('.welcome-overlay')`))
await shot('01-bienvenida')
await ev(`__t.click('.welcome-lang', 'quechua')`)
await sleep(300)
check('elegir idioma muestra el inicio de sesión', await ev(`!!document.querySelector('.auth-overlay')`))
await loginAs('usuario@ama-llulla.demo')
check('la cuenta de persona común inicia sesión', !(await ev(`!!document.querySelector('.auth-overlay')`)))
const navQu = await ev(`__t.text('.nav-label').join(', ')`)
check('quechua cambia la navegación', navQu.includes('maskay'), navQu)
await nav('perfilniy')
await ev(`__t.click('.lang-btn', 'español')`)
await sleep(300)
const navEs = await ev(`__t.text('.nav-label').join(', ')`)
check('volver a español', navEs.includes('explorar'), navEs)
await go(APP_URL)
check('la bienvenida no vuelve tras elegir idioma', !(await ev(`!!document.querySelector('.welcome-overlay')`)))

// ---------- 2. lulu ----------
async function ask(question) {
  await ev(`__t.set('.lulu-input', ${JSON.stringify(question)})`)
  await ev(`__t.click('.lulu-send')`)
  await sleep(250)
  const typing = await ev(`!!document.querySelector('.lulu-typing')`)
  await sleep(900)
  const bubbles = await ev(`__t.all('.lulu-bubble-lulu').length`)
  const text = await ev(`(() => { const b = __t.all('.lulu-bubble-lulu').at(-1); return b.querySelector('.lulu-answer-text').innerText })()`)
  const citas = await ev(`(() => { const b = __t.all('.lulu-bubble-lulu').at(-1); return [...b.querySelectorAll('.lulu-source-btn')].map((e) => e.innerText.replace('📖', '').trim()) })()`)
  return { typing, bubbles, text, citas }
}

await nav('lulu')
const cases = [
  ['me llegó un citatorio', 'Art. 115'],
  ['mi esposo me pega', 'Art. 42 · parágrafo I'],
  ['me despidieron sin pagarme', 'Art. 13'],
  ['el papá de mi hijo no paga la pensión', 'Art. 109'],
  ['cómo sé si un abogado es real', 'Art. 12'],
]
let first = true
for (const [q, expected] of cases) {
  const r = await ask(q)
  if (first) {
    check('"lulu está escribiendo…" aparece antes de responder', r.typing)
    first = false
  }
  check(`lulu: "${q}"`, r.citas.includes(expected), `citas: ${r.citas.join(' | ')}`)
}
const price = await ask('cuánto cuesta un abogado')
check('lulu: "cuánto cuesta un abogado" (plataforma, sin norma)', price.text.startsWith('esto es información de ama llulla') && price.citas.length === 0, price.text.slice(0, 70))
const bread = await ask('receta de pan')
check('lulu: "receta de pan" → no encontré norma, SIN citas', bread.text.startsWith('no encontré una norma') && bread.citas.length === 0, `${bread.citas.length} citas`)

// tarjeta de la cita Art. 115 (primera respuesta)
await ev(`__t.click('.lulu-source-btn', 'Art. 115')`)
await sleep(200)
const card = await ev(`(() => { const c = document.querySelector('.lulu-source-card'); const a = c.querySelector('a'); return { text: c.innerText.slice(0, 60), href: a.href, target: a.target } })()`)
check('Art. 115 abre la tarjeta con enlace a la norma', card.href.includes('lexivox.org') && card.target === '_blank', `${card.href}`)
await shot('02-lulu')
check('aviso de privacidad visible', (await ev(`document.querySelector('.lulu-privacy').innerText`)).includes('se guardan en este dispositivo'))
await ev(`__t.click('.lulu-history-toggle')`)
await sleep(150)
check('el historial local permite borrar una conversación', (await ev(`__t.all('.lulu-history-item').length`)) === 1)
await ev(`__t.click('.lulu-history-delete')`)
await sleep(150)
check('borrar del historial elimina el chat guardado', (await ev(`JSON.parse(localStorage.getItem('ama-llulla-chat-history-demo-common')).length`)) === 0)
await ev(`__t.click('.lulu-history-toggle')`)
await sleep(150)
await ask('me llegó un citatorio')
const mic = await ev(`(() => { const b = document.querySelector('.lulu-mic'); return { disabled: b.disabled, title: b.parentElement.title } })()`)
check('micrófono con dictado o tooltip de aviso', mic.disabled ? mic.title.includes('usa chrome') : true, JSON.stringify(mic))

await ev(`__t.click('.lulu-clear-btn')`)
await sleep(200)
check('"borrar conversación" vacía el chat', (await ev(`__t.all('.lulu-bubble').length`)) === 0)

const fired = await ask('me despidieron')
check('"me despidieron" ofrece ver abogados de laboral', (await ev(`__t.text('.lulu-lawyers-btn').join()`)).includes('laboral'), fired.citas.join(' | '))
await ev(`__t.click('.lulu-lawyers-btn')`)
await sleep(400)
const activeChip = await ev(`__t.text('.filter-chip-active').join()`)
check('abogados abre con el filtro laboral aplicado', activeChip === 'laboral', activeChip)

// ---------- 3. filtros ----------
await ev(`__t.set('.filter-price input', '300')`)
await sleep(300)
const filtered = await ev(`__t.text('.lawyer-list-card h3')`)
check('laboral + máx. Bs. 300 → solo dra. valeria fernández', filtered.length === 1 && filtered[0] === 'dra. valeria fernández', filtered.join(', '))
await ev(`__t.click('.filter-chip', 'penal')`)
await sleep(200)
check('mensaje sin resultados (penal ≤ Bs. 300)', (await ev(`!!document.querySelector('.lawyers-empty')`)))
await shot('03-filtros')

// ---------- 4. perfil del abogado, cita y pago ----------
await nav('abogados')
await ev(`__t.find('.lawyer-list-card', 'maría quispe').querySelector('.lawyer-profile-button').click()`)
await sleep(300)
const profileText = await ev(`document.querySelector('.lawyer-profile-card').innerText`)
check('perfil muestra matrícula, habilitado, sello RPA (demo) y precio fijo',
  ['RPA-LP-10234', 'habilitado', 'verificado en RPA (demo)', 'precio público fijo, igual para todos'].every((s) => profileText.includes(s)))
const sheetOnOpen = await ev(`__t.text('.lawyer-registry > div').join(' | ')`)
check('la ficha muestra departamento y año al abrir, sin "volver a verificar"',
  /departamento La Paz/i.test(sheetOnOpen) && /registrado desde 2016/i.test(sheetOnOpen) && !(await ev(`!!document.querySelector('.lawyer-recheck')`)), sheetOnOpen)
await ev(`__t.click('.lawyer-recheck-button')`)
await sleep(1300)
check('"volver a verificar" sigue mostrando la verificación en vivo', (await ev(`__t.text('.lawyer-recheck').join()`)).includes('habilitado en el rpa (demo) · La Paz, desde 2016'), await ev(`__t.text('.lawyer-recheck').join()`))

// hora pasada hoy
await ev(`(() => { const d = new Date(); const s = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); __t.set('.appointment-form input[type=date]', s); __t.set('.appointment-form input[type=time]', '00:00'); })()`)
await ev(`__t.click('.appointment-form button[type=submit]')`)
await sleep(200)
const pastError = await ev(`__t.text('.appointment-error').join()`)
check('hoy con hora pasada → error claro', pastError.includes('esa hora ya pasó'), pastError)

await ev(`(() => { const d = new Date(); d.setDate(d.getDate() + 1); const s = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); __t.set('.appointment-form input[type=date]', s); __t.set('.appointment-form input[type=time]', '10:00'); })()`)
await ev(`__t.click('.appointment-form button[type=submit]')`)
await sleep(300)
const breakdown = await ev(`document.querySelector('.payment-breakdown').innerText.replace(/\\s+/g, ' ')`)
check('cita de Bs. 300 → comisión Bs. 21, abogado recibe Bs. 279',
  breakdown.includes('Bs. 21') && breakdown.includes('Bs. 279') && breakdown.includes('tú pagas (simulado) Bs. 300'), breakdown)
check('QR falso con "QR de prueba — no pagar"', (await ev(`document.querySelector('.fake-qr figcaption')?.innerText`)) === 'QR de prueba — no pagar')
await shot('04-pago')
await ev(`__t.click('.appointment-primary-button', 'confirmar')`)
await sleep(300)
check('confirmar guarda la cita', (await ev(`document.body.innerText`)).includes('¡tu cita está guardada!'))
const stored = await ev(`JSON.parse(localStorage.getItem('ama-llulla-appointments'))[0]`)
check('la cita guarda commission y lawyerReceives', stored.commission === 21 && stored.lawyerReceives === 279, JSON.stringify({ c: stored.commission, r: stored.lawyerReceives }))

// ---------- 4b. roles y creación de cuenta ----------
await nav('perfil')
await ev(`__t.click('.profile-logout')`)
await loginAs('admin@ama-llulla.demo')
check('el administrador ve el dashboard de uso y dinero', await ev(`!!document.querySelector('.admin-dashboard') && document.querySelector('.admin-money').innerText.includes('Bs. 300')`))
await ev(`__t.click('.profile-logout')`)
await loginAs('abogado@ama-llulla.demo')
check('el profesional ve su calendario y la cita programada', await ev(`!!document.querySelector('.professional-calendar') && !!document.querySelector('.professional-appointment-card')`))
check('la cita profesional incluye horario y checklist', await ev(`document.querySelector('.professional-appointment-top').innerText.includes('10:00') && !!document.querySelector('.professional-checklist-item input[type=checkbox]')`))
await nav('perfil')
await ev(`__t.click('.profile-logout')`)
await ev(`__t.click('.auth-switch')`)
await ev(`__t.set('input[autocomplete=name]', 'Cuenta creada')`)
await ev(`__t.set('input[type=email]', 'cuenta@ama-llulla.demo')`)
await ev(`__t.set('input[type=password]', 'Prueba123')`)
await ev(`__t.set('select', 'common')`)
await ev(`__t.click('.auth-form button')`)
await sleep(250)
await nav('perfil')
check('una cuenta nueva se crea y entra con su rol', (await ev(`document.querySelector('.profile-name').innerText`)) === 'Cuenta creada')
await ev(`__t.click('.profile-logout')`)
await loginAs('cuenta@ama-llulla.demo', 'Prueba123')
check('la cuenta creada puede volver a iniciar sesión', !(await ev(`!!document.querySelector('.auth-overlay')`)))
await ev(`__t.click('.profile-logout')`)
await loginAs('usuario@ama-llulla.demo')

// ---------- 5. panel del abogado ----------
async function openPanel() {
  await nav('perfil')
  await ev(`__t.click('.profile-menu-item', 'soy abogado')`)
  await sleep(250)
}
async function verify(matricula, ci) {
  const inputs = `__t.all('.lawyer-panel .appointment-form input')`
  await ev(`__t.set(${inputs}[0], '${matricula}')`)
  await ev(`__t.set(${inputs}[1], '${ci}')`)
  await ev(`__t.click('.lawyer-panel button[type=submit]')`)
  await sleep(250)
  const loading = await ev(`__t.text('.lawyer-panel button[type=submit]').join()`)
  await sleep(1100)
  return loading
}

await openPanel()
const loadingText = await verify('RPA-LP-07001', '3011223')
check('panel: estado de carga al verificar', loadingText.includes('consultando'), loadingText)
const suspended = await ev(`__t.text('.lawyer-panel .appointment-error').join()`)
check('RPA-LP-07001 + CI 3011223 → rechazada por suspendida', suspended.includes('suspendido'), suspended)

await verify('RPA-LP-13377', '8123456')
check('RPA-LP-13377 + CI 8123456 → verificada', (await ev(`__t.text('.panel-verified').join()`)).includes('habilitada'))
check('nombre rellenado desde el registro', (await ev(`document.querySelector('.panel-name input').value`)) === 'lucía choque')
await ev(`__t.click('.lawyer-panel .filter-chip', 'familia')`)
await ev(`__t.set('.lawyer-panel textarea', 'asesoría en familia y pensiones de alimentos en el alto.')`)
await ev(`__t.set('.lawyer-panel input[type=number]', '220')`)
await ev(`__t.click('.lawyer-panel button[type=submit]')`)
await sleep(250)
await ev(`__t.click('.lawyer-panel .appointment-primary-button', 'publicar mi perfil')`)
await sleep(300)
check('publicar muestra confirmación', (await ev(`__t.text('.panel-verified').join()`)).includes('publicado'))
await shot('05-panel')
await ev(`__t.click('.lawyer-panel .appointment-primary-button', 'ver en explorar')`)
await sleep(500)
const topCard = await ev(`document.querySelector('.lawyer-card.active .card-name')?.innerText`)
const topNew = await ev(`!!document.querySelector('.lawyer-card.active .card-new')`)
check('el perfil nuevo aparece primero en explorar con "nuevo"', topCard === 'dra. lucía choque' && topNew, topCard)
await shot('06-explorar-nuevo')

// ---------- 6. explorar: like, doble clic, favoritos ----------
await ev(`(() => { const b = document.querySelector('.action-like'); b.click(); b.click(); })()`)
await sleep(700)
const pill = await ev(`document.querySelector('.match-pill')?.innerText`)
check('doble clic rápido en ♥ cuenta 1 match', pill === '✓ 1 match', pill)
await nav('perfil')
const stats = await ev(`__t.text('.profile-stat').join(' | ')`)
check('perfil: estadísticas reales (1 match, 1 favorito, 1 cita, consultas a lulu)', stats.includes('1 matches') && stats.includes('1 favoritos') && stats.includes('1 citas') && /\d+ consultas a lulu/.test(stats), stats)

// ---------- 7. modo oscuro: capturas de todas las pantallas ----------
await ev(`__t.click('.theme-toggle')`)
await sleep(200)
await shot('10-oscuro-perfil')
await ev(`__t.click('.profile-menu-item', 'privacidad')`)
await sleep(200)
await shot('11-oscuro-privacidad')
await nav('explorar')
await shot('12-oscuro-explorar')
await nav('abogados')
await shot('13-oscuro-abogados')
await ev(`__t.all('.lawyer-profile-button')[0].click()`)
await sleep(200)
await shot('14-oscuro-perfil-abogado')
await nav('lulu')
await ask('me llegó un citatorio')
await ev(`__t.click('.lulu-source-btn', 'Art. 115')`)
await sleep(200)
await shot('15-oscuro-lulu')
await nav('mapa')
await sleep(1500)
check('el mapa carga', await ev(`!!document.querySelector('.leaflet-container')`))
await shot('16-oscuro-mapa')
await ev(`__t.click('.theme-toggle')`)

// ---------- 8. privacidad: historial local y borrar datos ----------
await nav('perfil')
await ev(`__t.click('.profile-menu-item', 'privacidad')`)
await sleep(200)
const keysBefore = await ev(`Object.keys(localStorage).filter((k) => k.startsWith('ama-llulla-'))`)
check('el historial local de chat tiene una clave independiente', keysBefore.includes('ama-llulla-chat-history-demo-common'), keysBefore.join(', '))
await ev(`__t.click('.info-danger-button')`)
await ev(`__t.click('.info-danger-button', 'sí, borrar')`)
await sleep(300)
const keysAfter = await ev(`Object.keys(localStorage).filter((k) => k.startsWith('ama-llulla-'))`)
check('"borrar todos mis datos" limpia ama-llulla-*', keysAfter.length === 0, `antes: ${keysBefore.length}, después: ${keysAfter.length}`)
await loginAs('usuario@ama-llulla.demo')

// ---------- 9. ayuda ----------
await nav('perfil')
await ev(`__t.click('.lawyer-back-button')`)
await sleep(200)
await ev(`__t.click('.profile-menu-item', 'ayuda')`)
await sleep(200)
check('ayuda: 6 preguntas y versión', (await ev(`__t.all('.info-faq').length`)) === 6 && (await ev(`!!document.querySelector('.info-version')`)))

// ---------- 9b. mapa: lista de respaldo si Overpass falla o tarda ----------
await send('Fetch.enable', { patterns: [{ urlPattern: '*overpass*' }] })
overpassMode = 'fail'
await nav('mapa')
await sleep(1200)
const noticeFail = await ev(`document.querySelector('.map-notice')?.innerText ?? ''`)
const savedCount = await ev(`__t.all('.map-fallback-list li').length`)
check('Overpass con error → aviso de lugares guardados', noticeFail.includes('Sin conexión al servicio de mapas: mostrando lugares guardados'), noticeFail)
check('lista de respaldo con 11 lugares y botón "Reintentar"', savedCount === 11 && (await ev(`!!document.querySelector('.map-notice .map-retry')`)), `${savedCount} lugares`)
check('los lugares guardados también salen en el mapa', (await ev(`__t.all('.legal-map-pin').length`)) === 11)
await ev(`__t.click('.map-filter', 'notarías')`)
await sleep(200)
check('el filtro también aplica a la lista guardada (2 notarías)', (await ev(`__t.all('.map-fallback-list li').length`)) === 2)
await ev(`__t.click('.map-filter', 'todos')`)
await ev(`__t.all('.map-fallback-list button')[0].click()`)
await sleep(200)
check('tocar un lugar guardado lo selecciona', !!(await ev(`document.querySelector('.map-result-name')?.innerText`)))
await shot('17-mapa-respaldo')
overpassMode = 'hang'
await ev(`__t.click('.map-retry')`)
await sleep(4000)
const hangEarly = await ev(`({ loading: document.body.innerText.includes('Buscando lugares cercanos'), notice: !!document.querySelector('.map-notice') })`)
check('"Reintentar" vuelve a consultar (a los 4 s sigue buscando)', hangEarly.loading && !hangEarly.notice, JSON.stringify(hangEarly))
await sleep(7000)
check('Overpass sin respuesta en 10 s → lista guardada', (await ev(`!!document.querySelector('.map-notice')`)) && (await ev(`__t.all('.map-fallback-list li').length`)) === 11)
overpassMode = 'pass'
await send('Fetch.disable')

// ---------- 10. fase 6: toda la plataforma en quechua, aymara e inglés (375 px) ----------
await send('Emulation.setDeviceMetricsOverride', { width: 375, height: 812, deviceScaleFactor: 1, mobile: true })

// Fragmentos en español que NO deberían verse en otro idioma: textos de es.js que cambian en
// ese idioma y los textos de Lulu en español. (Los nombres de leyes y propios no están aquí.)
const kbSpanish = [...knowledgeBase, ...platformTopics].flatMap((topic) => [
  topic.respuesta, ...(topic.pasos || []), ...(topic.citas || []).map((c) => c.resumen),
])
function spanishLeftovers(language, texts) {
  const target = dictionaries[language]
  const short = new Set()
  const long = [...kbSpanish]
  for (const [key, value] of Object.entries(dictionaries.es)) {
    if (target[key] === value) continue
    for (const piece of value.split(/\{\w+\}/).map((p) => p.trim().toLowerCase())) {
      if (piece.length >= 12) long.push(piece)
      else if (piece.length >= 4) short.add(piece)
    }
  }
  // Un texto que también es un valor del idioma activo es correcto (p. ej. el selector de
  // idioma muestra "español", "quechua"… en su propia lengua en todos los idiomas).
  const ownValues = new Set(Object.values(target).map((v) => v.trim().toLowerCase()))
  const found = new Set()
  for (const raw of texts) {
    const text = raw.trim().toLowerCase()
    if (short.has(text) && !ownValues.has(text)) found.add(raw.trim())
    for (const piece of long) if (text.includes(piece.toLowerCase())) found.add(`${raw.trim().slice(0, 60)}  ← "${piece.slice(0, 40)}"`)
  }
  return [...found]
}

// Textos visibles y atributos de la pantalla, más los elementos con texto cortado o desbordado.
const collectScript = `(() => {
  const texts = [document.title]
  const cut = []
  const skip = (el) => el.closest('.leaflet-container, [lang="es"]')
  const scrollsX = (el) => { for (let p = el.parentElement; p; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (o === 'auto' || o === 'scroll') return true } return false }
  for (const el of document.querySelectorAll('.phone *')) {
    if (skip(el)) continue
    const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(' ').replace(/\\s+/g, ' ').trim()
    if (own) texts.push(own)
    for (const attr of ['placeholder', 'aria-label', 'title', 'alt']) if (el.getAttribute(attr)) texts.push(el.getAttribute(attr))
    const r = el.getBoundingClientRect()
    if (r.width === 0 || !own) continue
    // texto que no cabe en su caja (cortado con overflow hidden o desbordado encima de otro)
    const cs = getComputedStyle(el)
    const clips = cs.overflow !== 'visible' || (cs.display !== 'inline' && el.clientWidth > 0 && el.children.length === 0)
    if (el.scrollWidth > el.clientWidth + 1 && clips) cut.push((el.className || el.tagName) + ' "' + own.slice(0, 30) + '"')
    else if (r.right > window.innerWidth + 1 && !scrollsX(el)) cut.push('fuera de pantalla: ' + (el.className || el.tagName) + ' "' + own.slice(0, 30) + '"')
  }
  return { texts, cut }
})()`

const navIndex = { explorar: 0, abogados: 1, lulu: 2, mapa: 3, perfil: 4 }
const navTo = (key) => ev(`__t.all('.nav-item')[${navIndex[key]}].click()`).then(() => sleep(400))
const todayIso = `(() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') })()`
const tomorrowIso = `(() => { const d = new Date(); d.setDate(d.getDate() + 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') })()`

async function tourLanguage(language) {
  const tr = dictionaries[language]
  const leftovers = new Set()
  const cutTexts = new Set()
  async function collect(screen) {
    const { texts, cut } = await ev(collectScript)
    for (const item of spanishLeftovers(language, texts)) leftovers.add(`${screen}: ${item}`)
    for (const item of cut) cutTexts.add(`${screen}: ${item}`)
  }

  // datos limpios, con el idioma ya elegido para que no aparezca la bienvenida
  await ev(`localStorage.clear(); localStorage.setItem('ama-llulla-language', 'es'); localStorage.setItem('ama-llulla-session', JSON.stringify({ id: 'demo-common', name: 'Usuario demo', email: 'usuario@ama-llulla.demo', role: 'common' }))`)
  await go(APP_URL)
  await navTo('perfil')
  await ev(`__t.click('.lang-btn', '${dictionaries.es[`lang.option.${language}`]}')`)
  await sleep(300)
  check(`${language}: <html lang> y document.title cambian`, (await ev('document.documentElement.lang')) === language && (await ev('document.title')) === tr['app.title'], await ev('document.title'))
  check(`${language}: navegación traducida`, (await ev(`__t.text('.nav-label').join(', ')`)) === ['explorar', 'abogados', 'lulu', 'mapa', 'perfil'].map((k) => tr[`nav.${k}`]).join(', '))

  // explorar
  await navTo('explorar'); await collect('explorar'); await shot(`30-${language}-explorar`)
  await ev(`document.querySelector('.action-like').click()`); await sleep(500); await collect('explorar con match')

  // abogados: lista, filtros sin resultados, perfil, verificación, cita, errores, pago, confirmación
  await navTo('abogados'); await collect('abogados'); await shot(`31-${language}-abogados`)
  await ev(`__t.set('.filter-price input', '100')`); await sleep(200); await collect('abogados sin resultados')
  check(`${language}: mensaje sin resultados traducido`, (await ev(`document.querySelector('.lawyers-empty p').textContent`)) === tr['lawyers.empty'])
  await ev(`document.querySelector('.lawyers-empty .filter-clear').click()`); await sleep(200)
  await ev(`__t.all('.lawyer-profile-button')[0].click()`); await sleep(300)
  await ev(`document.querySelector('.lawyer-recheck-button').click()`); await sleep(1300)
  await collect('perfil del abogado'); await shot(`32-${language}-perfil-abogado`)
  check(`${language}: ficha y verificación en vivo traducidas`, (await ev(`document.querySelector('.lawyer-recheck').textContent`)).includes(tr['lawyerProfile.recheckOk'].split('·')[0].trim()))
  await ev(`__t.set('.appointment-form input[type=date]', ${todayIso}); __t.set('.appointment-form input[type=time]', '00:00')`)
  await ev(`__t.click('.appointment-form button[type=submit]')`); await sleep(200)
  await collect('cita con hora pasada')
  check(`${language}: error de validación traducido`, (await ev(`document.querySelector('.appointment-error').textContent`)).startsWith(tr['appointment.error.pastTime'].split('{')[0]))
  await ev(`__t.set('.appointment-form input[type=date]', ${tomorrowIso}); __t.set('.appointment-form input[type=time]', '10:00')`)
  await ev(`__t.click('.appointment-form button[type=submit]')`); await sleep(300)
  await collect('pago con qr'); await shot(`33-${language}-pago`)
  check(`${language}: recibo y QR traducidos`, (await ev(`document.querySelector('.payment-breakdown').innerText`)).includes(tr['receipt.youPay']) && (await ev(`document.querySelector('.fake-qr figcaption').textContent`)) === tr['qr.caption'])
  await ev(`document.querySelectorAll('.payment-method input')[1].click()`); await sleep(150); await collect('pago con tarjeta')
  await ev(`__t.click('.appointment-primary-button')`); await sleep(300); await collect('cita confirmada')

  // lulu: atajo del idioma, respuesta traducida, cita, "ver en español"
  await navTo('lulu'); await collect('lulu inicio')
  await ev(`__t.all('.lulu-prompt')[0].click()`); await sleep(1300)
  await ev(`__t.all('.lulu-source-btn')[0].click()`); await sleep(200)
  await collect('lulu respuesta'); await shot(`34-${language}-lulu`)
  const expected = knowledgeBase.find((t) => t.id === 'citatorio')
  check(`${language}: la respuesta de Lulu está en el idioma y cita lo mismo`, (await ev(`document.querySelector('.lulu-answer-text').textContent`)) === expected.i18n[language].respuesta
    && (await ev(`__t.text('.lulu-source-btn').join()`)) === expected.citas.map((c) => `📖 ${c.articulo}`).join())
  check(`${language}: el resumen de la cita está traducido y la norma no`, (await ev(`document.querySelector('.lulu-source-card p').textContent`)) === expected.citas[0].resumen_i18n[language]
    && (await ev(`document.querySelector('.lulu-source-card strong').textContent`)) === expected.citas[0].norma)
  const hasOriginal = await ev(`!!document.querySelector('.lulu-original-btn')`)
  if (language === 'en') {
    check('en: sin botón "ver en español" (solo quechua y aymara)', !hasOriginal)
  } else {
    check(`${language}: nota de voz en castellano`, (await ev(`document.querySelector('.lulu-lang-note')?.textContent`)) === tr['lulu.voiceNote'])
    await ev(`document.querySelector('.lulu-original-btn').click()`); await sleep(150)
    check(`${language}: "${tr['lulu.viewSpanish']}" muestra el original en español`, (await ev(`document.querySelector('.lulu-answer-text').textContent`)) === expected.respuesta
      && (await ev(`document.querySelector('.lulu-original-btn').textContent`)) === tr['lulu.viewTranslation'])
    await ev(`document.querySelector('.lulu-original-btn').click()`); await sleep(150)
  }

  // mapa con la lista de respaldo (Overpass falla)
  await send('Fetch.enable', { patterns: [{ urlPattern: '*overpass*' }] })
  overpassMode = 'fail'
  await navTo('mapa'); await sleep(1200)
  await ev(`__t.all('.map-fallback-list button')[0]?.click()`); await sleep(200)
  await collect('mapa'); await shot(`35-${language}-mapa`)
  check(`${language}: aviso del mapa traducido`, (await ev(`document.querySelector('.map-notice').textContent`)).startsWith(tr['map.fallbackNotice']))
  overpassMode = 'pass'
  await send('Fetch.disable')

  // perfil, citas, guardados, panel (errores y rechazo del registro), privacidad, ayuda
  await navTo('perfil'); await collect('perfil'); await shot(`36-${language}-perfil`)
  const openMenu = async (i) => { await ev(`__t.all('.profile-menu-item')[${i}].click()`); await sleep(250) }
  const back = async () => { await ev(`document.querySelector('.lawyer-back-button').click()`); await sleep(200) }
  await openMenu(0); await collect('mis citas'); await back()
  await openMenu(1); await collect('guardados'); await back()
  await openMenu(2); await collect('panel paso 1')
  await ev(`__t.click('.lawyer-panel button[type=submit]')`); await sleep(200); await collect('panel sin datos')
  const inputs = `__t.all('.lawyer-panel .appointment-form input')`
  await ev(`__t.set(${inputs}[0], 'RPA-LP-07001'); __t.set(${inputs}[1], '3011223')`)
  await ev(`__t.click('.lawyer-panel button[type=submit]')`); await sleep(1300)
  await collect('panel matrícula suspendida')
  check(`${language}: motivo de rechazo del registro traducido`, (await ev(`document.querySelector('.lawyer-panel .appointment-error').textContent`)).includes(tr['registry.suspended']))
  await ev(`__t.set(${inputs}[0], 'RPA-LP-13377'); __t.set(${inputs}[1], '8123456')`)
  await ev(`__t.click('.lawyer-panel button[type=submit]')`); await sleep(1300)
  await ev(`__t.click('.lawyer-panel button[type=submit]')`); await sleep(200)
  await collect('panel paso 2'); await shot(`37-${language}-panel`)
  await back()
  await openMenu(3); await ev(`document.querySelector('.info-danger-button').click()`); await sleep(150)
  await collect('privacidad'); await shot(`38-${language}-privacidad`); await back()
  await openMenu(4); await ev(`document.querySelectorAll('.info-faq').forEach((d) => { d.open = true })`); await sleep(150)
  await collect('ayuda'); await shot(`39-${language}-ayuda`)

  check(`${language}: ningún texto en español en ninguna pantalla`, leftovers.size === 0, [...leftovers].slice(0, 12).join(' | '))
  check(`${language}: ningún texto cortado ni fuera de pantalla a 375 px`, cutTexts.size === 0, [...cutTexts].slice(0, 12).join(' | '))
}

for (const language of ['qu', 'ay', 'en']) await tourLanguage(language)

// Lulu en inglés: las mismas citas que en español (y "bread recipe" sin ninguna).
await ev(`__t.all('.nav-item')[2].click()`); await sleep(300)
async function askLulu(question) {
  await ev(`__t.set('.lulu-input', ${JSON.stringify(question)})`)
  await ev(`__t.click('.lulu-send')`)
  await sleep(1100)
  return ev(`(() => { const b = __t.all('.lulu-bubble-lulu').at(-1); return { citas: [...b.querySelectorAll('.lulu-source-btn')].map((e) => e.textContent.replace('📖 ', '')), text: b.querySelector('.lulu-answer-text').textContent } })()`)
}
for (const [en, es] of [['i got a court summons', 'me llegó un citatorio'], ['my husband hits me', 'mi esposo me pega'], ['i was fired', 'me despidieron'], ['bread recipe', 'receta de pan']]) {
  const expectedCitas = answer(es, 'es').citas.map((c) => c.articulo)
  const r = await askLulu(en)
  check(`lulu en: "${en}" → mismas citas que "${es}"`, r.citas.join(' | ') === expectedCitas.join(' | '), r.citas.join(' | ') || 'sin citas')
}
check('lulu en: "bread recipe" → "no encontré" en inglés, sin citas', (await askLulu('bread recipe')).text === dictionaries.en['lulu.notFound'])

// Lulu en quechua y aymara: 2 preguntas con palabras del idioma y 1 mezclada con español.
for (const [language, questions] of Object.entries({
  qu: [['qusaypa maqasqanmanta willakuyta munani', 'Art. 42 · parágrafo I'], ["llamk'aymanta qarquwanku", 'Art. 13'], ['qusayqa golpeawan, ¿denuncia?', 'Art. 42 · parágrafo I']],
  ay: [['chachajan nuwatapat yatiyañ munta', 'Art. 42 · parágrafo I'], ['irnaqawit jaqsupxitu', 'Art. 13'], ['wawajan awkipax janiw pensión payllkiti', 'Art. 109']],
})) {
  await navTo('perfil')
  await ev(`__t.click('.lang-btn', '${dictionaries.es[`lang.option.${language}`]}')`); await sleep(200)
  await navTo('lulu')
  for (const [question, article] of questions) {
    const r = await askLulu(question)
    check(`lulu ${language}: "${question}" → ${article}`, r.citas.includes(article), r.citas.join(' | ') || 'sin citas')
  }
}
await navTo('perfil')
await ev(`__t.click('.lang-btn', 'español')`); await sleep(200)

console.log('\n--- errores y advertencias de la consola del navegador ---')
const relevant = problems.filter((p) => !p.includes('overpass') && !p.includes('Download the React DevTools'))
console.log(relevant.length ? relevant.join('\n') : 'ninguno')
const failed = results.filter((r) => !r.ok).length
console.log(`\nresultado: ${results.length - failed}/${results.length} pruebas correctas`)

console.log(`capturas: ${OUT_DIR}`)

ws.close()
chrome.kill()
if (viteServer) await viteServer.close()
process.exit(failed ? 1 : 0)
