// Вступление «Что меняется»: поток картинок рынка → шар → разметка → связи → сетка → логотип АБР втягивает всё в себя.
// Сцена закреплена на экране, каждый шаг ведёт только прокрутка, вперёд и назад. Сам по себе шар лишь чуть поворачивается
import { RM, hash } from './pixel.js'
const { PI, sin, cos, min, max, floor, round, sqrt, hypot } = Math
const clamp = (v, a = 0, b = 1) => min(b, max(a, v)), mix = (a, b, t) => a + (b - a) * t, seg = (v, a, b) => clamp((v - a) / (b - a)), io = t => t * t * (3 - 2 * t), out = t => 1 - (1 - t) ** 3
const INK = '#121212', PAPER = '#f2f2f2', BLUE = '#167af5', UI = '"Medeo Sans",system-ui,sans-serif'

/* Доли пути прокрутки: где начинается и заканчивается каждая часть. Первые IN проходят, пока блок въезжает на экран */
const T = { away: [.17, .27], fly: [0, .24], hero: [.25, .46], link: [.44, .59], join: [.62, .77], suck: [.77, .94] }, IN = .14

/* Лист tiles.webp: 8×8 мест по 256 px, слева направо, 63 разные картинки. Каждая в сцене один раз.
   big.webp — те же картинки крупнее, для карточек, которые выходят вперёд: номер → место на листе */
const DIR = 'assets/img/swarm/', TL = 8, PICS = 63, BIG = { 0: [0, 720], 1: [720, 480] }, S = 256, PX = 14, G = 8, N = G * G
/* Главные карточки выходят вперёд: номер картинки (−1 — график из клеток), подпись, место и размер в радиусах шара */
const HERO = [[0, 'автомобиль', 0, -.02, .74], [5, 'статья', -.92, .1, .36], [1, 'эксперт', .84, -.48, .4], [4, 'дилер', .92, .36, .38], [-1, 'рейтинг', -.58, .72, .32], [11, 'модель', .24, .76, .28], [14, 'архив АБР', .14, -.84, .28]]
const LINKS = [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], [2, 3], [1, 4], [1, 6], [3, 5]]
const USED = HERO.map(h => h[0]), REST = Array.from({ length: PICS }, (_, i) => i).filter(i => !USED.includes(i))
const P = Array.from({ length: N }, (_, i) => { const y = 1 - (i + .5) / N * 2, r = sqrt(1 - y * y), a = i * 2.39996, h = HERO[i]; return { i, h, n: h ? h[0] : REST[(i - HERO.length) * 11 % REST.length], X: cos(a) * r, Y: y, Z: sin(a) * r, s: h ? .2 : .15 + hash(i, 2) * .09, d: hash(i, 4), sx: (hash(i, 5) - .5) * 4.6, sy: (hash(i, 6) - .5) * 2.6 } })
P.map(p => [p, hash(p.i, 9)]).sort((a, b) => a[1] - b[1]).forEach(([p], k) => { p.gx = k % G; p.gy = floor(k / G); p.q = hypot(p.gx - 3.5, p.gy - 3.5) / 5 * .8 + hash(p.i, 21) * .2 })   // место в сетке и очередь в логотип: от середины к краям
const DOTS = Array.from({ length: 60 }, (_, i) => { const y = 1 - hash(i, 11) * 2, r = sqrt(1 - y * y), a = hash(i, 12) * 6.283; return { X: cos(a) * r * 1.1, Y: y * 1.05, Z: sin(a) * r, s: 3 + floor(hash(i, 13) * 8), c: [BLUE, BLUE, INK, '#1d8dfb', '#184f02'][i % 5], d: hash(i, 14) } })

const image = (src, done) => { const i = new Image(); i.decoding = 'async'; i.onload = done; i.src = src; return i }

// Фото распаковываются заранее, вне кадра: иначе первая отрисовка большого листа заметно дёргает прокрутку
const sheet = (src, done) => { const i = new Image(); i.src = src; i.decode().then(() => createImageBitmap(i)).then(done, () => i.naturalWidth && done(i)) }

