import { install } from "./desk.js";
const $ = (s) => document.querySelector(s),
  root = $("#root"),
  modal = $("dialog"),
  esc = (x) =>
    String(x ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;"),
  norm = (s) =>
    String(s)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
const areas = [
    "Jurídico",
    "Cartografia",
    "Social",
    "Territorial",
    "Mídias e TI",
    "Geral",
  ],
  types = [
    "Documento",
    "Demanda",
    "Reunião",
    "Mapa",
    "Visita",
    "Gleba",
    "Publicação",
    "Drive",
  ],
  icons = ["scale", "map", "users", "land-plot", "panels-top-left", "folders"],
  typeIcons = [
    "file-text",
    "circle-check",
    "video",
    "map",
    "clipboard-list",
    "land-plot",
    "megaphone",
    "hard-drive",
  ];
const names = [
    "Daylan",
    "Adriano",
    "Anderson",
    "Esner",
    "João",
    "Mariana",
    "Giovana",
    "Francisca",
    "Markus",
    "Elianderson",
    "Carlos",
    "Nathalia",
    "Tiago",
    "Manuella",
  ],
  roles = [
    "IC · Mídias e TI",
    "Coordenação · Jurídico",
    "Coordenação · Social",
    "Coordenação · Territorial",
    "Coordenação · Cartografia",
    "Direito",
    "Jurídico",
    "Social",
    "Territorial",
    "Cartografia",
    "Social",
    "Social",
    "Ciências Sociais",
    "Arquitetura",
  ];
let me,
  people,
  history,
  stars,
  items,
  prefs,
  providers,
  page = "Início",
  q = "",
  filter = "",
  type = "",
  project = "",
  socket,
  limit = 30,
  clean,
  timeout,
  geo,
  focusId;
const icon = (n) => '<i data-lucide="' + n + '"></i>',
  paint = () => lucide.createIcons(),
  av = (f, z = 38, emotion = "team") => {
    let u = people?.find((x) => x.face === f);
    if (u?.hasPhoto && emotion === "team")
      return `<img src="/api/photo/${u.id}" class="portraitPhoto" width="${z}" height="${z}" alt="">`;
    return `<span class="face pose-${emotion}" style="--delay:${-(f * 0.713 + 0.2)}s;width:${z}px;height:${z}px;background-position:${((f % 4) * 100) / 3}% ${(Math.floor(f / 4) * 100) / 3}%"></span>`;
  };
let desk;
const displayName = () =>
  people.find((p) => p.id === me.id)?.display || me.name;
// Colheita · same timing and geometry as the brand site.
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const spinning = new WeakSet();
  function turn(logo, started){
    if(!logo || reduced.matches || spinning.has(logo))return;
    spinning.add(logo);
    const master=logo.querySelector('.seed'),motion=logo.querySelector('.motion'),orbit=motion.querySelector('.orbit');
    const points=orbit.querySelectorAll('circle'),gap=motion.querySelector('.gap');
    const start=started ?? performance.now(),length=1270;
    const paths=[[36.3,31.3,29.3,24,25,18.6],[67.5,59.1,29.5,75,75,18.6],[24.5,74.8,22.5,25,75,18.6],[74.2,22.4,17.8,75,25,16.9]];
    const ease=x=>{x=Math.min(1,Math.max(0,x));return x*x*x*(x*(x*6-15)+10)};
    function step(now){
      const t=Math.min(1,Math.max(0,(now-start)/length));
      if(t===1 || reduced.matches || !logo.isConnected){
        master.removeAttribute('visibility');motion.setAttribute('visibility','hidden');
        spinning.delete(logo);return;
      }
      const angle=-9*ease(t/.16)+373*ease((t-.08)/.81)-4*ease((t-.83)/.17);
      orbit.setAttribute('transform','rotate('+angle+' 50 50)');
      paths.forEach(([x,y,r,u,v,w],i)=>{
        const n=[.026,.052,.078,0][i];
        const open=ease((t-n)/.33)*(1-ease((t-.63-n)/.29));
        const cx=x+(u-x)*open,cy=y+(v-y)*open,rad=r+(w-r)*open;
        const point=points[i];
        point.setAttribute('cx',cx);point.setAttribute('cy',cy);point.setAttribute('r',rad);
        if(i===3){
          gap.setAttribute('cx',cx);gap.setAttribute('cy',cy);gap.setAttribute('r',rad+9.2);
        }
      });
      master.setAttribute('visibility','hidden');motion.removeAttribute('visibility');
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
function spin(start) {
  for (const logo of document.querySelectorAll('.wordmark')) {
    if (logo.getClientRects().length) turn(logo, start);
  }
}
async function profile(form) {
  let data = new FormData();
  data.set("display", form.display.value);
  if (form.clear.checked) data.set("clear", "yes");
  let f = form.photo.files[0];
  if (f) {
    if (
      f.size > 10000000 ||
      !["image/jpeg", "image/png", "image/webp"].includes(f.type)
    )
      throw Error("Escolha uma imagem JPG, PNG ou WebP de até 10 MB.");
    let img = await createImageBitmap(f),
      canvas = document.createElement("canvas"),
      n = Math.min(img.width, img.height);
    canvas.width = canvas.height = 256;
    canvas
      .getContext("2d")
      .drawImage(
        img,
        (img.width - n) / 2,
        (img.height - n) / 2,
        n,
        n,
        0,
        0,
        256,
        256,
      );
    img.close();
    data.set(
      "photo",
      await new Promise((res) => canvas.toBlob(res, "image/png")),
      "profile.png",
    );
  }
  await api("profile", data);
}
const btn = (a, l, i = "", c = "") =>
    `<button type="button" data-a="${esc(a)}" class="${c}" title="${esc(l)}">${i ? icon(i) : ""}<span>${esc(l)}</span></button>`,
  link = (u, l) =>
    `<a target="_blank" rel="noreferrer" href="${esc(u)}">${esc(l)} ${icon("arrow-up-right")}</a>`;
const options = (a, v) =>
    a
      .map((t) => `<option ${t === v ? "selected" : ""}>${esc(t)}</option>`)
      .join(""),
  select = (k, a, v) =>
    `<select name="${k}" aria-label="${k}">${options(a, v)}</select>`;
async function brief(id) {
  let x = find(id);
  let b = await api("brief/" + id);
  const quote = (z) =>
    '<button class="quote" data-a="read:' +
    x.id +
    "-" +
    z.p +
    '"><span><sub>Página ' +
    z.p +
    " · " +
    esc(z.mode) +
    "</sub>" +
    esc(z.quote) +
    "</span>" +
    icon("arrow-up-right") +
    "</button>";
  show(
    "Leitura preliminar",
    `<h3>${esc(x.title)}</h3><p>${b.n} páginas processadas · ${b.unclear} com pouco texto ou erro. Os trechos abaixo foram selecionados automaticamente. Uma solicitação antiga pode já ter sido atendida.</p><h2>Contexto</h2>${b.summary.map(quote).join("") || "<p>Não encontrei um trecho de contexto suficientemente claro.</p>"}<h2>Pontos para verificar</h2>${
      Object.entries(b.alerts)
        .map(
          ([label, g]) =>
            '<section class="check"><strong>' +
            esc(label) +
            " · " +
            g.pages +
            " pág.</strong><p>" +
            esc(g.check) +
            "</p>" +
            g.examples.map(quote).join("") +
            "</section>",
        )
        .join("") ||
      "<p>Não encontrei alertas pelas regras disponíveis. Verifique o original.</p>"
    }${btn("pass:" + x.id, "Criar demanda de revisão", "send", "primary")}`,
    true,
  );
}
function printMarks() {
  let box = $("#marks");
  api("marks").then((rows) => {
    if (!box || !rows.length) return;
    box.innerHTML =
      "<h2>Páginas marcadas</h2>" +
      rows
        .filter((m) => find(m.item))
        .map((m) =>
          btn(
            "read:" + m.item + "-" + m.p,
            find(m.item).title + " · p. " + m.p,
            "bookmark",
            "soft",
          ),
        )
        .join("");
    paint();
  });
}

let readingTerm = "",
  readingPage,
  exact = false;
const expressions = {
  team: "Natural",
  laugh: "Alegria",
  wow: "Surpresa",
  think: "Pensando",
};
function reactions(i, cb) {
  return (
    '<div class="flex wrap reactions">' +
    Object.keys(expressions)
      .map(
        (k) =>
          '<button type="button" title="' +
          expressions[k] +
          '" data-a="' +
          cb +
          ":" +
          k +
          '" aria-label="' +
          expressions[k] +
          '">' +
          av(i, 48, k) +
          "</button>",
      )
      .join("") +
    "</div>"
  );
}
function marked(body, t) {
  let words = norm(t)
    .match(/[a-z0-9]{3,}/g)
    ?.filter(
      (x) =>
        ![
          "que",
          "uma",
          "dos",
          "das",
          "qual",
          "para",
          "com",
          "por",
          "sobre",
          "como",
        ].includes(x),
    )
    .slice(0, 12);
  if (!words?.length) return esc(body);
  let out = "",
    i = 0;
  for (let m of norm(body).matchAll(new RegExp(words.join("|"), "g"))) {
    out +=
      esc(body.slice(i, m.index)) +
      "<mark>" +
      esc(body.slice(m.index, m.index + m[0].length)) +
      "</mark>";
    i = m.index + m[0].length;
  }
  return out + esc(body.slice(i));
}
function checks(data) {
  return data
    .map(
      (d) =>
        '<section class="check"><strong>' +
        esc(d.label) +
        "</strong><blockquote>…" +
        esc(d.quote) +
        "…</blockquote><p>" +
        esc(d.check) +
        "</p></section>",
    )
    .join("");
}
function hits(node, pages, term, agent = false) {
  readingTerm = term;
  if (!pages.length) {
    node.innerHTML =
      "<p>Nenhuma passagem encontrada no texto disponível. Tente outro termo ou confira o original.</p>";
    return;
  }
  let count = agent ? 4 : 3;
  function draw() {
    node.innerHTML =
      "<header><h2>" +
      (agent ? "Evidências para revisão" : "Dentro dos documentos") +
      "</h2><small>" +
      pages.length +
      (pages.length === 60 ? "+" : "") +
      " trechos</small></header>" +
      (agent
        ? "<p>Os alertas são hipóteses de leitura. Confira a data, a vigência e a existência de resposta nas peças posteriores.</p>"
        : "") +
      pages
        .slice(0, count)
        .map((y) => {
          let x = find(y.id);
          if (!x) return "";
          return (
            '<section class="hit"><button data-a="read:' +
            y.id +
            "-" +
            y.page +
            '"><span><sub>Página ' +
            y.page +
            " · " +
            esc(y.mode) +
            " · " +
            esc(x.project || x.area) +
            "</sub><strong>" +
            esc(x.title) +
            "</strong></span>" +
            icon("arrow-up-right") +
            "</button><p>…" +
            marked(y.snippet, term) +
            "…</p>" +
            (agent ? checks(y.checks) : "") +
            "</section>"
          );
        })
        .join("") +
      (pages.length > count
        ? btn("expand", "Mostrar mais trechos", "chevron-down", "soft")
        : "");
    let more = node.querySelector("[data-a=expand]");
    if (more)
      more.onclick = () => {
        count += 6;
        draw();
      };
    paint();
  }
  draw();
}
async function readPage(id, p) {
  const x = find(id);
  if (!x) return;
  let data = await api("read/" + id + "/" + p);
  readingPage = { id, p };
  show(
    x.title,
    `<div class="readerHead"><span>${esc(x.project || x.area)} · ${esc(data.mode)}</span>${btn("smaller", "Reduzir texto", "minus", "only")}${btn("larger", "Ampliar texto", "plus", "only")}<div id="savePage" class="${data.saved ? "marked" : ""}">${btn("mark", "Marcar página", "bookmark", "only")}</div>${btn("citation", "Copiar referência", "copy", "only")}${btn("task", "Criar demanda", "send", "soft")}</div><div class="readerGrid"><section class="paper"><div id="sheet">${marked(data.body, readingTerm) || "Sem texto recuperado. Consulte a página original."}</div></section><section class="review"><h3>Para conferir</h3>${checks(data.checks) || "<p>Sem alertas automáticos nesta página. Revise o documento antes de concluir.</p>"}${x.filename ? link("/api/file/" + x.id, "Baixar original") : x.url ? link(x.url.split("#")[0] + "#page=" + p, "Abrir no Drive") : ""}<p>Texto extraído para leitura. A folha dos autos pode ter outra numeração. Confira nomes, datas e medidas no original.</p>${data.sha ? "<details><summary>Identificador do PDF · SHA-256</summary>" + esc(data.sha) + "</details>" : ""}</section></div><form id="pager">${p > 1 ? btn("read:" + id + "-" + (p - 1), "Anterior", "chevron-left", "only") : ""} Página <input aria-label="Número da página" type="number" min="1" max="${data.n}" value="${p}" required> de ${data.n}<button>Ir</button>${p < data.n ? btn("read:" + id + "-" + (p + 1), "Próxima", "chevron-right", "only") : ""}</form>`,
    true,
  );
  modal.classList.add("reader");
  modal.scrollTop = 0;
  $("#pager").onsubmit = (e) => {
    e.preventDefault();
    readPage(id, +$("#pager input").value);
  };
  $("#sheet mark")?.scrollIntoView({ block: "center" });
}
function citation() {
  let x = find(readingPage.id);
  return (
    x.title +
    " · " +
    (x.project || x.area) +
    " · registro " +
    x.id +
    " · v" +
    x.rev +
    " · página " +
    readingPage.p +
    " · " +
    (x.url || location.origin + "/#" + x.id)
  );
}

function toast(t) {
  $("#toast").textContent = t;
  clearTimeout(timeout);
  timeout = setTimeout(() => ($("#toast").textContent = ""), 4200);
}
async function api(p, b) {
  let r = await fetch(
    "/api/" + p,
    b
      ? {
          method: "POST",
          headers: {
            "X-Achai": "1",
            ...(b instanceof FormData
              ? {}
              : { "Content-Type": "application/json" }),
          },
          body: b instanceof FormData ? b : JSON.stringify(b),
        }
      : {},
  );
  if (!r.ok) {
    if (r.status === 401 && me) location.reload();
    throw Error(
      {
        404: "Texto indisponível ou ainda em processamento. Confira a fonte.",
        409: "Versão alterada ou nome em uso. Confira antes de salvar.",
        403: "Sem permissão ou convite inválido.",
        401: "Confira nome, senha e códigos. Se já usou o segundo fator, aguarde um novo código.",
        429: "Muitas tentativas. Aguarde um minuto.",
        502: "Confira a chave e o modelo do provedor.",
      }[r.status] ||
        "Não foi possível concluir. Confira os campos ou a conexão.",
    );
  }
  return r.json();
}
window.onunhandledrejection = (e) => {
  toast(e.reason.message);
  if (modal.open) {
    let p = modal.querySelector(".error");
    if (p) p.textContent = e.reason.message;
  }
};
function show(title, html, wide = false) {
  modal.className = wide ? "wide" : "";
  modal.innerHTML =
    `<header><h2>${esc(title)}</h2>${btn("close", "Fechar", "x", "only")}</header><div class="error"></div>` +
    html;
  modal.showModal();
  modal.scrollTop = 0;
  paint();
}
modal.onclose = () => {
  clean?.();
  clean = null;
  modal.replaceChildren();
};
async function load() {
  ({ items, people, history, stars } = await api("list"));
}
async function init() {
  let a = await api("me");
  me = a.user;
  providers = a.providers;
  if (!me) {
    root.innerHTML = `<div class="login"><form><img src="logo.svg" width="132"><h1>${a.first ? "Seu espaço na Clínica" : "Boas-vindas"}</h1><p>${a.first ? "Crie a senha de Daylan · IC em Administração." : "Use seu nome de acesso ou ative um convite."}</p>${a.first ? "" : '<label>Nome<input name="name" autocomplete="username"></label>'}<label>Senha · 12 ou mais caracteres<input type="password" name="password" required minlength="12" maxlength="200"></label><label>${a.first ? "Código de instalação · apenas no servidor HTTPS" : "Código de convite · só no primeiro acesso"}<input name="code"></label>${a.first ? "" : '<label>Segundo fator, se ativado<input name="otp" autocomplete="one-time-code" placeholder="Código do aplicativo ou de recuperação"></label>'}<button class="primary">${a.first ? "Criar meu espaço" : "Entrar"} ${icon("arrow-right")}</button></form></div>`;
    paint();
    $("form").onsubmit = async (e) => {
      e.preventDefault();
      await api("login", Object.fromEntries(new FormData(e.target)));
      location.reload();
    };
    return;
  }
  prefs = JSON.parse(me.prefs);
  document.body.className = prefs.theme === "Escuro" ? "dark" : "";
  await load();
  desk = install({
    $,
    api,
    esc,
    show,
    paint,
    btn,
    icon,
    link,
    options,
    edit,
    detail,
    list,
    toast,
    modal,
    readPage,
    find,
    areas,
    profile,
    go,
    metrics,
    get items() {
      return items;
    },
    get me() {
      return me;
    },
    get page() {
      return page;
    },
    get q() {
      return q;
    },
    get providers() {
      return providers;
    },
  });
  await desk.refresh();
  socket = io({ transports: ["websocket"] });
  socket.on("connect", () => {
    if (!$("#content")) location.reload();
  });
  socket.on("directives", desk.refresh);
  socket.on("changed", async () => {
    await load();
    if (modal.open && (modal.classList.contains("reader") || $("#output")))
      modal.close();
    if (!modal.open && !$("input:focus")) render();
    else if (
      modal.open &&
      modal.querySelector("[data-a^=pass]") &&
      !find(modal.querySelector("[data-a^=pass]").dataset.a.split(":")[1])
    )
      modal.close();
  });
  socket.on("disconnect", () => {
    if (modal.open) modal.close();
    if (socket.disconnected)
      root.innerHTML =
        "<p>Conexão interrompida. Recarregue para continuar.</p>";
  });
  render();
  let id = +location.hash.slice(1);
  if (id && find(id)) detail(find(id));
}
const find = (id) => items.find((x) => x.id == id),
  person = (id) =>
    people.find((p) => p.id == id)?.display ||
    people.find((p) => p.id == id)?.name ||
    "Equipe";
function go(p) {
  page = p;
  q = filter = type = project = "";
  limit = 30;
  render();
  if (p === "Busca") $("#query").focus();
}
const nav = (p, i) => btn("go:" + p, p, i, page === p ? "active" : "");
const search = () =>
  `<form id="search">${icon("search")}<input id="query" autocomplete="off" value="${esc(q)}" aria-label="Buscar" placeholder="${areas.includes(page) ? "Buscar em " + page : "Buscar processos, documentos e pessoas…"}"><kbd>Ctrl K</kbd><button aria-label="Pesquisar"><span class="leaf" aria-hidden="true"></span>${icon("arrow-right")}</button></form>`;
function render() {
  let home = page === "Início",
    idx = areas.indexOf(page);
  root.dataset.area = String(idx);
  root.innerHTML = `<aside><button class="brand" data-a="spin" aria-label="Animar Achaí"><svg xmlns="http://www.w3.org/2000/svg" class="wordmark" viewBox="0 0 513 132" role="img" aria-label="Achaí" ><g transform="translate(0 1) scale(1.3)"><g class="seed"><path fill="currentColor" fill-rule="evenodd" d="M17.1985 53.5176A29.3 29.3 0 0 1 52.2283 6.7078A27 27 0 0 0 92.0141 42.6894A29.5 29.5 0 0 1 46.4458 79.7632A22.5 22.5 0 1 1 17.1985 53.5176Z"/><circle cx="74.2" cy="22.4" r="17.8" fill="currentColor"/></g><g class="motion" visibility="hidden">
   <mask id="mask-desktop" maskUnits="userSpaceOnUse" x="-16" y="-16" width="132" height="132">
     <rect x="-16" y="-16" width="132" height="132" fill="white"/>
     <circle class="gap" cx="74.2" cy="22.4" r="27" fill="black"/>
   </mask>
   <g class="orbit">
     <g mask="url(#mask-desktop)" fill="currentColor">
       <circle cx="36.3" cy="31.3" r="29.3"/>
       <circle cx="67.5" cy="59.1" r="29.5"/>
       <circle cx="24.5" cy="74.8" r="22.5"/>
     </g>
     <circle cx="74.2" cy="22.4" r="17.8" fill="currentColor"/>
   </g>
 </g></g><g transform="translate(156 15)"><g transform="translate(0 0)" id="letra-1"><path fill="currentColor" fill-rule="evenodd" d="M0 100L30.9 13.6Q35 2 46.6 2H55L91 100H69.4L62.9 80.3H27.7L21.3 100Z M33.5 62.9H57.1L45.3 27Z"/></g><g transform="translate(90 0)" id="letra-2"><path fill="currentColor" fill-rule="evenodd" d="M71.6 49.7L52.8 54.1C50.8 46.8 45.3 42.7 37.8 42.7C27.3 42.7 20.8 50.8 20.8 63.8C20.8 76.7 27.3 84.9 37.8 84.9C45.7 84.9 51 80.6 53.1 72.8L71.9 77C68.5 92.3 55.6 101.7 37.7 101.7C15.9 101.7 1.1 86.2 1.1 63.8C1.1 41.4 16.4 25.9 37.7 25.9C55.3 25.9 67.9 35 71.6 49.7Z"/></g><g transform="translate(170 0)" id="letra-3"><path fill="currentColor" fill-rule="evenodd" d="M0 100V1H19.4V36.4C24 29.6 31.2 25.9 40.7 25.9C57.1 25.9 66.6 36.4 66.6 54.8V100H47.2V58.9C47.2 48.4 42.6 43 34.4 43C25.5 43 19.4 49.7 19.4 60.1V100Z"/></g><g transform="translate(244 0)" id="letra-4"><path fill="currentColor" fill-rule="evenodd" d="M3 48.3C5.4 34.8 17.7 25.9 35.8 25.9C56.2 25.9 66.8 35.7 66.8 54.9V100H48.5V91.9C43.4 98.3 35.8 101.7 25.8 101.7C10.6 101.7 0.9 93.2 0.9 80.2C0.9 66.2 10 59.6 27.8 56.9L47.8 53.9V52.5C47.8 44.9 43.6 40.9 35 40.9C27.5 40.9 22.7 44.4 21 50.9Z M47.8 66.1L32.1 68.8C23.6 70.2 20.4 73.1 20.4 78.3C20.4 83.6 24.6 86.9 31.4 86.9C41.1 86.9 47.8 80.6 47.8 71.8Z"/></g><g transform="translate(324 0)" id="letra-5"><path fill="currentColor" fill-rule="evenodd" d="M0 27.6H19.4V100H0Z M-0.8 18L11.2 1H32.1L16.9 18Z"/></g></g></svg></button>${nav("Início", "house") + nav("Busca", "search") + nav("Favoritos", "star") + nav("Compartilhados", "users-round") + nav("Reuniões", "video") + nav("Demandas", "circle-check-big")}<small>Áreas</small>${areas
    .slice(0, 5)
    .map((p, i) => nav(p, icons[i]))
    .join(
      "",
    )}<div class="spacer"></div>${btn("allfolders", "Acervo", "folder")}${me.role.startsWith("Coordenação") ? btn("admin", "Coordenação", "sliders-horizontal") : ""}${me.id === 1 ? btn("dev", "Desenvolvimento", "code-xml") : ""}${nav("Equipe", "contact-round") + btn("settings", "Preferências", "settings-2")}<button class="profile" data-a="settings">${av(me.face)}<div>${esc(displayName())}<sub>${esc(me.role)}</sub></div>${icon("chevrons-up-down")}</button></aside><main><header><div class="flex">${btn("menu", "Menu", "menu", "only mobile")}<img class="seal" src="clinica.webp" alt="">Clínica FelizCidade ${icon("chevron-right")}<b>${page}</b></div><div class="flex">${btn("agent", "Assistente", "sparkles", "soft") + btn("new", "Novo", "plus", "primary")}</div></header><article>${
    home
      ? `<section class="hero"><h1>Olá, ${esc(displayName().split(" ")[0])}!</h1>${search()}</section><header><h2>Áreas de trabalho</h2></header><div class="tiles">${areas
          .slice(0, 5)
          .map(
            (p, i) =>
              `<button data-a="go:${p}" class="tile t${i}">${icon(icons[i])}<strong>${p}</strong>${icon("arrow-up-right")}</button>`,
          )
          .join("")}</div>`
      : `<header><h1>${page}</h1><div class="flex">${page === "Equipe" ? (me.id === 1 || me.role.startsWith("Coordenação") ? btn("invite", "Convidar", "user-plus", "primary") : "") : page === "Reuniões" ? btn("new:Reunião", "Criar reunião", "video", "primary") : idx >= 0 ? btn("new:" + ["Documento", "Mapa", "Visita", "Gleba", "Publicação"][idx], ["Registrar peça", "Medir área", "Registrar visita", "Cadastrar gleba", "Registrar publicação"][idx], "plus", "primary") : ""}</div></header>${page === "Equipe" ? "" : search()}`
  }<div id="desk"></div><div id="content"></div></article></main>`;
  const mini = document.createElement("button");
  mini.className = "miniMark";
  mini.dataset.a = "spin";
  mini.setAttribute("aria-label", "Animar Achaí");
  const glyph = $(".wordmark").cloneNode(true);
  glyph.setAttribute("viewBox", "0 0 132 132");
  glyph.querySelector('mask').id = 'mask-mobile';
  glyph.querySelector('[mask]').setAttribute('mask', 'url(#mask-mobile)');
  mini.append(glyph);
  $("main > header .flex").insertBefore(mini, $(".seal"));
  if ($("#search"))
    $("#search").onsubmit = async (e) => {
      e.preventDefault();
      q = $("#query").value.trim();
      const started = performance.now();
      spin(started);
      if (home) page = "Busca";
      if (q) {
        await api("history", { term: q });
        history = [
          { term: q, n: (history.find((h) => h.term === q)?.n || 0) + 1 },
          ...history.filter((h) => h.term !== q),
        ].slice(0, 30);
      }
      limit = 30;
      render();
      spin(performance.now()-started < 1270 ? started : undefined);
      if (
        page === "Jurídico" &&
        /^(?:lei|decreto|art\.|\d{1,3}\.\d{3}|\d{3,6}(?:\/\d{2,4})?$)/i.test(q)
      )
        await desk.report(true, q);
    };
  content();
  desk.draw();
  if (home) {
    let el = document.createElement("div");
    el.className = "coverage";
    $(".hero").after(el);
    api("coverage").then((c) => {
      if (c.docs)
        el.textContent =
          c.docs +
          " PDFs no índice · " +
          c.pages.toLocaleString("pt-BR") +
          " páginas";
    });
  }
  paint();
}
function row(x) {
  let i = areas.indexOf(x.area);
  return `<div class="row"><button data-a="open:${x.id}"><em class="t${i}">${icon(typeIcons[types.indexOf(x.type)] || "file")}</em><div><b>${esc(desk.display(x))}</b><sub>${esc([x.project, x.area, x.type === "Demanda" ? x.status : x.type].filter(Boolean).join(" · "))}</sub></div></button><time>${esc((x.when || x.date || "").slice(0, 10).split("-").reverse().join("/"))}</time>${btn("star:" + x.id, "Favorito", "star", stars.includes(x.id) ? "only gold" : "only")}</div>`;
}
const list = (a) =>
  a.map(row).join("") ||
  '<p class="empty">Nenhum registro aqui por enquanto.</p>';
function content() {
  let el = $("#content"),
    recent = items
      .slice()
      .sort((a, b) => (b.date || "").localeCompare(a.date || "")),
    shared = (x) => x.owner !== me.id || x.shared.length,
    agenda = items
      .filter(
        (x) =>
          ["Reunião", "Demanda"].includes(x.type) && x.status !== "Concluída",
      )
      .sort((a, b) => (a.when || "9999").localeCompare(b.when || "9999"));
  if (page === "Início")
    el.innerHTML = `<div class="cols"><section><header><h2>Recentes</h2>${btn("go:Busca", "Ver tudo", "arrow-right", "text")}</header>${list(recent.slice(0, 5))}</section><section><header><h2>Minha agenda</h2>${btn("new:Demanda", "Nova demanda", "plus", "only")}</header>${agenda.length ? list(agenda.slice(0, 4)) : `<div class="agenda"><div class="stack">${[me.face, 1, 2, 3].map((f) => av(f, 44)).join("")}</div><h3>Reúna a equipe</h3><p>Organize a pauta e os materiais em um só lugar.</p>${btn("new:Reunião", "Criar reunião", "video", "primary")}</div>`}</section></div>`;
  else if (page === "Equipe")
    el.innerHTML =
      '<p>Selecione um avatar para ver suas expressões.</p><div class="team">' +
      names
        .map(
          (n, i) =>
            `<div><button data-a="mood:${i}" title="Expressões de ${n}">${av(i, 84)}</button><h3>${esc(people.find((p) => p.face === i)?.display || n)}</h3><sub>${roles[i]}</sub><p>${people.some((p) => p.face === i) ? "Conta ativa" : "Sem acesso"}</p></div>`,
        )
        .join("") +
      "</div>";
  else {
    let a = items.filter((x) =>
      areas.includes(page)
        ? x.area === page ||
          (page === "Territorial" &&
            /gleba|dominial|matr[ií]cula|fundi[aá]r/i.test(x.title))
        : page === "Favoritos"
          ? stars.includes(x.id)
          : page === "Reuniões"
            ? x.type === "Reunião"
            : page === "Demandas"
              ? x.type === "Demanda"
              : page === "Compartilhados"
                ? shared(x)
                : true,
    );
    let terms = norm(q).split(/\s+/),
      score = (x) =>
        terms.reduce(
          (n, t) =>
            n +
            (norm(x.title).includes(t) ? 5 : 0) +
            (norm(x.project).includes(t) ? 2 : 0),
          0,
        ) +
        (stars.includes(x.id) ? 1 : 0) +
        (prefs.learn
          ? history.filter((h) => norm(x.title).includes(norm(h.term))).length *
            0.2
          : 0);
    let results = a
      .filter(
        (x) =>
          (!filter || x.area === filter) &&
          (!type || x.type === type) &&
          (!project || x.project === project) &&
          terms.every((t) =>
            norm(
              [
                x.title,
                x.alias?.label,
                x.area,
                x.notes,
                x.project,
                x.type,
                x.source,
                x.status,
                x.when,
                person(x.owner),
                ...Object.values(x.fields || {}),
              ].join(" "),
            ).includes(t),
          ),
      )
      .sort(
        (a, b) =>
          score(b) - score(a) || (b.date || "").localeCompare(a.date || ""),
      );
    el.innerHTML = `<div class="filters">${areas.includes(page) ? "" : select("area", ["Todas as áreas", ...areas], filter)}${select("tipo", ["Todos os tipos", ...types], type)}${select("caso", ["Todos os casos", ...new Set(a.map((x) => x.project).filter(Boolean))], project)}${btn("reset", "Limpar", "rotate-ccw")}</div>${
      !q && history.length
        ? '<div class="flex wrap">Últimas buscas ' +
          history
            .slice(0, 4)
            .map((h, i) => btn("term:" + i, h.term, "history", "soft"))
            .join("") +
          btn("forget", "Apagar histórico", "trash-2", "only") +
          "</div>"
        : ""
    }${page === "Mídias e TI" ? links(["Canva", "Adobe", "Instagram"]) + metrics(results) : ""}${page === "Reuniões" ? links(["Meet", "Apresentações"]) : ""}<label class="flex"><input id="exact" type="checkbox" ${exact ? "checked" : ""}>Frase exata nos documentos</label><div id="matches"></div><h3>${results.length} ${results.length === 1 ? "registro" : "registros"}</h3>${list(results.slice(0, limit))}${results.length > limit ? btn("more", "Carregar mais", "plus", "soft") : ""}`;
    if (q) {
      let m = $("#matches"),
        allowed = new Set(
          a
            .filter(
              (x) =>
                (!filter || x.area === filter) &&
                (!type || x.type === type) &&
                (!project || x.project === project),
            )
            .map((x) => x.id),
        );
      let term = q;
      m.innerHTML = "<p>Procurando nas páginas…</p>";
      api("text", { term, ids: [...allowed], exact }).then((h) =>
        hits(m, h, term),
      );
    }
    if (page === "Favoritos") {
      el.insertAdjacentHTML("afterbegin", '<section id="marks"></section>');
      printMarks();
    }
    if ($("#exact"))
      $("#exact").onchange = (e) => {
        exact = e.target.checked;
        content();
      };
    el.querySelectorAll("select").forEach(
      (s) =>
        (s.onchange = () => {
          let v = s.selectedIndex ? s.value : "";
          if (s.name === "area") filter = v;
          if (s.name === "tipo") type = v;
          if (s.name === "caso") project = v;
          limit = 30;
          content();
        }),
    );
  }
  paint();
}
const urls = {
  Canva: "https://www.canva.com/",
  Adobe: "https://creativecloud.adobe.com/",
  Instagram: "https://www.instagram.com/accounts/insights/",
  Meet: "https://meet.google.com/new",
  Apresentações: "https://slides.google.com/",
  Drive: "https://drive.google.com/",
  Docs: "https://docs.google.com/",
  Agenda: "https://calendar.google.com/",
  Manus: "https://manus.im/",
};
const links = (a) =>
  '<div class="flex wrap">' +
  a.map((n) => link(urls[n], n)).join("") +
  "</div>";
function metrics(a) {
  return (
    "<h3>" +
    ["Alcance", "Interações"]
      .map(
        (k) =>
          k +
          " · " +
          a
            .filter((x) => x.type === "Publicação")
            .reduce((n, x) => n + (Number(x.fields[k]) || 0), 0),
      )
      .join("　 ") +
    "</h3>"
  );
}
const fields = {
  Documento: [
    "Nº do processo",
    "Tipo de peça",
    "Página do PDF",
    "Folha dos autos",
    "Prazo",
    "Fundamento",
  ],
  Demanda: ["Área de destino", "Responsável", "Entrega esperada"],
  Reunião: ["Pauta", "Materiais e versões", "Encaminhamentos"],
  Mapa: ["Fonte da camada", "Data da imagem", "Sistema de referência original"],
  Visita: [
    "Instrumento e versão",
    "Comunidade",
    "Coleta e consentimento",
    "Pendências de validação",
  ],
  Gleba: [
    "Matrícula",
    "Cadeia dominial",
    "Limites divergentes",
    "Camadas relacionadas",
  ],
  Publicação: ["Canal", "Alcance", "Interações", "Formato"],
  Drive: ["Página do PDF", "Folha dos autos"],
};
const input = (k, l, v = "", t = "text") =>
  `<label>${l}<input name="${k}" value="${esc(v)}" type="${t}" ${k === "title" ? "required" : ""}></label>`;
function edit(x = {}) {
  geo = x.geo;
  let t = x.type || "Documento",
    area = x.area || (areas.includes(page) ? page : "Geral");
  show(
    x.id ? "Editar e compartilhar" : "Novo registro",
    `<form id="edit"><div class="pair"><label>Tipo${select("type", types, t)}</label><label>Área${select("area", areas, area)}</label></div>${input("title", "Título", x.title)}<div class="pair">${input("project", "Caso ou projeto", x.project) + input("when", "Data e hora local", x.when, "datetime-local")}</div><div id="custom"></div><label>Notas e contexto<textarea name="notes">${esc(x.notes)}</textarea></label>${input("source", "Fonte ou referência", x.source) + input("url", "Link HTTPS", x.url, "url")}<label>Arquivo · até 40 MB ${esc(x.filename)}<input name="upload" type="file"></label><h3>Quem pode consultar?</h3>${me.id === 1 && x.type === "Drive" ? '<label class="flex"><input type="checkbox" name="allowText" ' + (x.allowText ? "checked" : "") + ">Permitir a todos os leitores selecionados consultar também o texto integral extraído, mesmo sem login no Drive.</label>" : ""}<p>Sem seleção, só você. Links do Drive exigem permissão também na origem. Acesso inclui novas versões.</p>${people
      .filter((u) => u.id !== me.id)
      .map(
        (u) =>
          `<label class="flex"><input type="checkbox" name="shared" value="${u.id}" ${x.shared?.includes(u.id) ? "checked" : ""}>${esc(u.name)}</label>`,
      )
      .join("")}<button class="primary">Salvar registro</button></form>`,
    true,
  );
  let f = $("#edit"),
    custom = () => {
      let t = f.elements.type.value;
      $("#custom").innerHTML =
        `<div class="pair">${fields[t].map((k, i) => input("f" + i, k, x.fields?.[k] || "", /Alcance|Interações/.test(k) ? "number" : "text")).join("")}</div>${t === "Demanda" ? select("status", ["Aberta", "Em andamento", "Em revisão", "Concluída"], x.status) : ""}${t === "Mapa" ? '<div id="map"></div>' : ""}`;
      if (t === "Mapa") mapping();
    };
  custom();
  f.elements.type.onchange = custom;
  f.onsubmit = async (e) => {
    e.preventDefault();
    let d = new FormData(f),
      b = {
        id: x.id,
        rev: x.rev,
        fields: {},
        shared: d.getAll("shared").map(Number),
        allowText: d.has("allowText"),
      };
    for (let k of [
      "title",
      "area",
      "type",
      "project",
      "when",
      "notes",
      "source",
      "url",
      "status",
    ])
      b[k] = d.get(k);
    fields[b.type].forEach((k, i) => (b.fields[k] = d.get("f" + i)));
    if (b.type === "Mapa") b.geo = geo;
    let data = new FormData();
    data.set("payload", JSON.stringify(b));
    if (d.get("upload").size) data.set("upload", d.get("upload"));
    let { id } = await api("save", data);
    await load();
    render();
    detail(find(id));
    toast("Registro salvo");
  };
}
function detail(x) {
  let mine = x.owner === me.id;
  show(
    desk.display(x),
    `${x.alias ? "<p>Assunto sugerido · página " + x.alias.page + "<br>Original · " + esc(x.title) + "</p>" : ""}${x.filename && /\.(pdf|png|jpg|jpeg|webp|txt)$/i.test(x.filename) ? btn("previewFile:" + x.id, "Visualizar anexo", "eye", "soft") : ""}${/\.geojson$/i.test(x.title) && me.id === 1 && x.owner === 1 ? btn("atlas:" + x.id, "Abrir camada", "map", "primary") : ""}<p>${esc([x.area, x.type, "v" + x.rev, person(x.owner), mine ? (x.shared.length ? "Com " + x.shared.map(person).join(", ") : "Privado") : "Recebido"].join(" · "))}</p><div class="flex wrap">${mine ? btn("edit:" + x.id, "Editar e compartilhar", "share-2", "primary") : ""}${x.type === "Reunião" ? btn("room:" + x.id, "Entrar na sala", "video", "primary") + btn("copy:" + x.id, "Copiar link", "link") : ""}${x.url ? link(x.url, "Abrir fonte") : ""}${x.filename ? link("/api/file/" + x.id, "Baixar arquivo") : ""}${mine && x.rev > 1 ? btn("versions:" + x.id, "Versões", "history") : ""}${btn("pass:" + x.id, "Criar demanda", "send")}</div>${description(x)}${x.geo ? '<div id="map"></div>' : ""}`,
    true,
  );
  if (
    x.filename ||
    (x.type === "Drive" &&
      /\.pdf$/i.test(x.title) &&
      (x.owner === me.id || x.allowText))
  ) {
    let z = document.createElement("div");
    z.innerHTML =
      btn("read:" + x.id + "-1", "Abrir leitor", "book-open", "soft") +
      btn("brief:" + x.id, "Leitura preliminar", "list-checks", "soft");
    modal.append(z);
    paint();
  }
  if (x.filename) {
    let p = document.createElement("p");
    modal.append(p);
    api("index/" + x.id).then((t) => (p.textContent = t));
  }
  if (x.geo) {
    geo = x.geo;
    mapping(true);
  }
}
function description(x) {
  return Object.entries({
    Caso: x.project,
    Data: x.when?.replace("T", " "),
    Estado: x.status,
    ...x.fields,
    Fonte: x.source,
    Notas: x.notes,
    Arquivo: x.filename,
  })
    .filter(([k, v]) => v)
    .map(([k, v]) => `<p><b>${esc(k)}</b><br>${esc(v)}</p>`)
    .join("");
}
function mapping(ro = false) {
  let box = $("#map");
  box.innerHTML = `<div id="canvas"></div><p id="measure"></p><div class="flex wrap">${btn("base", "Ativar mapa externo", "layers") + btn("google", "Google Maps", "map-pin") + btn("export", "GeoJSON", "download")}</div>${ro ? "" : '<p>Clique para traçar o perímetro ou importe um polígono GeoJSON WGS84 sem furos. Medidas aproximadas.</p><input type="file" accept=".geojson,.json" id="import"><button type="button" id="undo">Desfazer ponto</button>'}`;
  let map = L.map("canvas").setView([-3.1, -60.02], 11),
    layer = L.layerGroup().addTo(map),
    pts = [];
  function set(g) {
    let a = g.geometry || g;
    if (
      a.type !== "Polygon" ||
      a.coordinates.length !== 1 ||
      a.coordinates[0].length < 4 ||
      !a.coordinates[0].every(
        ([x, y]) =>
          Number.isFinite(x) &&
          Number.isFinite(y) &&
          Math.abs(x) <= 180 &&
          Math.abs(y) <= 90,
      ) ||
      String(a.coordinates[0][0]) !== String(a.coordinates[0].at(-1))
    )
      throw Error("Use um polígono fechado WGS84 sem furos.");
    pts = a.coordinates[0].slice(0, -1).map(([x, y]) => [y, x]);
    map.fitBounds(pts);
    draw();
  }
  function draw() {
    layer.clearLayers();
    L.polygon(pts, { color: "#70278a" }).addTo(layer);
    let m = 0,
      s = 0,
      r = Math.PI / 180,
      R = 6371008.8;
    pts.forEach(([y, x], i) => {
      let [b, a] = pts[(i + 1) % pts.length];
      m += map.distance([y, x], [b, a]);
      s += (a - x) * r * (2 + Math.sin(y * r) + Math.sin(b * r));
      L.circleMarker([y, x], { radius: 4 }).addTo(layer);
    });
    geo =
      pts.length >= 3
        ? {
            type: "Polygon",
            coordinates: [[...pts, pts[0]].map(([y, x]) => [x, y])],
          }
        : null;
    $("#measure").textContent = geo
      ? `≈ ${((Math.abs(s) * R * R) / 20000).toFixed(2)} ha · perímetro ${(m / 1000).toFixed(2)} km`
      : pts.length +
        " pontos · centro " +
        map.getCenter().lat.toFixed(4) +
        ", " +
        map.getCenter().lng.toFixed(4);
  }
  if (geo) set(geo);
  else draw();
  if (!ro) {
    map.on("click", (e) => {
      pts.push([e.latlng.lat, e.latlng.lng]);
      draw();
    });
    $("#undo").onclick = () => {
      pts.pop();
      draw();
    };
    $("#import").onchange = async (e) => {
      let g = JSON.parse(await e.target.files[0].text());
      set(g.features?.[0] || g);
    };
  }
  box.querySelector("[data-a=base]").onclick = (e) => {
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "© OpenStreetMap contributors",
    }).addTo(map);
    e.currentTarget.disabled = true;
  };
  box.querySelector("[data-a=google]").onclick = () => {
    let p = map.getCenter();
    window.open(
      "https://www.google.com/maps/search/?api=1&query=" + p.lat + "," + p.lng,
      "_blank",
      "noopener",
    );
  };
  box.querySelector("[data-a=export]").onclick = () => {
    if (!geo) return toast("Marque três pontos.");
    let a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(geo)]));
    a.download = "area.geojson";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  paint();
}
async function room(x) {
  const iceServers = await api("ice/" + x.id);
  show(
    x.title,
    `<div class="flex wrap">${btn("camera", "Câmera e áudio", "video") + btn("screen", "Projetar tela", "monitor") + btn("stop", "Parar transmissão", "square") + link(urls.Meet, "Meet")}</div><div id="participants" class="flex wrap"></div><div id="videos"></div><p id="connection">Aguardando outra pessoa entrar…</p><p>Somente convidados. A projeção transmite a janela escolhida. Use fones. Para transcrever, obtenha consentimento de todos. O navegador pode enviar áudio a terceiros.</p><textarea id="notes" placeholder="Ata da reunião"></textarea><div class="flex wrap">${btn("dictate", "Ditar ata", "mic") + btn("minutes", "Salvar ata privada", "save")}</div><h3>Materiais</h3>${description(x)}${x.url ? link(x.url, "Abrir material") : ""}${x.filename ? link("/api/file/" + x.id, "Baixar material") : ""}`,
    true,
  );
  let peers = new Map(),
    stream,
    rec,
    roomSocket = io({ forceNew: true, transports: ["websocket"] });
  function video(id, s, name) {
    let v = document.getElementById(id);
    if (!v) {
      v = document.createElement("video");
      v.id = id;
      v.controls = true;
      v.autoplay = true;
      v.playsInline = true;
      v.muted = id === "self";
      v.title = name;
      $("#videos").append(v);
    }
    v.srcObject = s;
  }
  function stop() {
    stream?.getTracks().forEach((t) => t.stop());
    stream = null;
    $("#self")?.remove();
    peers.forEach((p) => p.getSenders().forEach((t) => t.replaceTrack(null)));
  }
  function peer(id, n, caller) {
    let p = new RTCPeerConnection({ iceServers });
    peers.set(id, p);
    p.oniceconnectionstatechange = () => {
      if ($("#connection"))
        $("#connection").textContent = ["connected", "completed"].includes(
          p.iceConnectionState,
        )
          ? "Mídia conectada"
          : p.iceConnectionState === "failed"
            ? "A rede não conectou a mídia. Use o Meet."
            : "Conectando mídia…";
    };
    p.onicegatheringstatechange = () => {
      if (
        p.iceGatheringState === "complete" &&
        !p.localDescription.sdp.includes("a=candidate:") &&
        $("#connection")
      )
        $("#connection").textContent =
          "Rede sem rota de mídia disponível. Use o Meet.";
    };
    let send = (m) => roomSocket.emit("signal", id, m);
    p.onicecandidate = (e) => {
      if (e.candidate) send({ ice: e.candidate });
    };
    p.ontrack = (e) => {
      let s = new MediaStream(p.getReceivers().map((r) => r.track));
      video(id, s, n);
      e.track.onunmute = () =>
        video(id, new MediaStream(p.getReceivers().map((r) => r.track)), n);
    };
    if (caller) {
      for (let kind of ["audio", "video"])
        p.addTransceiver(
          stream?.getTracks().find((t) => t.kind === kind) || kind,
          { direction: "sendrecv" },
        );
      p.createOffer().then(async (d) => {
        await p.setLocalDescription(d);
        send({ d });
      });
    }
    return p;
  }
  roomSocket.on("connect", () => roomSocket.emit("enter", x.id));
  const moods = new Map();
  $("#participants").insertAdjacentHTML(
    "afterend",
    reactions(me.face, "react"),
  );
  modal
    .querySelectorAll("[data-a^='react:']")
    .forEach(
      (b) =>
        (b.onclick = () => roomSocket.emit("react", b.dataset.a.split(":")[1])),
    );
  roomSocket.on("reaction", (n, k) => {
    if (!Object.hasOwn(expressions, k)) return;
    moods.set(n, k);
    attendance("me", me.name);
    setTimeout(() => {
      moods.delete(n);
      if ($("#participants") && roomSocket.connected) attendance("me", me.name);
    }, 4500);
  });
  const present = new Map([["me", me.name]]);
  function attendance(id, n) {
    if (n) present.set(id, n);
    else present.delete(id);
    if ($("#participants"))
      $("#participants").innerHTML = [...present.values()]
        .map(
          (v) =>
            '<div class="flex">' +
            av(
              people.find((p) => p.name === v)?.face || 0,
              48,
              moods.get(v) || "team",
            ) +
            esc(v) +
            "</div>",
        )
        .join("");
  }
  attendance("me", me.name);
  roomSocket.on("present", attendance);
  roomSocket.on("peer", (id, n) => {
    attendance(id, n);
    peer(id, n, true);
  });
  roomSocket.on("signal", async (id, { d, ice }, n) => {
    let p = peers.get(id) || peer(id, n, false);
    if (d) {
      await p.setRemoteDescription(d);
      if (d.type === "offer") {
        for (let t of p.getTransceivers()) {
          t.direction = "sendrecv";
          await t.sender.replaceTrack(
            stream?.getTracks().find((a) => a.kind === t.receiver.track.kind) ||
              null,
          );
        }
        await p.setLocalDescription(await p.createAnswer());
        roomSocket.emit("signal", id, { d: p.localDescription });
      }
    } else if (ice) await p.addIceCandidate(ice);
  });
  roomSocket.on("gone", (id) => {
    attendance(id);
    peers.get(id)?.close();
    peers.delete(id);
    document.getElementById(id)?.remove();
  });
  for (let k of ["camera", "screen"])
    $("[data-a=" + k + "]").onclick = async () => {
      let s = await (k === "camera"
        ? navigator.mediaDevices.getUserMedia({
            video: { width: 480 },
            audio: true,
          })
        : navigator.mediaDevices.getDisplayMedia({ video: true, audio: true }));
      if (!modal.open) {
        s.getTracks().forEach((t) => t.stop());
        return;
      }
      stop();
      stream = s;
      video("self", s, me.name);
      s.getVideoTracks()[0].onended = stop;
      peers.forEach((p) =>
        p
          .getTransceivers()
          .forEach((t) =>
            t.sender.replaceTrack(
              s.getTracks().find((a) => a.kind === t.receiver.track.kind) ||
                null,
            ),
          ),
      );
    };
  $("[data-a=stop]").onclick = stop;
  $("[data-a=dictate]").onclick = () => {
    if (rec) return rec.stop();
    let SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return toast("Ditado indisponível neste navegador.");
    if (!confirm("Todos consentiram com o ditado pelo navegador?")) return;
    rec = new SR();
    rec.lang = "pt-BR";
    rec.continuous = true;
    rec.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++)
        if (e.results[i].isFinal)
          $("#notes").value += e.results[i][0].transcript + "\n";
    };
    rec.onend = () => {
      rec = null;
      if ($("#notes")) $("[data-a=dictate]").textContent = "Ditar ata";
    };
    rec.start();
    $("[data-a=dictate]").textContent = "Parar ditado";
  };
  $("[data-a=minutes]").onclick = async () => {
    let d = new FormData();
    d.set(
      "payload",
      JSON.stringify({
        title: "Ata · " + x.title,
        type: "Documento",
        area: x.area,
        project: x.project,
        notes: $("#notes").value,
      }),
    );
    await api("save", d);
    toast("Ata salva em Recentes");
  };
  clean = () => {
    stop();
    rec?.stop();
    peers.forEach((p) => p.close());
    roomSocket.disconnect();
  };
}
document.addEventListener("click", async (e) => {
  let b = e.target.closest("[data-a]");
  if (!e.target.closest("aside")) $("aside")?.classList.remove("open");
  if (!b) {
    if (!e.target.closest("aside")) $("aside")?.classList.remove("open");
    return;
  }
  let [a, v] = b.dataset.a.split(":"),
    x = find(v);
  if (
    [
      "law",
      "report",
      "atlas",
      "visits",
      "visit",
      "land",
      "media",
      "admin",
      "dev",
      "folders",
      "allfolders",
      "previewFile",
      "print",
    ].includes(a)
  )
    return desk.action(a, v);
  switch (a) {
    case "spin":
      spin();
      break;
    case "mark": {
      let { id, p } = readingPage;
      let saved = await api("mark", { id, p, rev: find(id).rev });
      $("#savePage").classList.toggle("marked", saved);
      if (!saved && $("#marks")) $("#marks").innerHTML = "";
      printMarks();
      break;
    }
    case "brief":
      await brief(v);
      break;
    case "read": {
      let [id, p] = v.split("-").map(Number);
      await readPage(id, p);
      break;
    }
    case "larger":
    case "smaller": {
      let n = parseFloat(getComputedStyle($("#sheet")).fontSize);
      document.documentElement.style.setProperty(
        "--reading",
        Math.max(16, Math.min(34, n + (a === "larger" ? 2 : -2))) + "px",
      );
      break;
    }
    case "citation":
      await navigator.clipboard.writeText(citation());
      toast("Referência copiada");
      break;
    case "task": {
      let item = find(readingPage.id);
      edit({
        type: "Demanda",
        title: "Conferir · " + item.title,
        project: item.project,
        source: citation(),
        area: item.area,
      });
      break;
    }
    case "mood":
      show(
        names[+v],
        '<div id="portrait">' +
          av(+v, 170) +
          "</div>" +
          reactions(+v, "preview") +
          "<p>Escolha uma expressão para visualizar. Use as reações dentro de uma reunião.</p>",
      );
      $("#portrait").dataset.face = v;
      break;
    case "preview":
      $("#portrait").innerHTML = av(+$("#portrait").dataset.face, 170, v);
      break;
    case "menu":
      $("aside").classList.toggle("open");
      break;
    case "close":
      modal.close();
      break;
    case "go":
      go(v);
      break;
    case "reset":
      go(page);
      break;
    case "new":
      if (v === "Visita" || (!v && page === "Social"))
        return desk.action("visit");
      edit({
        type:
          v ||
          (page === "Demandas"
            ? "Demanda"
            : page === "Reuniões"
              ? "Reunião"
              : "Documento"),
      });
      break;
    case "open":
      detail(x);
      break;
    case "pass":
      edit({
        type: "Demanda",
        area: x.area,
        title: "Analisar · " + x.title,
        project: x.project,
        source: "Registro " + x.id + " · v" + x.rev,
      });
      break;
    case "edit":
      edit(x);
      break;
    case "versions":
      show(
        "Histórico",
        (await api("versions/" + v))
          .map(
            (y) =>
              `<h3>v${y.rev} · ${esc(y.title)}</h3>${description(y)}${y.filename ? link("/api/file/" + v + "?rev=" + y.rev, "Baixar versão") : ""}`,
          )
          .join("<hr>"),
      );
      break;
    case "copy":
      await navigator.clipboard.writeText(location.origin + "/#" + v);
      toast("Link copiado. Compartilhe só com convidados.");
      break;
    case "room":
      room(x);
      break;
    case "star":
      await api("star", { id: v });
      await load();
      content();
      break;
    case "term":
      q = history[v].term;
      render();
      break;
    case "forget":
      await api("history", {});
      await load();
      content();
      break;
    case "more":
      limit += 30;
      content();
      break;
    case "out":
      await api("out", {});
      location.reload();
      break;
    case "factor":
      show(
        "Verificação em duas etapas",
        '<form><label>Confirme sua senha<input type="password" autocomplete="current-password" required></label><button class="primary">Continuar</button></form>',
      );
      $("dialog form").onsubmit = async (e) => {
        e.preventDefault();
        const { qr } = await api("factor/start", {
          password: $("dialog input").value,
        });
        show(
          "Aplicativo autenticador",
          '<p>Escaneie este código no aplicativo autenticador e digite os seis números. O cadastro expira em cinco minutos.</p><img alt="Código para cadastrar o segundo fator" style="max-width:100%" src="' +
            qr +
            '"><form><input aria-label="Código" required inputmode="numeric" maxlength="6"><button class="primary">Confirmar</button></form>',
        );
        $("dialog form").onsubmit = async (e) => {
          e.preventDefault();
          const { recovery } = await api("factor/finish", {
            otp: $("dialog input").value,
          });
          me.factor = true;
          show(
            "Guarde seu código de recuperação",
            "<p>Salve em um gerenciador de senhas. Se perder o aparelho, use este código uma vez com a senha para desativar o segundo fator. Depois, cadastre-o novamente.</p><code>" +
              esc(recovery) +
              "</code>",
          );
        };
      };
      break;
    case "settings":
      show(
        "Preferências",
        `${av(me.face, 74)}<h3>${esc(me.name)}</h3><p>${esc(me.role)}</p><form>${input("display", "Nome de exibição", displayName())}<label>Foto visível à equipe<input type="file" name="photo" accept="image/jpeg,image/png,image/webp"></label><label class="flex"><input type="checkbox" name="clear">Remover foto e voltar ao avatar</label><label>Aparência${select("theme", ["Claro", "Escuro"], prefs.theme)}</label>${input("agent", "Nome do assistente", prefs.agent || "Achaí")}<label class="flex"><input type="checkbox" name="learn" ${prefs.learn ? "checked" : ""}>Priorizar títulos com termos do meu histórico</label><button class="primary">Salvar</button></form>${links(["Drive", "Docs", "Agenda"])}${me.factor ? "<p>Verificação em duas etapas ativa.</p>" : btn("factor", "Ativar segundo fator", "shield-check", "soft")}${btn("out", "Encerrar todas as minhas sessões", "log-out")}`,
      );
      $("dialog form").onsubmit = async (e) => {
        e.preventDefault();
        await profile(e.target);
        let f = e.target.elements;
        await api("prefs", {
          theme: f.theme.value,
          agent: f.agent.value,
          learn: f.learn.checked,
        });
        location.reload();
      };
      break;
    case "invite":
      show(
        "Ativar integrante",
        `<form><label>Perfil${select("who", me.id === 1 ? ["Adriano"] : names.slice(1), names[1])}</label><p id="role">${roles[1]}</p><button class="primary">Gerar convite individual</button></form><p>Envie o código em particular. Uso único, válido por 24 horas.</p><div id="code"></div>`,
      );
      $("dialog select").onchange = (e) =>
        ($("#role").textContent = roles[names.indexOf(e.target.value)]);
      $("dialog form").onsubmit = async (e) => {
        e.preventDefault();
        let face = names.indexOf($("dialog select").value);
        $("#code").textContent = await api("invite", {
          face,
          name: names[face],
          role: roles[face],
        });
      };
      break;
    case "agent":
      show(
        prefs.agent || "Achaí",
        `<div class="flex">${av(me.face, 60)}<p>Pesquise nos documentos e confira possíveis prazos, solicitações e pendências.</p></div><form>${select("provider", ["Busca local", ...providers])}<div id="model"></div><textarea name="prompt" required placeholder="Ex. Qual o prazo para apresentar a matrícula?"></textarea><button class="primary">Consultar</button></form><div id="output"></div>${links(["Manus"])}`,
      );
      $("dialog select").onchange = (e) =>
        ($("#model").innerHTML = e.target.selectedIndex
          ? input("model", "Modelo do provedor", prefs.model) +
            "<p>Somente o texto digitado será enviado. Não inclua dados restritos.</p>"
          : "");
      $("dialog form").onsubmit = async (e) => {
        e.preventDefault();
        let d = Object.fromEntries(new FormData(e.target)),
          o = $("#output");
        if (d.provider !== "Busca local" && !d.model)
          return toast("Informe o modelo.");
        if (d.model) {
          if (confirm("Enviar esse texto ao provedor selecionado?")) {
            o.textContent = "Consultando…";
            o.textContent = await api("ask", d);
          }
        } else {
          let t = norm(d.prompt);
          if (/leis|lei |fundamento|analis.*caso/.test(t))
            return desk.report(
              /lei|fundamento/.test(t),
              t.match(/lei\s*(?:n[º°o.]?\.?\s*)?(\d[.\d]*(?:\/\d{4})?)/)?.[1] ||
                "",
            );
          if (!/^demandas?$/.test(t.trim())) {
            o.textContent = "Buscando evidências…";
            let h = await api("text", { term: d.prompt });
            hits(o, h, d.prompt, true);
            return;
          }
          o.innerHTML = list(
            items
              .filter((x) =>
                /demanda|pendencia/.test(t)
                  ? x.type === "Demanda" && x.status !== "Concluída"
                  : t
                      .split(/\s+/)
                      .every((w) =>
                        norm([x.title, x.notes, x.project, x.area]).includes(w),
                      ),
              )
              .slice(0, 8),
          );
          paint();
        }
      };
      break;
  }
});
document.addEventListener("keydown", (e) => {
  if (
    modal.open &&
    modal.classList.contains("reader") &&
    e.target.tagName !== "INPUT" &&
    ["ArrowRight", "ArrowLeft"].includes(e.key)
  ) {
    let btn = $(
      '#pager [title="' +
        (e.key === "ArrowRight" ? "Próxima" : "Anterior") +
        '"]',
    );
    if (btn) {
      e.preventDefault();
      btn.click();
    }
  }
  if (!modal.open && (e.metaKey || e.ctrlKey) && e.key === "k") {
    e.preventDefault();
    go("Busca");
  }
});
window.addEventListener("resize", () => {
  let input = $("#query");
  if (input)
    input.placeholder = areas.includes(page)
      ? "Buscar em " + page
      : "Buscar processos, documentos e pessoas…";
});
init();
