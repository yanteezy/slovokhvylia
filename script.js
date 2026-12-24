{
  // TODO: адреса сервісу форм (наприклад, Formspree). Поки порожньо, форма працює в демо-режимі.
  const FORM_ENDPOINT = '';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // Та сама форма в модальному вікні: копія з іншими id
  const copy = $('.contacts form').cloneNode(true);
  for (const el of $$('[id],[for],[aria-describedby]', copy))
    for (const a of ['id', 'for', 'aria-describedby'])
      if (el.hasAttribute(a)) el.setAttribute(a, 'm' + el.getAttribute(a));
  $('#book-form').append(copy);

  // Модальні вікна
  const open = id => { const d = $('#' + id); if (!d.open) d.showModal(); };
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-book],[data-open],[data-close],[data-cert],[data-stub],.menu nav a');
    if (!t) { if (e.target.matches('dialog') && outside(e)) e.target.close(); return; }
    if (t.matches('[data-stub]')) return e.preventDefault();
    if (t.matches('[data-close],.menu nav a')) return t.closest('dialog').close();
    if (t.matches('[data-book]')) { if ($('#menu').open) $('#menu').close(); return open('book'); }
    if (t.matches('[data-cert]')) { $('#cert-t').textContent = 'Сертифікат ' + t.dataset.cert; return open('cert'); }
    open(t.dataset.open);
  });
  const outside = e => {
    const r = e.target.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };

  // Вкладки за віком
  const tabs = $$('.tab');
  const pick = (t, focus) => {
    for (const x of tabs) {
      const on = x === t;
      x.setAttribute('aria-selected', on);
      x.tabIndex = on ? 0 : -1;
      $('#' + x.getAttribute('aria-controls')).hidden = !on;
    }
    if (focus) t.focus();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => pick(t));
    t.addEventListener('keydown', e => {
      const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      pick(tabs[(to + tabs.length) % tabs.length], true);
    });
  });
  pick(tabs[0]);

  // Часті питання
  for (const b of $$('.qa button'))
    b.addEventListener('click', () => b.setAttribute('aria-expanded', b.getAttribute('aria-expanded') !== 'true'));

  // Форма
  const check = el => {
    const box = el.closest('.field');
    const ok = el.type === 'checkbox' ? el.checked : el.value.trim() !== '';
    $('.err', box)?.remove();
    box.classList.toggle('bad', !ok);
    el.setAttribute('aria-invalid', !ok);
    el.removeAttribute('aria-describedby');
    if (!ok) {
      const p = document.createElement('p');
      p.className = 'err'; p.id = el.id + '-err'; p.textContent = el.dataset.err;
      box.append(p);
      el.setAttribute('aria-describedby', p.id);
    }
    return ok;
  };
  for (const f of $$('form')) {
    f.addEventListener('input', e => { if (e.target.closest('.bad')) check(e.target); });
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const bad = $$('[data-err]', f).filter(x => !check(x));
      if (bad.length) return bad[0].focus();
      if (f.elements.website.value) return;
      const btn = $('[type=submit]', f), fail = $('.fail', f);
      fail.hidden = true;
      if (FORM_ENDPOINT) {
        btn.disabled = true; btn.textContent = 'Надсилаю…';
        try {
          const r = await fetch(FORM_ENDPOINT, { method: 'POST', body: new FormData(f), headers: { Accept: 'application/json' } });
          if (!r.ok) throw new Error(r.status);
        } catch { fail.hidden = false; return; }
        finally { btn.disabled = false; btn.textContent = 'Надіслати заявку'; }
      }
      $('#done-text').textContent = FORM_ENDPOINT ? 'Заявку надіслано.' : 'Форму заповнено правильно.';
      $('#done-demo').hidden = !!FORM_ENDPOINT;
      f.reset();
      if ($('#book').open) $('#book').close();
      open('done');
    });
  }

  // Шапка, плаваюча кнопка, поточний розділ
  const head = $('.top'), float = $('.float');
  const onScroll = () => {
    head.classList.toggle('on', scrollY > 8);
    const past = $('#hero').getBoundingClientRect().bottom < 0;
    const near = $('#contacts').getBoundingClientRect().top < innerHeight * .8;
    float.classList.toggle('on', past && !near);
    let cur = '';
    for (const id of ['requests', 'about', 'services', 'steps', 'faq', 'contacts'])
      if ($('#' + id).getBoundingClientRect().top < innerHeight * .4) cur = id;
    for (const a of $$('.top nav a')) a.classList.toggle('here', a.hash === '#' + cur);
  };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  // Гортань: натискання на форму відкриває картку про логопеда
  const throat = $('.art'), pieces = $$('.part');
  const tell = id => {
    throat.classList.add('used');
    for (const p of pieces) { p.classList.toggle('on', p.dataset.part === id); if (p.hasAttribute('role')) p.setAttribute('aria-expanded', p.dataset.part === id); }
    for (const a of $$('.info article')) a.hidden = a.id !== id;
    if (id) $('#' + id).scrollIntoView({ block: 'nearest' });
  };
  for (const p of pieces) {
    const press = () => tell(p.classList.contains('on') ? '' : p.dataset.part);
    p.addEventListener('click', press);
    p.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); press(); } });
  }
  $('.info').addEventListener('click', e => {
    if (!e.target.matches('[data-hide]')) return;
    const from = $('.part.on[role]');
    tell(''); from.focus({ preventScroll: true });
  });

  // Лінія-провідник: звукова хвиля через увесь сайт. Вона пише першу літеру заголовка, зникає в ній
  // і виходить далі з якоїсь лінії самого сайту. Блок з'являється, коли до нього доходить її кінчик.
  const main = $('main'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const NS = 'http://www.w3.org/2000/svg', make = (tag, cls) => { const e = document.createElementNS(NS, tag); e.setAttribute('class', cls); return e; };
  const svg = make('svg', 'guide'), route = make('path', 'route'), ink = make('g', 'ink');
  svg.setAttribute('aria-hidden', 'true');
  svg.append(route, ink); main.prepend(svg);

  // Як перо проходить літеру: 100 одиниць = розмір шрифту, 0 = базова лінія. Немає літери в списку — заголовок просто з'явиться
  const PENS = {
    С: 'M61 -46C58 -60 48 -62 40 -62C22 -62 10 -48 10 -31C10 -12 24 -1 41 -1C52 -1 60 -6 61 -18',
    З: 'M8 -46C10 -58 17 -62 26 -62C35 -62 40 -56 40 -49C40 -40 33 -34 20 -33C36 -34 43 -27 43 -17C43 -6 34 0 23 0C13 0 7 -5 7 -18',
    Ф: 'M6 -32C8 -47 22 -56 39 -56C56 -56 68 -47 68 -32C68 -17 56 -8 39 -8C22 -8 10 -17 10 -32C12 -50 18 -66 24 -66H54H39V3H24H54',
    Я: 'M1 -1C12 -2 18 -22 30 -31C20 -33 17 -40 17 -47C17 -58 26 -62 40 -62H58H45V-1H33H58',
    В: 'M4 -62H17V-1H4H28C42 -1 48 -8 48 -18C48 -30 38 -35 22 -35C34 -36 42 -42 42 -50C42 -58 36 -62 26 -62H17',
    Ч: 'M0 -62H24H12V-42C12 -30 18 -27 25 -27C34 -27 40 -30 44 -33L47 -62H35H60H47V-1H35H60',
    Р: 'M3 -62H16V-1H4H32H16V-62H28C40 -62 46 -55 46 -45C46 -33 37 -27 24 -27',
  };
  // Де лінія торкається літери, якщо не там, де починає перо
  const JOIN = { С: [47, -62.6], З: [8.2, -45], Ф: [5.5, -32] };
  const letters = new Map(), ruler = document.createElement('canvas').getContext('2d');
  for (const h of $$('h2.reveal', main)) {
    const c = h.textContent.trim()[0], pen = PENS[c];
    if (!pen) continue;
    const g = make('g', 'letter'), id = 'pen' + letters.size;
    g.innerHTML = `<mask id="${id}" maskUnits="userSpaceOnUse" x="-20" y="-100" width="140" height="130"><path class="pen" pathLength="1" d="${pen}"/></mask><text mask="url(#${id})">${c}</text>`;
    svg.append(g); h.classList.add('first');
    letters.set(h, { g, at: JOIN[c] || pen.match(/-?[\d.]+/g).slice(0, 2).map(Number), way: c === 'З' ? 'up' : 'right' });
  }

  $$('.tabs,.panel,.about>*,.sub,.cert,.formats>div,.card,.steps li,.review,#faq>div,.contacts .muted,.list,.addr,.box', main)
    .forEach(x => x.classList.add('reveal'));
  for (const row of $$('.strip,.formats', main)) [...row.children].forEach((x, i) => x.style.setProperty('--i', i));

  let marks = [], stops = [], lines = [], reach = 0, tip = 0, frame = 0, last = 0;

  const build = () => {
    main.classList.add('measure');
    const o = main.getBoundingClientRect(), W = o.width;
    const rel = r => ({ l: r.left - o.left, r: r.right - o.left, t: r.top - o.top, b: r.bottom - o.top, w: r.width, h: r.height });
    const box = x => rel((typeof x === 'string' ? $(x, main) : x).getBoundingClientRect());
    const mid = (a, b) => (box(a).r + box(b).l) / 2, slim = (a, b) => Math.max(4, Math.min(15, (box(b).l - box(a).r) / 2 - 5));
    const wrap = box('.about'), edge = wrap.l, out = edge > 70 ? 44 : edge / 2, wide = matchMedia('(min-width:821px)').matches;
    const left = wrap.l - out, right = wrap.r + out, small = Math.max(4, Math.min(out, edge - out, 13) - 3);
    const waves = $$('.wave', main).map(box), dots = $$('.steps li', main), form = box('.box');

    // Місце, де лінія входить у першу літеру, і напрямок входу
    const spot = h => {
      const it = letters.get(h), b = box(h);
      if (!it) return { x: b.l, y: b.t + b.h / 2, way: 'right' };
      const text = h.firstChild, i = text.data.search(/\S/), range = document.createRange(), css = getComputedStyle(h);
      range.setStart(text, i); range.setEnd(text, i + 1);
      const r = rel(range.getBoundingClientRect()), size = parseFloat(css.fontSize), k = size / 100;
      ruler.font = `${css.fontWeight} ${size}px ${css.fontFamily}`;
      const base = r.t + ruler.measureText('С').fontBoundingBoxAscent;
      it.g.setAttribute('transform', `translate(${r.l} ${base}) scale(${k})`);
      return { x: r.l + it.at[0] * k, y: base + it.at[1] * k, way: it.way };
    };

    // Маршрут складається з відрізків: begin починає новий, into закінчує його в літері.
    // Хвиля йде лише прямими ділянками, повороти (bend) завжди гладкі
    const parts = [], K = .5523;
    let d = '', at = 0, x, y, lead = '', items = [];
    const add = (s, part) => {
      d += lead + s; route.setAttribute('d', d);
      const to = route.getTotalLength();
      parts.push({ from: at, to, cut: !!lead, amp: 0, ...part, items: [...items, ...(part.items || [])] });
      at = to; lead = ''; items = [];
    };
    const begin = (nx, ny) => { x = nx; y = ny; lead = `M${x} ${y}`; };
    const down = (ny, amp = small) => { if (ny > y + 1) { add(`L${x} ${ny}`, { amp }); y = ny; } };
    const side = (nx, amp, more) => { add(`L${nx} ${y}`, { amp, go: nx > x ? 1 : -1, ...more }); x = nx; };
    // Чверть кола: з вертикалі вбік і назад
    const aside = (go, r) => { add(`C${x} ${y + r * K} ${x + go * r * (1 - K)} ${y + r} ${x + go * r} ${y + r}`, { bend: true }); x += go * r; y += r; };
    const under = (go, r) => { add(`C${x + go * r * K} ${y} ${x + go * r} ${y + r * (1 - K)} ${x + go * r} ${y + r}`, { bend: true }); x += go * r; y += r; };
    // Блоки, що з'являються під час спуску, і блоки, над якими лінія проходить убік
    const past = list => { for (const el of list.flatMap(s => $$(s, main))) items.push({ el, y: box(el).t + 10 }); };
    const over = (list, go) => list.flatMap(s => $$(s, main)).map(el => {
      const b = box(el), i = Math.min(b.w / 2, 120);
      return { el, x: go > 0 ? b.l + i : b.r - i };
    });
    // Перехід на висоті sy до ex, далі знову вниз
    const cross = ([sy, amp], ex, list = [], round = 40) => {
      const go = ex > x ? 1 : -1, far = Math.abs(ex - x) / 2, r = Math.min(40, far, Math.max(6, sy - y)), r2 = Math.min(round, far);
      down(sy - r); aside(go, r); side(ex - go * r2, amp, { items: over(list, go) }); under(go, r2);
    };
    // Вихід із кінця риски: продовжує її й плавно повертає вниз
    const peel = (px, py, ex, h) => { begin(px, py); add(`C${px + (ex - px) * .62} ${py} ${ex} ${py + h * .38} ${ex} ${py + h}`, { bend: true }); x = ex; y = py + h; };
    // Вихід з вертикального краю
    const slide = (px, py, ex, h) => { begin(px, py); add(`C${px} ${py + h * .5} ${ex} ${py + h * .5} ${ex} ${py + h}`, { bend: true }); x = ex; y = py + h; };

    // Вхід у першу літеру; also — блоки, які відкриваються разом із заголовком
    const into = (sel, also = [], hold) => {
      const h = $(sel, main), s = spot(h), it = letters.get(h), gap = Math.abs(s.x - x), go = s.x < x ? -1 : 1;
      const last = { bend: true, last: true, hold, items: [it && it.g, h, ...also.flatMap(q => $$(q, main))].filter(Boolean).map(el => ({ el, done: true })) };
      if (s.way === 'up') {
        const dip = Math.min(30, gap * .9);
        down(s.y - 26); add(`C${x} ${s.y + dip} ${s.x} ${s.y + dip} ${s.x} ${s.y}`, last);
      } else {
        const r = Math.max(4, Math.min(44, gap * .8, s.y - y));
        down(s.y - r); aside(go, r); add(`L${s.x} ${s.y}`, last);
      }
    };
    // Вхід у «С» справа, ковзаючи над заголовком
    const glide = (amp, sel, also = [], hold) => {
      const h = $(sel, main), s = spot(h), run = Math.min(150, Math.abs(x - s.x) * .6);
      side(s.x + run, amp);
      add(`C${s.x + run * .5} ${y} ${s.x + run * .42} ${s.y} ${s.x} ${s.y}`, { bend: true, go: -1, last: true, hold,
        items: [letters.get(h) && letters.get(h).g, h, ...also.flatMap(q => $$(q, main))].filter(Boolean).map(el => ({ el, done: true })) });
    };
    const between = (a, b, max = 40) => { const p = box(a).b, q = box(b).t; return [(p + q) / 2, Math.max(4, Math.min((q - p) / 2 - 14, max))]; };
    const big = i => [(waves[i].t + waves[i].b) / 2, waves[i].h * .4];

    // Початок: від портрета вниз, у гортань. offset*, бо портрет може ще рухатися під час появи
    const photo = $('.portrait'), art = box('.art'), z = art.w / 360, cx = art.l + art.w / 2, work = box('.work');
    begin(photo.offsetLeft + photo.offsetWidth / 2, photo.offsetTop + photo.offsetHeight - 2);
    const top = art.t + 12 * z;
    if (wide) {
      down(top + 8 * z, small); aside(-1, 40 * z);
      side(Math.min(cx + 150 * z, x), 14);
      add(`C${cx + 95 * z} ${y} ${cx + 75 * z} ${top} ${cx} ${top}`, { bend: true, last: true, hold: 160 });
    } else {
      const m = (y + top) / 2;
      add(`C${x} ${m} ${cx} ${m} ${cx} ${top}`, { amp: 6, last: true });
    }
    // На верхівці лінія розділяється на дві: рахуємо праву половину кожної форми, ліва — її дзеркало (twin)
    begin(cx, top);
    for (const el of pieces) {
      const half = el.getAttribute('d').match(/^M(180 .*?[ C]180 [\d.]+)(?=C)/)[1];
      if (el.matches('.folds')) begin(cx, art.t + 264 * z); // зв'язки всередині хряща: без риски до них і від них
      add('L' + half.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, a, b) => `${art.l + a * z} ${art.t + b * z}`), { art: true, items: [{ el, done: true }] });
      if (el.matches('.folds')) begin(cx, art.t + 350 * z);
    }
    add(`L${cx} ${art.t + 493 * z}`, { art: true, last: true, items: [{ el: throat, done: true }] });
    begin(cx, art.t + 493 * z);
    if (!wide) cross([art.b + 20, 5], right, [], 24); // повз картку, щоб хвилі вистачило ширини
    if (wide) down(big(0)[0] - 40, 0); // з трахеї виходить рівно, хвиля починається після повороту
    cross(big(0), left);
    into('#requests h2', ['.tabs', '.panel']);

    if (wide) {
      const now = '.panel:not([hidden]) ', cert = $$('.cert', main), card = $$('.card', main), said = $$('.review', main), forms = $$('.formats>div', main);
      const c = box(cert[1]).t > box(cert[0]).t + 20 ? 0 : 1;
      // Від риски під вкладками, між колонками
      const col = mid(now + '.lead', now + '.lines'), row = box('.tabs');
      peel(col - 74, row.b - .5, col, 64);
      down(box(now + '.lines').b - 20, slim(now + '.lead', now + '.lines'));
      const a = box(now).b, s = spot($('#about h2')), up = a + (s.y - a) * .28, low = s.y - 24;
      cross([up, Math.min((s.y - a) * .2, 34)], Math.min(wrap.r - 20, s.x + 520), [], (low - up) / 2);
      aside(-1, low - y);
      glide(5, '#about h2', ['.about>*']);
      // Від рамки фото, між фото й текстом, далі між сертифікатами
      slide(work.r - .75, work.t + 60, mid('.work', '.about>div:last-child'), 90);
      down(box('.about').b - 10, slim('.work', '.about>div:last-child'));
      cross(between('.about', '.sub'), (box(cert[c]).r + box(cert[c + 1]).l) / 2);
      past(['.sub', '.cert']); down(box('.certs').b, 5);
      cross(between('.certs', '#services h2'), left);
      into('#services h2', ['.formats>div']);
      // Від кінця риски над форматом «Онлайн», між форматами й картками
      peel(box(forms[0]).r, box(forms[0]).t + .5, mid(forms[0], forms[1]), 48);
      cross(between('.formats', '.cards'), mid(card[1], card[2]), ['.card']);
      down(box('.cards').b, 5);
      cross(big(1), left);
      into('#steps h2');
      // Крізь крапки етапів: у кожній крапці хвиля стихає
      const spots = dots.map(box);
      begin(spots[0].l + 6, spots[0].t + 6);
      spots.forEach((b, i) => {
        const more = { items: [{ el: dots[i], x: b.l + 6 }] };
        side(i + 1 < spots.length ? spots[i + 1].l + 6 : right - 40, 13, more);
      });
      under(1, 40);
      cross(between('.steps', '#reviews h2'), left);
      into('#reviews h2', ['.review']);
      // Від рамки першого відгуку
      peel(box(said[0]).r - 22, box(said[0]).t + .5, mid(said[0], said[1]), 46);
      down(box('.reviews').b, 5);
      cross(between('.reviews', '#faq h2'), left);
      into('#faq h2', ['#faq>div']);
      // Від риски під першим питанням у вільне місце під заголовком
      const q = box('#faq h2'), qa = box('.qa'), flat = Math.max(qa.b - .5, q.b + 40), lane = q.l + q.w * .45;
      begin(qa.l, qa.b - .5);
      add(`C${x - 36} ${y} ${x - 36} ${flat} ${x - 72} ${flat}`, { bend: true, go: -1 }); x -= 72; y = flat;
      side(lane + 40, 10); under(-1, 40);
      down(Math.max(y + 40, box('#faq>div').b - 20), Math.min(52, q.w * .18));
      cross(big(2), left);
      into('#contacts h2', ['.contacts .muted', '.list', '.addr', '.box']);
      // Від першої риски контактів до кнопки форми
      const li = box('.list li'), goal = box('.box .btn').t + 28, last = mid('.list', '.box'), r = form.l - last;
      peel(li.r, li.b - .5, last, 48);
      down(goal - r, slim('.list', '.box'));
      add(`C${x} ${y + r * K} ${x + r * (1 - K)} ${goal} ${form.l} ${goal}`, { bend: true, last: true });
    } else {
      const panel = '.panel:not([hidden])', tab = box('#t5'), says = box('.review'), qa = box('.qa'), li = box('.list li'), one = box('.formats>div');
      begin(tab.r, tab.b - .5); side(right - 14, 7); under(1, 14);
      const low = spot($('#about h2')).y - 26;
      down(low - 24); aside(-1, low - y);
      glide(Math.min(18, (low - box(panel).b) * .5), '#about h2', ['.about>*']);
      slide(work.r - .75, work.t + 50, right, 50);
      cross(between('.about', '.sub'), left);
      past(['.sub', '.cert']);
      into('#services h2', ['.formats>div']);
      peel(one.r, one.t + .5, right, 22);
      past(['.card']);
      cross(big(1), left);
      into('#steps h2');
      dots.map(box).forEach((b, i, all) => {
        if (!i) begin(b.l + 6, b.t + 16);
        items.push({ el: dots[i], y: b.t + 16 });
        down(i + 1 < all.length ? all[i + 1].t + 16 : box('.steps').b - 24, 5);
      });
      const end = box('.steps').b, gap = box('#reviews h2').t - end;
      cross([end + gap * .14, gap * .13], right - 30, [], gap * .24);
      aside(-1, gap * .24); side(left + 14, gap * .06); under(-1, 14);
      into('#reviews h2', ['.review']);
      peel(says.r - 22, says.b - .5, says.r + 6, 30);
      cross(between('.reviews', '#faq h2'), left);
      into('#faq h2', ['#faq>div']);
      peel(qa.r, qa.b - .5, right, 22);
      cross(big(2), left);
      into('#contacts h2', ['.contacts .muted', '.list', '.addr']);
      peel(li.r, li.b - .5, right, 22);
      cross(between('.addr', '.box'), form.l + form.w / 2, ['.box'], 16);
      add(`L${x} ${Math.max(form.t, y + 1)}`, { last: true });
    }

    main.classList.remove('measure');

    // Хвиля вздовж маршруту: голос наростає й стихає, на кінцях кожної ділянки повна тиша
    const p = [];
    parts.forEach((part, n) => {
      let seed = n * 7919 + 17, up = 1;
      const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, len = part.to - part.from;
      if (part.go && len < 130) part.amp = 0; // на короткому переході хвиля виглядає як випадковий горбик
      const step = part.art ? 4 : !part.amp ? 7 : part.amp > 24 ? 15 : part.go ? 13 : 16, ramp = Math.min(120, len * .42);
      const spotAt = s => route.getPointAtLength(Math.min(part.to - .01, Math.max(part.from + .01, s)));
      const put = (s, a) => {
        const g = spotAt(s), q = spotAt(s + 1), z = spotAt(s - 1), size = Math.hypot(q.x - z.x, q.y - z.y) || 1, tx = (q.x - z.x) / size, ty = (q.y - z.y) / size;
        p.push({ x: g.x - ty * a, y: g.y + tx * a, gx: g.x, gy: g.y, tx, ty, n, wavy: !!a, cut: part.cut && s === part.from });
      };
      part.a = p.length;
      for (let s = part.from; s < part.to - (part.amp ? step * .6 : 2); s += part.amp ? step * (.8 + rnd() * .45) : step) {
        const e = Math.min(1, (s - part.from) / ramp, (part.to - s) / ramp), voice = .22 + .78 * Math.sin(s / 78 + n) ** 2;
        put(s, part.amp ? (up = -up) * part.amp * (.55 + .45 * rnd()) * voice * e * e * (3 - 2 * e) : 0);
      }
      if (part.last) put(part.to, 0);
      part.b = p.length - 1;
    });

    lines = [];
    let path = '', L = 0, w = 0;
    const close = () => {
      if (!path) return;
      const seg = lines[lines.length - 1];
      for (const el of seg.els) el.setAttribute('d', path);
      seg.len = seg.els[0].getTotalLength();
      for (let i = seg.i; i < p.length && p[i].L !== undefined; i++) p[i].L = seg.from + (p[i].L - seg.from) * seg.len / (L - seg.from || 1); // наближена довжина трохи коротша за справжню
      L = seg.from + seg.len;
      for (const el of seg.els) el.style.strokeDasharray = `${seg.len} ${seg.len + 9}`;
    };
    ink.replaceChildren();
    p.forEach((b, i) => {
      if (b.cut || !i) {
        close();
        const els = [document.createElementNS(NS, 'path')];
        if (parts[b.n].art) {
          const twin = document.createElementNS(NS, 'path');
          twin.setAttribute('transform', `matrix(-1 0 0 1 ${2 * cx} 0)`); els.push(twin);
        }
        ink.append(...els); lines.push({ els, from: L, i });
        path = `M${b.x.toFixed(1)} ${b.y.toFixed(1)}`; b.L = L; b.w = w;
        return;
      }
      const a = p[i - 1], h = Math.hypot(b.gx - a.gx, b.gy - a.gy) * (a.wavy && b.wavy ? .5 : .35);
      const c = [a.x + a.tx * h, a.y + a.ty * h, b.x - b.tx * h, b.y - b.ty * h];
      path += 'C' + [...c, b.x, b.y].map(v => v.toFixed(1)).join(' ');
      for (let k = 1, px = a.x, py = a.y; k <= 6; k++) {
        const t = k / 6, u = 1 - t, q = (m, n1, n2, z) => u * u * u * m + 3 * u * u * t * n1 + 3 * u * t * t * n2 + t * t * t * z;
        const X = q(a.x, c[0], c[2], b.x), Y = q(a.y, c[1], c[3], b.y);
        L += Math.hypot(X - px, Y - py); px = X; py = Y;
      }
      b.L = L; b.w = w += Math.abs(b.gy - a.gy) + Math.abs(b.gx - a.gx) * .25;
    });
    close();

    // Якій висоті сторінки відповідає кожна точка: на початку, в кінці й посеред спусків збігається точно, переходи розтягнуті на прокрутку
    const sync = [];
    const pin = (i, key) => { const z = sync[sync.length - 1]; if (!z || i > z.i) sync.push({ i, key: z ? Math.max(key, z.key + 1) : key }); };
    parts.forEach((part, n) => {
      const { a, b } = part;
      if (b < a) return;
      if (part.art ? !parts[n - 1].art : part.cut) pin(a, p[a].gy);
      if (!part.art && !part.go && !part.bend) pin((a + b) >> 1, p[(a + b) >> 1].gy);
      if (part.last) pin(b, part.hold ? sync[sync.length - 1].key + part.hold : p[b].gy);
    });
    for (let i = 1; i < sync.length; i++) {
      const u = sync[i - 1], v = sync[i], a = p[u.i], b = p[v.i];
      for (let j = u.i; j <= v.i; j++) p[j].key = u.key + (v.key - u.key) * (p[j].w - a.w) / (b.w - a.w || 1);
    }
    stops = parts.flatMap((part, n) => {
      const own = p.slice(part.a, part.b + 1);
      return part.items.map(({ el, x, y, done }) => ({ el, key: (own.find(q => done ? false : x === undefined ? q.gy >= y : part.go > 0 ? q.gx >= x : q.gx <= x) || own[own.length - 1] || p[Math.min(part.a, p.length - 1)]).key }));
    });
    marks = p;
    svg.setAttribute('viewBox', `0 0 ${W} ${o.height}`); svg.style.height = o.height + 'px';
    draw();
  };

  const draw = () => {
    let a = 0, b = marks.length - 1;
    while (a < b) { const m = (a + b) >> 1; if (marks[m].key < tip) a = m + 1; else b = m; }
    const q = marks[a], z = marks[Math.max(a - 1, 0)];
    const now = tip >= q.key ? q.L : tip <= z.key ? z.L : z.L + (q.L - z.L) * (tip - z.key) / (q.key - z.key);
    for (const s of lines) {
      const done = Math.min(s.len, Math.max(0, now - s.from));
      if (done === s.done) continue; // домальовані відрізки не чіпаємо
      s.done = done;
      for (const { style } of s.els) { style.strokeDashoffset = s.len - done; style.visibility = done ? 'visible' : 'hidden'; }
    }
    for (const s of stops) if (tip >= s.key) s.el.classList.add('in');
  };
  const run = t => {
    tip += (reach - tip) * (1 - Math.exp(-Math.min(t - last, 250) / 160)); last = t;
    if (reach - tip < .5) tip = reach;
    draw();
    frame = tip < reach ? requestAnimationFrame(run) : 0;
  };
  const follow = () => {
    if (scrollY <= 0) return;
    const rest = document.documentElement.scrollHeight - innerHeight - scrollY;
    const view = .82 + .18 * Math.max(0, 1 - rest / (innerHeight * .5));
    reach = Math.max(reach, calm ? Infinity : scrollY + innerHeight * view - (main.getBoundingClientRect().top + scrollY));
    if (calm) { tip = 1e9; return draw(); }
    if (!frame && tip < reach) { last = performance.now(); frame = requestAnimationFrame(run); }
  };
  build(); follow();
  document.fonts.ready.then(() => { build(); follow(); });
  new ResizeObserver(() => { build(); follow(); }).observe(main);
  addEventListener('scroll', follow, { passive: true });
  main.addEventListener('focusin', e => { for (let x = e.target; x && x !== main; x = x.parentElement) x.classList.add('in'); });
}