export class Swarm {
  constructor(sec) {
    this.sec = sec; this.run = sec.querySelector('.intro'); this.stage = sec.querySelector('.intro__stage'); this.h = sec.querySelector('h2'); this.cv = this.stage.querySelector('canvas'); this.g = this.cv.getContext('2d')
    this.logo = image('assets/img/logo-square.svg', () => { this.lg = null; this.kick() })
    sheet(DIR + 'tiles.webp', b => { this.tiles = b; const p = this.px = document.createElement('canvas'); p.width = p.height = TL * PX; const x = p.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(this.tiles, 0, 0, p.width, p.height)
      // «Зрение машины»: та же картинка синими клетками
      const d = x.getImageData(0, 0, p.width, p.height), q = d.data; for (let i = 0; i < q.length; i += 4) { const l = clamp((q[i] * .3 + q[i + 1] * .59 + q[i + 2] * .11) / 255 * 1.15 - .05); q[i] = 235 * l; q[i + 1] = mix(60, 243, l); q[i + 2] = mix(190, 255, l) } x.putImageData(d, 0, 0); this.kick() })
    sheet(DIR + 'big.webp', b => { this.big = b; this.kick() })
    this.p = null; this.size(); new ResizeObserver(() => { this.size(); this.kick() }).observe(this.stage); document.fonts.ready.then(() => { this.size(); this.kick() })
    new IntersectionObserver(e => { this.on = e[0].isIntersecting; if (!this.on) this.p = null; this.kick() }, { rootMargin: '60px' }).observe(this.run)
    addEventListener('scroll', () => this.kick(), { passive: true })
  }
  kick() { if (this.on && !this.req) this.req = requestAnimationFrame(t => this.frame(t)) }
  // На компьютере заголовок уезжает, и шар занимает весь экран. На телефоне и без анимации — самый большой круг, который не задевает заголовок и края экрана
  size() {
    const w = this.W = this.stage.clientWidth, v = this.H = this.stage.clientHeight, m = this.mob = w < 900, s = this.stage.getBoundingClientRect(), hs = [...this.h.children].map(e => e.getBoundingClientRect()).map(r => [r.right - s.left, r.bottom - s.top]), lab = m ? 30 : 38, pad = m ? 14 : 22
    const D = min(devicePixelRatio || 1, 2); if (this.cv.width !== round(w * D) || this.cv.height !== round(v * D)) { this.D = D; this.cv.width = round(w * D); this.cv.height = round(v * D) }
    this.full = !m && !RM; this.kx = m ? .9 : 1; this.h.style.setProperty('--away', 0)
    if (this.full) { const R = this.R = min(w * .36, v * .455); this.c = [w / 2, v / 2 - 6]; this.kx = clamp(w / v * .86, 1, 1.5); this.cell = round(R * 1.34 / G); this.lg = null; return }
    this.h.removeAttribute('style'); let R = min(w * (m ? .44 : .3), v * .47), y
    for (; R > 60; R -= 2) { y = v - pad - lab - R * .98; if (y - R * 1.06 < pad) continue; if (hs.every(([x, b]) => { const dx = w / 2 - x, dy = y - b; return dy > R * 1.04 || (dx > 0 && hypot(dx, dy) > R * 1.16) })) break }
    const top = max(...hs.map(a => a[1])), room = y - R * 1.06 - top; if (m && room > 0) y -= room * .45   // на телефоне лишнее место делим пополам
    this.R = R; this.c = [w / 2, y]; this.cell = round(R * 1.46 / G); this.lg = null
  }
  aim() { const r = this.run.getBoundingClientRect(), b = this.b ??= parseFloat(getComputedStyle(this.stage).top) || 0, y = r.top - b; return y > 0 ? IN * (1 - clamp(y / (this.H * .7))) : IN + (1 - IN) * clamp(-y / (r.height - this.H)) }
  frame(now) {
    this.req = 0; const dt = min(.05, (now - (this.last || now)) / 1000), to = RM ? .57 : this.aim(); this.last = now
    this.p = this.p === null || RM ? to : this.p + (to - this.p) * (1 - Math.exp(-dt * 9)); if (Math.abs(to - this.p) < 4e-4) this.p = to   // лёгкое сглаживание, чтобы колесо мыши не дёргало картинку
    this.draw(RM ? 2.3 : now / 1000); if (!RM && !(this.p === to && this.p >= T.suck[1])) this.kick()
  }
  draw(t) {
    const { g, D, W, H, p, mob } = this, R = this.R * (this.full ? mix(1.5, 1, io(seg(p, .1, .3))) : 1), cam = this.full ? 2.6 : 3.2, f = k => seg(p, ...T[k]), fly = f('fly'), hero = f('hero'), link = f('link'), join = f('join'), suck = f('suck'), [cx, cy] = this.c, cell = this.cell, box = cell * G, full = this.full
    if (full) this.h.style.setProperty('--away', io(f('away')).toFixed(3))
    g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H);
    const x0 = round(cx - box / 2), y0 = round(cy - box / 2); if (!this.lg && this.logo.complete && this.logo.naturalWidth) { const c = this.lg = document.createElement('canvas'); c.width = c.height = box * D; c.getContext('2d').drawImage(this.logo, 0, 0, c.width, c.height) }
    if (suck === 1) { if (this.lg) g.drawImage(this.lg, x0, y0, box, box); return }
    const ang = t * .07 + p * 2.4, ca = cos(ang), sa = sin(ang), ct = cos(-.28), st = sin(-.28), proj = (x, y, z) => { const X = x * ca - z * sa, Z = x * sa + z * ca, Y = y * ct - Z * st, Z2 = y * st + Z * ct, f = cam / (cam - Z2); return [X * f * .92, Y * f * .92, Z2, f] }

