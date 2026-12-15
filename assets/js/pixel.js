// Пиксельный движок: иконки, кромки блоков, шторки, пиксельный фон, заливка кнопок, прокрутка подписей у ссылок
export const RM = matchMedia('(prefers-reduced-motion:reduce)').matches
export const hash = (x, y, s = 0) => { const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n) }
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const NS = 'http://www.w3.org/2000/svg'

export const ICONS = {
  search: ['00111100000','01000010000','10000001000','10000001000','10000001000','10000001000','01000010000','00111101000','00000000100','00000000010','00000000001'],
  chart: ['10000000000','10000000001','10000000010','10000000010','10001000100','10010100100','10010101000','10100010000','10000000000','10000000000','11111111111'],
  mail: ['11111111111','11000000011','10100000101','10010001001','10001010001','10000100001','10000000001','11111111111'],
  mag: ['01110001110','10001010001','10000100001','10110101101','10000100001','10110101101','10000100001','11110101111','00001110000'],
  ne: ['0111111','0000011','0000101','0001001','0010001','0100001','1000000'],
  timer: ['00011111000','00000100000','00011111010','00100000100','01000100010','01000100010','01000111010','01000000010','01000000010','00100000100','00011111000'],
  down: ['0001000','0001000','0001000','1001001','0101010','0011100','0001000'],
  plus: ['0001000','0001000','0001000','1111111','0001000','0001000','0001000'],
  minus: ['0000000','0000000','0000000','1111111','0000000','0000000','0000000'],
  close: ['1000001','0100010','0010100','0001000','0010100','0100010','1000001'],
  up: ['0001000','0011100','0101010','1001001','0001000','0001000','0001000'],
  check: ['000000001','000000011','000000110','100001100','110011000','011110000','001100000'],
  alert: ['0011100','0011100','0011100','0001000','0001000','0000000','0001000'],
  pause: ['1100011','1100011','1100011','1100011','1100011','1100011','1100011'],
  play: ['1100000','1111000','1111110','1111111','1111110','1111000','1100000'],
}
export function icon(svg, name) {
  const m = ICONS[name], w = m[0].length, h = m.length, s = Math.max(w, h)
  svg.setAttribute('viewBox', `${(w - s) / 2} ${(h - s) / 2} ${s} ${s}`); svg.setAttribute('aria-hidden', 'true')
  let d = ''; m.forEach((r, y) => [...r].forEach((c, x) => { if (c === '1') d += `M${x} ${y}h1v1h-1z` }))
  svg.innerHTML = `<path d="${d}"/>`
}
// Ожидание отправки: квадрат обегает рамку 3×3
export function spinner() {
  const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 3 3'); s.setAttribute('class', 'px spin')
  s.innerHTML = [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2], [1, 2], [0, 2], [0, 1]].map(([x, y], i) => `<rect x="${x + .08}" y="${y + .08}" width=".84" height=".84" style="animation-delay:${(i * .14 - 1.12).toFixed(2)}s"/>`).join('')
  return s
}

