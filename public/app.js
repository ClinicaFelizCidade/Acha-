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
  av = (f, z = 38) =>
    `<span class="face" style="width:${z}px;height:${z}px;background-position:${((f % 4) * 100) / 3}% ${(Math.floor(f / 4) * 100) / 3}%"></span>`;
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
        409: "Versão alterada ou nome em uso. Confira antes de salvar.",
        403: "Sem permissão ou convite inválido.",
        401: "Confira o nome, a senha e o código.",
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
  paint();
}
modal.onclose = () => {
  clean?.();
  clean = null;
};
async function load() {
  ({ items, people, history, stars } = await api("list"));
}
async function init() {
  let a = await api("me");
  me = a.user;
  providers = a.providers;
  if (!me) {
    root.innerHTML = `<div class="login"><form><img src="logo.svg" width="132"><h1>${a.first ? "Seu espaço na Clínica" : "Boas-vindas"}</h1><p>${a.first ? "Crie a senha de Daylan · IC em Administração." : "Use seu nome de acesso ou ative um convite."}</p>${a.first ? "" : '<label>Nome<input name="name" autocomplete="username"></label>'}<label>Senha · 12 ou mais caracteres<input type="password" name="password" required minlength="12" maxlength="200"></label><label>${a.first ? "Código de instalação · apenas no servidor HTTPS" : "Código de convite · só no primeiro acesso"}<input name="code"></label><button class="primary">${a.first ? "Criar meu espaço" : "Entrar"} ${icon("arrow-right")}</button></form></div>`;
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
  socket = io({ transports: ["websocket"] });
  socket.on("changed", async () => {
    await load();
    if (!modal.open && !$("input:focus")) render();
    else if (
      modal.open &&
      modal.querySelector("[data-a^=pass]") &&
      !find(modal.querySelector("[data-a^=pass]").dataset.a.split(":")[1])
    )
      modal.close();
  });
  socket.on("disconnect", () => {
    if (clean) modal.close();
  });
  render();
  let id = +location.hash.slice(1);
  if (id && find(id)) detail(find(id));
}
const find = (id) => items.find((x) => x.id == id),
  person = (id) => people.find((p) => p.id == id)?.name || "Equipe";
function go(p) {
  page = p;
  q = filter = type = project = "";
  limit = 30;
  render();
  if (p === "Busca") $("#query").focus();
}
const nav = (p, i) => btn("go:" + p, p, i, page === p ? "active" : "");
const search = () =>
  `<form id="search">${icon("search")}<input id="query" autocomplete="off" value="${esc(q)}" aria-label="Buscar" placeholder="${innerWidth < 680 ? "Buscar no Achaí…" : areas.includes(page) ? "Buscar em " + page : "Buscar processos, documentos e pessoas…"}"><kbd>⌘ K</kbd><button aria-label="Pesquisar">${icon("arrow-right")}</button></form>`;
function render() {
  let home = page === "Início",
    idx = areas.indexOf(page);
  root.innerHTML = `<aside><img class="brand" src="logo.svg" alt="Achaí">${nav("Início", "house") + nav("Busca", "search") + nav("Favoritos", "star") + nav("Compartilhados", "users-round") + nav("Reuniões", "video") + nav("Demandas", "circle-check-big")}<small>Áreas</small>${areas
    .slice(0, 5)
    .map((p, i) => nav(p, icons[i]))
    .join(
      "",
    )}<div class="spacer"></div>${nav("Equipe", "contact-round") + btn("settings", "Preferências", "settings-2")}<button class="profile" data-a="settings">${av(me.face)}<div>${esc(me.name)}<sub>${esc(me.role)}</sub></div>${icon("chevrons-up-down")}</button></aside><main><header><div class="flex">${btn("menu", "Menu", "menu", "only mobile")}<img class="seal" src="clinica.webp" alt="">Clínica FelizCidade ${icon("chevron-right")}<b>${page}</b></div><div class="flex">${btn("agent", "Assistente", "sparkles", "soft") + btn("new", "Novo", "plus", "primary")}</div></header><article>${
    home
      ? `<section class="hero"><h1>Olá, ${esc(me.name.split(" ")[0])}!</h1>${search()}</section><header><h2>Áreas de trabalho</h2></header><div class="tiles">${areas
          .slice(0, 5)
          .map(
            (p, i) =>
              `<button data-a="go:${p}" class="tile t${i}">${icon(icons[i])}<strong>${p}</strong>${icon("arrow-up-right")}</button>`,
          )
          .join("")}</div>`
      : `<header><h1>${page}</h1><div class="flex">${page === "Equipe" ? (me.id === 1 || me.role.startsWith("Coordenação") ? btn("invite", "Convidar", "user-plus", "primary") : "") : page === "Reuniões" ? btn("new:Reunião", "Criar reunião", "video", "primary") : idx >= 0 ? btn("new:" + ["Documento", "Mapa", "Visita", "Gleba", "Publicação"][idx], ["Registrar peça", "Medir área", "Registrar visita", "Cadastrar gleba", "Registrar publicação"][idx], "plus", "primary") : ""}</div></header>${page === "Equipe" ? "" : search()}`
  }<div id="content"></div></article></main>`;
  if ($("#search"))
    $("#search").onsubmit = async (e) => {
      e.preventDefault();
      q = $("#query").value.trim();
      if (home) page = "Busca";
      if (q) {
        await api("history", { term: q });
        await load();
      }
      limit = 30;
      render();
    };
  content();
  paint();
}
function row(x) {
  let i = areas.indexOf(x.area);
  return `<div class="row"><button data-a="open:${x.id}"><em class="t${i}">${icon(typeIcons[types.indexOf(x.type)] || "file")}</em><div><b>${esc(x.title)}</b><sub>${esc([x.project, x.area, x.type === "Demanda" ? x.status : x.type].filter(Boolean).join(" · "))}</sub></div></button><time>${esc((x.when || x.date || "").slice(0, 10).split("-").reverse().join("/"))}</time>${btn("star:" + x.id, "Favorito", "star", stars.includes(x.id) ? "only gold" : "only")}</div>`;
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
      '<p>Diretório da Clínica · os convites ativam o acesso individual.</p><div class="team">' +
      names
        .map(
          (n, i) =>
            `<div>${av(i, 84)}<h3>${n}</h3><sub>${roles[i]}</sub><p>${people.some((p) => p.face === i) ? "Conta ativa" : "Sem acesso"}</p></div>`,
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
    }${page === "Mídias e TI" ? links(["Canva", "Adobe", "Instagram"]) + metrics(results) : ""}${page === "Reuniões" ? links(["Meet", "Apresentações"]) : ""}<div id="matches"></div><h3>${results.length} registros</h3>${list(results.slice(0, limit))}${results.length > limit ? btn("more", "Carregar mais", "plus", "soft") : ""}`;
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
      api("text", { term: q }).then((h) => {
        let z = h.filter((y) => allowed.has(y.id) && find(y.id));
        if (z.length) {
          m.innerHTML =
            "<h3>Trechos dos anexos</h3>" +
            z
              .map(
                (y) =>
                  row(find(y.id)) +
                  "<p>" +
                  (/pdf$/i.test(find(y.id).filename)
                    ? "Página " + y.page + " · "
                    : "") +
                  esc(y.snippet) +
                  "</p>",
              )
              .join("");
          paint();
        }
      });
    }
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
    `<form id="edit"><div class="pair"><label>Tipo${select("type", types, t)}</label><label>Área${select("area", areas, area)}</label></div>${input("title", "Título", x.title)}<div class="pair">${input("project", "Caso ou projeto", x.project) + input("when", "Data e hora local", x.when, "datetime-local")}</div><div id="custom"></div><label>Notas e contexto<textarea name="notes">${esc(x.notes)}</textarea></label>${input("source", "Fonte ou referência", x.source) + input("url", "Link HTTPS", x.url, "url")}<label>Arquivo · até 40 MB ${esc(x.filename)}<input name="upload" type="file"></label><h3>Quem pode consultar?</h3><p>Sem seleção, só você. Links do Drive exigem permissão também na origem. Acesso inclui novas versões.</p>${people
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
    x.title,
    `<p>${esc([x.area, x.type, "v" + x.rev, person(x.owner), mine ? (x.shared.length ? "Com " + x.shared.map(person).join(", ") : "Privado") : "Recebido"].join(" · "))}</p><div class="flex wrap">${mine ? btn("edit:" + x.id, "Editar e compartilhar", "share-2", "primary") : ""}${x.type === "Reunião" ? btn("room:" + x.id, "Entrar na sala", "video", "primary") + btn("copy:" + x.id, "Copiar link", "link") : ""}${x.url ? link(x.url, "Abrir fonte") : ""}${x.filename ? link("/api/file/" + x.id, "Baixar arquivo") : ""}${mine && x.rev > 1 ? btn("versions:" + x.id, "Versões", "history") : ""}${btn("pass:" + x.id, "Criar demanda", "send")}</div>${description(x)}${x.geo ? '<div id="map"></div>' : ""}`,
    true,
  );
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
  const present = new Map([["me", me.name]]);
  function attendance(id, n) {
    if (n) present.set(id, n);
    else present.delete(id);
    if ($("#participants"))
      $("#participants").innerHTML = [...present.values()]
        .map(
          (v) =>
            '<div class="flex">' +
            av(people.find((p) => p.name === v)?.face || 0, 38) +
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
  switch (a) {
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
    case "settings":
      show(
        "Preferências",
        `${av(me.face, 74)}<h3>${esc(me.name)}</h3><p>${esc(me.role)}</p><form><label>Aparência${select("theme", ["Claro", "Escuro"], prefs.theme)}</label>${input("agent", "Nome do assistente", prefs.agent || "Achaí")}<label class="flex"><input type="checkbox" name="learn" ${prefs.learn ? "checked" : ""}>Priorizar títulos com termos do meu histórico</label><button class="primary">Salvar</button></form>${links(["Drive", "Docs", "Agenda"])}${btn("out", "Encerrar todas as minhas sessões", "log-out")}`,
      );
      $("dialog form").onsubmit = async (e) => {
        e.preventDefault();
        await api("prefs", Object.fromEntries(new FormData(e.target)));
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
        `<div class="flex">${av(me.face, 60)}<p>Posso recuperar materiais e listar suas pendências.</p></div><form>${select("provider", ["Busca local", ...providers])}<div id="model"></div><textarea name="prompt" required placeholder="Ex. demandas ou nome de um processo"></textarea><button class="primary">Consultar</button></form><div id="output"></div>${links(["Manus"])}`,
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
  if (!modal.open && (e.metaKey || e.ctrlKey) && e.key === "k") {
    e.preventDefault();
    go("Busca");
  }
});
init();