    // Мелкие квадраты данных
    for (const d of DOTS) { const k = io(clamp(join * 1.5 - d.d * .5)); if (k >= 1) continue; const [x, y, z, f] = proj(d.X, d.Y, d.Z), q = round(d.s * f * (mob ? .7 : 1)); g.globalAlpha = out(clamp(fly * 1.6 - d.d * .6)) * (1 - k * .9) * mix(.25, 1, (z + 1) / 2); g.fillStyle = d.c; g.fillRect(round(cx + x * R * (1 - k)), round(cy + y * R * (1 - k)), q, q) }

    const L = P.map(o => {
      const [x, y, z, f] = proj(o.X, o.Y, o.Z), a = out(clamp(fly * 1.5 - o.d * .5)); let X = mix(o.sx, x, a), Y = mix(o.sy, y, a), s = o.s * f, al = mix(.22, 1, io((z + 1) / 2)) * clamp(fly * 4 - o.d * 2), zz = z, hk = 0, scan = 0
      if (o.h) { const j = o.i; hk = io(clamp(hero * 1.9 - j * .15)); const b = sin(t * .8 + j * 2) * .01 * hk; X = mix(X, o.h[2] * this.kx, hk); Y = mix(Y, o.h[3], hk) + b; s = mix(s, o.h[4], hk); al = mix(al, 1, hk); zz = mix(z, 3 + j * .01, hk); scan = clamp(hero * 3 - j * .2 - .4) } else al *= mix(1, .42, io(hero))
      const k = io(clamp(join * 1.6 - o.d * .6)); let sx = X * R, sy = Y * R
      if (k > 0) { const w = sin(PI * k) * 1.1, c = cos(w), n = sin(w), qx = sx * c - sy * n, qy = sx * n + sy * c; sx = mix(qx, x0 + (o.gx + .5) * cell - cx, k); sy = mix(qy, y0 + (o.gy + .5) * cell - cy, k); s = mix(s, cell / R, k); al = mix(al, 1, k) }
      return { o, x: cx + sx, y: cy + sy, s: s * R, al, z: zz, hk, scan } }).sort((a, b) => a.z - b.z)
    const H0 = []; for (const q of L) if (q.o.h) H0[q.o.i] = q
    const fade = 1 - seg(p, T.join[0] - .02, T.join[0] + .02), line = (a, b, k) => { g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(mix(a.x, b.x, k), mix(a.y, b.y, k)); g.stroke() }, put = q => { g.globalAlpha = min(1, q.al * 4); g.fillStyle = PAPER; if (q.al < 1) g.fillRect(q.x - q.s / 2, q.y - q.s / 2, q.s, q.s); g.globalAlpha = q.al; this.tile(q) }

    // Связи: фон серыми волосками, главные синим пунктиром с бегущим квадратом
    if (link && fade) { g.lineWidth = 1; g.strokeStyle = INK; for (const q of L) if (!q.o.h && q.z > -.35) { const k = out(clamp(link * 2 - q.o.d)); if (k > 0) { g.globalAlpha = .16 * fade; line(H0[q.o.i % HERO.length], q, k) } } }
    if (!suck) for (const q of L) if (q.hk < .5) put(q)
    if (link && fade) { g.strokeStyle = BLUE; g.lineWidth = 1.5; LINKS.forEach(([a, b], i) => { const k = io(clamp(link * 2.2 - i * .1)); if (!k) return; g.globalAlpha = fade; g.setLineDash([5, 5]); g.lineDashOffset = -t * 14; line(H0[a], H0[b], k); g.setLineDash([]); if (k === 1) { const s = (t * .3 + i * .37) % 1, A = H0[a], B = H0[b]; g.fillStyle = BLUE; g.fillRect(mix(B.x, A.x, s) - 4, mix(B.y, A.y, s) - 4, 8, 8) } }) }
    if (!suck) for (const q of L) if (q.hk >= .5) put(q)
    if (fade) for (const label of [0, 1]) for (const q of H0) { const k = clamp(q.scan * 3) * seg(q.hk, .7, .97); if (k * fade > 0) this.frameOf(q, k, label, fade) }

