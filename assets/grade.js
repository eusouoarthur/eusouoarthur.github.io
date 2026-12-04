// Grade "com ritmo" (03/12/2026): linhas cheias, cada peça na proporção da capa.
// Usada pela parede da home (assets/home.js) e pelo editor da grade (painel/grade/).
// O editor salva, por vista, as linhas em _paperclip/curadoria/grade.json, que vira CATEGORIAS.grade:
//   grade[cat][vista] = [{ pecas: [id...], altura: 0.4–1, larg: { id: fator } }]
//   cat: id da categoria, ou "__home" (página inicial, sem categoria); vista: "" = todas, ou id da subcategoria.
(function () {
  var MAX_A = 1, MAX_H = 640;
  var HOME = '__home';
  function porIdDe() { var o = {}; (window.PECAS || []).forEach(function (p) { o[p.id] = p; }); return o; }
  function capaDe(p) { return (p && ((p.imgs && p.imgs[0]) || p.poster || (p.videos && p.videos[0] && p.videos[0].poster))) || ''; }
  function prop(p) { var d = window.IMAGENS && window.IMAGENS[capaDe(p)]; return d ? d[0] / d[1] : 16 / 9; }
  function medidas(W) { var cel = W < 600; return { W: W, cel: cel, vao: cel ? 8 : 14, base: cel ? 170 : 300, grande: cel ? 1.5 : 1.75 }; }
  // Proporção da peça nesta linha (com a alça de largura do editor).
  function pe(l, id, porId) { return prop(porId[id]) * ((l.larg || {})[id] || 1); }
  // Tamanhos de uma linha: altura que enche a largura (com teto), vezes a régua.
  function tamanhos(l, M, porId) {
    porId = porId || porIdDe();
    var soma = l.pecas.reduce(function (s, id) { return s + pe(l, id, porId); }, 0);
    var h0 = Math.min(MAX_H, (M.W - M.vao * (l.pecas.length - 1)) / soma);
    var h = h0 * Math.min(MAX_A, l.altura || 1);
    return { h0: h0, h: h, w: l.pecas.map(function (id) { return pe(l, id, porId) * h; }) };
  }
  // Divide uma lista em linhas: a cada três linhas uma vem maior, com menos peças.
  function automatico(ids, M, porId) {
    porId = porId || porIdDe();
    var out = [], i = 0, n = 0;
    while (i < ids.length) {
      var alvo = M.base * (n % 3 === 1 ? M.grande : 1);
      if (n % 3 === 1) { var resto = 0; for (var k = i; k < ids.length; k++) resto += prop(porId[ids[k]]); if (resto * alvo < M.W * 1.3) alvo = M.base; }
      var l = [], soma = 0;
      while (i < ids.length) { l.push(ids[i]); soma += prop(porId[ids[i]]); i++; if (soma * alvo + M.vao * (l.length - 1) >= M.W) break; }
      out.push({ pecas: l, altura: 1, larg: {} }); n++;
    }
    return out;
  }
  // Peças de uma vista, na ordem padrão (só as que têm capa).
  // Página inicial: a lista da aba "Página inicial" do painel. Categoria: mistura as subcategorias, uma de cada por vez.
  function pecasPadrao(cat, vista) {
    var porId = porIdDe(), C = window.CATEGORIAS || {}, fora = C.fora || [], vistos = {}, out = [];
    function ok(id) { return porId[id] && capaDe(porId[id]) && fora.indexOf(id) < 0 && !vistos[id]; }
    if (cat === HOME) {
      var S = window.SITE || {};
      (C.home || (S.parede && S.parede.ids) || []).forEach(function (id) { if (ok(id)) { vistos[id] = true; out.push(id); } });
      return out;
    }
    var t = ((window.AR && window.AR.S && window.AR.S.temas) || []).filter(function (x) { return x.id === cat; })[0];
    if (!t) return out;
    var filas = (t.subs || []).filter(function (s) { return !vista || s.id === vista; }).map(function (s) { return s.pecas.slice(); });
    var achou = true;
    while (achou) {
      achou = false;
      filas.forEach(function (f) {
        while (f.length) { var id = f.shift(); if (ok(id)) { vistos[id] = true; out.push(id); achou = true; break; } }
      });
    }
    return out;
  }
  function salvoDe(cat, vista) { var G = (window.CATEGORIAS || {}).grade || {}; return (G[cat] || {})[vista || ''] || null; }
  // Linhas de uma vista: as salvas (sem peça que saiu), e peça nova numa linha no fim. Sem nada salvo: automático.
  // No celular mantém a ordem, mas divide as linhas de novo para caber.
  function linhas(cat, vista, M, ids) {
    var porId = porIdDe(), padrao = ids || pecasPadrao(cat, vista), salvo = salvoDe(cat, vista), out;
    if (!salvo) out = automatico(padrao, M, porId);
    else {
      var tem = {}, usados = {};
      padrao.forEach(function (id) { tem[id] = true; });
      out = salvo.map(function (l) {
        var pecas = l.pecas.filter(function (id) { if (tem[id] && !usados[id]) { usados[id] = true; return true; } }), larg = {};
        pecas.forEach(function (id) { if (l.larg && l.larg[id]) larg[id] = l.larg[id]; });
        return { pecas: pecas, altura: Math.min(MAX_A, l.altura || 1), larg: larg };
      }).filter(function (l) { return l.pecas.length; });
      var novas = padrao.filter(function (id) { return !usados[id]; });
      if (novas.length) out = out.concat(automatico(novas, M, porId));
    }
    return out;
  }
  window.GRADE = { HOME: HOME, MAX_A: MAX_A, MAX_H: MAX_H, capaDe: capaDe, prop: prop, medidas: medidas, tamanhos: tamanhos, automatico: automatico, pecasPadrao: pecasPadrao, salvoDe: salvoDe, linhas: linhas };
})();
