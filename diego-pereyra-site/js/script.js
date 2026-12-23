(function(){
  'use strict';

  var WA = 'https://wa.me/5555984198454';

  /* =========================================================
     1. PRELOADER
     ========================================================= */
  function hideLoader(){ var l = document.getElementById('loader'); if(l) l.classList.add('done'); }
  window.addEventListener('load', function(){ hideLoader(); });
  setTimeout(hideLoader, 1100);

  /* =========================================================
     2. TÍTULO DO HERO — revelado palavra a palavra
     ========================================================= */
  function splitWords(el){
    var walk = function(node){
      var out = [];
      node.childNodes.forEach(function(n){
        if(n.nodeType === 3){
          n.textContent.split(/(\s+)/).forEach(function(part){
            if(!part) return;
            if(/^\s+$/.test(part)){ out.push(document.createTextNode(part)); return; }
            var w = document.createElement('span');
            w.className = 'w';
            var i = document.createElement('i');
            i.textContent = part;
            w.appendChild(i);
            out.push(w);
          });
        } else if(n.nodeType === 1){
          if(n.tagName === 'BR'){ out.push(n.cloneNode()); return; }
          var clone = n.cloneNode(false);
          walk(n).forEach(function(c){ clone.appendChild(c); });
          out.push(clone);
        }
      });
      return out;
    };
    var tmp = document.createElement('div');
    tmp.innerHTML = el.innerHTML;
    var pieces = walk(tmp);
    el.innerHTML = '';
    pieces.forEach(function(p){ el.appendChild(p); });
    // escalona a entrada de cada palavra
    el.querySelectorAll('.w > i').forEach(function(i, k){
      i.style.transitionDelay = (0.05 + k * 0.055) + 's';
    });
  }

  var heroTitle = document.getElementById('heroTitle');
  if(heroTitle){
    splitWords(heroTitle);
    setTimeout(function(){ heroTitle.classList.add('in'); }, 900);
  }

  // mesma animação nas linhas do manifesto
  document.querySelectorAll('[data-words]').forEach(splitWords);

  /* =========================================================
     3. SCROLL — barra de progresso e header
     ========================================================= */
  var header = document.getElementById('header');
  var bar = document.getElementById('progress');
  var ticking = false;
  function onScroll(){
    var y = window.pageYOffset;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    if(bar) bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0) + ')';
    if(header) header.classList.toggle('stuck', y > 40);
    ticking = false;
  }
  window.addEventListener('scroll', function(){
    if(!ticking){ ticking = true; window.requestAnimationFrame(onScroll); }
  }, {passive:true});
  onScroll();

  /* =========================================================
     4. REVELAÇÃO NO SCROLL
     ========================================================= */
  var revealables = document.querySelectorAll('.rv');
  if('IntersectionObserver' in window){
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(e){
        if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, {threshold:0.12, rootMargin:'0px 0px -7% 0px'});
    revealables.forEach(function(el){ io.observe(el); });
  } else {
    revealables.forEach(function(el){ el.classList.add('in'); });
  }
  // rede de segurança: se por algum motivo o observer não disparar,
  // nada fica invisível na página
  setTimeout(function(){
    revealables.forEach(function(el){
      var r = el.getBoundingClientRect();
      if(r.top < window.innerHeight * 1.2) el.classList.add('in');
    });
  }, 4000);

  /* =========================================================
     5. VÍDEOS
        - começam mudos (única forma de o navegador deixar tocar sozinho)
        - o primeiro toque na página libera o som
        - só o vídeo visível toca; os outros pausam (economiza bateria)
        ========================================================= */
  var videos = Array.prototype.slice.call(
    document.querySelectorAll('video[data-src]'));
  var soundOn = false;
  var dicaVista = false;
  var activeVideo = null;
  var midiaPronta = false;
  var soundBtn = document.getElementById('sound');
  var hint = document.getElementById('hint');
  var ICON_OFF = '<path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 8.5a5 5 0 010 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" opacity=".45"/>';
  var ICON_ON  = '<path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 8.5a5 5 0 010 7M19.2 5.8a9 9 0 010 12.4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>';

  function shellOf(v){ return v.closest('.vcard') || v.closest('.fwrap'); }

  function loadVideo(v){
    if(v.dataset.loaded || !midiaPronta) return;
    v.dataset.loaded = '1';
    v.addEventListener('loadeddata', function(){
      var s = shellOf(v);
      if(s) s.classList.add('playing');
      if(activeVideo === v || activeVideo === null) tryPlay(v);
    });
    v.src = v.getAttribute('data-src');
    v.load();
  }

  var pausadoPelaPessoa = false;
  var ultimoGesto = 0;

  // o botão de tocar aparece só se o vídeo da vez estiver mesmo parado
  function marcarPausa(){
    videos.forEach(function(v){
      v.closest('.tela').classList.toggle('pausado', v === activeVideo && v.paused && v.readyState >= 1);
    });
  }
  videos.forEach(function(v){
    v.addEventListener('playing', marcarPausa);
    v.addEventListener('pause', function(){ setTimeout(marcarPausa, pausadoPelaPessoa ? 0 : 900); });
  });

  function tryPlay(v){
    if(!v || pausadoPelaPessoa) return;
    var p = v.play();
    if(p && p.catch) p.catch(function(){
      // recusado: tenta de novo sem som, que quase todo navegador aceita
      setTimeout(function(){
        if(!v.paused || v !== activeVideo || pausadoPelaPessoa) return;
        v.muted = true;
        var q = v.play(); if(q && q.catch) q.catch(marcarPausa);
      }, 300);
    });
  }

  // sobe o volume suavemente em vez de estourar
  function fadeIn(v){
    v.muted = false;
    v.volume = 0;
    var step = 0;
    var t = setInterval(function(){
      step++;
      v.volume = Math.min(1, step / 14);
      if(step >= 14) clearInterval(t);
    }, 45);
    // o iPhone pausa quando o som liga sem um toque: segue mudo, sem travar
    setTimeout(function(){
      if(v.paused && v === activeVideo && !pausadoPelaPessoa){ v.muted = true; tryPlay(v); }
    }, 250);
  }

  function setActive(v){
    if(activeVideo === v) return;
    videos.forEach(function(o){
      if(o !== v){ o.muted = true; if(!o.paused && o !== v) o.pause(); }
    });
    activeVideo = v;
    pausadoPelaPessoa = false;
    setTimeout(marcarPausa, 1500);
    if(v){
      if(hint && !soundOn && !dicaVista){ dicaVista = true; hint.classList.add('show'); setTimeout(hideHint, 9000); }
      tryPlay(v);
      if(soundOn) fadeIn(v); else v.muted = true;
    }
  }

  // quanto do vídeo está realmente visível na tela (nos dois eixos)
  function visibilidade(v){
    var r = v.getBoundingClientRect();
    var vw = window.innerWidth || 1, vh = window.innerHeight || 1;
    var h = Math.max(0, Math.min(r.right, vw) - Math.max(r.left, 0));
    var y = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
    var area = Math.max(r.width * r.height, 1);
    return (h * y) / area;
  }

  // escolhe o vídeo mais visível e deixa só ele tocando
  function pickActive(){
    var best = null, bestVis = 0;
    videos.forEach(function(v){
      var vis = visibilidade(v);
      if(vis > 0.25) loadVideo(v);
      if(vis > bestVis){ bestVis = vis; best = v; }
    });
    if(best && bestVis > 0.35) setActive(best);
    else if(bestVis <= 0.12 && activeVideo){ activeVideo.pause(); activeVideo.muted = true; activeVideo = null; }
  }

  var pickPend = false;
  function schedulePick(){
    if(pickPend) return;
    pickPend = true;
    window.requestAnimationFrame(function(){ pickPend = false; pickActive(); });
  }

  if('IntersectionObserver' in window){
    var vio = new IntersectionObserver(schedulePick, {threshold:[0, .12, .35, .6, .9]});
    videos.forEach(function(v){ vio.observe(v); });
  } else {
    videos.forEach(function(v){ loadVideo(v); tryPlay(v); });
  }
  // o carrossel dos verticais desliza na horizontal: reavalia ao arrastar
  var vgrid = document.getElementById('vgrid');
  if(vgrid) vgrid.addEventListener('scroll', schedulePick, {passive:true});
  window.addEventListener('scroll', schedulePick, {passive:true});
  window.addEventListener('resize', schedulePick);

  // pré-carrega o vídeo do hero já na abertura
  function iniciarVideos(){
    midiaPronta = true;
    if(videos.length) loadVideo(videos[0]);
    pickActive();
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciarVideos);
  else iniciarVideos();

  /* ---- liberar o som ---- */
  function hideHint(){ if(hint) hint.classList.remove('show'); }

  function enableSound(){
    if(soundOn) return;
    soundOn = true;
    if(activeVideo) fadeIn(activeVideo);
    if(soundBtn){
      soundBtn.classList.add('on');
      soundBtn.setAttribute('aria-label', 'Desligar som dos vídeos');
      document.getElementById('soundIcon').innerHTML = ICON_ON;
    }
    hideHint();
  }
  function disableSound(){
    soundOn = false;
    videos.forEach(function(v){ v.muted = true; });
    if(soundBtn){
      soundBtn.classList.remove('on');
      soundBtn.setAttribute('aria-label', 'Ativar som dos vídeos');
      document.getElementById('soundIcon').innerHTML = ICON_OFF;
    }
  }

  // toque no vídeo: parado, toca com som; mudo, liga o som; tocando com som, pausa
  videos.forEach(function(v){
    v.closest('.tela').addEventListener('click', function(ev){
      ev.stopPropagation();
      cleanup();
      if(Date.now() - ultimoGesto < 350) return;   // toque duplo sem querer
      ultimoGesto = Date.now();
      loadVideo(v);
      if(v !== activeVideo) setActive(v);
      if(v.paused || v.muted){
        pausadoPelaPessoa = false;
        if(!soundOn) enableSound(); else fadeIn(v);
        tryPlay(v);
      } else {
        pausadoPelaPessoa = true;
        v.pause();
      }
    });
  });

  // primeiro gesto em qualquer lugar da página liga o som
  function firstGesture(ev){
    // qualquer toque também é a chance de destravar um play que foi recusado
    videos.forEach(function(v){ if(v.dataset.loaded && v.paused && v === activeVideo) tryPlay(v); });
    if(ev.target.closest && ev.target.closest('a,button,input,select,form,dialog')) return;
    enableSound();
    cleanup();
  }
  function cleanup(){
    document.removeEventListener('click', firstGesture);
    document.removeEventListener('keydown', firstGesture);
  }
  // só o toque completo conta: o iPhone não libera som no início do toque nem ao rolar
  document.addEventListener('click', firstGesture);
  document.addEventListener('keydown', firstGesture);

  if(soundBtn){
    soundBtn.addEventListener('click', function(ev){
      ev.stopPropagation();
      if(soundOn){ disableSound(); } else { enableSound(); cleanup(); }
    });
  }

  // pausa tudo quando a aba sai de foco
  document.addEventListener('visibilitychange', function(){
    if(document.hidden){ videos.forEach(function(v){ v.pause(); }); }
    else if(activeVideo){ tryPlay(activeVideo); }
  });

  /* =========================================================
     6. FORMULÁRIO -> WHATSAPP
     ========================================================= */
  var form = document.getElementById('lead');

  function soNumeros(s){ return (s || '').replace(/\D/g, ''); }

  // máscara de telefone enquanto digita
  var fone = document.getElementById('fone');
  if(fone){
    fone.addEventListener('input', function(){
      var d = soNumeros(fone.value);
      if(d.length > 11 && d.indexOf('55') === 0) d = d.slice(2);   // o celular preenche com +55
      d = d.slice(0, 11);
      var corte = d.length > 10 ? 7 : 6;                           // celular 5+4, fixo 4+4
      var out = d;
      if(d.length > 2) out = '(' + d.slice(0,2) + ') ' + d.slice(2, corte);
      if(d.length > corte) out += '-' + d.slice(corte);
      fone.value = out;
    });
  }

  function marcar(id, ruim){
    var f = document.getElementById(id);
    if(f) f.classList.toggle('bad', !!ruim);
    return !ruim;
  }

  function dataBR(iso){
    if(!iso) return '';
    var p = iso.split('-');
    return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : iso;
  }

  if(form){
    function vazia(){ document.getElementById('f-data').classList.toggle('vazio', !document.getElementById('data').value); }
    // impede datas no passado
    var dataEl = document.getElementById('data');
    if(dataEl){
      var hoje = new Date();
      dataEl.min = hoje.getFullYear() + '-' +
        String(hoje.getMonth()+1).padStart(2,'0') + '-' +
        String(hoje.getDate()).padStart(2,'0');
      dataEl.addEventListener('input', vazia);
      dataEl.addEventListener('change', vazia);
      vazia();
    }

    form.addEventListener('submit', function(ev){
      ev.preventDefault();

      var nome = document.getElementById('nome').value.trim();
      var tel = soNumeros(document.getElementById('fone').value);
      var evento = document.getElementById('evento').value;
      var data = document.getElementById('data').value;

      var ok = true;
      ok = marcar('f-nome', nome.length < 2) && ok;
      ok = marcar('f-fone', tel.length < 10) && ok;
      ok = marcar('f-evento', !evento) && ok;
      ok = marcar('f-data', !data) && ok;

      if(!ok){
        var primeiro = form.querySelector('.field.bad input, .field.bad select');
        if(primeiro){
          primeiro.focus();
          var top = primeiro.getBoundingClientRect().top + window.pageYOffset - 120;
          try { window.scrollTo({top:top, behavior:'smooth'}); }
          catch(e){ window.scrollTo(0, top); }
        }
        return;
      }

      var msg =
        'Olá Diego! Meu nome é ' + nome + '.\n' +
        'Quero consultar a data disponível para o meu evento.\n\n' +
        '• Evento: ' + evento + '\n' +
        '• Data: ' + dataBR(data) + '\n' +
        '• Meu WhatsApp: ' + document.getElementById('fone').value;

      // navegação direta: funciona no celular sem bloqueio de pop-up
      window.location.href = WA + '?text=' + encodeURIComponent(msg);
    });

    // some o aviso de erro assim que a pessoa corrige
    form.querySelectorAll('input,select').forEach(function(el){
      el.addEventListener('input', function(){
        var f = el.closest('.field');
        if(f) f.classList.remove('bad');
      });
      el.addEventListener('change', function(){
        var f = el.closest('.field');
        if(f) f.classList.remove('bad');
      });
    });
  }

  /* =========================================================
     7. ÂNCORAS SUAVES
     ========================================================= */
  document.querySelectorAll('a[href^="#"]').forEach(function(a){
    if(a.hasAttribute('data-priv')) return;   // abre a política, não rola a página
    a.addEventListener('click', function(ev){
      var id = a.getAttribute('href');
      if(id.length < 2) return;
      var t = document.querySelector(id);
      if(!t) return;
      ev.preventDefault();
      var top = t.getBoundingClientRect().top + window.pageYOffset - 56;
      try { window.scrollTo({top:top, behavior:'smooth'}); }
      catch(e){ window.scrollTo(0, top); }
    });
  });

  /* =========================================================
     8. BOTÃO FLUTUANTE — some onde já existe um botão de contato
     ========================================================= */
  var fab = document.getElementById('fab');
  if(fab && 'IntersectionObserver' in window){
    var naTela = [];
    var fio = new IntersectionObserver(function(es){
      es.forEach(function(e){
        var k = naTela.indexOf(e.target);
        if(e.isIntersecting && k < 0) naTela.push(e.target);
        if(!e.isIntersecting && k >= 0) naTela.splice(k, 1);
      });
      fab.classList.toggle('off', naTela.length > 0);
    });
    document.querySelectorAll('.hero-cta, .tela, #lead, .foot').forEach(function(el){ fio.observe(el); });
  } else if(fab){ fab.classList.remove('off'); }

  /* =========================================================
     8b. TRÊS COISAS — a luz passa de um cartão para o outro
         no celular segue o que está no meio da tela; no computador, reveza
     ========================================================= */
  var cartoes = Array.prototype.slice.call(document.querySelectorAll('.fcard'));
  function focar(c){ cartoes.forEach(function(o){ o.classList.toggle('foco', o === c); }); }
  if(cartoes.length){
    var emLinha = window.matchMedia('(min-width: 900px)');
    var vez = 0, sobre = false;
    var peloMeio = function(){
      if(emLinha.matches) return;
      var m = window.innerHeight * .52, melhor = null, dist = 1e9;
      cartoes.forEach(function(c){
        var r = c.getBoundingClientRect(), d = Math.abs((r.top + r.bottom) / 2 - m);
        if(r.bottom > 80 && r.top < window.innerHeight - 40 && d < dist){ dist = d; melhor = c; }
      });
      focar(melhor);
    };
    window.addEventListener('scroll', peloMeio, {passive:true});
    window.addEventListener('resize', peloMeio);
    cartoes.forEach(function(c, k){
      c.addEventListener('mouseenter', function(){ if(emLinha.matches){ sobre = true; vez = k; focar(c); } });
      c.addEventListener('mouseleave', function(){ sobre = false; });
    });
    setInterval(function(){
      if(!emLinha.matches || sobre || document.hidden) return;
      focar(cartoes[vez = (vez + 1) % cartoes.length]);
    }, 2800);
    if(emLinha.matches) focar(cartoes[0]); else peloMeio();
  }

  /* =========================================================
     9. POLÍTICA DE PRIVACIDADE
        Abrir e fechar não depende do endereço da página: em pré-visualizações
        o navegador bloqueia o histórico, e antes isso impedia a abertura.
     ========================================================= */
  var priv = document.getElementById('privacidade');
  if(priv){
    var noHistorico = false;
    var abrirPriv = function(){
      if(priv.open) return;
      try { priv.showModal(); } catch(e){ priv.setAttribute('open', ''); }
      document.documentElement.classList.add('priv-open');
      priv.scrollTop = 0;
      document.getElementById('privTitulo').focus({preventScroll:true});
    };
    var soFechar = function(){
      if(!priv.open) return;
      if(priv.close) priv.close(); else priv.removeAttribute('open');
      document.documentElement.classList.remove('priv-open');
    };
    var fecharPriv = function(){
      soFechar();
      try {
        if(noHistorico) history.back();
        else if(location.hash === '#privacidade') history.replaceState(null, '', location.pathname + location.search);
      } catch(e){}
      noHistorico = false;
    };
    document.querySelectorAll('[data-priv]').forEach(function(a){
      a.addEventListener('click', function(ev){
        ev.preventDefault();
        abrirPriv();
        // com isso o "voltar" do celular fecha a política em vez de sair do site
        try { history.pushState({priv:1}, '', '#privacidade'); noHistorico = true; } catch(e){ noHistorico = false; }
      });
    });
    document.getElementById('privFechar').addEventListener('click', fecharPriv);
    priv.addEventListener('cancel', function(ev){ ev.preventDefault(); fecharPriv(); });
    var pelaURL = function(){
      if(location.hash === '#privacidade') abrirPriv(); else { noHistorico = false; soFechar(); }
    };
    window.addEventListener('popstate', pelaURL);
    window.addEventListener('hashchange', pelaURL);
    if(location.hash === '#privacidade') abrirPriv();
  }

  /* =========================================================
     10. FUNDO VIVO — facho de projetor + degradê quente
         Canvas pequeno ampliado pelo CSS (macio e leve). O facho gira e
         o degradê muda de lugar conforme a página rola.
     ========================================================= */
  (function(){
    var c = document.getElementById('luz');
    var x = c && c.getContext && c.getContext('2d');
    if(!x) return;
    var parado = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var W, H, larg = 0, rol = window.pageYOffset, ultimo = 0;
    function medir(){
      var w = c.clientWidth, h = c.clientHeight;
      if(w === larg && W) return;      // a barra do navegador do celular não recalcula nada
      larg = w; var k = Math.min(.5, 420 / Math.max(w, h));
      W = c.width = Math.round(w * k); H = c.height = Math.round(h * k);
    }
    function cor(a){ return 'rgba(196,165,123,' + a + ')'; }
    // mancha oval de luz, com queda bem suave
    function mancha(mx, my, rx, ry, rgb, a){
      x.save(); x.translate(mx, my); x.scale(rx, ry);
      var g = x.createRadialGradient(0, 0, 0, 0, 0, 1);
      for(var i = 0; i <= 8; i++){ var q = i / 8; g.addColorStop(q, 'rgba(' + rgb + ',' + (a * Math.pow(1 - q * q, 2)).toFixed(4) + ')'); }
      x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore();
    }
    function desenhar(t){
      var s = t / 1000, m = Math.max(W, H), tela = rol / Math.max(window.innerHeight, 1);
      x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, H);
      // facho
      if(x.createConicGradient){
        var px = W * (.86 + .06 * Math.sin(tela * .5)), py = -H * .12;
        var ang = 1.75 + .42 * Math.sin(tela * .62) + .03 * Math.sin(s * .25);
        var g = x.createConicGradient(ang, px, py);
        [[0,0],[.03,.05],[.06,.26],[.085,.12],[.11,.22],[.15,.05],[.19,0],[1,0]].forEach(function(p){ g.addColorStop(p[0], cor(p[1])); });
        x.fillStyle = g; x.fillRect(0, 0, W, H);
        x.globalCompositeOperation = 'destination-in';
        var f = x.createRadialGradient(px, py, 0, px, py, m * 1.15);
        f.addColorStop(0, 'rgba(0,0,0,1)'); f.addColorStop(.45, 'rgba(0,0,0,.5)'); f.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = f; x.fillRect(0, 0, W, H);
      }
      // degradê: a luz do facho se espalha pelo lado oposto e muda de lugar com a rolagem
      x.globalCompositeOperation = 'lighter';
      var onda = Math.sin(tela * .62), resp = .92 + .08 * Math.sin(s * .4);
      mancha(W * (.12 + .34 * (onda + 1) / 2), H * (.86 + .1 * Math.sin(tela * .9 + 1)), W * .95, H * .46, '150,104,58', .34 * resp);
      mancha(W * (1.02 - .2 * (onda + 1) / 2), H * (.34 + .16 * Math.sin(tela * .7 + 2)), W * .7, H * .4, '112,84,62', .26);
      mancha(W * (.86 + .06 * Math.sin(tela * .5)), -H * .04, W * .8, H * .34, '196,165,123', .2 * resp);
      x.globalCompositeOperation = 'destination-over'; x.fillStyle = '#100E0C'; x.fillRect(0, 0, W, H);
    }
    function quadro(t){
      window.requestAnimationFrame(quadro);
      if(t - ultimo < 32 || document.hidden || document.documentElement.classList.contains('priv-open')) return;
      ultimo = t;
      rol += (window.pageYOffset - rol) * .14;
      desenhar(t);
    }
    medir();
    window.addEventListener('resize', function(){ medir(); if(parado) desenhar(0); });
    if(parado) desenhar(0); else window.requestAnimationFrame(quadro);
  })();

})();
