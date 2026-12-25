(function () {
  "use strict";

  const DATA = window.SLOPELAND_DATA;
  const GIS = window.GIS_IO;
  if (!DATA || !GIS) {
    console.error("缺少 SLOPELAND_DATA 或 GIS_IO 模組");
    return;
  }

  const STORAGE_KEYS = {
    CUSTOM_RECORDS: "ty_slopeland_records_v2",
    STYLES: "ty_slopeland_styles_v2",
    CUTOFF: "ty_slopeland_cutoff_v2",
    SIDEBAR_W: "ty_slopeland_sidebar_w_v2",
    ADMIN_SESSION: "ty_slopeland_admin_0401",
  };

  const CRS_META = {
    TWD97: {
      key: "TWD97",
      epsg: "EPSG:3826",
      label: "TWD97 (EPSG:3826)",
      defaultBasemap: "nlsc_emap",
    },
    WGS84: {
      key: "WGS84",
      epsg: "EPSG:4326",
      label: "WGS84 (EPSG:4326)",
      defaultBasemap: "google_hybrid",
    },
    TWD67: {
      key: "TWD67",
      epsg: "EPSG:3828",
      label: "TWD67 (EPSG:3828)",
      defaultBasemap: "nlsc_photo_mix",
    },
  };

  // 最新年度底圖定義（明確標示座標系統，新增 Google 各版底圖）
  const BASEMAP_DEFS = [
    {
      id: "nlsc_emap",
      name: "國土測繪中心 臺灣通用電子地圖（最新版）",
      nativeCrs: "TWD97 (EPSG:3826)",
      tileCrs: "EPSG:3857",
      crsNote: "原生基準：TWD97 (EPSG:3826)｜圖磚：EPSG:3857｜最新年度持續更新",
      layers: [
        {
          url: "https://wmts.nlsc.gov.tw/wmts/EMAP/default/GoogleMapsCompatible/{z}/{y}/{x}",
          opts: { maxNativeZoom: 19, maxZoom: 21, attribution: "© 內政部國土測繪中心" },
        },
      ],
    },
    {
      id: "nlsc_photo_mix",
      name: "國土測繪中心 最新正射影像＋透明路網",
      nativeCrs: "TWD97 (EPSG:3826)",
      tileCrs: "EPSG:3857",
      crsNote: "原生基準：TWD97 (EPSG:3826)｜圖磚：EPSG:3857｜最新正射影像疊合道路門牌",
      layers: [
        {
          url: "https://wmts.nlsc.gov.tw/wmts/PHOTO2/default/GoogleMapsCompatible/{z}/{y}/{x}",
          opts: { maxNativeZoom: 19, maxZoom: 21, attribution: "© 內政部國土測繪中心" },
        },
        {
          url: "https://wmts.nlsc.gov.tw/wmts/EMAP2/default/GoogleMapsCompatible/{z}/{y}/{x}",
          opts: { maxNativeZoom: 19, maxZoom: 21 },
        },
      ],
    },
    {
      id: "google_hybrid",
      name: "Google 地圖（最新衛星混合＋道路地名）",
      nativeCrs: "WGS84 (EPSG:4326)",
      tileCrs: "EPSG:3857",
      crsNote: "原生基準：WGS84 (EPSG:4326)｜圖磚：EPSG:3857｜Google 最新年度衛星與路網",
      layers: [
        {
          url: "https://mt1.google.com/vt/lyrs=y&hl=zh-TW&x={x}&y={y}&z={z}",
          opts: { maxNativeZoom: 20, maxZoom: 21, attribution: "© Google Maps" },
        },
      ],
    },
    {
      id: "google_streets",
      name: "Google 地圖（最新一般街道圖）",
      nativeCrs: "WGS84 (EPSG:4326)",
      tileCrs: "EPSG:3857",
      crsNote: "原生基準：WGS84 (EPSG:4326)｜圖磚：EPSG:3857｜Google 最新街道向量圖磚",
      layers: [
        {
          url: "https://mt1.google.com/vt/lyrs=m&hl=zh-TW&x={x}&y={y}&z={z}",
          opts: { maxNativeZoom: 20, maxZoom: 21, attribution: "© Google Maps" },
        },
      ],
    },
    {
      id: "google_sat",
      name: "Google 純衛星影像（最新無字版）",
      nativeCrs: "WGS84 (EPSG:4326)",
      tileCrs: "EPSG:3857",
      crsNote: "原生基準：WGS84 (EPSG:4326)｜圖磚：EPSG:3857｜Google 最新純衛星影像",
      layers: [
        {
          url: "https://mt1.google.com/vt/lyrs=s&hl=zh-TW&x={x}&y={y}&z={z}",
          opts: { maxNativeZoom: 20, maxZoom: 21, attribution: "© Google Maps" },
        },
      ],
    },
    {
      id: "google_terrain",
      name: "Google 地形等高線地圖（最新版）",
      nativeCrs: "WGS84 (EPSG:4326)",
      tileCrs: "EPSG:3857",
      crsNote: "原生基準：WGS84 (EPSG:4326)｜圖磚：EPSG:3857｜Google 等高線地形暈渲",
      layers: [
        {
          url: "https://mt1.google.com/vt/lyrs=p&hl=zh-TW&x={x}&y={y}&z={z}",
          opts: { maxNativeZoom: 18, maxZoom: 21, attribution: "© Google Maps" },
        },
      ],
    },
    {
      id: "osm",
      name: "OpenStreetMap 開放街圖（最新即時圖資）",
      nativeCrs: "WGS84 (EPSG:4326)",
      tileCrs: "EPSG:3857",
      crsNote: "原生基準：WGS84 (EPSG:4326)｜圖磚：EPSG:3857｜OSM 全球即時更新圖磚",
      layers: [
        {
          url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
          opts: { maxNativeZoom: 19, maxZoom: 21, attribution: "© OpenStreetMap contributors" },
        },
      ],
    },
  ];

  // 可多層疊加之地段、地籍、使用分區、國土利用現況圖層（最新 NLSC WMTS）
  const OVERLAY_DEFS = [
    {
      id: "LANDSECT",
      name: "地段外圍圖（段籍界線・段名對照）",
      sub: "國土測繪中心最新地段界線（原生 TWD97）",
      url: "https://wmts.nlsc.gov.tw/wmts/LANDSECT/default/GoogleMapsCompatible/{z}/{y}/{x}",
      maxNativeZoom: 18,
      defaultOpacity: 0.85,
    },
    {
      id: "LAND_OPENDATA",
      name: "公有土地地籍圖（地籍經界線）",
      sub: "國土測繪中心最新開放地籍經界（放大至 Zoom 15+ 檢視）",
      url: "https://wmts.nlsc.gov.tw/wmts/LAND_OPENDATA/default/GoogleMapsCompatible/{z}/{y}/{x}",
      maxNativeZoom: 19,
      defaultOpacity: 0.8,
    },
    {
      id: "nURBAN1",
      name: "非都市土地使用分區圖",
      sub: "山坡地保育區、特定農業區、森林區等最新劃定範圍",
      url: "https://wmts.nlsc.gov.tw/wmts/nURBAN1/default/GoogleMapsCompatible/{z}/{y}/{x}",
      maxNativeZoom: 17,
      defaultOpacity: 0.62,
    },
    {
      id: "nURBAN2",
      name: "非都市土地使用地類別圖",
      sub: "農牧、林業、丙／丁種建築、國土保安、殯葬用地編定",
      url: "https://wmts.nlsc.gov.tw/wmts/nURBAN2/default/GoogleMapsCompatible/{z}/{y}/{x}",
      maxNativeZoom: 17,
      defaultOpacity: 0.62,
    },
    {
      id: "LUIMAP",
      name: "國土利用現況調查成果圖（最新版）",
      sub: "最新一期三級土地利用分類（農業／森林／建地／裸露地）",
      url: "https://wmts.nlsc.gov.tw/wmts/LUIMAP/default/GoogleMapsCompatible/{z}/{y}/{x}",
      maxNativeZoom: 18,
      defaultOpacity: 0.62,
    },
    {
      id: "TOPO01K",
      name: "1/1000 都市計畫地形參考圖",
      sub: "都市計畫區（含保護區、農業區細部界線與建物輪廓）",
      url: "https://maps.nlsc.gov.tw/wmtsTOPO01K/TOPO01K_O01/default/GoogleMapsCompatible/{z}/{y}/{x}",
      maxNativeZoom: 19,
      defaultOpacity: 0.75,
    },
    {
      id: "B5000",
      name: "1/5000 基本地形圖（含等高線）",
      sub: "坡度判讀、山脊山谷等高線與高程點位對照",
      url: "https://wmts.nlsc.gov.tw/wmts/B5000/default/GoogleMapsCompatible/{z}/{y}/{x}",
      maxNativeZoom: 17,
      defaultOpacity: 0.68,
    },
    {
      id: "GeoSensitive",
      name: "地質敏感區（山崩與地滑敏感區）",
      sub: "經濟部地調所公告地質敏感區範圍",
      url: "https://wmts.nlsc.gov.tw/wmts/GeoSensitive/default/GoogleMapsCompatible/{z}/{y}/{x}",
      maxNativeZoom: 16,
      defaultOpacity: 0.68,
    },
    {
      id: "Village",
      name: "鄉鎮市區及村里界線圖",
      sub: "行政區與村里名稱邊界",
      url: "https://wmts.nlsc.gov.tw/wmts/Village/default/GoogleMapsCompatible/{z}/{y}/{x}",
      maxNativeZoom: 18,
      defaultOpacity: 0.85,
    },
  ];

  const DEFAULT_LAYER_STYLES = {
    cases: { label: "相關案件（8大違規／開發）", color: "#2F4B6E", size: 8, shape: "pin" },
    t1: { label: "1. 違規點（水保署列管）", color: "#A63A3A", size: 7, shape: "diamond" },
    t2: { label: "2. 違規變異點（比對確認）", color: "#C26B38", size: 7, shape: "target" },
    t3: { label: "3. 疑似違規變異點", color: "#B88B32", size: 6, shape: "circle" },
    t4: { label: "4. 通報變異點", color: "#4A789C", size: 5, shape: "hollow" },
  };

  const SHAPE_OPTIONS = [
    { value: "circle", label: "實心圓點" },
    { value: "hollow", label: "空心圓圈" },
    { value: "target", label: "雙圈同心標靶" },
    { value: "diamond", label: "菱形" },
    { value: "square", label: "方形" },
    { value: "triangle", label: "正三角形" },
    { value: "hexagon", label: "六角形" },
    { value: "star", label: "星形" },
    { value: "pin", label: "水滴地標" },
  ];

  const MINERAL_SWATCHES = [
    "#2F4B6E",
    "#A63A3A",
    "#C26B38",
    "#B88B32",
    "#4A789C",
    "#3D6B52",
    "#7A496B",
    "#5C5346",
  ];

  const DISTRICT_VIEWS = {
    TARGET3: { center: [24.855, 121.31], zoom: 11 },
    龍潭區: { center: [24.844, 121.208], zoom: 13 },
    復興區: { center: [24.768, 121.365], zoom: 12 },
    龜山區: { center: [25.016, 121.356], zoom: 13 },
    ALL: { center: [24.885, 121.275], zoom: 11 },
  };

  const CODE_MAP = {};
  (DATA.violationCodes || []).forEach((vc) => {
    CODE_MAP[vc.code] = vc;
  });

  // ==================== APPLICATION STATE ====================
  const state = {
    crs: "TWD97",
    basemapId: "nlsc_emap",
    basemapOpacity: 1.0,
    district: "TARGET3",
    year: "ALL",
    code: "ALL",
    search: "",
    onlyAll3Yr: false,
    t4AllMother: false,
    listMode: "cases", // "cases" | "all3yr"
    showLayers: {
      cases: true,
      t1: true,
      t2: true,
      t3: true,
      t4: true,
      poly: true,
    },
    styles: loadSavedStyles(),
    isAdmin: sessionStorage.getItem(STORAGE_KEYS.ADMIN_SESSION) === "1",
    cutoffText:
      localStorage.getItem(STORAGE_KEYS.CUTOFF) ||
      DATA.meta?.dataCutoff ||
      "115年第11期（衛星通報至115年第12期／跨季第4季）",
    customRecords: loadSavedRecords(),
    activeOverlays: {}, // id -> { enabled, opacity, tileLayer }
    importedLayers: [], // { id, name, kind, crs, visible, opacity, color, leafletLayer, bounds }
    pickingCoord: false,
    lastFiltered: null,
  };

  function loadSavedStyles() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.STYLES);
      if (!raw) return JSON.parse(JSON.stringify(DEFAULT_LAYER_STYLES));
      const parsed = JSON.parse(raw);
      const merged = JSON.parse(JSON.stringify(DEFAULT_LAYER_STYLES));
      Object.keys(merged).forEach((k) => {
        if (parsed[k]) {
          merged[k].color = parsed[k].color || merged[k].color;
          merged[k].size = Number(parsed[k].size) || merged[k].size;
          merged[k].shape = parsed[k].shape || merged[k].shape;
        }
      });
      return merged;
    } catch (_) {
      return JSON.parse(JSON.stringify(DEFAULT_LAYER_STYLES));
    }
  }

  function loadSavedRecords() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.CUSTOM_RECORDS);
      return raw ? JSON.parse(raw) : [];
    } catch (_) {
      return [];
    }
  }

  function saveCustomRecords() {
    try {
      localStorage.setItem(STORAGE_KEYS.CUSTOM_RECORDS, JSON.stringify(state.customRecords));
    } catch (_) {}
  }

  // ==================== CUSTOM CANVAS SHAPE MARKER (60FPS FOR 3,800+ POINTS) ====================
  function drawShapePath(ctx, shape, x, y, r) {
    ctx.beginPath();
    if (shape === "diamond") {
      const d = r * 1.25;
      ctx.moveTo(x, y - d);
      ctx.lineTo(x + d, y);
      ctx.lineTo(x, y + d);
      ctx.lineTo(x - d, y);
      ctx.closePath();
    } else if (shape === "square") {
      const s = r * 0.95;
      ctx.rect(x - s, y - s, s * 2, s * 2);
    } else if (shape === "triangle") {
      const t = r * 1.3;
      ctx.moveTo(x, y - t);
      ctx.lineTo(x + t * 0.95, y + t * 0.8);
      ctx.lineTo(x - t * 0.95, y + t * 0.8);
      ctx.closePath();
    } else if (shape === "hexagon") {
      const h = r * 1.15;
      for (let i = 0; i < 6; i++) {
        const ang = (Math.PI / 3) * i - Math.PI / 6;
        const px = x + h * Math.cos(ang);
        const py = y + h * Math.sin(ang);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else if (shape === "star") {
      const outer = r * 1.35;
      const inner = r * 0.6;
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? outer : inner;
        const ang = (Math.PI / 5) * i - Math.PI / 2;
        const px = x + rad * Math.cos(ang);
        const py = y + rad * Math.sin(ang);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else if (shape === "pin") {
      const pr = r * 1.05;
      ctx.arc(x, y - pr * 0.35, pr * 0.85, Math.PI * 0.85, Math.PI * 0.15, false);
      ctx.lineTo(x, y + pr * 1.25);
      ctx.closePath();
    } else {
      ctx.arc(x, y, r, 0, Math.PI * 2);
    }
  }

  L.Canvas.include({
    _updateCustomShapeMarker: function (layer) {
      if (!this._drawing || layer._empty()) return;
      const p = layer._point;
      const ctx = this._ctx;
      const opts = layer.options;
      const r = Math.max(opts.radius || 6, 2.5);
      const shape = opts.shape || "circle";
      const color = opts.color || "#2F4B6E";

      this._drawnLayers[layer._leaflet_id] = layer;
      ctx.save();

      // 連續三年違規外圈紫鳶色雙環標記
      if (opts.all3Yr) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 4.5, 0, Math.PI * 2);
        ctx.strokeStyle = "#7A496B";
        ctx.lineWidth = 1.8;
        ctx.fillStyle = "rgba(122, 73, 107, 0.14)";
        ctx.fill();
        ctx.stroke();
      }

      if (shape === "hollow") {
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
        ctx.fill();
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = color;
        ctx.stroke();
      } else if (shape === "target") {
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 1.8, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255, 255, 255, 0.82)";
        ctx.fill();
        ctx.lineWidth = 1.7;
        ctx.strokeStyle = color;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(2, r * 0.55), 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
      } else {
        drawShapePath(ctx, shape, p.x, p.y, r);
        ctx.fillStyle = color;
        ctx.globalAlpha = opts.fillOpacity ?? 0.9;
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.lineWidth = 1.25;
        ctx.strokeStyle = "#FFFFFF";
        ctx.stroke();

        if (shape === "pin") {
          ctx.beginPath();
          ctx.arc(p.x, p.y - r * 0.38, Math.max(1.6, r * 0.3), 0, Math.PI * 2);
          ctx.fillStyle = "#FFFFFF";
          ctx.fill();
        }
      }

      ctx.restore();
    },
  });

  const CustomShapeMarker = L.CircleMarker.extend({
    _updatePath: function () {
      if (this._renderer && this._renderer._updateCustomShapeMarker) {
        this._renderer._updateCustomShapeMarker(this);
      } else {
        L.CircleMarker.prototype._updatePath.call(this);
      }
    },
  });

  function renderSvgPreview(shape, color) {
    const c = color || "#2F4B6E";
    if (shape === "hollow") {
      return `<svg width="14" height="14" viewBox="0 0 16 16"><circle cx="8" cy="8" r="5" fill="#fff" stroke="${c}" stroke-width="2.2"/></svg>`;
    }
    if (shape === "target") {
      return `<svg width="14" height="14" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="#fff" stroke="${c}" stroke-width="1.8"/><circle cx="8" cy="8" r="2.8" fill="${c}"/></svg>`;
    }
    if (shape === "diamond") {
      return `<svg width="14" height="14" viewBox="0 0 16 16"><polygon points="8,1.5 14.5,8 8,14.5 1.5,8" fill="${c}"/></svg>`;
    }
    if (shape === "square") {
      return `<svg width="14" height="14" viewBox="0 0 16 16"><rect x="2.5" y="2.5" width="11" height="11" rx="1.5" fill="${c}"/></svg>`;
    }
    if (shape === "triangle") {
      return `<svg width="14" height="14" viewBox="0 0 16 16"><polygon points="8,2 14.5,13.5 1.5,13.5" fill="${c}"/></svg>`;
    }
    if (shape === "hexagon") {
      return `<svg width="14" height="14" viewBox="0 0 16 16"><polygon points="8,1.5 13.8,4.7 13.8,11.3 8,14.5 2.2,11.3 2.2,4.7" fill="${c}"/></svg>`;
    }
    if (shape === "star") {
      return `<svg width="14" height="14" viewBox="0 0 16 16"><polygon points="8,1.2 9.9,5.6 14.7,6.1 11.1,9.3 12.1,14 8,11.6 3.9,14 4.9,9.3 1.3,6.1 6.1,5.6" fill="${c}"/></svg>`;
    }
    if (shape === "pin") {
      return `<svg width="14" height="14" viewBox="0 0 16 16"><path d="M8 1.5C5.1 1.5 2.8 3.8 2.8 6.6C2.8 10.2 8 14.8 8 14.8C8 14.8 13.2 10.2 13.2 6.6C13.2 3.8 10.9 1.5 8 1.5Z" fill="${c}"/><circle cx="8" cy="6.4" r="2" fill="#fff"/></svg>`;
    }
    return `<svg width="14" height="14" viewBox="0 0 16 16"><circle cx="8" cy="8" r="5.5" fill="${c}"/></svg>`;
  }

  // ==================== LEAFLET MAP INITIALIZATION ====================
  const canvasRenderer = L.canvas({ padding: 0.35 });
  const map = L.map("map", {
    center: DISTRICT_VIEWS.TARGET3.center,
    zoom: DISTRICT_VIEWS.TARGET3.zoom,
    zoomControl: false,
    preferCanvas: true,
    renderer: canvasRenderer,
  });

  L.control.zoom({ position: "topright" }).addTo(map);
  L.control.scale({ position: "bottomleft", imperial: false }).addTo(map);

  // 建立圖層分層 Pane，確保疊加順序：底圖 < WMTS地籍分區疊圖 < 自訂匯入影像/向量 < 變異多邊形 < 各級點位
  map.createPane("basemapPane");
  map.getPane("basemapPane").style.zIndex = 200;
  map.createPane("nlscOverlayPane");
  map.getPane("nlscOverlayPane").style.zIndex = 340;
  map.createPane("importedRasterPane");
  map.getPane("importedRasterPane").style.zIndex = 360;

  let activeBasemapTileLayers = [];
  const polyGroup = L.layerGroup().addTo(map);
  const t4Group = L.layerGroup().addTo(map);
  const t3Group = L.layerGroup().addTo(map);
  const t2Group = L.layerGroup().addTo(map);
  const t1Group = L.layerGroup().addTo(map);
  const casesGroup = L.layerGroup().addTo(map);
  const importedGroup = L.layerGroup().addTo(map);

  let activePopupContext = null; // 切換座標系或管理者模式時即時重繪開啟中的 Popup

  // ==================== COORDINATE FORMATTING HELPERS ====================
  function escHtml(s) {
    return String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getCoordsInCrs(item, crsKey) {
    const k = crsKey || state.crs;
    if (k === "TWD97") {
      const x = item.e97 ?? GIS.fromWgs84(item.lng, item.lat, "TWD97")[0];
      const y = item.n97 ?? GIS.fromWgs84(item.lng, item.lat, "TWD97")[1];
      return {
        badge: "TWD97 (EPSG:3826)",
        shortBadge: "TWD97",
        display: `E ${Math.round(x).toLocaleString()} , N ${Math.round(y).toLocaleString()} m`,
        copyText: `${Math.round(x)}, ${Math.round(y)}`,
        x,
        y,
      };
    }
    if (k === "TWD67") {
      const x = item.e67 ?? GIS.fromWgs84(item.lng, item.lat, "TWD67")[0];
      const y = item.n67 ?? GIS.fromWgs84(item.lng, item.lat, "TWD67")[1];
      return {
        badge: "TWD67 (EPSG:3828)",
        shortBadge: "TWD67",
        display: `E ${Math.round(x).toLocaleString()} , N ${Math.round(y).toLocaleString()} m`,
        copyText: `${Math.round(x)}, ${Math.round(y)}`,
        x,
        y,
      };
    }
    return {
      badge: "WGS84 (EPSG:4326)",
      shortBadge: "WGS84",
      display: `${Number(item.lat).toFixed(6)}°N , ${Number(item.lng).toFixed(6)}°E`,
      copyText: `${Number(item.lat).toFixed(6)}, ${Number(item.lng).toFixed(6)}`,
      x: Number(item.lng),
      y: Number(item.lat),
    };
  }

  function formatLatLngHud(lat, lng) {
    if (state.crs === "WGS84") {
      return `${lat.toFixed(6)}°N , ${lng.toFixed(6)}°E`;
    }
    const [x, y] = GIS.fromWgs84(lng, lat, state.crs);
    return `E ${x.toFixed(1)} , N ${y.toFixed(1)} m`;
  }

  function updateHudAndExtLinks(latlng) {
    const pt = latlng || map.getCenter();
    document.getElementById("hud-crs-badge").textContent = CRS_META[state.crs].label;
    document.getElementById("hud-coords").textContent = formatLatLngHud(pt.lat, pt.lng);

    const c = map.getCenter();
    const z = Math.max(14, Math.min(18, map.getZoom()));
    const atisEl = document.getElementById("ext-atis");
    if (atisEl) {
      atisEl.href = `https://gis.asrs.gov.tw/atisweb/@${c.lng.toFixed(6)},${c.lat.toFixed(6)},${z}z`;
    }
    const centerLbl = document.getElementById("ext-center-label");
    if (centerLbl) {
      centerLbl.textContent =
        state.crs === "WGS84"
          ? `${c.lat.toFixed(4)}, ${c.lng.toFixed(4)}`
          : (() => {
              const [cx, cy] = GIS.fromWgs84(c.lng, c.lat, state.crs);
              return `${state.crs}: ${Math.round(cx)}, ${Math.round(cy)}`;
            })();
    }
  }

  map.on("mousemove", (e) => updateHudAndExtLinks(e.latlng));
  map.on("moveend", () => {
    updateHudAndExtLinks();
    renderPolygonsOnly();
  });

  // ==================== BASEMAP & OVERLAY MANAGEMENT ====================
  function setBasemap(basemapId) {
    const def = BASEMAP_DEFS.find((b) => b.id === basemapId) || BASEMAP_DEFS[0];
    state.basemapId = def.id;

    activeBasemapTileLayers.forEach((tl) => map.removeLayer(tl));
    activeBasemapTileLayers = def.layers.map((ldef) => {
      const tl = L.tileLayer(ldef.url, {
        ...ldef.opts,
        pane: "tilePane",
        opacity: state.basemapOpacity,
      });
      tl.addTo(map);
      return tl;
    });

    const tagEl = document.getElementById("active-basemap-crs-tag");
    if (tagEl) tagEl.textContent = `原生 ${def.nativeCrs}`;
    renderBasemapListUI();
  }

  function renderBasemapListUI() {
    const box = document.getElementById("basemap-list");
    if (!box) return;
    box.innerHTML = BASEMAP_DEFS.map(
      (b) => `
      <label class="bm-item ${state.basemapId === b.id ? "active" : ""}">
        <input type="radio" name="basemap-radio" value="${b.id}" ${state.basemapId === b.id ? "checked" : ""} />
        <div class="bm-info">
          <div class="bm-title">${escHtml(b.name)}</div>
          <div class="bm-crs">${escHtml(b.crsNote)}</div>
        </div>
      </label>`
    ).join("");

    box.querySelectorAll('input[name="basemap-radio"]').forEach((inp) => {
      inp.addEventListener("change", () => setBasemap(inp.value));
    });
  }

  function initOverlaysUI() {
    const box = document.getElementById("overlay-list");
    if (!box) return;

    OVERLAY_DEFS.forEach((ov) => {
      state.activeOverlays[ov.id] = {
        enabled: false,
        opacity: ov.defaultOpacity,
        tileLayer: null,
      };
    });

    box.innerHTML = OVERLAY_DEFS.map((ov) => {
      const pct = Math.round(ov.defaultOpacity * 100);
      return `
        <div class="ov-item" data-ovid="${ov.id}">
          <div class="ov-top">
            <label class="ov-label">
              <input type="checkbox" class="ov-chk" data-ovid="${ov.id}" />
              <span>${escHtml(ov.name)}</span>
            </label>
            <span class="mono-val" id="ov-val-${ov.id}">${pct}%</span>
          </div>
          <div class="ov-sub">${escHtml(ov.sub)}</div>
          <div class="ov-slider">
            <span class="hint-inline">透明度</span>
            <input type="range" class="ov-rng" data-ovid="${ov.id}" min="10" max="100" value="${pct}" />
          </div>
        </div>`;
    }).join("");

    box.querySelectorAll(".ov-chk").forEach((chk) => {
      chk.addEventListener("change", () => {
        const id = chk.dataset.ovid;
        toggleNlscOverlay(id, chk.checked);
      });
    });

    box.querySelectorAll(".ov-rng").forEach((rng) => {
      rng.addEventListener("input", () => {
        const id = rng.dataset.ovid;
        const op = Number(rng.value) / 100;
        document.getElementById(`ov-val-${id}`).textContent = `${rng.value}%`;
        const entry = state.activeOverlays[id];
        if (entry) {
          entry.opacity = op;
          if (entry.tileLayer) entry.tileLayer.setOpacity(op);
        }
      });
    });
  }

  function toggleNlscOverlay(id, enabled) {
    const def = OVERLAY_DEFS.find((d) => d.id === id);
    const entry = state.activeOverlays[id];
    if (!def || !entry) return;
    entry.enabled = enabled;
    if (enabled) {
      if (!entry.tileLayer) {
        entry.tileLayer = L.tileLayer(def.url, {
          pane: "nlscOverlayPane",
          maxNativeZoom: def.maxNativeZoom,
          maxZoom: 21,
          opacity: entry.opacity,
        });
      }
      entry.tileLayer.setOpacity(entry.opacity);
      entry.tileLayer.addTo(map);
    } else if (entry.tileLayer) {
      map.removeLayer(entry.tileLayer);
    }
  }

  // ==================== CRS SWITCHING (ENTRY GATE & TOPBAR) ====================
  function applyCrsSelection(crsKey, alsoSwitchBasemap) {
    if (!CRS_META[crsKey]) return;
    state.crs = crsKey;

    document.querySelectorAll("#crs-seg .seg-item").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.crs === crsKey);
    });

    const expLbl = document.getElementById("export-crs-label");
    if (expLbl) expLbl.textContent = CRS_META[crsKey].label;

    const addCrsSel = document.getElementById("add-crs");
    if (addCrsSel) {
      addCrsSel.value = crsKey;
      syncAddFormCoordLabels();
    }

    if (alsoSwitchBasemap) {
      setBasemap(CRS_META[crsKey].defaultBasemap);
    }

    updateHudAndExtLinks();
    renderRecordsSidebarList();

    // 若地圖上有正在開啟的點位彈窗，同步更新其座標系標籤與座標數值
    if (activePopupContext && map.hasLayer(activePopupContext.marker)) {
      activePopupContext.marker.setPopupContent(activePopupContext.renderFn());
    }
  }

  // ==================== DATA FILTERING & UNIFIED RECORD NORMALIZATION ====================
  function getMergedDatasets() {
    const customCases = [];
    const customOvp = [];
    const customCp = [];

    state.customRecords.forEach((r) => {
      if (r.recordKind === "case") customCases.push(r);
      else if (r.recordKind === "違規點") customOvp.push(r);
      else customCp.push(r);
    });

    return {
      cases: [...customCases, ...(DATA.curatedCases || [])],
      ovp: [...customOvp, ...(DATA.officialViolationPoints || [])],
      cp: [...customCp, ...(DATA.changePoints || [])],
    };
  }

  function matchDistrict(district) {
    if (state.district === "ALL") return true;
    if (state.district === "TARGET3") {
      return district === "龍潭區" || district === "復興區" || district === "龜山區";
    }
    return district === state.district;
  }

  function matchYear(yrRaw) {
    if (state.year === "ALL") return true;
    const clean = String(yrRaw || "").replace("年", "");
    return clean === state.year;
  }

  function matchCode(codeRaw) {
    if (state.code === "ALL") return true;
    if (state.code === "NON_CODE") {
      return codeRaw === "policy" || codeRaw === "tender" || codeRaw === "none" || !CODE_MAP[codeRaw];
    }
    return String(codeRaw) === state.code;
  }

  function matchSearch(haystack) {
    if (!state.search) return true;
    return haystack.toLowerCase().includes(state.search.toLowerCase());
  }

  function getCodeDisplay(code) {
    if (CODE_MAP[code]) return `代號 ${code}｜${CODE_MAP[code].name}`;
    if (code === "policy") return "土地編定／政策";
    if (code === "tender") return "工程與治理標案";
    if (code === "01a") return "代號 01a｜違規農業";
    if (!code || code === "none") return "一般通報／未涉8大代號";
    return `代號 ${code}`;
  }

  function ensureY3(item) {
    const def = {
      "113": { v: false, c: "none", t: "未違規" },
      "114": { v: false, c: "none", t: "未違規" },
      "115": { v: false, c: "none", t: "未違規" },
    };
    if (!item.y3) return def;
    ["113", "114", "115"].forEach((yr) => {
      if (item.y3[yr]) {
        def[yr] = {
          v: Boolean(item.y3[yr].v),
          c: item.y3[yr].c || "none",
          t: item.y3[yr].t || (item.y3[yr].v ? "違規列管" : "未違規"),
        };
      }
    });
    return def;
  }

  // ==================== POPUP HTML BUILDER (CONCISE + CRS + 3-YEAR + EXT LINKS + ADMIN) ====================
  function buildY3TableHtml(item) {
    const y3 = ensureY3(item);
    return `
      <div class="pop-y3-box">
        <div class="pop-y3-title">113–115 近三年違規狀態追蹤</div>
        <table class="pop-y3-table">
          <tbody>
            ${["113", "114", "115"]
              .map((yr) => {
                const cell = y3[yr];
                const cls = cell.v ? "pop-y3-viol" : "pop-y3-ok";
                return `<tr>
                  <td class="pop-y3-yr">${yr}年</td>
                  <td class="${cls}">${escHtml(cell.t)}</td>
                </tr>`;
              })
              .join("")}
          </tbody>
        </table>
      </div>`;
  }

  function buildExternalCadastralButtons(lat, lng, copyLotStr, primaryUrl) {
    const atisUrl = `https://gis.asrs.gov.tw/atisweb/@${Number(lng).toFixed(6)},${Number(lat).toFixed(6)},17z`;
    const copyAttr = copyLotStr ? `data-copy-lot="${escHtml(copyLotStr)}"` : "";
    return `
      <div class="pop-ext-bar">
        ${
          primaryUrl
            ? `<a href="${escHtml(primaryUrl)}" target="_blank" rel="noopener" class="gh-btn gh-btn-sm gh-btn-primary">開啟案件網址 ↗</a>`
            : ""
        }
        ${
          copyLotStr
            ? `<button type="button" class="gh-btn gh-btn-sm js-copy-lot" ${copyAttr}>複製地段號</button>`
            : ""
        }
        <a href="${atisUrl}" target="_blank" rel="noopener" class="gh-btn gh-btn-sm" title="開啟航測及遙測分署平臺定位此點">航遙測影像</a>
        <a href="https://maps.nlsc.gov.tw/T09/mapshow.action" target="_blank" rel="noopener" class="gh-btn gh-btn-sm">測繪雲地籍</a>
        <a href="https://landuse.tycg.gov.tw/sys/querylanduse/querylanduse.aspx" target="_blank" rel="noopener" class="gh-btn gh-btn-sm">桃園分區</a>
        <a href="https://taobao.tycg.gov.tw/Normal#" target="_blank" rel="noopener" class="gh-btn gh-btn-sm">桃寶網</a>
        <a href="https://easymap.moi.gov.tw/Index" target="_blank" rel="noopener" class="gh-btn gh-btn-sm">便民地籍</a>
        <a href="https://www.land.tycg.gov.tw/chaspx/SQry4.aspx/14" target="_blank" rel="noopener" class="gh-btn gh-btn-sm">新舊地號</a>
      </div>`;
  }

  function buildAdminBoxHtml(adminRef) {
    if (!state.isAdmin || !adminRef) return "";
    return `
      <div class="pop-admin-box">
        <strong>管理者參照出處（僅 0401 模式顯示）</strong>
        <div>${escHtml(adminRef)}</div>
      </div>`;
  }

  function buildPopupHtmlForCase(c) {
    const cr = getCoordsInCrs(c, state.crs);
    return `
      <div>
        <div class="pop-top">
          <div class="rec-badges">
            <span class="tag tag-code">相關案件｜${escHtml(getCodeDisplay(c.code))}</span>
            ${c.all3Yr ? '<span class="tag tag-3yr">連續三年違規</span>' : ""}
          </div>
          <span class="tag">${escHtml(c.year)}</span>
        </div>
        <h4 class="pop-title">${escHtml(c.title)}</h4>
        <div class="pop-kv">
          <span class="pop-k">行政區位</span>
          <span class="pop-v">${escHtml(c.district)}｜${escHtml(c.locationLabel || "")}</span>
          <span class="pop-k">涉及面積</span>
          <span class="pop-v">${c.areaM2 ? `${Number(c.areaM2).toLocaleString()} ㎡` : "政策／區域案件"}</span>
          <span class="pop-k">資料來源</span>
          <span class="pop-v">${escHtml(c.sourceName || c.sourceType || "公開案件")}</span>
        </div>
        <div class="pop-crs-box">
          <div class="pop-crs-head">
            <span>座標系統：${escHtml(cr.badge)}</span>
            <button type="button" class="link-btn js-copy-lot" data-copy-lot="${escHtml(cr.copyText)}">複製座標</button>
          </div>
          <div>${escHtml(cr.display)}</div>
        </div>
        ${buildY3TableHtml(c)}
        <p class="pop-desc">${escHtml(c.summary || "")}</p>
        ${buildExternalCadastralButtons(c.lat, c.lng, `${c.district} ${c.locationLabel || ""}`, c.url)}
        ${buildAdminBoxHtml(c.adminRef)}
      </div>`;
  }

  function buildPopupHtmlForOvp(p) {
    const cr = getCoordsInCrs(p, state.crs);
    const secLot = [p.section, p.lot && p.lot !== "—" ? `${p.lot}地號` : ""].filter(Boolean).join(" ");
    const locText = [p.village || p.district, secLot].filter(Boolean).join(" ");
    return `
      <div>
        <div class="pop-top">
          <div class="rec-badges">
            <span class="tag" style="color:#A63A3A;border-color:rgba(166,58,58,0.35);background:#FDF3F2">1. 違規點</span>
            <span class="tag tag-code">${escHtml(getCodeDisplay(p.code))}</span>
            ${p.all3Yr ? '<span class="tag tag-3yr">連續三年違規</span>' : ""}
          </div>
          <span class="tag">${escHtml(p.year)}年</span>
        </div>
        <h4 class="pop-title">${escHtml(locText || p.caseNo)}</h4>
        <div class="pop-kv">
          <span class="pop-k">列管案號</span>
          <span class="pop-v">${escHtml(p.caseNo || p.id)}</span>
          <span class="pop-k">違規面積</span>
          <span class="pop-v">${Number(p.area || 0).toLocaleString()} ㎡（${p.areaHa || (Number(p.area || 0) / 10000).toFixed(2)} 公頃）</span>
          <span class="pop-k">違規事由</span>
          <span class="pop-v">${escHtml(p.violType || getCodeDisplay(p.code))}</span>
        </div>
        <div class="pop-crs-box">
          <div class="pop-crs-head">
            <span>座標系統：${escHtml(cr.badge)}</span>
            <button type="button" class="link-btn js-copy-lot" data-copy-lot="${escHtml(cr.copyText)}">複製座標</button>
          </div>
          <div>${escHtml(cr.display)}</div>
        </div>
        ${buildY3TableHtml(p)}
        ${buildExternalCadastralButtons(p.lat, p.lng, `${p.district}${secLot}`, p.url)}
        ${buildAdminBoxHtml(p.adminRef)}
      </div>`;
  }

  function buildPopupHtmlForCp(cp) {
    const cr = getCoordsInCrs(cp, state.crs);
    const tierOrder =
      cp.tier === "違規變異點"
        ? "2. 違規變異點"
        : cp.tier === "疑似違規變異點"
        ? "3. 疑似違規變異點"
        : "4. 通報變異點";
    const tierCol =
      cp.tier === "違規變異點" ? "#C26B38" : cp.tier === "疑似違規變異點" ? "#B88B32" : "#4A789C";
    const secLot = [cp.section, cp.lot ? `${cp.lot}地號` : ""].filter(Boolean).join(" ");
    const title = secLot ? `${cp.district} ${secLot}` : `${cp.district} ${cp.origId}`;
    return `
      <div>
        <div class="pop-top">
          <div class="rec-badges">
            <span class="tag" style="color:${tierCol};border-color:${tierCol}55">${escHtml(tierOrder)}</span>
            <span class="tag tag-code">${escHtml(getCodeDisplay(cp.code))}</span>
            ${cp.all3Yr ? '<span class="tag tag-3yr">連續三年違規</span>' : ""}
          </div>
          <span class="tag">${escHtml(cp.year)}年 ${escHtml(cp.periodLabel || "")}</span>
        </div>
        <h4 class="pop-title">${escHtml(title)}</h4>
        <div class="pop-kv">
          <span class="pop-k">變異編號</span>
          <span class="pop-v">${escHtml(cp.origId || cp.uid)}</span>
          <span class="pop-k">村里地段</span>
          <span class="pop-v">${escHtml(cp.village || cp.district)} ${escHtml(secLot)}</span>
          <span class="pop-k">變異面積</span>
          <span class="pop-v">${Number(cp.area || 0).toLocaleString()} ㎡</span>
          ${
            cp.zoning || cp.landType
              ? `<span class="pop-k">分區用地</span><span class="pop-v">${escHtml([cp.zoning, cp.landType].filter(Boolean).join("／"))}</span>`
              : ""
          }
          <span class="pop-k">現場查證</span>
          <span class="pop-v">${escHtml(cp.desc || "衛星變遷偵測通報")}</span>
        </div>
        <div class="pop-crs-box">
          <div class="pop-crs-head">
            <span>座標系統：${escHtml(cr.badge)}</span>
            <button type="button" class="link-btn js-copy-lot" data-copy-lot="${escHtml(cr.copyText)}">複製座標</button>
          </div>
          <div>${escHtml(cr.display)}</div>
        </div>
        ${buildY3TableHtml(cp)}
        ${buildExternalCadastralButtons(cp.lat, cp.lng, `${cp.district}${secLot}`, cp.url || "")}
        ${buildAdminBoxHtml(cp.adminRef)}
      </div>`;
  }

  function bindDynamicPopup(marker, renderFn) {
    marker.bindPopup(() => renderFn(), { maxWidth: 360 });
    marker.on("popupopen", () => {
      activePopupContext = { marker, renderFn };
    });
    marker.on("popupclose", () => {
      if (activePopupContext && activePopupContext.marker === marker) {
        activePopupContext = null;
      }
    });
  }

  // 點擊 Popup 內複製地段號或座標按鈕
  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".js-copy-lot");
    if (!btn) return;
    const txt = btn.getAttribute("data-copy-lot");
    if (!txt) return;
    navigator.clipboard?.writeText(txt);
    const orig = btn.textContent;
    btn.textContent = "已複製";
    setTimeout(() => {
      btn.textContent = orig;
    }, 1200);
  });

  // ==================== MAIN RENDER PIPELINE ====================
  function updateAll() {
    const raw = getMergedDatasets();

    const fCases = raw.cases.filter((c) => {
      if (!matchDistrict(c.district)) return false;
      if (!matchYear(c.year)) return false;
      if (!matchCode(c.code)) return false;
      if (state.onlyAll3Yr && !c.all3Yr) return false;
      return matchSearch(`${c.title} ${c.district} ${c.locationLabel} ${c.summary} ${c.sourceName}`);
    });

    const fOvp = raw.ovp.filter((p) => {
      if (!matchDistrict(p.district)) return false;
      if (!matchYear(p.year)) return false;
      if (!matchCode(p.code)) return false;
      if (state.onlyAll3Yr && !p.all3Yr) return false;
      return matchSearch(`${p.caseNo} ${p.district} ${p.village} ${p.section} ${p.lot} ${p.violType}`);
    });

    const fCpBase = raw.cp.filter((cp) => {
      if (!matchDistrict(cp.district)) return false;
      if (!matchYear(cp.year)) return false;
      if (!matchCode(cp.code)) return false;
      if (state.onlyAll3Yr && !cp.all3Yr) return false;
      return matchSearch(`${cp.origId} ${cp.district} ${cp.village} ${cp.section} ${cp.lot} ${cp.desc}`);
    });

    const fT2 = fCpBase.filter((cp) => cp.tier === "違規變異點");
    const fT3 = fCpBase.filter((cp) => cp.tier === "疑似違規變異點");
    const fT4Pure = fCpBase.filter((cp) => cp.tier === "通報變異點");
    const fT4Display = state.t4AllMother ? fCpBase : fT4Pure;

    // 計算目前行政區／年度／代號條件下之「三年連續違規」總數（不受 onlyAll3Yr 開關自身影響以便顯示母數）
    const count3YrCases = raw.cases.filter(
      (c) =>
        c.all3Yr &&
        matchDistrict(c.district) &&
        matchYear(c.year) &&
        matchCode(c.code) &&
        matchSearch(`${c.title} ${c.district} ${c.locationLabel} ${c.summary}`)
    );
    const count3YrOvp = raw.ovp.filter(
      (p) =>
        p.all3Yr &&
        matchDistrict(p.district) &&
        matchYear(p.year) &&
        matchCode(p.code) &&
        matchSearch(`${p.caseNo} ${p.district} ${p.village} ${p.section} ${p.lot} ${p.violType}`)
    );
    const count3YrCp = raw.cp.filter(
      (cp) =>
        cp.all3Yr &&
        matchDistrict(cp.district) &&
        matchYear(cp.year) &&
        matchCode(cp.code) &&
        matchSearch(`${cp.origId} ${cp.district} ${cp.village} ${cp.section} ${cp.lot} ${cp.desc}`)
    );
    const all3YrCombined = [
      ...count3YrCases.map((item) => ({ kind: "case", item })),
      ...count3YrOvp.map((item) => ({ kind: "ovp", item })),
      ...count3YrCp.map((item) => ({ kind: "cp", item })),
    ];

    state.lastFiltered = {
      fCases,
      fOvp,
      fT2,
      fT3,
      fT4Display,
      fCpBase,
      all3YrCombined,
    };

    // 更新數量標籤與 KPI
    document.getElementById("cnt-cases").textContent = fCases.length;
    document.getElementById("cnt-t1").textContent = fOvp.length;
    document.getElementById("cnt-t2").textContent = fT2.length;
    document.getElementById("cnt-t3").textContent = fT3.length;
    document.getElementById("cnt-t4").textContent = fT4Display.length;
    document.getElementById("cnt-all3yr").textContent = all3YrCombined.length;

    document.getElementById("kpi-t1").textContent = fOvp.length;
    document.getElementById("kpi-t2").textContent = fT2.length;
    document.getElementById("kpi-t3").textContent = fT3.length;
    document.getElementById("kpi-3yr").textContent = all3YrCombined.length;

    document.getElementById("subcnt-cases").textContent = fCases.length;
    document.getElementById("subcnt-3yr").textContent = all3YrCombined.length;

    renderMapMarkers();
    renderPolygonsOnly();
    renderRecordsSidebarList();
    renderStatsPane(fOvp, fCpBase);
    updateChipPreviews();
  }

  function renderMapMarkers() {
    casesGroup.clearLayers();
    t1Group.clearLayers();
    t2Group.clearLayers();
    t3Group.clearLayers();
    t4Group.clearLayers();

    if (!state.lastFiltered) return;
    const { fCases, fOvp, fT2, fT3, fT4Display } = state.lastFiltered;

    if (state.showLayers.t4) {
      const st = state.styles.t4;
      fT4Display.forEach((cp) => {
        const m = new CustomShapeMarker([cp.lat, cp.lng], {
          renderer: canvasRenderer,
          radius: st.size,
          color: st.color,
          shape: st.shape,
          all3Yr: cp.all3Yr,
          fillOpacity: 0.85,
        });
        bindDynamicPopup(m, () => buildPopupHtmlForCp(cp));
        cp._marker = m;
        t4Group.addLayer(m);
      });
    }

    if (state.showLayers.t3) {
      const st = state.styles.t3;
      fT3.forEach((cp) => {
        const m = new CustomShapeMarker([cp.lat, cp.lng], {
          renderer: canvasRenderer,
          radius: st.size,
          color: st.color,
          shape: st.shape,
          all3Yr: cp.all3Yr,
          fillOpacity: 0.88,
        });
        bindDynamicPopup(m, () => buildPopupHtmlForCp(cp));
        cp._marker = m;
        t3Group.addLayer(m);
      });
    }

    if (state.showLayers.t2) {
      const st = state.styles.t2;
      fT2.forEach((cp) => {
        const m = new CustomShapeMarker([cp.lat, cp.lng], {
          renderer: canvasRenderer,
          radius: st.size,
          color: st.color,
          shape: st.shape,
          all3Yr: cp.all3Yr,
          fillOpacity: 0.92,
        });
        bindDynamicPopup(m, () => buildPopupHtmlForCp(cp));
        cp._marker = m;
        t2Group.addLayer(m);
      });
    }

    if (state.showLayers.t1) {
      const st = state.styles.t1;
      fOvp.forEach((p) => {
        const m = new CustomShapeMarker([p.lat, p.lng], {
          renderer: canvasRenderer,
          radius: st.size,
          color: st.color,
          shape: st.shape,
          all3Yr: p.all3Yr,
          fillOpacity: 0.94,
        });
        bindDynamicPopup(m, () => buildPopupHtmlForOvp(p));
        p._marker = m;
        t1Group.addLayer(m);
      });
    }

    if (state.showLayers.cases) {
      const st = state.styles.cases;
      fCases.forEach((c) => {
        const m = new CustomShapeMarker([c.lat, c.lng], {
          renderer: canvasRenderer,
          radius: st.size,
          color: st.color,
          shape: st.shape,
          all3Yr: c.all3Yr,
          fillOpacity: 0.96,
        });
        bindDynamicPopup(m, () => buildPopupHtmlForCase(c));
        c._marker = m;
        casesGroup.addLayer(m);
      });
    }
  }

  function renderPolygonsOnly() {
    polyGroup.clearLayers();
    if (!state.showLayers.poly || !state.lastFiltered) return;
    if (map.getZoom() < 14 && !state.onlyAll3Yr) return;

    const bounds = map.getBounds().pad(0.2);
    state.lastFiltered.fCpBase.forEach((cp) => {
      if (!cp.poly || cp.poly.length < 3) return;
      if (cp.tier === "違規變異點" && !state.showLayers.t2) return;
      if (cp.tier === "疑似違規變異點" && !state.showLayers.t3) return;
      if (cp.tier === "通報變異點" && !state.showLayers.t4) return;
      if (!bounds.contains([cp.lat, cp.lng])) return;

      const col =
        cp.tier === "違規變異點"
          ? state.styles.t2.color
          : cp.tier === "疑似違規變異點"
          ? state.styles.t3.color
          : state.styles.t4.color;

      const poly = L.polygon(cp.poly, {
        renderer: canvasRenderer,
        color: cp.all3Yr ? "#7A496B" : col,
        weight: cp.all3Yr ? 2.4 : 1.6,
        dashArray: cp.tier === "通報變異點" ? "4,3" : null,
        fillColor: col,
        fillOpacity: 0.16,
      });
      bindDynamicPopup(poly, () => buildPopupHtmlForCp(cp));
      polyGroup.addLayer(poly);
    });
  }

  // ==================== SIDEBAR RECORDS LIST (CASES & 3-YEAR CONTINUOUS LIST) ====================
  function renderMiniY3Strip(item) {
    const y3 = ensureY3(item);
    return `
      <div class="y3-mini-grid">
        ${["113", "114", "115"]
          .map((yr) => {
            const c = y3[yr];
            const label = c.v
              ? `${yr}: ${c.c && c.c !== "none" ? `代號${c.c}` : "違規"}`
              : `${yr}: 未違規`;
            return `<span class="y3-cell ${c.v ? "viol" : "ok"}" title="${escHtml(`${yr}年：${c.t}`)}">${escHtml(label)}</span>`;
          })
          .join("")}
      </div>`;
  }

  function renderRecordsSidebarList() {
    const box = document.getElementById("records-list");
    if (!box || !state.lastFiltered) return;

    if (state.listMode === "cases") {
      const list = state.lastFiltered.fCases;
      if (list.length === 0) {
        box.innerHTML = `<div class="empty-note">目前篩選條件下無符合之相關案件。</div>`;
        return;
      }
      box.innerHTML = list
        .map((c, idx) => {
          const cr = getCoordsInCrs(c, state.crs);
          return `
            <article class="rec-card" data-rec-idx="${idx}" data-rec-mode="cases">
              <div class="rec-head">
                <div class="rec-badges">
                  <span class="tag">${escHtml(c.district)}</span>
                  <span class="tag tag-code">${escHtml(getCodeDisplay(c.code))}</span>
                  ${c.all3Yr ? '<span class="tag tag-3yr">三年皆違規</span>' : ""}
                </div>
                <span class="tag">${escHtml(c.year)}</span>
              </div>
              <h4 class="rec-title">${escHtml(c.title)}</h4>
              <div class="rec-loc">${escHtml(c.locationLabel || "")}</div>
              <div class="rec-coord-line">
                <span>[${escHtml(cr.shortBadge)}] ${escHtml(cr.display)}</span>
                ${c.url ? `<a href="${escHtml(c.url)}" target="_blank" rel="noopener" class="link-btn" onclick="event.stopPropagation()">來源連結 ↗</a>` : ""}
              </div>
              ${renderMiniY3Strip(c)}
            </article>`;
        })
        .join("");

      box.querySelectorAll(".rec-card").forEach((el) => {
        el.addEventListener("click", () => {
          const item = list[Number(el.dataset.recIdx)];
          if (!item) return;
          if (!state.showLayers.cases) {
            document.getElementById("tog-cases").checked = true;
            state.showLayers.cases = true;
            document.getElementById("chip-cases").classList.add("active");
            renderMapMarkers();
          }
          map.setView([item.lat, item.lng], Math.max(map.getZoom(), 15), { animate: false });
          if (item._marker) item._marker.openPopup();
        });
      });
    } else {
      const list = state.lastFiltered.all3YrCombined;
      if (list.length === 0) {
        box.innerHTML = `<div class="empty-note">目前篩選條件下無連續三年（113・114・115）皆違規之點位。</div>`;
        return;
      }
      box.innerHTML = list
        .map((entry, idx) => {
          const it = entry.item;
          const cr = getCoordsInCrs(it, state.crs);
          const tierLabel =
            entry.kind === "case"
              ? "相關案件"
              : entry.kind === "ovp"
              ? "1.違規點"
              : it.tier === "違規變異點"
              ? "2.違規變異點"
              : it.tier === "疑似違規變異點"
              ? "3.疑似違規"
              : "4.通報變異";
          const title =
            entry.kind === "case"
              ? it.title
              : `${it.district} ${it.section || ""}${it.lot && it.lot !== "—" ? ` ${it.lot}地號` : ""}`.trim() ||
                it.caseNo ||
                it.origId;
          const sub =
            entry.kind === "case"
              ? it.locationLabel
              : `${it.village || it.district}｜面積 ${Number(it.area || 0).toLocaleString()} ㎡`;
          return `
            <article class="rec-card" data-rec-idx="${idx}" data-rec-mode="all3yr">
              <div class="rec-head">
                <div class="rec-badges">
                  <span class="tag tag-3yr">連續三年違規</span>
                  <span class="tag">${escHtml(tierLabel)}</span>
                  <span class="tag tag-code">${escHtml(getCodeDisplay(it.code))}</span>
                </div>
              </div>
              <h4 class="rec-title">${escHtml(title)}</h4>
              <div class="rec-loc">${escHtml(sub || "")}</div>
              <div class="rec-coord-line">
                <span>[${escHtml(cr.shortBadge)}] ${escHtml(cr.display)}</span>
              </div>
              ${renderMiniY3Strip(it)}
            </article>`;
        })
        .join("");

      box.querySelectorAll(".rec-card").forEach((el) => {
        el.addEventListener("click", () => {
          const entry = list[Number(el.dataset.recIdx)];
          if (!entry) return;
          const it = entry.item;
          map.setView([it.lat, it.lng], Math.max(map.getZoom(), 16), { animate: false });
          if (it._marker && it._marker._map) {
            it._marker.openPopup();
          } else {
            L.popup({ maxWidth: 360 })
              .setLatLng([it.lat, it.lng])
              .setContent(
                entry.kind === "case"
                  ? buildPopupHtmlForCase(it)
                  : entry.kind === "ovp"
                  ? buildPopupHtmlForOvp(it)
                  : buildPopupHtmlForCp(it)
              )
              .openOn(map);
          }
        });
      });
    }
  }

  // ==================== STATS & GLOSSARY TABS ====================
  function renderStatsPane(fOvp, fCpBase) {
    const codeCounts = {};
    (DATA.violationCodes || []).forEach((vc) => {
      codeCounts[vc.code] = 0;
    });
    fOvp.forEach((p) => {
      if (codeCounts[p.code] !== undefined) codeCounts[p.code]++;
    });
    fCpBase.forEach((cp) => {
      if (codeCounts[cp.code] !== undefined) codeCounts[cp.code]++;
    });

    const maxCnt = Math.max(1, ...Object.values(codeCounts));
    const barsEl = document.getElementById("stats-code-bars");
    if (barsEl) {
      barsEl.innerHTML = (DATA.violationCodes || [])
        .map((vc) => {
          const n = codeCounts[vc.code] || 0;
          const w = Math.round((n / maxCnt) * 100);
          return `
            <div class="cbar-row" data-filter-code="${vc.code}">
              <div class="cbar-top">
                <span><strong>代號 ${escHtml(vc.code)}</strong>｜${escHtml(vc.name)}</span>
                <span class="mono-val">${n} 點</span>
              </div>
              <div class="cbar-track">
                <div class="cbar-fill" style="width:${w}%;background:${vc.color || "#2F4B6E"}"></div>
              </div>
            </div>`;
        })
        .join("");

      barsEl.querySelectorAll(".cbar-row").forEach((row) => {
        row.addEventListener("click", () => {
          const c = row.dataset.filterCode;
          const sel = document.getElementById("sel-code");
          sel.value = sel.value === c ? "ALL" : c;
          state.code = sel.value;
          updateAll();
        });
      });
    }

    // 各區三年列管統計表
    const distTableEl = document.getElementById("stats-district-table");
    const distStats = DATA.officialStats?.ardswcByDistrictYear || {};
    if (distTableEl) {
      const order = ["復興區", "龍潭區", "龜山區", "大溪區", "蘆竹區", "楊梅區", "桃園區"];
      distTableEl.innerHTML = `
        <table class="clean-table">
          <thead>
            <tr><th>行政區</th><th>113年</th><th>114年</th><th>115年</th><th>合計</th><th>面積(ha)</th></tr>
          </thead>
          <tbody>
            ${order
              .filter((d) => distStats[d])
              .map((d) => {
                const s = distStats[d];
                return `<tr class="clickable-row" data-jump-dist="${d}">
                  <td><strong>${d}</strong></td>
                  <td>${s["113"]}</td>
                  <td>${s["114"]}</td>
                  <td>${s["115"]}</td>
                  <td><strong>${s.sum3yr}</strong></td>
                  <td>${s.areaHa3yr}</td>
                </tr>`;
              })
              .join("")}
          </tbody>
        </table>`;

      distTableEl.querySelectorAll("[data-jump-dist]").forEach((tr) => {
        tr.addEventListener("click", () => {
          const d = tr.dataset.jumpDist;
          setDistrictFilter(["龍潭區", "復興區", "龜山區"].includes(d) ? d : "ALL");
          if (!["龍潭區", "復興區", "龜山區"].includes(d)) {
            document.getElementById("inp-search").value = d;
            state.search = d;
            updateAll();
          }
        });
      });
    }

    // 熱區村里表
    const vilTableEl = document.getElementById("stats-village-table");
    const vils = DATA.officialStats?.topVillages114_115 || [];
    if (vilTableEl) {
      vilTableEl.innerHTML = `
        <table class="clean-table">
          <thead>
            <tr><th>行政區村里</th><th>114年</th><th>115年</th><th>增減</th></tr>
          </thead>
          <tbody>
            ${vils
              .map(
                (v) => `
              <tr class="clickable-row" data-jump-vil="${escHtml(v.village)}">
                <td>${escHtml(v.village)}</td>
                <td>${v.y114}</td>
                <td>${v.y115}</td>
                <td>${escHtml(v.delta)}</td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>`;

      vilTableEl.querySelectorAll("[data-jump-vil]").forEach((tr) => {
        tr.addEventListener("click", () => {
          const vil = tr.dataset.jumpVil;
          const shortVil = vil.slice(3);
          document.getElementById("inp-search").value = shortVil;
          state.search = shortVil;
          updateAll();
          const hit = (DATA.changePoints || []).find((cp) => (cp.village || "").includes(shortVil));
          if (hit) map.setView([hit.lat, hit.lng], 14);
        });
      });
    }
  }

  function renderGlossaryPane() {
    const box = document.getElementById("glossary-cards");
    if (!box) return;
    const symKeyMap = {
      通報變異點: "t4",
      疑似違規變異點: "t3",
      違規變異點: "t2",
      違規點: "t1",
    };
    box.innerHTML = (DATA.glossary || [])
      .map((g) => {
        const sk = symKeyMap[g.key] || "t4";
        const st = state.styles[sk];
        return `
          <div class="gloss-item">
            <div class="gloss-title">
              <span>${renderSvgPreview(st.shape, st.color)}</span>
              <span>${escHtml(g.title)}</span>
            </div>
            <p class="gloss-def">${escHtml(g.definition)}</p>
            ${g.note ? `<p class="gloss-note">${escHtml(g.note)}</p>` : ""}
          </div>`;
      })
      .join("");
  }

  // ==================== POINT SYMBOLOGY CUSTOMIZER ====================
  function updateChipPreviews() {
    Object.keys(state.styles).forEach((k) => {
      const st = state.styles[k];
      document.querySelectorAll(`[data-sym-preview="${k}"]`).forEach((el) => {
        el.innerHTML = renderSvgPreview(st.shape, st.color);
      });
    });
    renderGlossaryPane();
  }

  function renderStyleCustomizerModal() {
    const box = document.getElementById("style-controls-list");
    if (!box) return;

    box.innerHTML = Object.entries(state.styles)
      .map(([k, st]) => {
        const shapeOpts = SHAPE_OPTIONS.map(
          (so) => `<option value="${so.value}" ${st.shape === so.value ? "selected" : ""}>${so.label}</option>`
        ).join("");
        const swatches = MINERAL_SWATCHES.map(
          (hex) =>
            `<button type="button" class="swatch-dot" data-stkey="${k}" data-hex="${hex}" title="${hex}" style="width:16px;height:16px;border-radius:4px;border:1px solid rgba(0,0,0,0.2);background:${hex};cursor:pointer;padding:0"></button>`
        ).join("");
        return `
          <div class="style-row">
            <div class="style-row-title">
              <span data-sym-preview="${k}">${renderSvgPreview(st.shape, st.color)}</span>
              <span>${escHtml(st.label)}</span>
            </div>
            <div class="style-row-inputs">
              <input type="color" class="gh-color-input js-st-color" data-stkey="${k}" value="${st.color}" />
              <div style="display:inline-flex;gap:3px">${swatches}</div>
              <select class="gh-select js-st-shape" data-stkey="${k}" style="width:118px;height:27px">
                ${shapeOpts}
              </select>
              <label style="display:inline-flex;align-items:center;gap:4px;font-size:11.5px">
                <span>大小</span>
                <input type="range" class="js-st-size" data-stkey="${k}" min="3" max="14" value="${st.size}" style="width:70px;accent-color:var(--aizumi)" />
                <span class="mono-val" id="st-sz-val-${k}">${st.size}px</span>
              </label>
            </div>
          </div>`;
      })
      .join("");

    const persistAndRefresh = () => {
      localStorage.setItem(STORAGE_KEYS.STYLES, JSON.stringify(state.styles));
      updateChipPreviews();
      renderMapMarkers();
      renderPolygonsOnly();
    };

    box.querySelectorAll(".js-st-color").forEach((inp) => {
      inp.addEventListener("input", () => {
        state.styles[inp.dataset.stkey].color = inp.value;
        persistAndRefresh();
      });
    });

    box.querySelectorAll(".swatch-dot").forEach((btn) => {
      btn.addEventListener("click", () => {
        const k = btn.dataset.stkey;
        state.styles[k].color = btn.dataset.hex;
        const cInp = box.querySelector(`.js-st-color[data-stkey="${k}"]`);
        if (cInp) cInp.value = btn.dataset.hex;
        persistAndRefresh();
      });
    });

    box.querySelectorAll(".js-st-shape").forEach((sel) => {
      sel.addEventListener("change", () => {
        state.styles[sel.dataset.stkey].shape = sel.value;
        persistAndRefresh();
      });
    });

    box.querySelectorAll(".js-st-size").forEach((rng) => {
      rng.addEventListener("input", () => {
        const k = rng.dataset.stkey;
        state.styles[k].size = Number(rng.value);
        document.getElementById(`st-sz-val-${k}`).textContent = `${rng.value}px`;
        persistAndRefresh();
      });
    });
  }

  // ==================== CUSTOM GIS LAYER IMPORT (SHP / KML / KMZ / TIF / IMG / WMTS) ====================
  function renderImportedLayersUI() {
    const box = document.getElementById("imported-layers-list");
    if (!box) return;
    if (state.importedLayers.length === 0) {
      box.innerHTML = `<div class="empty-note">尚未匯入自訂圖層。支援 .shp(.zip)、.kml、.kmz、GeoTIFF (.tif)、衛星影像 (.img+.hdr) 與自訂圖磚。</div>`;
      return;
    }

    box.innerHTML = state.importedLayers
      .map((ly) => {
        const pct = Math.round(ly.opacity * 100);
        return `
          <div class="ov-item">
            <div class="ov-top">
              <label class="ov-label">
                <input type="checkbox" class="imp-chk" data-impid="${ly.id}" ${ly.visible ? "checked" : ""} />
                <span>${escHtml(ly.name)}</span>
              </label>
              <div style="display:flex;gap:4px;align-items:center">
                <span class="crs-tag">${escHtml(ly.crs || "WGS84")}</span>
                ${ly.bounds ? `<button type="button" class="gh-btn gh-btn-sm imp-zoom" data-impid="${ly.id}">定位</button>` : ""}
                <button type="button" class="gh-btn gh-btn-sm imp-del" data-impid="${ly.id}">移除</button>
              </div>
            </div>
            ${ly.meta ? `<div class="ov-sub">${escHtml(ly.meta)}</div>` : ""}
            <div class="ov-slider">
              <span class="hint-inline">透明度</span>
              <input type="range" class="imp-rng" data-impid="${ly.id}" min="10" max="100" value="${pct}" />
              <span class="mono-val" id="imp-op-${ly.id}">${pct}%</span>
            </div>
          </div>`;
      })
      .join("");

    box.querySelectorAll(".imp-chk").forEach((chk) => {
      chk.addEventListener("change", () => {
        const ly = state.importedLayers.find((x) => x.id === chk.dataset.impid);
        if (!ly) return;
        ly.visible = chk.checked;
        if (ly.visible) importedGroup.addLayer(ly.leafletLayer);
        else importedGroup.removeLayer(ly.leafletLayer);
      });
    });

    box.querySelectorAll(".imp-rng").forEach((rng) => {
      rng.addEventListener("input", () => {
        const ly = state.importedLayers.find((x) => x.id === rng.dataset.impid);
        if (!ly) return;
        ly.opacity = Number(rng.value) / 100;
        document.getElementById(`imp-op-${ly.id}`).textContent = `${rng.value}%`;
        applyOpacityToLeafletLayer(ly.leafletLayer, ly.opacity);
      });
    });

    box.querySelectorAll(".imp-zoom").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ly = state.importedLayers.find((x) => x.id === btn.dataset.impid);
        if (ly && ly.bounds) map.fitBounds(ly.bounds, { padding: [24, 24] });
      });
    });

    box.querySelectorAll(".imp-del").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = state.importedLayers.findIndex((x) => x.id === btn.dataset.impid);
        if (idx >= 0) {
          importedGroup.removeLayer(state.importedLayers[idx].leafletLayer);
          state.importedLayers.splice(idx, 1);
          renderImportedLayersUI();
        }
      });
    });
  }

  function applyOpacityToLeafletLayer(layer, opacity) {
    if (!layer) return;
    if (typeof layer.setOpacity === "function") {
      layer.setOpacity(opacity);
    } else if (typeof layer.setStyle === "function") {
      layer.setStyle({ opacity, fillOpacity: Math.min(0.4, opacity * 0.35) });
    } else if (typeof layer.eachLayer === "function") {
      layer.eachLayer((sub) => applyOpacityToLeafletLayer(sub, opacity));
    }
  }

  function buildGeoJsonLeafletLayer(geojson, strokeColor) {
    return L.geoJSON(geojson, {
      style: () => ({
        color: strokeColor,
        weight: 2,
        fillColor: strokeColor,
        fillOpacity: 0.2,
      }),
      pointToLayer: (feat, latlng) =>
        L.circleMarker(latlng, {
          radius: 6,
          color: "#FFFFFF",
          weight: 1.3,
          fillColor: strokeColor,
          fillOpacity: 0.92,
        }),
      onEachFeature: (feat, lyr) => {
        const props = feat.properties || {};
        const rows = Object.entries(props)
          .slice(0, 14)
          .map(([k, v]) => `<span class="pop-k">${escHtml(k)}</span><span class="pop-v">${escHtml(v)}</span>`)
          .join("");
        lyr.bindPopup(
          `<div><h4 class="pop-title">匯入圖徵屬性</h4><div class="pop-kv">${rows || "無屬性欄位"}</div></div>`
        );
      },
    });
  }

  async function handleGisFileImport() {
    const fileInp = document.getElementById("inp-gis-files");
    const statusEl = document.getElementById("gis-import-status");
    const crsChoice = document.getElementById("sel-import-crs").value;
    const vecColor = document.getElementById("inp-import-color").value || "#3A5373";

    const manualBounds = {
      west: parseFloat(document.getElementById("mb-west").value),
      south: parseFloat(document.getElementById("mb-south").value),
      east: parseFloat(document.getElementById("mb-east").value),
      north: parseFloat(document.getElementById("mb-north").value),
    };

    try {
      statusEl.textContent = "解析空間座標與幾何中...";
      const res = await GIS.importGisFiles(fileInp.files, crsChoice, manualBounds);
      const id = `imp_${Date.now()}`;

      if (res.kind === "raster") {
        const imgLayer = L.imageOverlay(res.dataUrl, res.bounds, {
          opacity: 0.88,
          pane: "importedRasterPane",
        });
        importedGroup.addLayer(imgLayer);
        state.importedLayers.unshift({
          id,
          name: res.name,
          kind: "raster",
          crs: res.detectedEpsg,
          meta: `正射／衛星網格影像｜${res.dimensions || ""}`,
          visible: true,
          opacity: 0.88,
          leafletLayer: imgLayer,
          bounds: L.latLngBounds(res.bounds),
        });
        map.fitBounds(res.bounds, { padding: [28, 28] });
      } else if (res.kind === "kml") {
        const grp = L.featureGroup();
        if (res.geojson?.features?.length) {
          grp.addLayer(buildGeoJsonLeafletLayer(res.geojson, vecColor));
        }
        (res.groundOverlays || []).forEach((go) => {
          grp.addLayer(
            L.imageOverlay(go.imageUrl, go.bounds, {
              opacity: 0.85,
              pane: "importedRasterPane",
            })
          );
        });
        importedGroup.addLayer(grp);
        const b = grp.getBounds();
        state.importedLayers.unshift({
          id,
          name: res.name,
          kind: "kml",
          crs: res.detectedEpsg,
          meta: `KML/KMZ 圖層｜向量 ${res.geojson?.features?.length || 0} 筆・影像 ${res.groundOverlays?.length || 0} 幅`,
          visible: true,
          opacity: 0.9,
          leafletLayer: grp,
          bounds: b.isValid() ? b : null,
        });
        if (b.isValid()) map.fitBounds(b, { padding: [28, 28] });
      } else {
        const gjLayer = buildGeoJsonLeafletLayer(res.geojson, vecColor);
        importedGroup.addLayer(gjLayer);
        const b = gjLayer.getBounds();
        state.importedLayers.unshift({
          id,
          name: res.name,
          kind: "vector",
          crs: res.detectedEpsg,
          meta: `向量圖層｜共 ${res.geojson?.features?.length || 0} 筆圖徵`,
          visible: true,
          opacity: 0.95,
          leafletLayer: gjLayer,
          bounds: b.isValid() ? b : null,
        });
        if (b.isValid()) map.fitBounds(b, { padding: [28, 28] });
      }

      renderImportedLayersUI();
      switchSideTab("layers");
      statusEl.textContent = "匯入成功，已精準套疊至地圖！";
      fileInp.value = "";
      setTimeout(() => closeModal("gis-import-modal"), 550);
    } catch (err) {
      statusEl.textContent = err.message || "匯入失敗，請檢查檔案格式。";
    }
  }

  function handleAddCustomTileUrl() {
    const name = document.getElementById("inp-tile-name").value.trim() || "自訂衛星圖磚";
    const url = document.getElementById("inp-tile-url").value.trim();
    if (!url || !url.includes("{z}")) {
      document.getElementById("gis-import-status").textContent = "請輸入包含 {z}/{x}/{y} 或 {z}/{y}/{x} 之圖磚網址。";
      return;
    }
    const tl = L.tileLayer(url, {
      pane: "importedRasterPane",
      maxZoom: 21,
      opacity: 0.9,
    });
    importedGroup.addLayer(tl);
    state.importedLayers.unshift({
      id: `tile_${Date.now()}`,
      name,
      kind: "tile",
      crs: "EPSG:3857",
      meta: "自訂 WMTS / XYZ 衛星圖磚服務",
      visible: true,
      opacity: 0.9,
      leafletLayer: tl,
      bounds: null,
    });
    renderImportedLayersUI();
    switchSideTab("layers");
    document.getElementById("inp-tile-name").value = "";
    document.getElementById("inp-tile-url").value = "";
    closeModal("gis-import-modal");
  }

  // ==================== EXPORT TO ARCMAP (.SHP ZIP), GOOGLE EARTH (.KML), GEOJSON & CSV ====================
  function collectExportNormalizedItems() {
    const { fCases, fOvp, fT2, fT3, fT4Display, fCpBase } = state.lastFiltered || {};
    const items = [];

    if (state.showLayers.cases && fCases) {
      fCases.forEach((c) => {
        const y3 = ensureY3(c);
        items.push({
          groupKey: "case",
          tier: "相關案件",
          idNo: c.id,
          name: c.title,
          year: String(c.year),
          district: c.district,
          village: "",
          section: c.locationLabel || "",
          lot: "",
          location: c.locationLabel || "",
          code: c.code,
          codeLabel: getCodeDisplay(c.code),
          area: c.areaM2 || 0,
          all3Yr: Boolean(c.all3Yr),
          y113: y3["113"].t,
          y114: y3["114"].t,
          y115: y3["115"].t,
          lat: c.lat,
          lng: c.lng,
          e97: c.e97,
          n97: c.n97,
          e67: c.e67,
          n67: c.n67,
          coordDisplay: getCoordsInCrs(c, state.crs).display,
          desc: c.summary || "",
          url: c.url || "",
        });
      });
    }

    if (state.showLayers.t1 && fOvp) {
      fOvp.forEach((p) => {
        const y3 = ensureY3(p);
        items.push({
          groupKey: "t1",
          tier: "1.違規點",
          idNo: p.caseNo || p.id,
          name: `${p.district}${p.section || ""} (${p.caseNo})`,
          year: String(p.year),
          district: p.district,
          village: p.village || "",
          section: p.section || "",
          lot: p.lot || "",
          location: `${p.village || ""} ${p.section || ""} ${p.lot || ""}`.trim(),
          code: p.code,
          codeLabel: getCodeDisplay(p.code),
          area: p.area || 0,
          all3Yr: Boolean(p.all3Yr),
          y113: y3["113"].t,
          y114: y3["114"].t,
          y115: y3["115"].t,
          lat: p.lat,
          lng: p.lng,
          e97: p.e97,
          n97: p.n97,
          e67: p.e67,
          n67: p.n67,
          coordDisplay: getCoordsInCrs(p, state.crs).display,
          desc: p.violType || "",
          url: p.url || "",
        });
      });
    }

    const pushCpGroup = (arr, gKey, tierName) => {
      (arr || []).forEach((cp) => {
        const y3 = ensureY3(cp);
        items.push({
          groupKey: gKey,
          tier: tierName,
          idNo: cp.origId || cp.uid,
          name: `${cp.district}${cp.section || ""}${cp.lot ? cp.lot + "地號" : ""}`,
          year: String(cp.year),
          district: cp.district,
          village: cp.village || "",
          section: cp.section || "",
          lot: cp.lot || "",
          location: `${cp.village || ""} ${cp.section || ""} ${cp.lot ? cp.lot + "地號" : ""}`.trim(),
          code: cp.code,
          codeLabel: getCodeDisplay(cp.code),
          area: cp.area || 0,
          all3Yr: Boolean(cp.all3Yr),
          y113: y3["113"].t,
          y114: y3["114"].t,
          y115: y3["115"].t,
          lat: cp.lat,
          lng: cp.lng,
          e97: cp.e97,
          n97: cp.n97,
          e67: cp.e67,
          n67: cp.n67,
          coordDisplay: getCoordsInCrs(cp, state.crs).display,
          desc: cp.desc || "",
          url: cp.url || "",
        });
      });
    };

    if (state.showLayers.t2) pushCpGroup(fT2, "t2", "2.違規變異點");
    if (state.showLayers.t3) pushCpGroup(fT3, "t3", "3.疑似違規變異點");
    if (state.showLayers.t4) pushCpGroup(fT4Display, "t4", "4.通報變異點");

    const activePolys = (fCpBase || []).filter((cp) => {
      if (!cp.poly || cp.poly.length < 3) return false;
      if (cp.tier === "違規變異點") return state.showLayers.t2;
      if (cp.tier === "疑似違規變異點") return state.showLayers.t3;
      return state.showLayers.t4;
    });

    return { items, activePolys };
  }

  function triggerDownload(blob, filename) {
    const u = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = u;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 2000);
  }

  async function exportArcMapShp() {
    const { items, activePolys } = collectExportNormalizedItems();
    const blob = await GIS.buildArcMapShapefileZip(items, activePolys, state.crs);
    triggerDownload(blob, `桃園坡地違規與變異圖資_ArcMap_${state.crs}.zip`);
    closeModal("export-modal");
  }

  function exportGoogleEarthKml() {
    const { items, activePolys } = collectExportNormalizedItems();
    const groups = [
      { folderName: "相關案件", styleId: "sty_case", items: items.filter((i) => i.groupKey === "case") },
      { folderName: "1. 違規點", styleId: "sty_t1", items: items.filter((i) => i.groupKey === "t1") },
      { folderName: "2. 違規變異點", styleId: "sty_t2", items: items.filter((i) => i.groupKey === "t2") },
      { folderName: "3. 疑似違規變異點", styleId: "sty_t3", items: items.filter((i) => i.groupKey === "t3") },
      { folderName: "4. 通報變異點", styleId: "sty_t4", items: items.filter((i) => i.groupKey === "t4") },
    ].filter((g) => g.items.length > 0);

    const kml = GIS.buildGoogleEarthKml(groups, activePolys, state.crs, {
      case: state.styles.cases.color,
      t1: state.styles.t1.color,
      t2: state.styles.t2.color,
      t3: state.styles.t3.color,
      t4: state.styles.t4.color,
    });
    triggerDownload(
      new Blob([kml], { type: "application/vnd.google-earth.kml+xml;charset=utf-8" }),
      `桃園坡地違規與變異圖資_GoogleEarth.kml`
    );
    closeModal("export-modal");
  }

  function exportGeoJson() {
    const { items } = collectExportNormalizedItems();
    const fc = {
      type: "FeatureCollection",
      crs_display: state.crs,
      features: items.map((it) => ({
        type: "Feature",
        properties: it,
        geometry: { type: "Point", coordinates: [it.lng, it.lat] },
      })),
    };
    triggerDownload(
      new Blob([JSON.stringify(fc, null, 2)], { type: "application/geo+json;charset=utf-8" }),
      `桃園坡地違規與變異點位_${state.crs}.geojson`
    );
    closeModal("export-modal");
  }

  function exportCsv() {
    const { items } = collectExportNormalizedItems();
    const cols = [
      "分類",
      "編號",
      "年度",
      "行政區",
      "地點地段號",
      "違規代號",
      "面積_m2",
      "連續三年違規",
      "113年狀態",
      "114年狀態",
      "115年狀態",
      "目前座標系",
      "TWD97_X",
      "TWD97_Y",
      "TWD67_X",
      "TWD67_Y",
      "WGS84_Lat",
      "WGS84_Lng",
      "說明",
      "網址",
    ];
    const escCsv = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = [cols.join(",")];
    items.forEach((it) => {
      const [e97, n97] = it.e97 ? [it.e97, it.n97] : GIS.fromWgs84(it.lng, it.lat, "TWD97");
      const [e67, n67] = it.e67 ? [it.e67, it.n67] : GIS.fromWgs84(it.lng, it.lat, "TWD67");
      lines.push(
        [
          it.tier,
          it.idNo,
          it.year,
          it.district,
          it.location,
          it.codeLabel,
          it.area,
          it.all3Yr ? "是" : "否",
          it.y113,
          it.y114,
          it.y115,
          state.crs,
          e97,
          n97,
          e67,
          n67,
          it.lat,
          it.lng,
          it.desc,
          it.url,
        ]
          .map(escCsv)
          .join(",")
      );
    });
    triggerDownload(
      new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8" }),
      `桃園坡地違規與變異清冊_三套座標_${state.crs}.csv`
    );
    closeModal("export-modal");
  }

  // ==================== ADMIN AREA (PASSWORD 0401) & RECORD CREATION ====================
  function refreshAdminUI() {
    const uploadBtn = document.getElementById("btn-open-upload");
    const editCutoffBtn = document.getElementById("btn-edit-cutoff");
    const adminBtn = document.getElementById("btn-admin");
    const adminLbl = document.getElementById("admin-btn-label");
    const loginView = document.getElementById("admin-login-view");
    const activeView = document.getElementById("admin-active-view");

    uploadBtn.classList.toggle("hidden", !state.isAdmin);
    editCutoffBtn.classList.toggle("hidden", !state.isAdmin);
    adminBtn.classList.toggle("gh-btn-admin-on", state.isAdmin);
    adminLbl.textContent = state.isAdmin ? "管理者 (已解鎖)" : "管理者";

    loginView.classList.toggle("hidden", state.isAdmin);
    activeView.classList.toggle("hidden", !state.isAdmin);

    document.getElementById("inp-cutoff-edit").value = state.cutoffText;

    if (activePopupContext && map.hasLayer(activePopupContext.marker)) {
      activePopupContext.marker.setPopupContent(activePopupContext.renderFn());
    }
  }

  function updateCutoffLabels(newText) {
    state.cutoffText = newText;
    localStorage.setItem(STORAGE_KEYS.CUTOFF, newText);
    const shortText = newText.replace(/（.*）/, "").trim() || newText;
    const pillEl = document.getElementById("cutoff-pill");
    if (pillEl) pillEl.title = `資料來源截止期別：${newText}`;
    document.getElementById("cutoff-text").textContent = `截至 ${shortText}`;
    const gTag = document.getElementById("glossary-cutoff-tag");
    if (gTag) gTag.textContent = `截至 ${newText}`;
  }

  function syncAddFormCoordLabels() {
    const crs = document.getElementById("add-crs").value;
    document.getElementById("lbl-add-x").textContent =
      crs === "WGS84" ? "經度 Longitude (121.xx)" : `${crs} X 橫座標 (公尺)`;
    document.getElementById("lbl-add-y").textContent =
      crs === "WGS84" ? "緯度 Latitude (24.xx)" : `${crs} Y 縱座標 (公尺)`;
  }

  function handleManualRecordSubmit(e) {
    e.preventDefault();
    if (!state.isAdmin) return;

    const kind = document.getElementById("add-type").value;
    const district = document.getElementById("add-district").value;
    const year = document.getElementById("add-year").value;
    const title = document.getElementById("add-title").value.trim();
    const code = document.getElementById("add-code").value;
    const loc = document.getElementById("add-loc").value.trim();
    const area = Number(document.getElementById("add-area").value) || 0;
    const inCrs = document.getElementById("add-crs").value;
    const rawX = parseFloat(document.getElementById("add-x").value);
    const rawY = parseFloat(document.getElementById("add-y").value);
    const t113 = document.getElementById("add-y113").value.trim() || "未違規";
    const t114 = document.getElementById("add-y114").value.trim() || "未違規";
    const t115 = document.getElementById("add-y115").value.trim() || "未違規";
    const url = document.getElementById("add-url").value.trim();
    const adminRef = document.getElementById("add-adminref").value.trim() || "管理者手動新增紀錄";
    const desc = document.getElementById("add-desc").value.trim();

    if (!isFinite(rawX) || !isFinite(rawY)) return;
    const [lng, lat] = GIS.toWgs84(rawX, rawY, GIS.crsKeyToEpsg(inCrs));
    const [e97, n97] = GIS.fromWgs84(lng, lat, "TWD97");
    const [e67, n67] = GIS.fromWgs84(lng, lat, "TWD67");

    const isViolStr = (s) => Boolean(s && !s.startsWith("未違規"));
    const y3 = {
      "113": { v: isViolStr(t113), c: isViolStr(t113) ? code : "none", t: t113 },
      "114": { v: isViolStr(t114), c: isViolStr(t114) ? code : "none", t: t114 },
      "115": { v: isViolStr(t115), c: isViolStr(t115) ? code : "none", t: t115 },
    };
    const all3Yr = y3["113"].v && y3["114"].v && y3["115"].v;

    let rec;
    if (kind === "case") {
      rec = {
        recordKind: "case",
        id: `ADM_C_${Date.now()}`,
        title,
        district,
        year: `${year}年`,
        lat,
        lng,
        e97,
        n97,
        e67,
        n67,
        areaM2: area,
        code,
        sourceName: "管理者新增案件",
        locationLabel: loc || district,
        summary: desc || title,
        url,
        y3,
        all3Yr,
        adminRef,
      };
    } else if (kind === "違規點") {
      rec = {
        recordKind: "違規點",
        id: `ADM_V_${Date.now()}`,
        caseNo: title,
        year,
        district,
        village: district,
        section: loc,
        lot: "",
        area,
        areaHa: Number((area / 10000).toFixed(4)),
        code,
        violType: desc || getCodeDisplay(code),
        lat,
        lng,
        e97,
        n97,
        e67,
        n67,
        url,
        y3,
        all3Yr,
        adminRef,
      };
    } else {
      rec = {
        recordKind: kind,
        uid: `ADM_CP_${Date.now()}`,
        origId: title,
        year,
        periodLabel: "管理者新增",
        district,
        village: district,
        section: loc,
        lot: "",
        area,
        code,
        tier: kind,
        desc: desc || getCodeDisplay(code),
        lat,
        lng,
        e97,
        n97,
        e67,
        n67,
        url,
        y3,
        all3Yr,
        adminRef,
      };
    }

    state.customRecords.unshift(rec);
    saveCustomRecords();
    updateAll();
    closeModal("upload-modal");
    map.setView([lat, lng], 16);
  }

  // ==================== SIDEBAR COLLAPSE & DRAG-RESIZE ====================
  function initSidebarCollapseAndResize() {
    const workspace = document.getElementById("workspace");
    const sidebar = document.getElementById("sidebar");
    const resizer = document.getElementById("sidebar-resizer");
    const toggleBtn = document.getElementById("btn-toggle-sidebar");
    const floatExpandBtn = document.getElementById("btn-float-expand");

    const savedW = Number(localStorage.getItem(STORAGE_KEYS.SIDEBAR_W));
    if (savedW >= 270 && savedW <= 680) {
      document.documentElement.style.setProperty("--sidebar-w", `${savedW}px`);
    }

    const setCollapsed = (collapsed) => {
      workspace.classList.toggle("sidebar-collapsed", collapsed);
      floatExpandBtn.classList.toggle("hidden", !collapsed);
      setTimeout(() => map.invalidateSize(), 60);
    };

    toggleBtn.addEventListener("click", () => {
      setCollapsed(!workspace.classList.contains("sidebar-collapsed"));
    });
    floatExpandBtn.addEventListener("click", () => setCollapsed(false));

    let dragging = false;
    resizer.addEventListener("mousedown", (e) => {
      e.preventDefault();
      dragging = true;
      resizer.classList.add("dragging");
      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none";
    });

    window.addEventListener("mousemove", (e) => {
      if (!dragging) return;
      const w = Math.max(270, Math.min(680, e.clientX));
      sidebar.style.width = `${w}px`;
      document.documentElement.style.setProperty("--sidebar-w", `${w}px`);
      map.invalidateSize({ pan: false });
    });

    window.addEventListener("mouseup", () => {
      if (!dragging) return;
      dragging = false;
      resizer.classList.remove("dragging");
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
      const finalW = parseInt(getComputedStyle(sidebar).width, 10);
      if (isFinite(finalW)) localStorage.setItem(STORAGE_KEYS.SIDEBAR_W, String(finalW));
      map.invalidateSize();
    });
  }

  // ==================== MODAL & UI EVENT WIRING ====================
  function openModal(id) {
    document.getElementById(id)?.classList.remove("hidden");
  }

  function closeModal(id) {
    document.getElementById(id)?.classList.add("hidden");
  }

  function switchSideTab(tabName) {
    const workspace = document.getElementById("workspace");
    if (workspace.classList.contains("sidebar-collapsed")) {
      workspace.classList.remove("sidebar-collapsed");
      document.getElementById("btn-float-expand").classList.add("hidden");
      setTimeout(() => map.invalidateSize(), 50);
    }
    document.querySelectorAll(".side-tab").forEach((b) => {
      b.classList.toggle("active", b.dataset.tab === tabName);
    });
    document.querySelectorAll(".tab-pane").forEach((p) => {
      p.classList.toggle("active", p.id === `pane-${tabName}`);
    });
  }

  function setDistrictFilter(dist) {
    state.district = dist;
    document.querySelectorAll("#district-seg .seg-item").forEach((b) => {
      b.classList.toggle("active", b.dataset.dist === dist);
    });
    const v = DISTRICT_VIEWS[dist] || DISTRICT_VIEWS.TARGET3;
    map.setView(v.center, v.zoom);
    updateAll();
  }

  function bindAllEvents() {
    // 1. 入口座標系統選擇卡片
    document.querySelectorAll("[data-select-crs]").forEach((card) => {
      card.addEventListener("click", () => {
        const crs = card.getAttribute("data-select-crs");
        applyCrsSelection(crs, true);
        closeModal("crs-entry-modal");
      });
    });

    // 2. 頂欄座標系切換器（底圖與點位座標跟隨調整）
    document.querySelectorAll("#crs-seg .seg-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        applyCrsSelection(btn.dataset.crs, true);
      });
    });

    // 3. 行政區快速切換
    document.querySelectorAll("#district-seg .seg-item").forEach((btn) => {
      btn.addEventListener("click", () => setDistrictFilter(btn.dataset.dist));
    });

    // 4. 頂欄功能按鈕
    document.getElementById("btn-goto-layers").addEventListener("click", () => switchSideTab("layers"));
    document.getElementById("btn-open-glossary").addEventListener("click", () => switchSideTab("glossary"));
    document.getElementById("btn-open-gis-import").addEventListener("click", () => openModal("gis-import-modal"));
    document.getElementById("btn-inline-import").addEventListener("click", () => openModal("gis-import-modal"));
    document.getElementById("btn-open-style").addEventListener("click", () => {
      renderStyleCustomizerModal();
      openModal("style-modal");
    });
    document.getElementById("btn-open-export").addEventListener("click", () => {
      document.getElementById("export-crs-label").textContent = CRS_META[state.crs].label;
      openModal("export-modal");
    });
    document.getElementById("btn-open-upload").addEventListener("click", () => {
      if (!state.isAdmin) return;
      syncAddFormCoordLabels();
      openModal("upload-modal");
    });
    document.getElementById("btn-admin").addEventListener("click", () => {
      document.getElementById("admin-err-msg").textContent = "";
      document.getElementById("inp-admin-pwd").value = "";
      refreshAdminUI();
      openModal("admin-modal");
    });
    document.getElementById("btn-edit-cutoff").addEventListener("click", () => {
      if (!state.isAdmin) return;
      refreshAdminUI();
      openModal("admin-modal");
    });

    // 關閉彈窗按鈕與背景點擊
    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => closeModal(btn.getAttribute("data-close-modal")));
    });

    // 5. 圖層開關列
    [
      ["tog-cases", "chip-cases", "cases"],
      ["tog-t1", "chip-t1", "t1"],
      ["tog-t2", "chip-t2", "t2"],
      ["tog-t3", "chip-t3", "t3"],
      ["tog-t4", "chip-t4", "t4"],
      ["tog-poly", "chip-poly", "poly"],
    ].forEach(([chkId, chipId, key]) => {
      const chk = document.getElementById(chkId);
      const chip = document.getElementById(chipId);
      chk.addEventListener("change", () => {
        state.showLayers[key] = chk.checked;
        chip.classList.toggle("active", chk.checked);
        renderMapMarkers();
        renderPolygonsOnly();
      });
    });

    // 通報變異點「非違規 / 全部母體」切換
    document.getElementById("btn-t4-mode").addEventListener("click", (e) => {
      state.t4AllMother = !state.t4AllMother;
      e.currentTarget.textContent = state.t4AllMother ? "全部母體" : "非違規";
      updateAll();
    });

    // 連續三年違規一鍵篩選按鈕
    const btn3Yr = document.getElementById("btn-filter-all3yr");
    btn3Yr.addEventListener("click", () => {
      state.onlyAll3Yr = !state.onlyAll3Yr;
      btn3Yr.classList.toggle("active", state.onlyAll3Yr);
      if (state.onlyAll3Yr) {
        setListMode("all3yr");
        switchSideTab("cases");
      }
      updateAll();
    });

    // 側欄分頁與清單子模式切換
    document.querySelectorAll(".side-tab").forEach((btn) => {
      btn.addEventListener("click", () => switchSideTab(btn.dataset.tab));
    });

    document.querySelectorAll("#list-mode-seg .seg-item").forEach((btn) => {
      btn.addEventListener("click", () => setListMode(btn.dataset.listmode));
    });

    // 篩選器
    document.getElementById("sel-year").addEventListener("change", (e) => {
      state.year = e.target.value;
      updateAll();
    });
    document.getElementById("sel-code").addEventListener("change", (e) => {
      state.code = e.target.value;
      updateAll();
    });
    document.getElementById("inp-search").addEventListener("input", (e) => {
      state.search = e.target.value.trim();
      updateAll();
    });
    document.getElementById("btn-reset").addEventListener("click", () => {
      state.year = "ALL";
      state.code = "ALL";
      state.search = "";
      state.onlyAll3Yr = false;
      document.getElementById("sel-year").value = "ALL";
      document.getElementById("sel-code").value = "ALL";
      document.getElementById("inp-search").value = "";
      btn3Yr.classList.remove("active");
      setDistrictFilter("TARGET3");
    });

    // 底圖透明度滑桿 & 關閉全部疊加層
    document.getElementById("rng-basemap-opacity").addEventListener("input", (e) => {
      const pct = Number(e.target.value);
      state.basemapOpacity = pct / 100;
      document.getElementById("val-basemap-opacity").textContent = `${pct}%`;
      activeBasemapTileLayers.forEach((tl) => tl.setOpacity(state.basemapOpacity));
    });

    document.getElementById("btn-clear-overlays").addEventListener("click", () => {
      OVERLAY_DEFS.forEach((ov) => toggleNlscOverlay(ov.id, false));
      document.querySelectorAll("#overlay-list .ov-chk").forEach((c) => {
        c.checked = false;
      });
    });

    // 點位樣式重設
    document.getElementById("btn-reset-styles").addEventListener("click", () => {
      state.styles = JSON.parse(JSON.stringify(DEFAULT_LAYER_STYLES));
      localStorage.removeItem(STORAGE_KEYS.STYLES);
      renderStyleCustomizerModal();
      updateChipPreviews();
      renderMapMarkers();
      renderPolygonsOnly();
    });

    // GIS 匯入與匯出
    document.getElementById("btn-run-gis-import").addEventListener("click", handleGisFileImport);
    document.getElementById("btn-add-tile-url").addEventListener("click", handleAddCustomTileUrl);
    document.getElementById("btn-exp-shp").addEventListener("click", exportArcMapShp);
    document.getElementById("btn-exp-kml").addEventListener("click", exportGoogleEarthKml);
    document.getElementById("btn-exp-geojson").addEventListener("click", exportGeoJson);
    document.getElementById("btn-exp-csv").addEventListener("click", exportCsv);

    // 管理者密碼 0401 驗證
    document.getElementById("form-admin-login").addEventListener("submit", (e) => {
      e.preventDefault();
      const pwd = document.getElementById("inp-admin-pwd").value.trim();
      if (pwd === "0401") {
        state.isAdmin = true;
        sessionStorage.setItem(STORAGE_KEYS.ADMIN_SESSION, "1");
        refreshAdminUI();
        closeModal("admin-modal");
      } else {
        document.getElementById("admin-err-msg").textContent = "密碼錯誤，請重新輸入。";
      }
    });

    document.getElementById("btn-admin-logout").addEventListener("click", () => {
      state.isAdmin = false;
      sessionStorage.removeItem(STORAGE_KEYS.ADMIN_SESSION);
      refreshAdminUI();
      closeModal("admin-modal");
    });

    document.getElementById("btn-save-cutoff").addEventListener("click", () => {
      if (!state.isAdmin) return;
      const val = document.getElementById("inp-cutoff-edit").value.trim();
      if (val) {
        updateCutoffLabels(val);
        closeModal("admin-modal");
      }
    });

    document.getElementById("btn-clear-custom-records").addEventListener("click", () => {
      if (!state.isAdmin) return;
      state.customRecords = [];
      saveCustomRecords();
      updateAll();
      closeModal("admin-modal");
    });

    // 管理者新增案件／地圖選點／批次匯入
    document.getElementById("add-crs").addEventListener("change", syncAddFormCoordLabels);
    document.getElementById("form-manual-add").addEventListener("submit", handleManualRecordSubmit);

    document.getElementById("btn-pick-coord").addEventListener("click", () => {
      state.pickingCoord = true;
      closeModal("upload-modal");
      document.getElementById("map").style.cursor = "crosshair";
    });

    map.on("click", (e) => {
      if (!state.pickingCoord) return;
      state.pickingCoord = false;
      document.getElementById("map").style.cursor = "";
      const inCrs = document.getElementById("add-crs").value;
      if (inCrs === "WGS84") {
        document.getElementById("add-x").value = e.latlng.lng.toFixed(6);
        document.getElementById("add-y").value = e.latlng.lat.toFixed(6);
      } else {
        const [px, py] = GIS.fromWgs84(e.latlng.lng, e.latlng.lat, inCrs);
        document.getElementById("add-x").value = Math.round(px);
        document.getElementById("add-y").value = Math.round(py);
      }
      openModal("upload-modal");
    });

    document.getElementById("inp-batch-records").addEventListener("change", async (e) => {
      if (!state.isAdmin) return;
      const f = e.target.files?.[0];
      if (!f) return;
      try {
        const txt = await f.text();
        if (f.name.endsWith(".json") || f.name.endsWith(".geojson")) {
          const parsed = JSON.parse(txt);
          const arr = Array.isArray(parsed) ? parsed : parsed.features || [];
          arr.forEach((it) => {
            const props = it.properties || it;
            const lng = Number(it.geometry?.coordinates?.[0] ?? props.lng ?? props.x);
            const lat = Number(it.geometry?.coordinates?.[1] ?? props.lat ?? props.y);
            if (!isFinite(lat) || !isFinite(lng)) return;
            const [e97, n97] = GIS.fromWgs84(lng, lat, "TWD97");
            const [e67, n67] = GIS.fromWgs84(lng, lat, "TWD67");
            state.customRecords.unshift({
              recordKind: "case",
              id: `BATCH_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              title: props.title || props.name || "批次匯入案件",
              district: props.district || "龍潭區",
              year: `${String(props.year || "115").replace("年", "")}年`,
              lat,
              lng,
              e97,
              n97,
              e67,
              n67,
              areaM2: Number(props.area || props.areaM2 || 0),
              code: String(props.code || "10"),
              sourceName: "管理者批次匯入",
              locationLabel: props.location || props.section || "",
              summary: props.desc || props.summary || "",
              url: props.url || "",
              adminRef: props.adminRef || `批次匯入檔案：${f.name}`,
            });
          });
        } else {
          const rows = txt.split(/\r?\n/).filter((line) => line.trim());
          rows.slice(1).forEach((line) => {
            const cols = line.split(",").map((s) => s.replace(/^"|"$/g, "").trim());
            if (cols.length < 5) return;
            const [title, district, year, code, xStr, yStr, desc, url] = cols;
            const x = parseFloat(xStr);
            const y = parseFloat(yStr);
            if (!isFinite(x) || !isFinite(y)) return;
            const srcEpsg = Math.abs(x) <= 180 ? "EPSG:4326" : GIS.crsKeyToEpsg(state.crs);
            const [lng, lat] = GIS.toWgs84(x, y, srcEpsg);
            const [e97, n97] = GIS.fromWgs84(lng, lat, "TWD97");
            const [e67, n67] = GIS.fromWgs84(lng, lat, "TWD67");
            state.customRecords.unshift({
              recordKind: "case",
              id: `CSV_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              title: title || "CSV匯入案件",
              district: district || "龍潭區",
              year: `${String(year || "115").replace("年", "")}年`,
              lat,
              lng,
              e97,
              n97,
              e67,
              n67,
              areaM2: 0,
              code: code || "10",
              sourceName: "管理者CSV匯入",
              locationLabel: district || "",
              summary: desc || "",
              url: url || "",
              adminRef: `批次匯入 CSV：${f.name}`,
            });
          });
        }
        saveCustomRecords();
        updateAll();
        closeModal("upload-modal");
      } catch (err) {
        alert("批次檔案解析失敗：" + err.message);
      }
      e.target.value = "";
    });
  }

  function setListMode(mode) {
    state.listMode = mode;
    document.querySelectorAll("#list-mode-seg .seg-item").forEach((b) => {
      b.classList.toggle("active", b.dataset.listmode === mode);
    });
    renderRecordsSidebarList();
  }

  // ==================== BOOTSTRAP ====================
  updateCutoffLabels(state.cutoffText);
  initOverlaysUI();
  setBasemap("nlsc_emap");
  initSidebarCollapseAndResize();
  bindAllEvents();
  refreshAdminUI();
  renderImportedLayersUI();
  updateAll();
  updateHudAndExtLinks();

  // 若網址帶有 ?crs=WGS84|TWD97|TWD67 參數則直接套用並關閉入口詢問窗
  const urlCrs = new URLSearchParams(window.location.search).get("crs")?.toUpperCase();
  if (urlCrs && CRS_META[urlCrs]) {
    applyCrsSelection(urlCrs, true);
    closeModal("crs-entry-modal");
  }
})();