    // Логотип втягивает сетку: картинка уходит к середине, на её месте остаётся кусок логотипа
    if (suck) { const w = (o) => clamp(suck * 1.5 - o.q * .5 , 0, 1), e = this.lg?.width / G
      g.globalAlpha = 1; for (const q of L) if (!w(q.o)) this.tile({ ...q, x: x0 + (q.o.gx + .5) * cell, y: y0 + (q.o.gy + .5) * cell, s: cell }); else if (e) g.drawImage(this.lg, q.o.gx * e, q.o.gy * e, e, e, x0 + q.o.gx * cell, y0 + q.o.gy * cell, cell, cell)
      for (const q of L) { const k = w(q.o); if (!k || k === 1) continue; const z = k * k, s = cell * (1 - z * .9), X = (q.o.gx + .5) * cell - box / 2, Y = (q.o.gy + .5) * cell - box / 2, a = z * 1.4, c = cos(a) * (1 - z), n = sin(a) * (1 - z); g.globalAlpha = clamp((1 - k) * 4); this.tile({ ...q, x: x0 + box / 2 + X * c - Y * n, y: y0 + box / 2 + X * n + Y * c, s }) } }
    g.globalAlpha = 1
  }
  tile(q) {
    const { g } = this, { x, y, s, scan, o: { n } } = q, l = x - s / 2, t = y - s / 2
    if (n < 0) { g.fillStyle = '#fff'; g.fillRect(l, t, s, s); const c = s / 9; [2, 3, 3, 5, 4, 6, 7].forEach((h, a) => { g.fillStyle = a === 6 ? BLUE : INK; for (let b = 0; b < h; b++) g.fillRect(l + c * (a + 1), t + s - c * (b + 2), c * .86, c * .86) }); return }
    if (!this.px) return; const X = n % TL, Y = floor(n / TL), b = this.big && s * this.D > S && BIG[n]; b ? g.drawImage(this.big, b[0] + 2, 2, b[1] - 4, b[1] - 4, l, t, s, s) : g.drawImage(this.tiles, X * S + 1, Y * S + 1, S - 2, S - 2, l, t, s, s)
    if (scan > 0 && scan < 1) { const r0 = round(clamp(scan * 1.5 - .5) * PX), r1 = round(clamp(scan * 1.5) * PX), w = s / PX; if (r1 <= r0) return
      g.imageSmoothingEnabled = false; g.drawImage(this.px, X * PX, Y * PX + r0, PX, r1 - r0, l, t + w * r0, s, w * (r1 - r0)); g.imageSmoothingEnabled = true
      g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 1; g.beginPath(); for (let i = 0; i <= PX; i++) { g.moveTo(l + w * i, t + w * r0); g.lineTo(l + w * i, t + w * r1) } for (let i = r0; i <= r1; i++) { g.moveTo(l, t + w * i); g.lineTo(l + s, t + w * i) } g.stroke(); g.fillStyle = BLUE; g.fillRect(l - 6, t + w * r1 - 1, s + 12, 2) }
  }
  frameOf(q, k, label, fade) { // рамка распознавания: уголки сходятся к карточке, снизу подпись
    const { g, mob } = this, e = q.s / 2 + mix(26, mob ? 5 : 7, out(k)), c = max(8, q.s * .09)
    if (!label) { g.globalAlpha = k * fade; g.strokeStyle = BLUE; g.lineWidth = 2; g.beginPath(); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.moveTo(q.x + a * e, q.y + b * (e - c)); g.lineTo(q.x + a * e, q.y + b * e); g.lineTo(q.x + a * (e - c), q.y + b * e) } return g.stroke() }
    const vis = clamp(k * 1.6 - .6), h = mob ? 20 : 26, x = q.x - e - 1, y = q.y + e + (mob ? 4 : 6); if (!vis) return; g.globalAlpha = k * fade; g.font = `500 ${mob ? 12 : 14}px ${UI}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = INK; g.fillRect(x, y, (g.measureText(q.o.h[1]).width + 16) * vis, h); if (vis > .95) { g.fillStyle = '#fff'; g.fillText(q.o.h[1], x + 8, y + h / 2 + .5) }
  }
}
