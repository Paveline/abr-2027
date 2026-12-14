// Курсор — пиксель. Цвет берёт обратный тому, что под ним: на светлом чёрный, на тёмном и синем белый (инверсия — backdrop-filter в main.css).
// Над ссылкой или кнопкой растёт, в поле ввода становится вертикальной чертой, при нажатии сжимается. Только для мыши, на сенсорных экранах его нет
export function cursor() {
  const ok = matchMedia('(hover:hover) and (pointer:fine)').matches && 'popover' in HTMLElement.prototype && (CSS.supports('backdrop-filter', 'invert(1)') || CSS.supports('-webkit-backdrop-filter', 'invert(1)')); if (!ok) return () => { }
  const el = document.createElement('div'), root = document.documentElement; el.className = 'cur'; el.popover = 'manual'; el.setAttribute('aria-hidden', 'true'); document.body.append(el)
  let x = -99, y = -99, req = 0, on = false
  const kind = t => !t?.closest ? '' : t.closest('input:not([type=checkbox])') ? 'text' : t.closest('a,button,label,summary,[role=button]') || (t.matches('.pop') && 'x') ? 'link' : ''
  const look = t => { const k = kind(t); if (el.dataset.k !== k) el.dataset.k = k }
  const show = v => { if (v === on) return; on = v; root.classList.toggle('has-cur', v); v ? el.showPopover() : el.hidePopover() }
  addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return show(false); x = e.clientX; y = e.clientY; el.style.translate = `${x}px ${y}px`; show(true); look(e.target) }, { passive: true })
  addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') show(false); el.classList.add('is-down') }, { passive: true }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => el.classList.remove('is-down'), { passive: true })
  root.addEventListener('pointerleave', () => show(false)); addEventListener('blur', () => show(false))
  addEventListener('scroll', () => { if (on && !req) req = requestAnimationFrame(() => { req = 0; look(document.elementFromPoint(x, y)) }) }, { passive: true, capture: true })   // страница уехала под неподвижным курсором
  return () => { if (on) { el.hidePopover(); el.showPopover() } }   // поднять над только что открытым окном
}
