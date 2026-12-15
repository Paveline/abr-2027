import { CONFIG } from './config.js'
import { spinner, icon } from './pixel.js'
const T = CONFIG.text
const OK = /^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/
// p — приставка id: '' — форма в блоке «Получайте главное от АБР», 'p-' — та же форма в окне подписки
export function form(goal, p = '') {
  const $ = s => document.getElementById(p + s.slice(1)), f = $('#form'), email = $('#email'), consent = $('#consent'), btn = $('#submit'), err = $('#form-error'), done = $('#done'), lab = btn.querySelector('.btn__t'), box = btn.querySelector('.btn__a'), label = lab.innerHTML, arrow = box.innerHTML, hint = $('#email-hint').innerHTML
  const mark = (wrap, input, hintEl, msg, rest = '') => { wrap.classList.toggle('bad', !!msg); msg ? input.setAttribute('aria-invalid', 'true') : input.removeAttribute('aria-invalid'); hintEl.innerHTML = ''; if (msg) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('class', 'px'); icon(s, 'alert'); hintEl.append(s, msg) } else hintEl.innerHTML = rest }
  const vEmail = () => { const v = email.value.trim(), m = !v ? T.empty : OK.test(v) ? '' : T.invalid; mark($('#f-email'), email, $('#email-hint'), m, hint); return !m }
  const vConsent = () => { const m = consent.checked ? '' : T.consent; mark($('#f-consent'), consent, $('#consent-hint'), m); return !m }
  const busy = b => { btn.toggleAttribute('aria-busy', b); b && btn.setAttribute('aria-busy', 'true'); email.readOnly = b; lab.innerHTML = b ? T.sending : label; box.innerHTML = b ? '' : arrow; if (b) { const r = spinner(); r.style.fontSize = '26px'; box.append(r) } }
  const fail = m => { err.hidden = !m; err.textContent = m || '' }
  const success = (status, e) => { const [h, t] = T[status] || T.subscribed; done.querySelector('h3').textContent = h; done.querySelector('p').textContent = t(e); f.hidden = true; done.hidden = false; done.focus({ preventScroll: true }) }
  email.addEventListener('blur', () => email.value.trim() && vEmail()); email.addEventListener('input', () => { if ($('#f-email').classList.contains('bad')) vEmail(); fail('') }); consent.addEventListener('change', () => { vConsent(); fail('') })
  f.addEventListener('submit', async ev => {
    ev.preventDefault(); if (btn.hasAttribute('aria-busy')) return; const a = vEmail(), b = vConsent(); fail(''); if (!a || !b) return (a ? consent : email).focus(); const g = f.elements.kind?.value === 'magazine' ? 'abr2027_magazine' : 'abr2027_subscribe'; if (CONFIG.demo) return success('demo')
    goal(g + '_submit'); busy(true); const e = email.value.trim(), ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), CONFIG.timeout)
    try {
      const r = await fetch(CONFIG.endpoint, { method: 'POST', body: new URLSearchParams(new FormData(f)), signal: ctl.signal }), j = await r.json()
      if (j.ok) { goal(g + '_success'); success(j.status, e) }
      else if (j.field === 'email') { mark($('#f-email'), email, $('#email-hint'), j.message || T.invalid); email.focus() } else if (j.field === 'consent') { mark($('#f-consent'), consent, $('#consent-hint'), j.message || T.consent) } else fail(j.code === 'rate_limited' ? T.limit : T.fail)
      if (!j.ok) goal(g + '_error')
    } catch (x) { fail(x instanceof TypeError ? T.offline : T.fail); goal(g + '_error') } finally { clearTimeout(tm); busy(false) }
  })
  // «Указать другой адрес» стирает только адрес; полный сброс (с согласием) — когда окно подписки меняет режим
  const reset = all => { done.hidden = true; f.hidden = false; email.value = ''; fail(''); mark($('#f-email'), email, $('#email-hint'), '', hint); if (all) { consent.checked = false; mark($('#f-consent'), consent, $('#consent-hint'), '') } }
  $('#again').addEventListener('click', () => { reset(); email.focus() })
  // ?state=error|sending|fail|limit|offline|success|subscribed|exists|sent — показать состояние формы для согласования макета; с ?pop=news|magazine — в окне подписки
  const q = new URLSearchParams(location.search), st = q.get('state')
  if (st && !q.get('pop') === !p) { email.value = st === 'error' ? 'ivanov@dealer' : 'ivanov@dealer.ru'; consent.checked = st !== 'error'; ({ error: () => { vEmail(); vConsent() }, sending: () => busy(true), fail: () => fail(T.fail), limit: () => fail(T.limit), offline: () => fail(T.offline), success: () => success('confirm', email.value), subscribed: () => success('subscribed', email.value), exists: () => success('exists', email.value), sent: () => success('sent', email.value) })[st]?.(); if (!p) $('#subscribe').scrollIntoView({ behavior: 'instant' }) }
  return { reset, email, done }
}
