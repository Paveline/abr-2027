// Вступление «Что меняется»: поток картинок рынка → шар → разметка → связи → сетка → логотип АБР втягивает всё в себя.
// Сцена закреплена на экране, каждый шаг ведёт только прокрутка, вперёд и назад. Сам по себе шар лишь чуть поворачивается
import { RM, hash } from './pixel.js'
const { PI, sin, cos, min, max, floor, round, sqrt, hypot } = Math
const TOUCH = matchMedia('(pointer:coarse)').matches
const clamp = (v, a = 0, b = 1) => min(b, max(a, v)), mix = (a, b, t) => a + (b - a) * t, seg = (v, a, b) => clamp((v - a) / (b - a)), io = t => t * t * (3 - 2 * t), out = t => 1 - (1 - t) ** 3
const INK = '#121212', PAPER = '#f2f2f2', BLUE = '#167af5'

/* Доли пути прокрутки: где начинается и заканчивается каждая часть. Первые IN проходят, пока блок въезжает на экран */
/* scan — машина по очереди «читает» картинки прямо на шаре; join растянут, чтобы шар собирался в сетку спокойно */
const T = { away: [.14, .22], fly: [0, .2], hero: [.2, .37], link: [.35, .47], scan: [.47, .63], join: [.6, .85], suck: [.86, .97] }, IN = .12

/* Лист tiles.webp: 8×8 мест по 256 px, слева направо, 63 разные картинки. Каждая в сцене один раз.
   big.webp — те же картинки крупнее, для карточек, которые выходят вперёд: номер → место на листе */