// Кромка между блоками: клетки следующего блока съедают текущий по мере прокрутки.
// data-a / data-b — рядов над и под границей (data-d — над границей на компьютере), data-from — с какого модуля начинать (на мобильном такая кромка выключена)
// Q — точек на клетку по высоте: у самой границы клетка заходит на соседний блок на пару точек, чтобы не было щели
const edges = [], Q = 30
const col = v => v && v.startsWith('--') ? getComputedStyle(document.documentElement).getPropertyValue(v).trim() : v // цвет: готовый или имя переменной из main.css
export function edge(cv) {
  const d = cv.dataset, o = { ...d, next: col(d.next), prev: col(d.prev), accent: col(d.accent), cv, sec: cv.parentElement, a: +cv.dataset.a, b: +cv.dataset.b, g: cv.getContext('2d'), last: -1, seed: edges.length * 7.3 }
  const size = () => { const n = innerWidth < 900 ? 12 : 24; o.n = n; o.a = +(n === 24 && d.d || d.a); cv.width = n; cv.height = (o.a + o.b) * Q; const u = (o.sec.clientWidth || document.documentElement.clientWidth) / n; cv.style.height = u * (o.a + o.b) + 'px'; cv.style.bottom = -u * o.b + 'px'; o.last = -1 }
  let wd = innerWidth; o.size = size; size(); addEventListener('resize', () => { if (innerWidth !== wd) { wd = innerWidth; size() } }); edges.push(o)
}
export const sizeEdges = () => edges.forEach(o => o.size()) // после открытия окна: до этого у блоков внутри него нет ширины
export function drawEdges() {
  for (const o of edges) {
    const y = o.sec.getBoundingClientRect().bottom, vh = innerHeight; if (y < -200 || y > vh + 300 || (RM && o.from)) continue
    const p = RM ? .5 : clamp((vh - y) / (vh * .95)) * .86, k = Math.round(p * 90); if (k === o.last) continue; o.last = k
    const g = o.g; g.clearRect(0, 0, o.n, (o.a + o.b) * Q)
    for (let x = o.n === 24 ? +(o.from || 0) : o.from ? o.n : 0; x < o.n; x++) {
      const up = r => .04 + r / o.a * .5 + hash(x, r, o.seed) * .5, dn = r => .62 - r / o.b * .4 - hash(x, r + 20, o.seed) * .42   // r=0 — ряд у самой границы
      for (let r = 0; r < o.a; r++) { const t = up(r); if (p > t) { g.fillStyle = p < t + .16 && hash(r, x, o.seed + 3) > .74 ? o.accent : o.next; g.fillRect(x, (o.a - 1 - r) * Q, 1, Q + (!r && o.b && p >= dn(0) ? 2 : 0)) } }
      for (let r = 0; r < o.b; r++) if (p < dn(r)) { const k = !r && p <= up(0) ? 2 : 0; g.fillStyle = o.prev; g.fillRect(x, (o.a + r) * Q - k, 1, Q + k) }
    }
  }
}

// Окно собирается столбцами модулей снизу вверх, закрывается обратно
export function rise(el, out) {
  const n = innerWidth < 900 ? 12 : 24, F = 10, f = Array.from({ length: F + 1 }, (_, k) => { const p = k / F, pts = []
    for (let x = 0; x < n; x++) { const h = clamp((p * 1.5 - hash(x, 1, 9) * .5)), y = (100 - Math.round(h * 12) / 12 * 100).toFixed(2) + '%'; pts.push(`${(x / n * 100).toFixed(3)}% ${y}`, `${((x + 1) / n * 100).toFixed(3)}% ${y}`) }
    return { clipPath: `polygon(0% 100%,${pts.join(',')},100% 100%)`, easing: 'steps(1,end)' } })
  return el.animate(out ? f.reverse() : f, { duration: RM ? 0 : out ? 260 : 460, fill: out ? 'forwards' : 'none' })
}

// Шторка: закрывает элемент цветом и рассыпается клетками
export function curtain(el, color, { cell = 24, dur = 1000, accent, dir = 'x', delay = 0 } = {}) {
  if (RM) return
  const cv = document.createElement('canvas'); cv.className = 'curtain'; cv.setAttribute('aria-hidden', 'true')
  const r = el.getBoundingClientRect(), w = cv.width = Math.max(4, Math.round(r.width / cell)), h = cv.height = Math.max(2, Math.round(r.height / (r.width / w))), g = cv.getContext('2d')
  g.fillStyle = color; g.fillRect(0, 0, w, h); el.append(cv); el.classList.add('veil')
  const run = () => { const t0 = performance.now() + delay, f = t => {
    const p = clamp((t - t0) / dur); if (p) el.classList.remove('veil'); g.clearRect(0, 0, w, h)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const d = (dir === 'x' ? x / w : 1 - y / h) * .55 + hash(x, y, w) * .4
      if (p < d) { g.fillStyle = color; g.fillRect(x, y, 1, 1) } else if (accent && p < d + .07 && hash(y, x, 5) > .6) { g.fillStyle = accent; g.fillRect(x, y, 1, 1) }
    }
    p < 1 ? requestAnimationFrame(f) : cv.remove() }; requestAnimationFrame(f) }
  new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); run() } }, { threshold: .25 }).observe(el)
}

