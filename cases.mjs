// Reference checks, not a repository of statutory text. Never send case terms to public sites.
const rules = [
  [
    "13465",
    "13.465/2017",
    "arts. 9º e 11",
    "Reurb",
    "_ato2015-2018/2017/lei/l13465.htm",
    /reurb|n[uú]cleo urbano informal|regulariza[cç][aã]o fundi[aá]ria urbana/i,
    "A referência a regularização urbana pede verificar se há um núcleo urbano informal. Confirmar ocupação, perímetro, data e modalidade com o município.",
  ],
  [
    "13105",
    "13.105/2015",
    "art. 565",
    "Conflito possessório coletivo",
    "_ato2015-2018/2015/lei/l13105.htm",
    /lit[ií]gio coletivo|reintegra[cç][aã]o de posse|esbulho|a[cç][aã]o possess[oó]ria/i,
    "Uma disputa possessória pode exigir mediação. Confirmar o caráter coletivo, a data da turbação ou do esbulho, o intervalo de ano e dia e a situação da liminar.",
  ],
  [
    "6015",
    "6.015/1973",
    "art. 176",
    "Registro imobiliário",
    "leis/l6015compilada.htm",
    /matr[ií]cula (?:n|do im[oó]vel|imobili)|registro (?:de im[oó]veis|imobili[aá]rio)|cart[oó]rio de registro/i,
    "A identificação registral exige comparar a matrícula com a descrição do imóvel. Conferir certidão atualizada, titularidade, área e confrontações.",
  ],
  [
    "12651",
    "12.651/2012",
    "art. 4º",
    "Proteção ambiental",
    "_ato2011-2014/2012/lei/l12651.htm",
    /preserva[cç][aã]o permanente|mata ciliar|faixa marginal|curso d.[aá]gua/i,
    "Há indício de questão ambiental. Identificar a feição protegida e sua localização, verificar medições, ocupação consolidada, regime urbano e exceções antes de delimitar uma APP.",
  ],
].map(([number, title, article, label, path, test, why]) => ({
  number,
  title,
  article,
  label,
  url: "https://www.planalto.gov.br/ccivil_03/" + path,
  test,
  why,
}));
const work = [
  [
    "Jurídico",
    /intima[cç][aã]o|prazo|liminar|decis[aã]o/i,
    "Localizar o último andamento, conferir prazo, destinatário e prova de resposta.",
  ],
  [
    "Cartografia",
    /coordenadas|georreferenc|pol[ií]gono|memorial descritivo|per[ií]metro/i,
    "Conferir perímetro, sistema de referência, fonte, data e eventual sobreposição.",
  ],
  [
    "Social",
    /fam[ií]lias|moradores|vulnerabilidade|visita t[eé]cnica/i,
    "Validar a visita, a cobertura das famílias e as condições de acesso aos serviços.",
  ],
  [
    "Territorial",
    /gleba|matr[ií]cula|cadeia dominial|titularidade/i,
    "Cruzar a origem da gleba, a cadeia dominial e os limites com a cartografia.",
  ],
];
function cite(id, p, mode, body, i) {
  return {
    id,
    p,
    mode,
    text: body.slice(Math.max(0, i - 86), i + 146).replace(/\s+/g, " "),
  };
}
export function cases({ app, c, sql, identify, audit }) {
  app.post("/api/case", (r, s) => {
    const project = r.body.project;
    if (typeof project !== "string" || !project.trim())
      return s.sendStatus(400);
    const rows = sql(
      "SELECT * FROM items WHERE (owner=? OR id IN (SELECT item FROM grants WHERE uid=?)) AND json_extract(body,'$.project')=?",
    ).all(r.u.id, r.u.id, project);
    if (!rows.length) return s.sendStatus(404);
    const refs = new Map(),
      topics = new Map(),
      steps = new Map(),
      files = [],
      issues = [],
      summary = [];
    let pages = 0,
      empty = 0,
      ocr = 0;
    for (const x of rows) {
      const b = JSON.parse(x.body),
        d = identify(x, r.u);
      const it = d?.doc
        ? c
            .prepare("SELECT p,body,mode FROM sheets WHERE doc=? ORDER BY p")
            .iterate(d.doc)
        : d?.file
          ? sql(
              "SELECT page p,content body,coalesce(method,'texto') mode FROM pages LEFT JOIN extracted USING(file,page) WHERE page>0 AND file=? ORDER BY page",
            ).iterate(d.file)
          : [];
      let count = 0,
        first = false;
      for (const { p, body, mode } of it) {
        count++;
        pages++;
        if (mode === "OCR") ocr++;
        if (!body.trim()) {
          empty++;
          continue;
        }
        const evidence = (i) => cite(x.id, p, mode, body, i);
        for (let m of body.matchAll(
          /\b(lei(?:\s+complementar)?|decreto(?:-lei)?)\s*(federal|estadual|municipal)?\s*(?:n[º°o.]?\.?\s*)?(\d{1,3}(?:\.\d{3})+|\d{1,6})(?:\s*[/\-]\s*(\d{4}|\d{2})\b)?/giu,
        )) {
          let label = m[0].replace(/\s+/g, " "),
            num = m[3].replaceAll(".", ""),
            k = [m[1].toLowerCase(), m[2]?.toLowerCase(), num, m[4]].join("/");
          if (!refs.has(k))
            refs.set(k, { label, num, total: 0, source: evidence(m.index) });
          refs.get(k).total++;
        }
        for (const a of rules) {
          let i = body.search(a.test);
          if (i >= 0 && !topics.has(a.number))
            topics.set(a.number, evidence(i));
        }
        for (const [name, re] of work) {
          let i = body.search(re);
          if (i >= 0 && !steps.has(name)) steps.set(name, evidence(i));
        }
        let j = body.search(/assunto\s*:|trata-se de|objeto\s*:|decido\b/i);
        if (j >= 0 && !first && summary.length < 10) {
          summary.push(evidence(j));
          first = true;
        }
        let k = body.search(
          /aguardando|pendente|aus[eê]ncia de|intime-se|determino|prazo de \d+/i,
        );
        if (k >= 0 && issues.length < 15) issues.push(evidence(k));
      }
      files.push({ id: x.id, count, type: b.type, status: b.status || "" });
    }
    audit(r.u, "triagem do caso");
    s.json({
      files,
      pages,
      empty,
      ocr,
      summary,
      issues,
      refs: [...refs.values()].sort((a, b) => b.total - a.total),
      rules: rules.map(({ test, ...a }) => ({
        ...a,
        source: topics.get(a.number),
      })),
      steps: work.map(([name, re, task]) => ({
        name,
        task,
        source: steps.get(name),
      })),
    });
  });
  app.get("/api/rules", (r, s) => s.json(rules.map(({ test, ...a }) => a)));
}
