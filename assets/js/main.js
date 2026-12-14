import { CONFIG } from './config.js'
import { RM, icon, edge, drawEdges, sizeEdges, rise, curtain, button, noise, roll } from './pixel.js'
import { Swarm } from './swarm.js'
import { form } from './form.js'
import { cursor } from './cursor.js'
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)]

/* Метрика и цели */
if (/(^|\.)abreview\.ru$/.test(location.hostname) && CONFIG.metrikaId) { window.ym = window.ym || function () { (ym.a = ym.a || []).push(arguments) }; ym.l = Date.now(); const s = document.createElement('script'); s.async = true; s.src = 'https://mc.yandex.ru/metrika/tag.js'; document.head.append(s); ym(CONFIG.metrikaId, 'init', { clickmap: true, trackLinks: true, accurateTrackBounce: true }) }
const goal = (n, p) => window.ym ? ym(CONFIG.metrikaId, 'reachGoal', n, p) : console.debug('[цель]', n, p || '')
document.addEventListener('click', e => { const a = e.target.closest('[data-goal]'); if (a) goal(a.dataset.goal, a.dataset.place && { place: a.dataset.place }) })

$$('[data-i]').forEach(s => icon(s, s.dataset.i)); $$('.btn').forEach(button); $$('.acts .link,.tg .link,.foot .link,#again').forEach(roll); $$('.edge').forEach(edge); $$('.noise').forEach(noise); form(goal); const lift = cursor()

/* Плашки заголовков появляются, когда до них докрутили */
const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { const t = e.target; t.classList.add('in'); setTimeout(() => t.classList.add('fin'), 1200); seen.unobserve(t) } }), { threshold: .35 }); $$('.plates').forEach(p => seen.observe(p))
$$('.person__ph').forEach((p, i) => curtain(p, '#121212', { cell: 34, dur: 1200, accent: '#1d8dfb', dir: 'y', delay: i * 180 }))
curtain($('.foot__word'), '#121212', { cell: innerWidth / 72, dur: 1300, accent: '#167af5', dir: 'y' })

/* Что меняется: вступление. Загружается, когда блок уже близко */
new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); try { new Swarm($('#changes')) } catch (x) { console.warn('Сцена не запущена:', x.message) } } }, { rootMargin: '700px' }).observe($('#changes'))

/* Обращение открывается в окне. Закрыть: кнопка, клик мимо окна, Esc, «Назад», на телефоне — смахнуть строку вниз */
const L = $('#letter'), pop = $('#letter-pop'), sc = $('#letter-scroll'), body = $('#letter-body'), tg = $('#letter-toggle'), read = $('#read'), toc = $$('nav a', read), chaps = toc.map(a => $(a.hash).closest('.head,.ch')), root = document.documentElement
let pos = 0, out = 0
const toChap = (h, smooth) => sc.scrollTo({ top: $(h).closest('.head,.ch').getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop, behavior: smooth && !RM ? 'smooth' : 'instant' })
const open = (h, user) => {
  if (pop.open) return
  root.style.paddingRight = innerWidth - root.clientWidth + 'px'; root.classList.add('has-pop'); out?.cancel?.(); out = 0; pop.showModal(); lift(); sizeEdges(); rise(pop)
  h ? toChap(h) : sc.scrollTop = pos
  if (user) { history.replaceState(null, '', location.pathname + location.search); history.pushState({ letter: 1 }, '');   // якорь убираем, иначе «Назад» уведёт страницу к нему
    goal('abr2027_letter_open') } tick()
}
const shut = () => { if (!pop.open || out) return; pos = sc.scrollTop; out = rise(pop, true); out.onfinish = () => pop.close() }
pop.addEventListener('close', () => {
  out?.cancel?.(); out = 0; pop.style.translate = ''; root.classList.remove('has-pop'); root.style.paddingRight = ''
  if (history.state?.letter) history.back(); else if (/^#letter-/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search)
  const r = pos / (sc._h || 1); $('.btn__t', tg).textContent = r > .06 && r < .9 ? 'Продолжить чтение' : 'Читать обращение'; if (r >= .9) pos = 0   // окно помнит место, где закрыли
  tg.focus({ preventScroll: true }); tick()
})
tg.addEventListener('click', () => open('', true)); $$('[data-close]').forEach(b => b.addEventListener('click', shut))
pop.addEventListener('cancel', e => { e.preventDefault(); shut() }); addEventListener('popstate', () => { if (pop.open && !history.state?.letter) shut() })
{ let d = 0; pop.addEventListener('pointerdown', e => { d = e.target === pop }); pop.addEventListener('click', e => { if (d && e.target === pop) shut() }) }
toc.forEach(a => a.addEventListener('click', e => { e.preventDefault(); toChap(a.hash, true) }))
{ let y0 = null, dy = 0
  read.addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && !e.target.closest('button')) { y0 = e.clientY; dy = 0; read.setPointerCapture(e.pointerId) } })
  read.addEventListener('pointermove', e => { if (y0 !== null) { dy = Math.max(0, e.clientY - y0); pop.style.translate = `0 ${dy}px` } })
  const end = () => { if (y0 === null) return; y0 = null; if (dy > 70) shut(); else pop.style.translate = '' }; read.addEventListener('pointerup', end); read.addEventListener('pointercancel', end) }