// Кнопка заливается квадратами 8 px
export function button(b) {
  const cv = document.createElement('canvas'), g = cv.getContext('2d'); let p = 0, to = 0, raf = 0, w, h; cv.setAttribute('aria-hidden', 'true'); b.prepend(cv)
  const draw = () => { p += Math.sign(to - p) * .09; p = clamp(p); g.clearRect(0, 0, w, h); g.fillStyle = getComputedStyle(b).getPropertyValue('--hbg').trim()
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (p > hash(x, y, 2) * .6 + x / w * .4 - .001 && p > 0) g.fillRect(x, y, 1, 1)
    raf = Math.abs(p - to) > .01 ? requestAnimationFrame(draw) : 0 }
  const go = v => { to = v; b.classList.toggle('is-h', !!v); if (!w || b.offsetWidth !== b._w) { b._w = b.offsetWidth; w = cv.width = Math.ceil(b.offsetWidth / 8); h = cv.height = Math.ceil(b.offsetHeight / 8) } if (RM) p = v; if (!raf) raf = requestAnimationFrame(draw) }
  b.addEventListener('pointerenter', e => e.pointerType === 'mouse' && go(1)); b.addEventListener('pointerleave', () => go(0))
  // Ушли по ссылке или в другую вкладку и вернулись — кнопка снова в обычном виде, текст виден
  const off = () => { to = p = 0; b.classList.remove('is-h'); if (w) g.clearRect(0, 0, w, h) }; addEventListener('pageshow', off); addEventListener('blur', off); document.addEventListener('visibilitychange', off)
}

// Пиксельный фон: сетка квадратов, каждый либо крупный, либо точка. Медленно перетекает и откликается на курсор
const GRID = `precision highp float;uniform vec2 r,m;uniform float g,t;uniform vec3 a,b;
  float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
  void main(){vec2 p=gl_FragCoord.xy;p.y=r.y-p.y;vec2 c=floor(p/g),f=abs(fract(p/g)-.5);float d=n(c*vec2(.16,.22)+vec2(t*.05,-t*.03))*.8+h(c)*.34;
  d+=.4*(1.-smoothstep(0.,7.,length(c+.5-m/g)));gl_FragColor=vec4(mix(a,b,step(max(f.x,f.y),d>.62?.43:.1)),1.);}`
export function noise(cv) {
  const gl = cv.getContext('webgl', { antialias: false, powerPreference: 'low-power' }), [a, b] = cv.dataset.c.split(',').map(c => rgb(col(c))); if (!gl) return
  const pr = program(gl, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}', GRID)
  gl.useProgram(pr); const q = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const at = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0)
  const L = Object.fromEntries(['r', 'm', 'g', 't', 'a', 'b'].map(n => [n, gl.getUniformLocation(pr, n)])), d = Math.min(devicePixelRatio || 1, 2); let on = false, last = 0, m = [-9e3, -9e3]
  const draw = t => { if (on && !RM) requestAnimationFrame(draw); if (t - last < 66 && last) return; last = t || 1
    const w = Math.round(cv.clientWidth * d), h = Math.round(cv.clientHeight * d), small = innerWidth < 900; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h } gl.viewport(0, 0, w, h)
    gl.uniform2f(L.r, w, h); gl.uniform2f(L.m, m[0] * d, m[1] * d); gl.uniform1f(L.g, Math.round((small ? 14 : Math.max(18, innerWidth / 80)) * d)); gl.uniform1f(L.t, 40 + (t || 0) / 1000); gl.uniform3fv(L.a, a); gl.uniform3fv(L.b, b); gl.drawArrays(gl.TRIANGLES, 0, 3) }
  new IntersectionObserver(e => { const v = e[0].isIntersecting; if (v && !on) { on = true; last = 0; requestAnimationFrame(draw) } on = v }).observe(cv)
  cv.parentElement.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); m = [e.clientX - r.left, e.clientY - r.top] }); cv.parentElement.addEventListener('pointerleave', () => { m = [-9e3, -9e3] })
}
// Подпись ссылки: при наведении строка уходит вверх, снизу приходит такая же
export const roll = e => { const s = document.createElement('span'); s.className = 'roll'; s.dataset.t = e.textContent; const i = document.createElement('span'); i.append(...[...e.childNodes].filter(n => n.nodeType === 3)); s.append(i); e.prepend(s) }
export const rgb = h => [1, 3, 5].map(i => parseInt(h.trim().slice(i, i + 2), 16) / 255)
export function program(gl, v, f) {
  const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o) }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p
}