const DIR = 'assets/img/swarm/', TL = 8, PICS = 63, BIG = { 0: [0, 720], 1: [720, 480] }, S = 256, PX = 14, G = 8, N = G * G
/* Главные карточки выходят вперёд: номер картинки (−1 — график из клеток), место и размер в радиусах шара. Подписей нет: карточки только выделяются рамкой */
const HERO = [[0, 0, -.02, .74], [5, -.92, .1, .36], [1, .84, -.48, .4], [4, .92, .36, .38], [-1, -.58, .72, .32], [11, .24, .76, .28], [14, .14, -.84, .28]]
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
    if (/[?&]debug/.test(location.search)) window.__swarm = this   // для замеров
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
    this.req = 0; const dt = min(.05, (now - (this.last || now)) / 1000), to = RM ? .46 : this.aim(); this.last = now
    // Сцена мягко догоняет прокрутку: колесо мыши и палец присылают положение неровными шагами. На телефоне ещё и предел скорости:
    // при резком броске сцена не перескакивает за кадр на большой кусок (это читалось как дрожь), а плавно догоняет
    if (this.p === null || RM) this.p = to; else { let d = (to - this.p) * (1 - Math.exp(-dt * (TOUCH ? 7 : 9))); if (TOUCH) d = clamp(d, -dt * .8, dt * .8); this.p += d }
    if (Math.abs(to - this.p) < 4e-4) this.p = to
    this.draw(RM ? 2.3 : now / 1000); if (!RM && !(this.p === to && (this.p >= T.suck[1] || (this.mob && !this.anim)))) this.kick()   // на телефоне без прокрутки кадр стоит: шар сам не вращается
  }
  draw(t) {
    const { g, D, W, H, p, mob } = this, R = this.R * (this.full ? mix(1.5, 1, io(seg(p, .1, .3))) : 1), cam = this.full ? 2.6 : 3.2, f = k => seg(p, ...T[k]), fly = f('fly'), hero = f('hero'), link = f('link'), scanP = f('scan'), join = f('join'), suck = f('suck'), [cx, cy] = this.c, cell = this.cell, box = cell * G, full = this.full
    this.anim = link > 0 && p < T.scan[0] + .07   // на телефоне кадры по времени нужны только пока по связям бегут квадраты
    if (full) this.h.style.setProperty('--away', io(f('away')).toFixed(3))
    g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H);
    const x0 = round(cx - box / 2), y0 = round(cy - box / 2); if (!this.lg && this.logo.complete && this.logo.naturalWidth) { const c = this.lg = document.createElement('canvas'); c.width = c.height = box * D; c.getContext('2d').drawImage(this.logo, 0, 0, c.width, c.height) }
    if (suck === 1) { if (this.lg) g.drawImage(this.lg, x0, y0, box, box); return }
    const ang = (mob ? 0 : t * .07) + p * 2.4, ca = cos(ang), sa = sin(ang), ct = cos(-.28), st = sin(-.28), proj = (x, y, z) => { const X = x * ca - z * sa, Z = x * sa + z * ca, Y = y * ct - Z * st, Z2 = y * st + Z * ct, f = cam / (cam - Z2); return [X * f * .92, Y * f * .92, Z2, f] }

    // Мелкие квадраты данных
    for (const d of DOTS) { const k = io(clamp(join * 1.5 - d.d * .5)); if (k >= 1) continue; const [x, y, z, f] = proj(d.X, d.Y, d.Z), q = d.s * f * (mob ? .7 : 1); g.globalAlpha = out(clamp(fly * 1.6 - d.d * .6)) * (1 - k * .9) * mix(.25, 1, (z + 1) / 2); g.fillStyle = d.c; g.fillRect(cx + x * R * (1 - k) - q / 2, cy + y * R * (1 - k) - q / 2, q, q) }   // без округления: на телефоне округлённые квадраты прыгали на пиксель

    const L = P.map(o => {
      const [x, y, z, f] = proj(o.X, o.Y, o.Z), a = out(clamp(fly * 1.5 - o.d * .5)); let X = mix(o.sx, x, a), Y = mix(o.sy, y, a), s = o.s * f, al = mix(.22, 1, io((z + 1) / 2)) * clamp(fly * 4 - o.d * 2), zz = z, hk = 0, scan = 0
      if (o.h) { const j = o.i; hk = io(clamp(hero * 1.9 - j * .15)); const b = mob ? 0 : sin(t * .8 + j * 2) * .01 * hk;   // на телефоне карточки не покачиваются: на маленьком экране это читалось как дрожь
      X = mix(X, o.h[1] * this.kx, hk); Y = mix(Y, o.h[2], hk) + b; s = mix(s, o.h[3], hk); al = mix(al, 1, hk); zz = mix(z, 3 + j * .01, hk); scan = clamp(hero * 3 - j * .2 - .4) } else { al *= mix(1, .42, io(hero)); const sc = clamp(scanP * 1.6 - o.d * .6); if (sc > 0) { al = mix(al, 1, clamp(sc * 3)); if (sc < 1) scan = sc } }
      const k = io(clamp(join * 1.5 - o.q * .5)); let sx = X * R, sy = Y * R   // в сетку от середины к краям, каждая картинка летит треть пути
      if (k > 0) { const w = sin(PI * k) * .45, c = cos(w), n = sin(w), qx = sx * c - sy * n, qy = sx * n + sy * c; sx = mix(qx, x0 + (o.gx + .5) * cell - cx, k); sy = mix(qy, y0 + (o.gy + .5) * cell - cy, k); s = mix(s, cell / R, k); al = mix(al, 1, k) }
      return { o, x: cx + sx, y: cy + sy, s: s * R, al, z: zz, hk, scan } }).sort((a, b) => a.z - b.z)
    const H0 = []; for (const q of L) if (q.o.h) H0[q.o.i] = q
    const fade = 1 - seg(p, T.scan[0], T.scan[0] + .07),   // связи и рамки главных карточек гаснут, пока начинается сканирование
     line = (a, b, k) => { g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(mix(a.x, b.x, k), mix(a.y, b.y, k)); g.stroke() }, put = q => { g.globalAlpha = min(1, q.al * 4); g.fillStyle = PAPER; if (q.al < 1) g.fillRect(q.x - q.s / 2, q.y - q.s / 2, q.s, q.s); g.globalAlpha = q.al; this.tile(q) }

    // Связи: фон серыми волосками, главные синим пунктиром с бегущим квадратом
    if (link && fade) { g.lineWidth = 1; g.strokeStyle = INK; for (const q of L) if (!q.o.h && q.z > -.35) { const k = out(clamp(link * 2 - q.o.d)); if (k > 0) { g.globalAlpha = .16 * fade; line(H0[q.o.i % HERO.length], q, k) } } }
    if (!suck) for (const q of L) if (q.hk < .5) put(q)
    if (link && fade) { g.strokeStyle = BLUE; g.lineWidth = 1.5; LINKS.forEach(([a, b], i) => { const k = io(clamp(link * 2.2 - i * .1)); if (!k) return; g.globalAlpha = fade; g.setLineDash([5, 5]); g.lineDashOffset = mob ? 0 : -t * 14; line(H0[a], H0[b], k); g.setLineDash([]); if (k === 1) { const s = (t * .3 + i * .37) % 1, A = H0[a], B = H0[b]; g.fillStyle = BLUE; g.fillRect(mix(B.x, A.x, s) - 4, mix(B.y, A.y, s) - 4, 8, 8) } }) }
    if (!suck) for (const q of L) if (q.hk >= .5) put(q)
    // Рамка распознавания на картинке, которую сейчас читают (только на передней стороне шара, чтобы не рябило)
    if (scanP > 0 && !join) for (const q of L) if (!q.o.h && q.scan > 0 && q.z > .05) this.frameOf(q, sin(PI * q.scan), 1)
    if (fade) for (const q of H0) { const k = clamp(q.scan * 3) * seg(q.hk, .7, .97); if (k * fade > 0) this.frameOf(q, k, fade) }
    // Сетка собрана: одна рамка вокруг всего, как вокруг распознанного кадра, и сетка уходит в логотип
    const gk = seg(join, .8, 1) * (1 - seg(suck, .05, .35)); if (gk > 0) this.frameOf({ x: x0 + box / 2, y: y0 + box / 2, s: box }, gk, 1)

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
    if (scan > 0 && scan < 1) { const a = scan < .6, r0 = a ? 0 : round((scan - .6) / .4 * PX), r1 = a ? round(scan / .6 * PX) : PX, w = s / PX; if (r1 <= r0) return
      g.imageSmoothingEnabled = false; g.drawImage(this.px, X * PX, Y * PX + r0, PX, r1 - r0, l, t + w * r0, s, w * (r1 - r0)); g.imageSmoothingEnabled = true
      g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 1; g.beginPath(); for (let i = 0; i <= PX; i++) { g.moveTo(l + w * i, t + w * r0); g.lineTo(l + w * i, t + w * r1) } for (let i = r0; i <= r1; i++) { g.moveTo(l, t + w * i); g.lineTo(l + s, t + w * i) } g.stroke(); if (a) { g.fillStyle = BLUE; g.fillRect(l - 6, t + w * r1 - 1, s + 12, 2) } }
  }
  frameOf(q, k, fade) { // рамка распознавания: уголки сходятся к карточке
    const { g, mob } = this, e = q.s / 2 + mix(26, mob ? 5 : 7, out(k)), c = max(8, q.s * .09)
    g.globalAlpha = k * fade; g.strokeStyle = BLUE; g.lineWidth = 2; g.beginPath(); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.moveTo(q.x + a * e, q.y + b * (e - c)); g.lineTo(q.x + a * e, q.y + b * e); g.lineTo(q.x + a * (e - c), q.y + b * e) } g.stroke()
  }
}