$$('.pr').forEach(d => d.addEventListener('toggle', () => { icon($('.px', d), d.open ? 'minus' : 'plus'); q() })) // и обновить прогресс: высота статьи изменилась
// График «средний — лидер» из квадратов, как данные в фирменном стиле: абстрактная форма, без значений
{ const h = [2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 6, 7, 10], el = $('#lead'), W = h.length, H = 12.6, S = 20   // S — шаг квадрата, зазор 2
  const col = (x, n, f) => Array.from({ length: n }, (_, y) => `<rect class="b" style="--i:${x + y * .5}" x="${x * S}" y="${(H - 1 - y) * S}" width="18" height="18" fill="${f}"/>`).join(''), lab = (x, n, t) => `<text transform="translate(${x * S + 13} ${(H - n) * S - 7}) rotate(-90)" font-size="12">${t}</text>`
  el.innerHTML = `<svg viewBox="0 0 ${W * S - 2} ${H * S - 2}">${h.map((v, i) => col(i, v, i === W - 1 ? '#167af5' : i === 7 ? '#121212' : '#c3c5cb')).join('')}<g class="labs">${lab(7, h[7], 'среднее')}${lab(W - 1, 10, 'лидер')}</g></svg>` }
seen.observe($('#lead'))

/* Прокрутка */
const secs = ['changes', 'team', 'letter', 'subscribe', 'partners'].map(id => $('#' + id)), nav = $$('.bar__nav a'); let req = 0
function tick(now) {
  req = 0; drawEdges()
  const vh = innerHeight
  let cur = ''; for (const s of secs) if (s.getBoundingClientRect().top < vh * .45) cur = s.id; if (cur === 'letter') cur = 'team'; nav.forEach(a => a.hash === '#' + cur ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))
  if (pop.open) {
    const t = sc.getBoundingClientRect().top, H = sc.clientHeight; sc._h = sc.scrollHeight - H; read.style.setProperty('--p', Math.round(Math.min(1, sc.scrollTop / sc._h) * 24))
    let h = 0; chaps.forEach((x, i) => { if (x.getBoundingClientRect().top < t + H * .4) h = i }); toc.forEach((a, i) => i === h ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))
  }
}
const q = () => { if (!req) req = requestAnimationFrame(tick) }
addEventListener('scroll', q, { passive: true }); sc.addEventListener('scroll', q, { passive: true }); addEventListener('resize', q)
if (/^#letter-\d$/.test(location.hash)) { L.scrollIntoView({ behavior: 'instant' }); const h = location.hash; open(h); document.fonts.ready.then(() => pop.open && toChap(h)) } tick()
