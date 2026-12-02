// Funções compartilhadas: tema, cabeçalho, rodapé e a ordem personalizada dos temas.
(function () {
  var html = document.documentElement;
  var ROOT = html.getAttribute('data-root') || '';
  var HOME = ROOT || './';
  var S = window.SITE || { temas: [], salas: [], contato: {} };

  // Curadoria do Arthur (data/categorias.js): as categorias viram os temas do "e eu cuido ___"
  // e as peças marcadas "fora" somem do site inteiro.
  var C = window.CATEGORIAS;
  if (window.aplicarAjustes) window.aplicarAjustes();
  if (C) {
    var fora = C.fora || [];
    window.PECAS = (window.PECAS || []).filter(function (p) { return fora.indexOf(p.id) < 0; });
    var existe = {};
    window.PECAS.forEach(function (p) { existe[p.id] = true; });
    S.temas = C.categorias.map(function (c) {
      var subs = c.subs.map(function (s) {
        return { id: s.id, nome: s.nome, pecas: s.pecas.filter(function (id) { return existe[id]; }) };
      }).filter(function (s) { return s.pecas.length; });
      return { id: c.id, frase: c.frase, curto: c.nome.toLowerCase(), subs: subs };
    });
  }

  // Tema: escuro por padrão; o visitante pode trocar e a escolha fica no navegador dele.
  var tema = null;
  try { tema = localStorage.getItem('tema'); } catch (e) {}
  html.setAttribute('data-theme', 'dark'); // Só modo escuro (decisão do Arthur, 17/11/2026).
  function alternarTema() {
    var novo = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    html.setAttribute('data-theme', novo);
    try { localStorage.setItem('tema', novo); } catch (e) {}
    atualizarBotoesTema();
  }
  function atualizarBotoesTema() {
    var escuro = html.getAttribute('data-theme') === 'dark';
    document.querySelectorAll('.tema').forEach(function (b) { b.textContent = escuro ? 'Modo claro' : 'Modo escuro'; });
    var mt = document.querySelector('meta[name="theme-color"]');
    if (mt) mt.setAttribute('content', escuro ? '#0D1B2A' : '#F3EFE6');
  }

  // Ordem dos temas codificada no link (?r=xxxx). Código de Lehmer em base 36, com um caractere aleatório na frente.
  var B36 = '0123456789abcdefghijklmnopqrstuvwxyz';
  function codificar(perm) {
    var n = perm.length, num = 0, pool = [];
    for (var i = 0; i < n; i++) pool.push(i);
    for (var k = 0; k < n; k++) {
      var idx = pool.indexOf(perm[k]);
      num = num * (n - k) + idx;
      pool.splice(idx, 1);
    }
    var s = num.toString(36);
    while (s.length < 3) s = '0' + s;
    return B36[Math.floor(Math.random() * 36)] + s;
  }
  function decodificar(code, n) {
    if (!code || code.length !== 4 || !/^[0-9a-z]+$/.test(code)) return null;
    var num = parseInt(code.slice(1), 36);
    if (isNaN(num)) return null;
    var fat = 1;
    for (var i = 2; i <= n; i++) fat *= i;
    if (num >= fat) return null;
    var idxs = new Array(n), m = num;
    for (var k = n - 1; k >= 0; k--) { var r = n - k; idxs[k] = m % r; m = Math.floor(m / r); }
    var pool = [], perm = [];
    for (var j = 0; j < n; j++) pool.push(j);
    for (var q = 0; q < n; q++) perm.push(pool.splice(idxs[q], 1)[0]);
    return perm;
  }
  function ordemAtual() {
    var n = S.temas.length;
    var p = new URLSearchParams(location.search).get('r');
    if (p) {
      var perm = decodificar(p, n);
      if (perm) { try { sessionStorage.setItem('ordem', JSON.stringify(perm)); } catch (e) {} return perm; }
    }
    try {
      var s = sessionStorage.getItem('ordem');
      if (s) { var arr = JSON.parse(s); if (Array.isArray(arr) && arr.length === n) return arr; }
    } catch (e) {}
    var base = [];
    for (var i = 0; i < n; i++) base.push(i);
    return base;
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function caminho(p) { return /^https?:/.test(p) ? p : ROOT + p; }
  function thumb(p) { return p.indexOf('/img/') >= 0 ? p.replace(/\.(jpg|png)$/, '.t.$1') : p; }
  function fmtData(iso) {
    if (!iso) return '';
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
    if (!m) return iso;
    var meses = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
    return parseInt(m[3], 10) + ' de ' + meses[parseInt(m[2], 10) - 1] + ' de ' + m[1];
  }

  function renderTopo(ativa) {
    var el = document.querySelector('.topo');
    if (!el) return;
    // Fase 13f (26/11/2026, pedido do Arthur): sem cabeçalho nem barra fixa. A navegação é o menu da palavra:
    // na home, categorias e "sobre mim"; nas outras páginas, a mesma frase no topo, com categorias, "sobre mim" e "home".
    var naHome = !document.body.getAttribute('data-sala');
    el.innerHTML = '<a class="pular" href="#conteudo">Pular para o conteúdo</a>' + (naHome ? '' : cabecalhoFrase(ativa));
    if (!naHome) ligarCabecalhoFrase(el);
    atualizarBotoesTema();
  }
  // Cabeçalho das outras páginas (26/11/2026, pedido do Arthur): a mesma frase da home é o topo de todas as páginas
  // (não fica presa ao rolar). A palavra vermelha é a da página; o menu da palavra leva à home já filtrada.
  var SALA_CAT = { design: 'design', social: 'redes', video: 'audiovisual', fotos: 'audiovisual', jornalismo: 'texto' };
  function cabecalhoFrase(ativa) {
    var cats = (window.CATEGORIAS && window.CATEGORIAS.categorias) || [];
    var atual = cats.filter(function (c) { return c.id === SALA_CAT[ativa]; })[0];
    var palavra = atual ? atual.frase : 'da comunicação';
    var itens = cats.map(function (c, i) {
      return '<a class="tema-item" style="--k:' + i + '" href="' + HOME + '?cat=' + encodeURIComponent(c.id) + '#site" data-frase="' + esc(c.frase) + '"' + (atual && c.id === atual.id ? ' aria-current="page"' : '') + '>' + esc(c.nome.toLowerCase()) + '</a>';
    }).join('') + '<span class="lista-fim">' +
      '<a class="tema-item" style="--k:' + cats.length + '" href="' + ROOT + 'sobre/"' + (ativa === 'sobre' ? ' aria-current="page"' : '') + '>sobre mim</a>' +
      '<a class="tema-item" style="--k:' + (cats.length + 1) + '" href="' + HOME + '#site" data-frase="da comunicação">home</a></span>';
    return '<section class="hero hero-topo"><div class="cuido"><span class="cuido-verbo"><span class="cuido-intro">Oi! Eu sou o</span> <span class="cuido-nome">Arthur Ramos,</span> <span class="quebra">e cuido</span></span> ' +
      // O mesmo rolo da home: as frases das categorias e "da comunicação." giram como um tambor.
      '<span class="tambor tambor-fixo" role="button" tabindex="0" aria-label="Escolher o que eu cuido (agora: ' + esc(palavra) + ')" aria-haspopup="menu" aria-expanded="false" aria-controls="menu-cuido">' +
      '<span class="tambor-win" aria-hidden="true"><ul class="tambor-rolo">' +
      cats.map(function (c) { return c.frase; }).concat(['da comunicação']).map(function (t, i) { return '<li style="--i:' + i + '"' + (t === palavra ? ' class="atual"' : '') + ' data-frase="' + esc(t) + '">' + esc(t) + '</li>'; }).join('') +
      '</ul></span></span></div>' +
      // "Saiba mais sobre mim" saiu (pedido do Arthur, 27/11/2026): "sobre mim" já está no menu.
      '<nav class="lista" id="menu-cuido" aria-label="O que eu cuido">' + itens + '</nav></section>';
  }
  // Menu da palavra no celular (01/12/2026, pedido do Arthur): tambor no estilo do iOS, sem caixa, ocupando o meio
  // da tela entre a frase e o "sobre mim". As opções ficam num cilindro: as de cima e de baixo inclinam e apagam aos poucos.
  // A palavra da frase gira junto, no mesmo passo do dedo (opts.aoGirar recebe as duas opções em volta do meio e a fração).
  // Tocar na opção do meio escolhe; tocar em outra gira o tambor até ela. Vale na home e nas outras páginas.
  var tamborCel = window.matchMedia('(hover: none), (max-width: 599px)');

  // Frase sempre no maior tamanho (02/12/2026, pedido do Arthur): a letra é calculada pela linha mais larga com a palavra
  // da vez. Celular: Oi! Eu sou o / Arthur Ramos, / e cuido ___ ; computador: Oi! Eu sou o Arthur Ramos, / e cuido ___.
  // Medidas em "em" (não mudam com o tamanho); refeitas quando a fonte carrega.
  var SETA = 0.14 + 0.44; // folga da janela do tambor + setinha (site.css, .cuido .tambor::after)
  var fraseCel = window.matchMedia('(max-width: 599px)');
  function fraseMedir(cuido) {
    var fs = parseFloat(getComputedStyle(cuido).fontSize) || 16, s = document.createElement('span');
    s.style.cssText = 'position:absolute;visibility:hidden;white-space:pre;left:0;top:0';
    cuido.appendChild(s);
    function w(t) { s.textContent = t; return s.getBoundingClientRect().width / fs; }
    function txt(sel) { var el = cuido.querySelector(sel); return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; }
    var intro = txt('.cuido-intro'), nome = txt('.cuido-nome');
    cuido._m = { intro: w(intro), nome: w(nome), junto: w(intro + ' ' + nome), ec: w(txt('.quebra') + ' ') };
    cuido.removeChild(s);
    return cuido._m;
  }
  // Espaço da palavra (com a setinha) na linha de "e cuido", em "em" da frase, para a letra fs (px).
  function fraseCabe(cuido, fs) {
    var m = cuido._m || fraseMedir(cuido);
    return cuido.clientWidth / fs - m.ec - 0.1;
  }
  // Põe a frase no maior tamanho com a palavra de largura palavraEm; devolve o tamanho (px).
  function fraseTam(cuido, palavraEm) {
    var m = cuido._m || fraseMedir(cuido);
    var linhas = fraseCel.matches ? [m.intro, m.nome] : [m.junto];
    linhas.push(m.ec + palavraEm + SETA);
    var fs = Math.floor((cuido.clientWidth - 2) / (Math.max.apply(null, linhas) + 0.1) * 10) / 10;
    var antes = parseFloat(cuido.style.fontSize) || 0;
    if (antes && fs < antes - 0.5 && cuido.classList.contains('frase-suave')) {
      cuido.classList.add('encolhe');
      clearTimeout(cuido._encolheT);
      cuido._encolheT = setTimeout(function () { cuido.classList.remove('encolhe'); }, 950);
    }
    cuido.style.fontSize = fs + 'px';
    // A mudança de tamanho desliza (site.css, .cuido.frase-suave); no carregar, não.
    // Só liga depois que a fonte carregou (senão a frase desliza do tamanho da fonte provisória ao chegar).
    if (!cuido._pronta) {
      cuido._pronta = true;
      (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(function () { setTimeout(function () { cuido.classList.add('frase-suave'); }, 60); });
    }
    return fs;
  }
  // Troca suave (02/12/2026, pedido do Arthur): o conteúdo some até a cor do fundo, a troca acontece por trás
  // e ele volta quando as imagens que aparecem na tela já carregaram (no máximo 1,2 s).
  var trocaVez = 0;
  var reduzTroca = window.matchMedia('(prefers-reduced-motion: reduce)');
  function imgsProntas(area, ms) {
    var imgs = [].filter.call((area || document).querySelectorAll('img'), function (im) {
      var r = im.getBoundingClientRect(); return r.width && r.top < innerHeight && r.bottom > 0 && !im.complete;
    });
    var prontas = imgs.map(function (im) { return new Promise(function (ok) { im.addEventListener('load', ok, { once: true }); im.addEventListener('error', ok, { once: true }); }); });
    return Promise.race([Promise.all(prontas), new Promise(function (ok) { setTimeout(ok, ms); })]);
  }
  function esmaecerTrocar(fazer, area) {
    var vez = ++trocaVez, raiz = document.documentElement;
    raiz.classList.add('trocando');
    setTimeout(function () {
      if (vez !== trocaVez) return;
      fazer();
      imgsProntas(area, 400).then(function () {
        if (vez === trocaVez) requestAnimationFrame(function () { raiz.classList.remove('trocando'); });
      });
    }, 280);
  }
  function trocarSuave(fazer, area) {
    // Menu aberto: o fundo quase sólido já esconde o conteúdo; troca direto por trás e ele aparece quando o menu fecha
    // (sem tela escura e sem travar o toque no tambor, 02/12/2026).
    // Menu aberto: só o fundo borrado esmaece, troca e volta; a frase e o menu ficam (02/12/2026). Sem transição de vista,
    // para não travar o toque no tambor.
    var menuAberto = !!document.querySelector('.hero.menu-aberto');
    if (menuAberto) { esmaecerTrocar(fazer, area); return; }
    // Com transição de vista (Chrome, Safari 18): o conteúdo velho se funde no novo, sem a tela ficar escura (02/12/2026).
    if (document.startViewTransition && !reduzTroca.matches) {
      document.startViewTransition(function () { fazer(); return imgsProntas(area, 300); });
      return;
    }
    var vez = ++trocaVez, raiz = document.documentElement;
    raiz.classList.add('trocando');
    setTimeout(function () {
      if (vez !== trocaVez) return;
      fazer();
      var imgs = [].filter.call((area || document).querySelectorAll('img'), function (im) {
        var r = im.getBoundingClientRect(); return r.width && r.top < innerHeight && r.bottom > 0 && !im.complete;
      });
      var prontas = imgs.map(function (im) { return new Promise(function (ok) { im.addEventListener('load', ok, { once: true }); im.addEventListener('error', ok, { once: true }); }); });
      Promise.race([Promise.all(prontas), new Promise(function (ok) { setTimeout(ok, 1200); })]).then(function () {
        if (vez === trocaVez) requestAnimationFrame(function () { raiz.classList.remove('trocando'); });
      });
    }, 320);
  }
  // Ir para outra página pelo tambor: a tela some até a cor do fundo e a página nova aparece já carregada.
  function irSuave(href) {
    // Navegador com transição entre páginas (site.css, @view-transition): vai direto, a troca é um esmaecer cruzado.
    if (window.CSSViewTransitionRule && !reduzTroca.matches) { location.href = href; return; }
    document.documentElement.classList.add('saindo');
    try { sessionStorage.setItem('chegadaSuave', '1'); } catch (e) {}
    setTimeout(function () { location.href = href; }, 320);
  }
  (function () {
    var raiz = document.documentElement, veio = false;
    try { veio = sessionStorage.getItem('chegadaSuave') === '1'; sessionStorage.removeItem('chegadaSuave'); } catch (e) {}
    if (veio) {
      raiz.classList.add('chegando');
      var soltar = function () { requestAnimationFrame(function () { raiz.classList.remove('chegando'); }); };
      var limite = setTimeout(soltar, 1500);
      window.addEventListener('load', function () { clearTimeout(limite); soltar(); }, { once: true });
    }
    // Voltar pelo navegador (página guardada) não pode ficar apagada.
    window.addEventListener('pageshow', function (e) { if (e.persisted) raiz.classList.remove('saindo', 'chegando', 'trocando'); });
  })();
  function tamborCelular(hero, lista, opts) {
    var ALT = 52, PASSO = 20, R = ALT / (PASSO * Math.PI / 180), centro = null, pinta = 0;
    function itens() {
      return [].filter.call(lista.querySelectorAll('.tema-item'), function (n) { return n.offsetParent; })
        .sort(function (a, b) { return a.offsetTop - b.offsetTop; });
    }
    function meio() { return lista.scrollTop + lista.clientHeight / 2; }
    function cy(n) { return n.offsetTop + n.offsetHeight / 2; }
    function doMeio() {
      var m = meio(), melhor = null, dm = 1e9;
      itens().forEach(function (n) { var d = Math.abs(cy(n) - m); if (d < dm) { dm = d; melhor = n; } });
      return melhor;
    }
    function pintar() {
      pinta = 0;
      var m = meio(), ns = itens();
      ns.forEach(function (n) {
        var d = (cy(n) - m) / ALT, th = Math.max(-88, Math.min(88, d * PASSO)), rad = th * Math.PI / 180;
        n.style.transform = 'perspective(600px) translateY(' + (R * Math.sin(rad) - d * ALT).toFixed(1) + 'px) rotateX(' + (-th).toFixed(1) + 'deg)';
        n.style.opacity = Math.abs(d * PASSO) >= 88 ? '0' : (0.3 + 0.7 * Math.cos(rad)).toFixed(2);
        n.style.filter = Math.abs(d) > 0.3 ? 'blur(' + Math.min(2, Math.abs(d) * 0.5).toFixed(1) + 'px)' : '';
      });
      // As duas opções em volta do meio e quanto já se passou de uma para a outra (0 a 1).
      var a = ns[0], b = null, t = 0;
      for (var k = 0; k < ns.length; k++) {
        if (cy(ns[k]) <= m) { a = ns[k]; b = ns[k + 1] || null; }
      }
      if (b) t = Math.max(0, Math.min(1, (m - cy(a)) / (cy(b) - cy(a))));
      // Perto de uma opção a frase já fica parada nela: o tambor às vezes para um instante um pouco fora do meio antes
      // de encaixar (rodinha do mouse, dedo solto devagar) e a palavra parecia ir para o lugar errado e voltar (01/12/2026).
      t = Math.max(0, Math.min(1, (t - 0.2) / 0.6));
      t = t * t * (3 - 2 * t);
      // A frase não acompanha o giro (02/12/2026, Arthur: crescia e encolhia a cada palavra no caminho, vai e volta).
      // Ela só muda quando o tambor para, direto para a palavra escolhida (opts.aoEscolher).
      var c = doMeio();
      if (c !== centro) {
        if (centro) centro.classList.remove('centro');
        centro = c;
        if (c) { c.classList.add('centro'); if (opts.aoCentro) opts.aoCentro(c); }
      }
      if (c) hero.style.setProperty('--faixa-alt', Math.max(ALT, c.offsetHeight) + 'px');
    }
    // Girou, escolheu (02/12/2026, pedido do Arthur: tocar de novo na opção parecia escolher duas vezes).
    // Quando o tambor para, a opção do meio já vale (opts.aoEscolher). O giro do abrir não conta.
    var abertoEm = 0, paradaT = 0, alvoToque = null, alvoEm = 0;
    lista.addEventListener('scroll', function () {
      if (!tamborCel.matches) return;
      if (!pinta) pinta = requestAnimationFrame(pintar);
      if (!opts.aoEscolher || performance.now() - abertoEm < 300) return;
      clearTimeout(paradaT);
      // Onde há "scrollend", escolhe assim que o tambor encaixa; senão, 450 ms sem rolar (02/12/2026: era lento).
      if (!temFimRolagem) paradaT = setTimeout(parou, 450);
    }, { passive: true });
    var temFimRolagem = 'onscrollend' in window;
    if (temFimRolagem) lista.addEventListener('scrollend', function () {
      if (!tamborCel.matches || !opts.aoEscolher || performance.now() - abertoEm < 300) return;
      clearTimeout(paradaT); parou();
    });
    // Soltou o dedo: o navegador já sabe onde o tambor vai encaixar; a frase parte na hora (02/12/2026).
    var dedo = false;
    lista.addEventListener('touchstart', function () { dedo = true; }, { passive: true });
    ['touchend', 'touchcancel'].forEach(function (ev) { lista.addEventListener(ev, function () { dedo = false; }, { passive: true }); });
    lista.addEventListener('scrollsnapchanging', function (e) {
      var n = e.snapTargetBlock && e.snapTargetBlock.closest && e.snapTargetBlock.closest('.tema-item');
      if (!dedo && n && !alvoToque && opts.aoMirar && hero.classList.contains('menu-aberto')) opts.aoMirar(n);
    });
    function parou() {
        if (!hero.classList.contains('menu-aberto')) return;
        var c = doMeio();
        // Tocou numa opção: só vale quando o tambor chega nela (senão parava uma antes, 02/12/2026).
        if (alvoToque && c !== alvoToque && performance.now() - alvoEm < 1500) { paradaT = setTimeout(parou, 150); return; }
        if (alvoToque && c !== alvoToque) { lista.scrollTop = cy(alvoToque) - lista.clientHeight / 2; c = alvoToque; }
        alvoToque = null;
        if (c) opts.aoEscolher(c);
    }
    // Tocar fora do meio só gira até a opção; o clique não segue.
    lista.addEventListener('click', function (e) {
      if (!tamborCel.matches) return;
      var n = e.target.closest('.tema-item');
      if (!n || n === doMeio()) return;
      e.preventDefault(); e.stopImmediatePropagation();
      alvoToque = n; alvoEm = performance.now();
      if (opts.aoMirar) opts.aoMirar(n);
      lista.scrollTo({ top: cy(n) - lista.clientHeight / 2, behavior: 'smooth' });
    }, true);
    // Tocar fora das opções (no vazio do tambor, na frase fora da palavra, no fundo) fecha o menu (01/12/2026).
    document.addEventListener('click', function (e) {
      if (!tamborCel.matches || !hero.classList.contains('menu-aberto') || !opts.fechar) return;
      if (e.target.closest('.tema-item, .tambor, .menu-pe a, .menu-botao')) return;
      opts.fechar();
    });
    // "sobre mim" (e "home", fora da home) ficam fixos no pé da tela, centralizados, fora do tambor (01/12/2026).
    var pe = document.createElement('div');
    pe.className = 'menu-pe';
    [].forEach.call(lista.querySelectorAll('.lista-fim a.tema-item'), function (a) { pe.appendChild(a.cloneNode(true)); });
    hero.appendChild(pe);
    var faixa = document.createElement('div');
    faixa.className = 'tambor-faixa';
    hero.appendChild(faixa);
    // Botão do canto de cima (02/12/2026, sugestão de um amigo do Arthur: no celular demorava a achar onde trocar
    // de categoria). Fechado, é o hambúrguer e abre o tambor; aberto, vira a seta de voltar e fecha.
    var botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'menu-botao';
    botao.setAttribute('aria-label', 'Abrir o menu');
    botao.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="mb-ham" d="M4 7h16M4 12h16M4 17h16"/><path class="mb-volta" d="M19 12H5m6-6-6 6 6 6"/></svg>';
    botao.addEventListener('click', function () {
      if (hero.classList.contains('menu-aberto')) { if (opts.fechar) opts.fechar(); }
      else if (opts.abrir) opts.abrir();
    });
    hero.appendChild(botao);
    new MutationObserver(function () {
      botao.setAttribute('aria-label', hero.classList.contains('menu-aberto') ? 'Voltar' : 'Abrir o menu');
    }).observe(hero, { attributes: true, attributeFilter: ['class'] });
    return {
      abrir: function (inicial) {
        if (!tamborCel.matches) return;
        abertoEm = performance.now(); clearTimeout(paradaT);
        // O tambor ocupa o espaço entre o fim da frase e o "sobre mim".
        var topo = hero.querySelector('.cuido').getBoundingClientRect().bottom + 16;
        var fundo = pe.getBoundingClientRect().top - 16;
        var alt = Math.max(220, fundo - topo);
        if (topo + alt > innerHeight) topo = Math.max(8, innerHeight - alt);
        hero.style.setProperty('--tambor-top', topo.toFixed(0) + 'px');
        hero.style.setProperty('--tambor-alt', alt.toFixed(0) + 'px');
        centro = null;
        // Cilindro desenhado já antes de aparecer (antes surgia um quadro com a lista reta, "4 linhas", 02/12/2026).
        var n = inicial && inicial.offsetParent ? inicial : itens()[0];
        if (n) lista.scrollTop = cy(n) - lista.clientHeight / 2;
        pintar();
        requestAnimationFrame(pintar);
      },
      limpar: function () {
        hero.classList.remove('sincro');
        itens().forEach(function (n) { n.style.transform = n.style.opacity = n.style.filter = ''; n.classList.remove('centro'); });
        centro = null;
      },
      // Chamado no fechar, antes de a palavra voltar: devolve a transição suave ao rolo da frase.
      soltar: function () { hero.classList.remove('sincro'); }
    };
  }
  function ligarCabecalhoFrase(el) {
    var hero = el.querySelector('.hero-topo');
    if (!hero) return;
    var palavra = hero.querySelector('.tambor'), lista = hero.querySelector('.lista'), cuido = hero.querySelector('.cuido');
    var rolo = hero.querySelector('.tambor-rolo'), lis = [].slice.call(rolo.querySelectorAll('li'));
    var N = lis.length, ang = 360 / N, rot = 0, pos = 0;
    lis.forEach(function (li, i) { if (li.classList.contains('atual')) pos = i; });
    var original = pos;
    rolo.style.setProperty('--ang', ang + 'deg');
    rolo.style.setProperty('--rz', (0.55 / Math.tan((ang / 2) * Math.PI / 180)).toFixed(3) + 'em');
    function girarPara(i) {
      var d = ((i * ang - rot) % 360 + 540) % 360 - 180;
      rot += d; pos = i;
      rolo.style.setProperty('--rot', rot + 'deg');
      encaixar(emDe(i));
      lis.forEach(function (li, k) { li.classList.toggle('atual', k === i); });
    }
    // Largura da palavra i em "em" da própria palavra (não muda com o tamanho da letra).
    function emDe(i) { return lis[i].offsetWidth / (parseFloat(getComputedStyle(palavra).fontSize) || 16); }
    // A palavra cabe na linha de "e cuido": se não couber (no meio do giro, com a frase grande), só ela diminui.
    // Folga de .14em: a janela tem .04em de margem de cada lado e a última letra pode passar um pouco da caixa.
    // Frase toda num tamanho só (02/12/2026): a frase inteira cresce ou diminui com a palavra, nunca só a palavra.
    function encaixar(em) {
      fraseTam(cuido, em);
      palavra.style.fontSize = '1em';
      palavra.style.width = (em + 0.14).toFixed(3) + 'em';
    }
    // Frase no maior tamanho para a palavra da página (02/12/2026).
    function tamanho() { encaixar(emDe(original)); }
    function idxDaFrase(f) { for (var k = 0; k < N; k++) if (lis[k].dataset.frase === f) return k; return original; }
    // Começa parado na palavra da página; a transição só liga depois (sem giro ao carregar).
    rot = pos * ang; rolo.style.setProperty('--rot', rot + 'deg');
    girarPara(pos);
    tamanho();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fraseMedir(cuido); tamanho(); });
    var largTam = innerWidth;
    window.addEventListener('resize', function () { if (innerWidth !== largTam) { largTam = innerWidth; tamanho(); } });
    requestAnimationFrame(function () { requestAnimationFrame(function () { rolo.classList.add('suave'); }); });
    var veu = document.createElement('div'); veu.className = 'veu'; document.body.appendChild(veu);
    var aberto = false, espera = null, esperaVeu = null;
    // Celular: a palavra da frase gira junto com o tambor, no mesmo passo (01/12/2026).
    function alvo(i, ref) { return ref + ((i * ang - ref) % 360 + 540) % 360 - 180; }
    function girarEntre(i, j, t) {
      var rA = alvo(i, rot), rB = j == null ? rA : alvo(j, rA);
      rot = rA + (rB - rA) * t; pos = (j == null || t < 0.5) ? i : j;
      rolo.style.setProperty('--rot', rot + 'deg');
      var wa = emDe(i), wb = j == null ? wa : emDe(j);
      encaixar(wa + (wb - wa) * t);
      lis.forEach(function (li, k) { li.classList.toggle('atual', k === pos); });
    }
    function idxDe(n) { return n && n.dataset.frase ? idxDaFrase(n.dataset.frase) : null; }
    var cel = tamborCelular(hero, lista, { fechar: function () { fechar(); }, abrir: function () { abrir(); },
      // Parou numa categoria que não é a desta página: vai para a home já nela.
      // Já sabe aonde o tambor vai: a frase parte na hora.
      aoMirar: function (n) { var k = idxDe(n); if (k != null && k !== pos) girarPara(k); },
      aoEscolher: function (c) {
        // Página de teste (teste-frase/): escolher não sai da página; a palavra escolhida fica ao fechar.
        var k = idxDe(c);
        if (k != null) girarPara(k);
        if (document.body.hasAttribute('data-teste')) { if (k != null) original = k; return; }
        // A frase vai até a palavra escolhida e então a página troca.
        if (c.href && !c.hasAttribute('aria-current')) setTimeout(function () { irSuave(c.href); }, 250);
      },
      aoGirar: function (a, b, t) {
      var i = idxDe(a), j = idxDe(b);
      if (i == null) { if (j == null) return; i = j; j = null; t = 0; }
      girarEntre(i, j, t);
    } });
    function abrir() {
      clearTimeout(espera); if (aberto) return; aberto = true;
      cel.abrir(lista.querySelector('a[aria-current]'));
      clearTimeout(esperaVeu); document.body.classList.remove('veu-saindo');
      hero.classList.add('menu-aberto'); document.body.classList.add('com-veu'); palavra.setAttribute('aria-expanded', 'true');
    }
    function fechar() {
      clearTimeout(espera); if (!aberto) return; aberto = false;
      hero.classList.remove('menu-aberto'); document.body.classList.add('veu-saindo'); document.body.classList.remove('com-veu');
      cel.soltar();
      palavra.setAttribute('aria-expanded', 'false'); girarPara(original);
      setTimeout(cel.limpar, 260);
      esperaVeu = setTimeout(function () { document.body.classList.remove('veu-saindo'); }, 480);
    }
    // No modo tambor passar o mouse não abre nem fecha (02/12/2026).
    var mouse = function (e) { return e.pointerType === 'mouse' && !tamborCel.matches; };
    hero.addEventListener('pointerenter', function (e) { if (mouse(e)) abrir(); });
    hero.addEventListener('pointerleave', function (e) { if (mouse(e)) { clearTimeout(espera); espera = setTimeout(fechar, 220); } });
    palavra.addEventListener('click', function (e) { if (aberto && (e.pointerType !== 'mouse' || tamborCel.matches)) fechar(); else abrir(); });
    // No tambor do celular quem gira a frase é o próprio tambor (passar o mouse ou focar não pode puxar a palavra, 01/12/2026).
    lista.addEventListener('pointerover', function (e) { if (tamborCel.matches) return; var a = e.target.closest('a[data-frase]'); if (a && mouse(e)) girarPara(idxDaFrase(a.dataset.frase)); });
    lista.addEventListener('pointerout', function (e) { if (tamborCel.matches) return; var para = e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('a[data-frase]'); if (!para && pos !== original) girarPara(original); });
    palavra.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrir(); var a = lista.querySelector('a'); if (a) a.focus(); } });
    veu.addEventListener('click', fechar);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && aberto) { fechar(); palavra.focus(); } });
  }
  function renderRodape() {
    var el = document.querySelector('.rodape');
    if (!el) return;
    el.innerHTML = '<span>' + esc(S.nome) + ' · Brasília</span>';
  }

  // <picture> com AVIF e WebP (tamanhos de data/imagens.js), carregamento sob demanda e width/height.
  // Sem entrada em IMAGENS, cai para a imagem simples.
  function pic(img, sizes, original) {
    var d = window.IMAGENS && window.IMAGENS[img];
    var fallback = caminho(original ? img : thumb(img));
    if (!d) return '<img src="' + fallback + '" alt="" loading="lazy">';
    function srcset(ext) { return d[2].map(function (L) { return caminho(img.replace(/\.(jpg|png)$/, '.' + L + '.' + ext)) + ' ' + L + 'w'; }).join(', '); }
    return '<picture><source type="image/avif" srcset="' + srcset('avif') + '" sizes="' + sizes + '"><source type="image/webp" srcset="' + srcset('webp') + '" sizes="' + sizes + '">' +
      '<img src="' + fallback + '" alt="" loading="lazy" decoding="async" width="' + d[0] + '" height="' + d[1] + '"></picture>';
  }
  // Prévia ao passar o mouse (só computador).
  // Peça com imagens: janela ao lado folheando as páginas sozinha (1,2 s cada), com contador e a ficha.
  // Peça com vídeo: a própria miniatura cresce (~1,6x, mínimo 380 px de largura) e o vídeo toca mudo ali.
  // Matérias: mosaico com as fotos + trecho do texto (janela-txt), sem "N páginas".
  var janelaEl = null, janelaTimer = 0, janelaGiro = 0, vivoEl = null, semMouse = window.matchMedia('(hover: none), (max-width: 599px)');
  var reduzMov = window.matchMedia('(prefers-reduced-motion: reduce)');
  function janelaMostrar(alvo, d) {
    if (semMouse.matches) return;
    clearTimeout(janelaTimer);
    janelaTimer = setTimeout(function () {
      // Peça com mais de um item (fotos + capas dos vídeos) mostra o mosaico; com um vídeo só, ele toca no lugar.
      var temPosters = !!(d.posters && d.posters.length);
      var itensTodos = (d.imgs && d.imgs.length ? d.imgs : (d.img && !temPosters ? [d.img] : [])).concat(d.posters || []);
      if (d.video && itensTodos.length < 2) { vivoMostrar(alvo, d.video); return; }
      if (!janelaEl) { janelaEl = document.createElement('div'); janelaEl.className = 'janela'; janelaEl.setAttribute('aria-hidden', 'true'); document.body.appendChild(janelaEl); }
      var todas = itensTodos;
      var imgs = todas.slice(0, 6), resto = todas.length - imgs.length;
      var paginas = imgs.map(function (src, i) {
        var mais = (i === imgs.length - 1 && resto > 0) ? '<span class="janela-mais">+' + resto + '</span>' : '';
        return '<div class="janela-pg" style="--i:' + i + '">' + pic(src, i === 0 ? '340px' : '170px') + mais + '</div>';
      }).join('');
      janelaEl.dataset.n = String(imgs.length);
      // Feed (Social Media): todas as imagens do mesmo tamanho, em grade, como no Instagram (pares que se completam ficam lado a lado).
      janelaEl.dataset.feed = d.feed ? '1' : '';
      janelaEl.style.setProperty('--cols', String(Math.min(imgs.length, 3)));
      var ehMateria = !!(d.materia && window.MATERIAS && window.MATERIAS[d.materia]);
      var txtMateria = '';
      if (ehMateria) {
        var m = window.MATERIAS[d.materia];
        var html = m.html || '';
        var texto = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
        if (texto.length > 220) {
          var corte = texto.lastIndexOf(' ', 220);
          if (corte > 0) texto = texto.slice(0, corte);
          texto += '…';
        }
        txtMateria = '<p class="janela-txt">' + esc(texto) + '</p>';
      }
      janelaEl.innerHTML = '<div class="janela-m">' + paginas + '</div><div class="janela-f"><span class="janela-t">' + esc(d.titulo || '') + '</span>' +
        (d.meta ? '<span class="janela-meta">' + esc(d.meta) + '</span>' : '') + (d.papel ? '<span class="janela-p">' + esc(d.papel) + '</span>' : '') +
        txtMateria +
        (!ehMateria && todas.length > 1 ? '<span class="janela-n">' + todas.length + ((d.posters && d.posters.length) ? ((d.imgs && d.imgs.length) ? ' peças' : ' vídeos') : ' páginas') + '</span>' : '') + '</div>';
      janelaEl.querySelectorAll('img').forEach(function (im) { im.loading = 'eager'; });
      janelaEl.style.setProperty('--cor', getComputedStyle(alvo).getPropertyValue('--cor') || 'var(--fg2)');
      var r = alvo.getBoundingClientRect(), W = janelaEl.offsetWidth || 380, M = 16;
      janelaEl.style.maxHeight = (innerHeight - 2 * M) + 'px';
      janelaEl.classList.add('on');
      var h = janelaEl.offsetHeight, x, y;
      if (r.right + M + W <= innerWidth - M) { x = r.right + M; y = r.top; }
      else if (r.left - M - W >= M) { x = r.left - M - W; y = r.top; }
      else {
        x = Math.max(M, Math.min(innerWidth - W - M, r.left));
        y = (r.bottom + M + h <= innerHeight - M) ? r.bottom + M : r.top - M - h;
      }
      y = Math.max(M, Math.min(innerHeight - h - M, y));
      janelaEl.style.left = x + 'px';
      janelaEl.style.top = y + 'px';
      clearInterval(janelaGiro);
    }, 250);
  }
  function vivoMostrar(alvo, src) {
    var fig = alvo.querySelector('figure') || alvo, r = fig.getBoundingClientRect(), M = 16;
    if (!vivoEl) {
      vivoEl = document.createElement('div'); vivoEl.className = 'vivo'; vivoEl.setAttribute('aria-hidden', 'true');
      document.body.appendChild(vivoEl);
      vivoEl.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') janelaEsconder(); });
      vivoEl.addEventListener('click', function () { if (vivoEl._alvo) vivoEl._alvo.click(); janelaEsconder(); });
    }
    vivoEl._alvo = alvo;
    var w = Math.min(innerWidth - 2 * M, Math.max(380, r.width * 1.6)), h = w * (r.height / r.width);
    if (h > innerHeight - 2 * M) { h = innerHeight - 2 * M; w = h * (r.width / r.height); }
    var x = Math.max(M, Math.min(innerWidth - w - M, r.left + r.width / 2 - w / 2));
    var y = Math.max(M, Math.min(innerHeight - h - M, r.top + r.height / 2 - h / 2));
    vivoEl.style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px;--cor:' + (getComputedStyle(alvo).getPropertyValue('--cor') || 'var(--fg2)') +
      ';--de-x:' + (r.left - x) + 'px;--de-y:' + (r.top - y) + 'px;--de-s:' + (r.width / w);
    vivoEl.innerHTML = '<video src="' + caminho(src) + '" muted loop playsinline autoplay preload="auto"></video>';
    var v = vivoEl.querySelector('video'); v.muted = true;
    var pr = v.play(); if (pr && pr.catch) pr.catch(function () {});
    vivoEl.classList.remove('on'); void vivoEl.offsetWidth; vivoEl.classList.add('on');
  }
  function janelaEsconder() {
    clearTimeout(janelaTimer); clearInterval(janelaGiro);
    if (janelaEl) janelaEl.classList.remove('on');
    if (vivoEl) { vivoEl.classList.remove('on'); var v = vivoEl.querySelector('video'); if (v) { v.pause(); v.removeAttribute('src'); v.load(); } vivoEl.innerHTML = ''; }
  }
  window.addEventListener('scroll', janelaEsconder, { passive: true });
  // Ícone da capa (26/11/2026, pedido do Arthur), na home e em todas as páginas.
  // Diz o tipo de mídia (vídeo, vídeo vertical, galeria de vídeos, matéria, galeria); a cor vem da categoria da curadoria.
  // Categoria da peça (a primeira da curadoria em que ela aparece): dá a cor da etiqueta.
  function categoriaDe(id) {
    var achou = '';
    ((window.CATEGORIAS && window.CATEGORIAS.categorias) || []).forEach(function (c) { if (!achou && c.subs.some(function (s) { return s.pecas.indexOf(id) >= 0; })) achou = c.id; });
    return achou;
  }
  function subsDe(id) {
    var out = [];
    ((window.CATEGORIAS && window.CATEGORIAS.categorias) || []).forEach(function (c) { c.subs.forEach(function (s) { if (s.pecas.indexOf(id) >= 0) out.push(s.nome); }); });
    return out;
  }
  function etiquetaDe(p, img) {
    var subs = subsDe(p.id), nVid = (p.videos || []).length + (p.video ? 1 : 0);
    var corp = subs.indexOf('Institucional e comercial') >= 0;
    var d = img && window.IMAGENS && window.IMAGENS[img], emPe = d && d[0] / d[1] < 0.8;
    if (nVid > 1) return 'galeria de vídeos';
    if (nVid === 1) {
      var v = corp ? 'vídeo corporativo' : emPe ? 'vídeo vertical' : 'vídeo';
      return p.materia ? v + ' e matéria' : v;
    }
    if (p.materia) return 'matéria';
    // Imagens: várias = "galeria"; uma só = sem etiqueta (a capa já mostra o que é).
    return (p.imgs || []).length > 1 ? 'galeria' : '';
  }
  // Ícone no canto da capa (pedido do Arthur, 26/11/2026): branco, minimalista, sem caixinha nem cor.
  // Um vídeo = play; vários vídeos = dois quadros sobrepostos com play; várias imagens = dois quadros com montanha e sol.
  // Foto única e matéria ficam sem ícone. O nome do tipo fica no aria-label.
  var ESCURO = '#0d1b2a';
  // Galeria: três quadros próximos, os de trás deslocados para cima e para a esquerda; o da frente leva o sinal.
  var PILHA = '<rect x="1" y="1" width="13" height="10" opacity=".4"/><rect x="3.5" y="3.5" width="13" height="10" opacity=".7"/><rect x="6" y="6" width="13" height="10"/>';
  var ICONES = {
    galeriaVideo: PILHA + '<path d="M11 8.4v5.2l4.4-2.6z" fill="' + ESCURO + '"/>',
    galeria: PILHA + '<path d="M7.4 14.7l3-3.6 1.9 2 1.2-1.2 2.4 2.8z" fill="' + ESCURO + '"/><circle cx="15.6" cy="9" r="1.1" fill="' + ESCURO + '"/>'
  };
  function iconeChave(etq) {
    if (etq === 'galeria de vídeos') return 'galeriaVideo';
    if (etq === 'galeria') return 'galeria';
    if (etq.indexOf('vídeo') === 0) return 'play';
    return '';
  }
  function iconeDe(etq) {
    return '<svg viewBox="0 0 20 17" width="22" height="19" fill="currentColor" aria-hidden="true">' + ICONES[iconeChave(etq)] + '</svg>';
  }
  // Um vídeo só: play grande no centro da capa, num círculo meio transparente (como botão de dar play).
  function playCentro(etq) {
    return '<span class="pp-play" role="img" aria-label="' + esc(etq) + '"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="rgba(0,0,0,.28)" stroke="#fff" stroke-width="2.5"/><path d="M26 20v24l19-12z" fill="#fff"/></svg></span>';
  }
  // Celular (01/12/2026, pedido do Arthur): sem buraco embaixo da peça mais baixa de uma dupla.
  // Duas peças de meia largura (quadrada e em pé) dividem a linha na proporção das capas: ficam da mesma altura, sem corte.
  // Uma meia largura que sobraria sozinha sobe para fazer dupla com a próxima (order). No computador não faz nada.
  var celular = window.matchMedia('(max-width: 599px)');
  function parearCelular(grid, sel) {
    var nos = [].slice.call(grid.querySelectorAll(sel));
    nos.forEach(function (n) { n.style.removeProperty('--w'); n.style.order = ''; });
    if (!celular.matches) return;
    var espera = null;
    nos.forEach(function (n, i) {
      n.style.order = String(i * 2);
      if (n.dataset.f !== 'q' && n.dataset.f !== 'v') return;
      if (!espera) { espera = n; return; }
      var ra = parseFloat(espera.style.getPropertyValue('--r')) || 1, rb = parseFloat(n.style.getPropertyValue('--r')) || 1;
      if (espera.dataset.logo) ra = 1;
      if (n.dataset.logo) rb = 1;
      espera.style.setProperty('--w', 'calc((100% - 12px) * ' + (ra / (ra + rb)).toFixed(4) + ')');
      n.style.setProperty('--w', 'calc((100% - 12px) * ' + (rb / (ra + rb)).toFixed(4) + ')');
      n.style.order = String(parseInt(espera.style.order, 10) + 1);
      espera = null;
    });
  }
  // HTML do ícone para a capa da peça: play grande no centro (um vídeo), pilha de quadros no canto (galerias) ou nada.
  function iconeCapa(p, img) {
    var etq = etiquetaDe(p, img), k = etq && iconeChave(etq);
    if (!k) return '';
    if (k === 'play') return playCentro(etq);
    return '<span class="pp-tag" role="img" aria-label="' + esc(etq) + '" title="' + esc(etq) + '">' + iconeDe(etq) + '</span>';
  }
  window.AR = { tamborCel: tamborCel, tamborCelular: tamborCelular, fraseTam: fraseTam, fraseCabe: fraseCabe, fraseMedir: fraseMedir, trocarSuave: trocarSuave, irSuave: irSuave, parearCelular: parearCelular, iconeCapa: iconeCapa, janelaMostrar: janelaMostrar, janelaEsconder: janelaEsconder, pic: pic, ROOT: ROOT, HOME: HOME, S: S, esc: esc, caminho: caminho, thumb: thumb, fmtData: fmtData, codificar: codificar, decodificar: decodificar, ordemAtual: ordemAtual, alternarTema: alternarTema, renderTopo: renderTopo, renderRodape: renderRodape };

  document.addEventListener('DOMContentLoaded', function () {
    renderTopo(document.body.getAttribute('data-sala'));
    renderRodape();
    atualizarBotoesTema();
  });
})();
