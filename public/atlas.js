export async function atlas(ctx, initial) {
  const { $, show, btn, esc, api, find } = ctx;
  const available = ctx.items.filter(
    (x) =>
      x.owner === ctx.me.id &&
      ctx.me.id === 1 &&
      x.type === "Drive" &&
      /\.geojson$/i.test(x.title),
  );
  show(
    "Mesa cartográfica",
    '<div class="atlas"><section><label>Camadas privadas<select id="layers"><option value="">Escolher do acervo</option>' +
      available
        .map(
          (x) => '<option value="' + x.id + '">' + esc(x.title) + "</option>",
        )
        .join("") +
      '</select></label><label>Arquivo local · até 12 MB<input id="atlasFile" type="file" accept=".geojson,.json,.kml,.kmz,.zip"></label><p>Use longitude e latitude WGS84 ou um Shapefile ZIP com projeção. A importação fica nesta janela.</p><div id="legend"></div></section><section><div id="atlasMap"></div><div class="flex wrap">' +
      btn("osm", "Ativar mapa externo", "map") +
      btn("earth", "Abrir no Earth", "globe") +
      btn("extract", "Exportar GeoJSON", "download") +
      '</div><p id="features">Toque em uma feição para ver atributos e medidas aproximadas. Totais somam sobreposições.</p></section></div>',
    true,
  );
  ctx.modal.classList.add("mapdesk");
  const map = L.map("atlasMap", { preferCanvas: true }).setView([-3.1, -60], 9),
    active = [],
    colors = ["#743483", "#147b65", "#b8501e", "#145895"];
  function measure(g) {
    const rad = Math.PI / 180,
      R = 6371008.8;
    let m = 0,
      a = 0;
    function line(coords) {
      let sum = 0;
      for (let j = 1; j < coords.length; j++) {
        let [x, y] = coords[j - 1],
          [u, v] = coords[j];
        m += L.latLng(y, x).distanceTo(L.latLng(v, u));
        sum += (u - x) * rad * (Math.sin(y * rad) + Math.sin(v * rad));
      }
      return (Math.abs(sum) * R * R) / 2;
    }
    function visit(g) {
      if (!g) return;
      if (g.type === "GeometryCollection") return g.geometries.forEach(visit);
      if (g.type.startsWith("Multi"))
        return g.coordinates.forEach((coordinates) =>
          visit({ type: g.type.slice(5), coordinates }),
        );
      if (g.type === "Polygon")
        g.coordinates.forEach((r, i) => (a += (i ? -1 : 1) * line(r)));
      if (g.type === "LineString") line(g.coordinates);
    }
    visit(g);
    const fmt = (n) => n.toLocaleString("pt-BR", { maximumFractionDigits: 3 });
    return [a > 0 ? fmt(a / 10000) + " ha" : "", m ? fmt(m / 1000) + " km" : ""]
      .filter(Boolean)
      .join(" · ");
  }
  function draw(data, name) {
    const color = colors[active.length % colors.length];
    let feats =
      data.type === "FeatureCollection"
        ? data.features
        : [
            data.type === "Feature"
              ? data
              : { type: "Feature", geometry: data, properties: {} },
          ];
    if (!feats.length || feats.length > 30000)
      throw Error("Selecione uma camada com até 30.000 feições.");
    let layer = L.geoJSON(data, {
      style: { color, weight: 2 },
      pointToLayer: (_, p) => L.circleMarker(p, { color, radius: 5 }),
      onEachFeature: (f, l) =>
        l.on("click", () => {
          $("#features").textContent =
            [
              measure(f.geometry),
              Object.entries(f.properties || {})
                .slice(0, 25)
                .map(([k, v]) => k + " · " + String(v).slice(0, 250))
                .join("\n"),
            ]
              .filter(Boolean)
              .join("\n") || "Sem atributos";
        }),
    });
    const b = layer.getBounds();
    if (
      !b.isValid() ||
      b.getSouth() < -90 ||
      b.getNorth() > 90 ||
      b.getWest() < -180 ||
      b.getEast() > 180
    )
      throw Error("Verifique a projeção da camada.");
    layer.addTo(map);
    map.fitBounds(b, { maxZoom: 17 });
    let item = { layer, name },
      el = document.createElement("label");
    active.push(item);
    el.className = "flex";
    el.innerHTML =
      '<input type="checkbox" checked><span>' +
      esc(name) +
      " · " +
      feats.length +
      (feats.length === 1 ? " feição" : " feições") +
      "<br>" +
      measure({
        type: "GeometryCollection",
        geometries: feats.map((f) => f.geometry),
      }) +
      "</span>";
    el.style.borderLeft = "4px solid " + color;
    el.firstChild.onchange = (e) =>
      e.target.checked ? layer.addTo(map) : map.removeLayer(layer);
    $("#legend").append(el);
  }
  async function add(id) {
    if (id) draw(await api("layer/" + id), find(id).title);
  }
  $("#layers").onchange = (e) => add(e.target.value);
  $("#atlasFile").onchange = async (e) => {
    let f = e.target.files[0];
    if (!f) return;
    if (f.size > 12000000) throw Error("Arquivo maior que 12 MB.");
    let ext = f.name.split(".").pop().toLowerCase(),
      buffer = await f.arrayBuffer();
    if (["zip", "kmz"].includes(ext)) {
      const { unzipSync } = await import("/api/zip.js");
      let size = 0,
        count = 0;
      const files = unzipSync(new Uint8Array(buffer), {
        filter: (entry) => {
          if ((size += entry.originalSize) > 40000000 || ++count > 160)
            throw Error("Pacote muito grande.");
          return /\.(shp|dbf|prj|cpg|kml)$/i.test(entry.name);
        },
      });
      if (ext === "zip") {
        let { default: shp } = await import("/api/shp.js");
        const parts = Object.keys(files).filter((k) => /\.shp$/i.test(k));
        if (!parts.length) throw Error("Inclua .shp, .prj e .dbf no ZIP.");
        for (let k of parts) {
          const obj = {};
          for (let path in files)
            if (
              path.slice(0, -4).toLowerCase() === k.slice(0, -4).toLowerCase()
            )
              obj[path.slice(-3).toLowerCase()] = files[path];
          if (!obj.prj || !obj.dbf)
            throw Error("Inclua projeção .prj e tabela .dbf.");
          draw(await shp(obj), k);
        }
        return;
      }
      buffer = files[Object.keys(files).find((k) => /\.kml$/i.test(k))];
    }
    let text = new TextDecoder().decode(buffer);
    if (ext === "kml" || ext === "kmz") {
      const { kml } = await import("/api/kml.js");
      draw(kml(new DOMParser().parseFromString(text, "text/xml")), f.name);
    } else draw(JSON.parse(text), f.name);
  };
  $("[data-a=osm]").onclick = (e) => {
    if (!confirm("O serviço de mapas receberá a região visualizada. Ativar?"))
      return;
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "© OpenStreetMap contributors",
    }).addTo(map);
    e.currentTarget.disabled = true;
  };
  $("[data-a=earth]").onclick = () => {
    let p = map.getCenter();
    if (confirm("Enviar as coordenadas do centro ao Google Earth?"))
      window.open(
        "https://earth.google.com/web/search/" + p.lat + "," + p.lng,
        "_blank",
        "noopener",
      );
  };
  $("[data-a=extract]").onclick = () => {
    let features = active
      .filter((x) => map.hasLayer(x.layer))
      .flatMap((x) => x.layer.toGeoJSON().features);
    if (!features.length) throw Error("Escolha ao menos uma camada.");
    let a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify({ type: "FeatureCollection", features })]),
    );
    a.download = "Achai-camadas.geojson";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2500);
  };
  if (initial) await add(initial);
}
