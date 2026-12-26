(function () {
  "use strict";

  const DATA = window.SLOPELAND_DATA;
  const GIS = window.GIS_IO;
  if (!DATA || !GIS) {
    console.error("缺少 SLOPELAND_DATA 或 GIS_IO 模組");
    return;
  }

  const STORAGE_KEYS = {
    CUSTOM_RECORDS: "ty_slopeland_records_v3",
    CASE_OVERRIDES: "ty_slopeland_case_overrides_v3",
    DELETED_CASES: "ty_slopeland_deleted_cases_v3",
    STYLES: "ty_slopeland_styles_v3",
    CUTOFF: "ty_slopeland_cutoff_v3",
    SIDEBAR_W: "ty_slopeland_sidebar_w_v3",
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

  // 底圖清單（明確標示採用版次年月與原生座標系統）
  const BASEMAP_DEFS = [
    {
      id: "nlsc_emap",
      name: "國土測繪中心 臺灣通用電子地圖",
      dateLabel: "115年11月版（雙月更新）",
      nativeCrs: "TWD97 (EPSG:3826)",
      crsNote: "版次：115年11月更新｜原生基準：TWD97 (EPSG:3826)｜圖磚：EPSG:3857",
      layers: [
        {
          url: "https://wmts.nlsc.gov.tw/wmts/EMAP/default/GoogleMapsCompatible/{z}/{y}/{x}",
          opts: { maxNativeZoom: 19, maxZoom: 21, attribution: "© 內政部國土測繪中心 (115.11)" },
        },
      ],
    },
    {
      id: "nlsc_emap5",
      name: "國土測繪中心 通用電子地圖（含等高線）",
      dateLabel: "115年11月版",
      nativeCrs: "TWD97 (EPSG:3826)",
      crsNote: "版次：115年11月更新（含地形等高線）｜原生基準：TWD97 (EPSG:3826)",
      layers: [
        {
          url: "https://wmts.nlsc.gov.tw/wmts/EMAP5/default/GoogleMapsCompatible/{z}/{y}/{x}",
          opts: { maxNativeZoom: 19, maxZoom: 21, attribution: "© 內政部國土測繪中心 (115.11)" },
        },
      ],
    },
    {
      id: "nlsc_photo_mix",
      name: "國土測繪中心 正射影像＋透明道路門牌",
      dateLabel: "114年航拍（115年6月發布）＋115年11月路網",
      nativeCrs: "TWD97 (EPSG:3826)",
      crsNote: "影像：114年航拍正射（115.06上架）｜路網：115.11｜原生基準：TWD97 (EPSG:3826)",
      layers: [
        {
          url: "https://wmts.nlsc.gov.tw/wmts/PHOTO2/default/GoogleMapsCompatible/{z}/{y}/{x}",
          opts: { maxNativeZoom: 19, maxZoom: 21, attribution: "© 內政部國土測繪中心 正射影像" },
        },
        {
          url: "https://wmts.nlsc.gov.tw/wmts/EMAP2/default/GoogleMapsCompatible/{z}/{y}/{x}",
          opts: { maxNativeZoom: 19, maxZoom: 21 },
        },
      ],
    },
    {
      id: "google_hybrid",
      name: "Google 衛星混合地圖（影像＋路網地標）",
      dateLabel: "2025–2026 圖磚彙整版",
      nativeCrs: "WGS84 (EPSG:4326)",
      crsNote: "版次：2025–2026 衛星與道路彙整｜原生基準：WGS84 (EPSG:4326)",
      layers: [
        {
          url: "https://mt1.google.com/vt/lyrs=y&hl=zh-TW&x={x}&y={y}&z={z}",
          opts: { maxNativeZoom: 20, maxZoom: 21, attribution: "© Google Maps (2025-2026)" },
        },
      ],
    },
    {
      id: "google_streets",
      name: "Google 一般街道地圖",
      dateLabel: "2026年圖磚版",
      nativeCrs: "WGS84 (EPSG:4326)",
      crsNote: "版次：2026 Google 街道向量圖磚｜原生基準：WGS84 (EPSG:4326)",
      layers: [
        {
          url: "https://mt1.google.com/vt/lyrs=m&hl=zh-TW&x={x}&y={y}&z={z}",
          opts: { maxNativeZoom: 20, maxZoom: 21, attribution: "© Google Maps (2026)" },
        },
      ],
    },
    {
      id: "google_sat",
      name: "Google 純衛星影像（無文字標註）",
      dateLabel: "2025–2026 衛星影像版",
      nativeCrs: "WGS84 (EPSG:4326)",
      crsNote: "版次：2025–2026 純衛星影像｜原生基準：WGS84 (EPSG:4326)",
      layers: [
        {
          url: "https://mt1.google.com/vt/lyrs=s&hl=zh-TW&x={x}&y={y}&z={z}",
          opts: { maxNativeZoom: 20, maxZoom: 21, attribution: "© Google Maps (2025-2026)" },
        },
      ],
    },
    {
      id: "google_terrain",
      name: "Google 地形暈渲與等高線地圖",
      dateLabel: "2026年地形圖磚版",
      nativeCrs: "WGS84 (EPSG:4326)",
      crsNote: "版次：2026 Google 地形等高線暈渲｜原生基準：WGS84 (EPSG:4326)",
      layers: [
        {
          url: "https://mt1.google.com/vt/lyrs=p&hl=zh-TW&x={x}&y={y}&z={z}",
          opts: { maxNativeZoom: 18, maxZoom: 21, attribution: "© Google Maps Terrain" },
        },
      ],
    },
    {
      id: "osm",
      name: "OpenStreetMap 開放街圖",
      dateLabel: "2026年12月即時社群更新版",
      nativeCrs: "WGS84 (EPSG:4326)",
      crsNote: "版次：2026.12 即時社群圖資｜原生基準：WGS84 (EPSG:4326)",
      layers: [
        {
          url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
          opts: { maxNativeZoom: 19, maxZoom: 21, attribution: "© OpenStreetMap contributors" },
        },
      ],
    },
  ];

  // 非都市土地使用分區與使用地色票（用於互動向量分區圖層與浮動圖例）
  const ZONING_PALETTE = {
    山坡地保育區: "#C26B38",
    風景區: "#7A496B",
    一般農業區: "#4D7A5A",
    特定農業區: "#2E6B4E",
    森林區: "#1F5233",
    鄉村區: "#A63A3A",
    工業區: "#57606A",
    特定專用區: "#2F4B6E",
    河川區: "#3B82A6",
    其他分區: "#8C7A6B",
  };

  const LANDTYPE_PALETTE = {
    農牧用地: "#4D7A5A",
    林業用地: "#1F5233",
    丙種建築用地: "#A63A3A",
    甲種建築用地: "#C94A4A",
    乙種建築用地: "#B84A62",
    丁種建築用地: "#57606A",
    特定目的事業用地: "#7A496B",
    國土保安用地: "#2E6B62",
    交通用地: "#8C6239",
    水利用地: "#3B82A6",
    遊憩用地: "#C26B38",
    殯葬用地: "#6E5A7F",
    其他用地: "#8C7A6B",
  };

  // 經實測於桃園市 100% 可正常顯示且標明採用年月之疊加圖層庫
  const OVERLAY_DEFS = [
    {
      id: "PARCEL_ZONING",
      kind: "parcel_vector",
      field: "zoning",
      name: "坡地非都市土地使用分區圖（互動地籍區塊）",
      dateLabel: "113–115年地籍編定版",
      nativeCrs: "TWD97",
      sub: "山坡地保育區、風景區、一般／特定農業區、森林區、鄉村區等 2,195 筆地籍分區著色（附圖例與點擊查詢）",
      defaultOpacity: 0.78,
    },
    {
      id: "PARCEL_LANDTYPE",
      kind: "parcel_vector",
      field: "landType",
      name: "坡地非都市使用地類別編定圖（互動地籍區塊）",
      dateLabel: "113–115年地籍編定版",
      nativeCrs: "TWD97",
      sub: "農牧、林業、丙／丁種建築、特定目的事業、國土保安、殯葬用地編定區塊（附圖例與點擊查詢）",
      defaultOpacity: 0.78,
    },
    {
      id: "LANDSECT",
      kind: "wmts",
      name: "地段外圍圖（段籍界線・段名對照）",
      dateLabel: "115年10月版",
      nativeCrs: "TWD97",
      sub: "內政部國土測繪中心地段界線與段名標註（核對地段號必備）",
      url: "https://wmts.nlsc.gov.tw/wmts/LANDSECT/default/GoogleMapsCompatible/{z}/{y}/{x}",
      maxNativeZoom: 18,
      defaultOpacity: 0.88,
    },
    {
      id: "LUIMAP",
      kind: "wmts",
      name: "國土利用現況調查成果圖（全類別總覽）",
      dateLabel: "114年11月版（含115.11局部更新）",
      nativeCrs: "TWD97",
      sub: "國土測繪中心三級土地利用分類（農業、森林、交通、水利、建築、裸露地等完整色塊）",
      url: "https://wmts.nlsc.gov.tw/wmts/LUIMAP/default/GoogleMapsCompatible/{z}/{y}/{x}",
      maxNativeZoom: 18,
      defaultOpacity: 0.65,
    },
    {
      id: "LUIMAP01",
      kind: "wmts",
      name: "國土利用現況－農業利用土地分層",
      dateLabel: "114年11月版",
      nativeCrs: "TWD97",
      sub: "單獨套疊稻作、旱作、果園、茶園與農業附屬設施現況範圍",
      url: "https://wmts.nlsc.gov.tw/wmts/LUIMAP01/default/GoogleMapsCompatible/{z}/{y}/{x}",
      maxNativeZoom: 18,
      defaultOpacity: 0.72,
    },
    {
      id: "LUIMAP02",
      kind: "wmts",
      name: "國土利用現況－森林利用土地分層",
      dateLabel: "114年11月版",
      nativeCrs: "TWD97",
      sub: "單獨套疊闊葉林、針葉林、竹林與混合林覆蓋分布（對照林地砍伐開挖）",
      url: "https://wmts.nlsc.gov.tw/wmts/LUIMAP02/default/GoogleMapsCompatible/{z}/{y}/{x}",
      maxNativeZoom: 18,
      defaultOpacity: 0.72,
    },
    {
      id: "LUIMAP05",
      kind: "wmts",
      name: "國土利用現況－建築使用土地分層",
      dateLabel: "114年11月版",
      nativeCrs: "TWD97",
      sub: "單獨套疊住宅、工業廠房倉儲、商業與公共建築現況（對照鐵皮建地擴張）",
      url: "https://wmts.nlsc.gov.tw/wmts/LUIMAP05/default/GoogleMapsCompatible/{z}/{y}/{x}",
      maxNativeZoom: 18,
      defaultOpacity: 0.76,
    },
    {
      id: "LAND_OPENDATA",
      kind: "wmts",
      name: "公有土地地籍經界圖",
      dateLabel: "114年8月版",
      nativeCrs: "TWD97",
      sub: "國土測繪中心開放公有地地籍經界線（需放大至 Zoom 15+ 顯示細部宗地線）",
      url: "https://wmts.nlsc.gov.tw/wmts/LAND_OPENDATA/default/GoogleMapsCompatible/{z}/{y}/{x}",
      maxNativeZoom: 19,
      minHintZoom: 15,
      defaultOpacity: 0.85,
    },
    {
      id: "MOI_CONTOUR_2",
      kind: "wmts",
      name: "內政部 20m 數值地形等高線圖",
      dateLabel: "112年內政部 DEM 產製版",
      nativeCrs: "TWD97",
      sub: "全尺度地形等高線與高程標記，判讀陡坡超限利用與山谷回填地形",
      url: "https://wmts.nlsc.gov.tw/wmts/MOI_CONTOUR_2/default/GoogleMapsCompatible/{z}/{y}/{x}",
      maxNativeZoom: 18,
      defaultOpacity: 0.72,
    },
    {
      id: "B5000",
      kind: "wmts",
      name: "1/5000 基本地形圖（細部地物與高程）",
      dateLabel: "105–110年分批修測版",
      nativeCrs: "TWD97",
      sub: "五千分之一地形圖框、山脊山谷線與細部地物（建議放大至 Zoom 14+ 檢視）",
      url: "https://wmts.nlsc.gov.tw/wmts/B5000/default/GoogleMapsCompatible/{z}/{y}/{x}",
      maxNativeZoom: 17,
      minHintZoom: 14,
      defaultOpacity: 0.68,
    },
    {
      id: "GeoSensitive2",
      kind: "wmts",
      name: "地質敏感區（山崩與地滑敏感區）",
      dateLabel: "111年12月地調所公告版",
      nativeCrs: "TWD97",
      sub: "經濟部地質調查及礦業管理中心公告桃園山崩與地滑地質敏感區範圍",
      url: "https://wmts.nlsc.gov.tw/wmts/GeoSensitive2/default/GoogleMapsCompatible/{z}/{y}/{x}",
      maxNativeZoom: 16,
      defaultOpacity: 0.74,
    },
    {
      id: "Village",
      kind: "wmts",
      name: "鄉鎮市區及村里界線圖",
      dateLabel: "114年9月民政司版",
      nativeCrs: "TWD97",
      sub: "桃園市各行政區與村里名稱邊界線",
      url: "https://wmts.nlsc.gov.tw/wmts/Village/default/GoogleMapsCompatible/{z}/{y}/{x}",
      maxNativeZoom: 18,
      defaultOpacity: 0.85,
    },
  ];

  const DEFAULT_LAYER_STYLES = {
    cases: { label: "相關案件（獨立蒐集）", color: "#2F4B6E", size: 8, shape: "pin" },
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
    TARGET3: { center: [24.858, 121.298], zoom: 11 },
    龍潭區: { center: [24.844, 121.208], zoom: 13 },
    復興區: { center: [24.768, 121.365], zoom: 12 },
    龜山區: { center: [25.016, 121.356], zoom: 13 },
    ALL: { center: [24.885, 121.275], zoom: 11 },
  };

  const CODE_MAP = {};
  (DATA.violationCodes || []).forEach((vc) => {
    CODE_MAP[vc.code] = vc;
  });

  // 預先建立桃園各行政區代表座標點供匯入 SHP/KML/TIF 自動判識涵蓋行政區
  const DISTRICT_CENTROIDS = (function computeDistrictCentroids() {
    const acc = {};
    (DATA.changePoints || []).forEach((cp) => {
      if (!cp.district || !isFinite(cp.lat) || !isFinite(cp.lng)) return;
      if (!acc[cp.district]) acc[cp.district] = { sumLat: 0, sumLng: 0, n: 0, pts: [] };
      acc[cp.district].sumLat += cp.lat;
      acc[cp.district].sumLng += cp.lng;
      acc[cp.district].n += 1;
      if (acc[cp.district].pts.length < 40) {
        acc[cp.district].pts.push([cp.lat, cp.lng]);
      }
    });
    return Object.entries(acc).map(([district, info]) => ({
      district,
      lat: info.sumLat / info.n,
      lng: info.sumLng / info.n,
      pts: info.pts,
    }));
  })();

  // ==================== APPLICATION STATE ====================
  const state = {
    crs: "TWD97",
    hasEnteredCrs: false,
    basemapId: "nlsc_emap",
    basemapOpacity: 1.0,
    district: "TARGET3",
    year: "ALL",
    freq: "ALL", // "ALL" | "每月" | "跨季"
    code: "ALL",
    search: "",
    onlyAll3Yr: false,
    t4ShowAll: false, // false = 一般非違規通報點, true = 全部通報母體
    activeTab: "cases",
    caseSrcPill: "ALL",
    ptTierPill: "ALL_VIOL",
    pointsListLimit: 120,
    layersOn: {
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
      "截至 115年第11期（每月通報至12月・跨季至第4季）",
    customRecords: loadCustomRecords(),
    caseOverrides: loadCaseOverrides(),
    deletedCaseIds: loadDeletedCaseIds(),
    editingCaseId: null,
    pendingDeleteCaseId: null,
    pendingAdminCallback: null,
    // 統一疊加圖層順序堆疊（索引 0 = 最上層，依序往下疊放，支援內建疊圖與手動匯入 SHP/KML/TIF/圖磚）
    layerStack: [],
    importedLayers: [],
    selectedContext: null, // { district, section, lot, locationLabel, lat, lng, title }
    pickingCoordMode: false,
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
    } catch (_e) {
      return JSON.parse(JSON.stringify(DEFAULT_LAYER_STYLES));
    }
  }

  function loadCustomRecords() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.CUSTOM_RECORDS);
      return raw ? JSON.parse(raw) : [];
    } catch (_e) {
      return [];
    }
  }

  function saveCustomRecords() {
    try {
      localStorage.setItem(STORAGE_KEYS.CUSTOM_RECORDS, JSON.stringify(state.customRecords));
    } catch (_e) {}
  }

  function loadCaseOverrides() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.CASE_OVERRIDES);
      return raw ? JSON.parse(raw) : {};
    } catch (_e) {
      return {};
    }
  }

  function saveCaseOverrides() {
    try {
      localStorage.setItem(STORAGE_KEYS.CASE_OVERRIDES, JSON.stringify(state.caseOverrides));
    } catch (_e) {}
  }

  function loadDeletedCaseIds() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.DELETED_CASES);
      return raw ? JSON.parse(raw) : [];
    } catch (_e) {
      return [];
    }
  }

  function saveDeletedCaseIds() {
    try {
      localStorage.setItem(STORAGE_KEYS.DELETED_CASES, JSON.stringify(state.deletedCaseIds));
    } catch (_e) {}
  }

  // ==================== UTILITIES & TOAST ====================
  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  let toastTimer = null;
  function showToast(msg, durationMs) {
    const el = document.getElementById("toast-banner");
    if (!el) return;
    el.textContent = msg;
    el.classList.remove("hidden");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.classList.add("hidden");
    }, durationMs || 4200);
  }

  async function copyTextToClipboard(txt) {
    if (!txt) return false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(txt);
        return true;
      }
    } catch (_e) {}
    try {
      const ta = document.createElement("textarea");
      ta.value = txt;
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      return true;
    } catch (_e2) {
      return false;
    }
  }

  function formatPointCoords(item, crsKey) {
    const key = crsKey || state.crs;
    if (key === "TWD97") {
      const [x, y] =
        item.e97 && item.n97
          ? [Math.round(item.e97), Math.round(item.n97)]
          : GIS.fromWgs84(item.lng, item.lat, "TWD97").map(Math.round);
      return `E ${x.toLocaleString()} , N ${y.toLocaleString()} m`;
    }
    if (key === "TWD67") {
      const [x, y] =
        item.e67 && item.n67
          ? [Math.round(item.e67), Math.round(item.n67)]
          : GIS.fromWgs84(item.lng, item.lat, "TWD67").map(Math.round);
      return `E ${x.toLocaleString()} , N ${y.toLocaleString()} m`;
    }
    return `${Number(item.lat).toFixed(6)}°N , ${Number(item.lng).toFixed(6)}°E`;
  }

  function formatLatLngHud(lat, lng, crsKey) {
    const key = crsKey || state.crs;
    if (key === "WGS84") {
      return `${lat.toFixed(6)}°N , ${lng.toFixed(6)}°E`;
    }
    const [x, y] = GIS.fromWgs84(lng, lat, key);
    return `E ${Math.round(x).toLocaleString()} , N ${Math.round(y).toLocaleString()} m`;
  }

  function getPlainCodeName(code) {
    if (!code || code === "none") return "無違規";
    if (code === "policy") return "土地編定／計畫／標案";
    return CODE_MAP[code] ? CODE_MAP[code].name : String(code);
  }

  function getSuspectCodeName(code) {
    if (!code || code === "policy") return "土地編定／開發標案";
    return CODE_MAP[code] ? CODE_MAP[code].suspectLabel : `疑似${code}`;
  }

  function buildParcelCopyString(ctx) {
    if (!ctx) return "";
    const parts = [];
    if (ctx.district) parts.push(ctx.district);
    const cleanSec = String(ctx.section || "").replace(/^區.+里/, "");
    if (cleanSec && cleanSec !== "—") parts.push(cleanSec);
    if (ctx.lot && ctx.lot !== "—") parts.push(String(ctx.lot).replace(/地號$/, "") + "地號");
    if (parts.length <= 1 && ctx.locationLabel) return ctx.locationLabel;
    return parts.join(" ");
  }

  // 點擊外部地籍／分區／山坡地查詢連結時，自動複製地段地號並提示
  window.__openSmartExtQuery = async function (targetUrl, siteName, copyStr) {
    if (copyStr) {
      const ok = await copyTextToClipboard(copyStr);
      if (ok) {
        showToast(`已自動複製「${copyStr}」，進入【${siteName}】後可直接 Ctrl+V 貼上查詢！`, 4800);
      } else {
        showToast(`前往【${siteName}】（查詢標示：${copyStr}）`, 3800);
      }
    }
    window.open(targetUrl, "_blank", "noopener,noreferrer");
  };

  // ==================== LEAFLET MAP INITIALIZATION ====================
  const map = L.map("map", {
    center: DISTRICT_VIEWS.TARGET3.center,
    zoom: DISTRICT_VIEWS.TARGET3.zoom,
    zoomControl: false,
    preferCanvas: true,
  });
  L.control.zoom({ position: "topright" }).addTo(map);
  L.control.scale({ position: "bottomleft", imperial: false }).addTo(map);

  // 建立分層 Pane，確保疊加圖層順序可控且絕不遮擋點位點擊
  const PANE_Z = {
    polyPane: 430,
    highlightPane: 445,
    t4Pane: 610,
    t3Pane: 620,
    t2Pane: 630,
    t1Pane: 640,
    casesPane: 650,
  };
  Object.entries(PANE_Z).forEach(([pName, z]) => {
    const p = map.createPane(pName);
    p.style.zIndex = String(z);
  });

  // 為各點位層建立標準官方 L.canvas 渲染器（不使用任何私有屬性 hack）
  const canvasRenderers = {
    poly: L.canvas({ pane: "polyPane", padding: 0.4 }),
    t4: L.canvas({ pane: "t4Pane", padding: 0.5 }),
    t3: L.canvas({ pane: "t3Pane", padding: 0.5 }),
    t2: L.canvas({ pane: "t2Pane", padding: 0.5 }),
    t1: L.canvas({ pane: "t1Pane", padding: 0.5 }),
    cases: L.canvas({ pane: "casesPane", padding: 0.5 }),
  };

  const basemapGroup = L.layerGroup().addTo(map);
  const polyGroup = L.layerGroup().addTo(map);
  const highlightGroup = L.layerGroup().addTo(map);
  const pointGroups = {
    t4: L.layerGroup().addTo(map),
    t3: L.layerGroup().addTo(map),
    t2: L.layerGroup().addTo(map),
    t1: L.layerGroup().addTo(map),
    cases: L.layerGroup().addTo(map),
  };

  // 快速索引，支援點擊左側清單卡片立即跳轉地圖並開啟氣泡
  const markerIndex = {
    cases: new Map(),
    points: new Map(),
  };

  // ==================== STANDARD MARKER & SVG SYMBOL FACTORY ====================
  function buildSymbolSvg(shape, color, size, all3Yr) {
    const r = Math.max(4, Number(size) || 6);
    const pad = all3Yr ? 6 : 3;
    const half = r + pad;
    const box = half * 2;
    const ringSvg = all3Yr
      ? `<circle cx="${half}" cy="${half}" r="${r + 3.8}" fill="none" stroke="#7A496B" stroke-width="2.1" stroke-dasharray="3,1.6" />`
      : "";

    let body = "";
    if (shape === "hollow") {
      body = `<circle cx="${half}" cy="${half}" r="${r}" fill="${color}" fill-opacity="0.16" stroke="${color}" stroke-width="2.2" />`;
    } else if (shape === "target") {
      body = `<circle cx="${half}" cy="${half}" r="${r + 0.8}" fill="#ffffff" fill-opacity="0.82" stroke="${color}" stroke-width="2" />
              <circle cx="${half}" cy="${half}" r="${Math.max(2.2, r * 0.48)}" fill="${color}" />`;
    } else if (shape === "diamond") {
      const d = r + 1.5;
      body = `<polygon points="${half},${half - d} ${half + d},${half} ${half},${half + d} ${half - d},${half}" fill="${color}" stroke="#ffffff" stroke-width="1.3" />`;
    } else if (shape === "square") {
      const s = r * 1.65;
      body = `<rect x="${half - s / 2}" y="${half - s / 2}" width="${s}" height="${s}" rx="1.5" fill="${color}" stroke="#ffffff" stroke-width="1.3" />`;
    } else if (shape === "triangle") {
      const d = r + 2;
      body = `<polygon points="${half},${half - d} ${half + d},${half + d * 0.82} ${half - d},${half + d * 0.82}" fill="${color}" stroke="#ffffff" stroke-width="1.3" />`;
    } else if (shape === "hexagon") {
      const pts = [];
      for (let i = 0; i < 6; i++) {
        const ang = (Math.PI / 3) * i - Math.PI / 6;
        pts.push(`${(half + (r + 1) * Math.cos(ang)).toFixed(1)},${(half + (r + 1) * Math.sin(ang)).toFixed(1)}`);
      }
      body = `<polygon points="${pts.join(" ")}" fill="${color}" stroke="#ffffff" stroke-width="1.3" />`;
    } else if (shape === "star") {
      const pts = [];
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? r + 2.2 : (r + 2.2) * 0.46;
        const ang = (Math.PI / 5) * i - Math.PI / 2;
        pts.push(`${(half + rad * Math.cos(ang)).toFixed(1)},${(half + rad * Math.sin(ang)).toFixed(1)}`);
      }
      body = `<polygon points="${pts.join(" ")}" fill="${color}" stroke="#ffffff" stroke-width="1.1" />`;
    } else if (shape === "pin") {
      const w = r + 2;
      const topY = half - w * 0.85;
      const tipY = half + w * 1.25;
      body = `<path d="M ${half} ${tipY} C ${half - w * 0.25} ${half + w * 0.55}, ${half - w} ${half + w * 0.1}, ${half - w} ${topY + w * 0.55} A ${w} ${w} 0 1 1 ${half + w} ${topY + w * 0.55} C ${half + w} ${half + w * 0.1}, ${half + w * 0.25} ${half + w * 0.55}, ${half} ${tipY} Z" fill="${color}" stroke="#ffffff" stroke-width="1.4" />
              <circle cx="${half}" cy="${topY + w * 0.52}" r="${Math.max(2, w * 0.34)}" fill="#ffffff" />`;
    } else {
      body = `<circle cx="${half}" cy="${half}" r="${r}" fill="${color}" stroke="#ffffff" stroke-width="1.3" />`;
    }

    return {
      box,
      half,
      svg: `<svg width="${box}" height="${box}" viewBox="0 0 ${box} ${box}" xmlns="http://www.w3.org/2000/svg">${ringSvg}${body}</svg>`,
    };
  }

  function addStyledMarkerToGroup(group, lat, lng, styleCfg, all3Yr, paneName, renderer, onClickPopupHtmlFn) {
    const shape = styleCfg.shape || "circle";
    const color = styleCfg.color || "#2F4B6E";
    const sz = Math.max(4, Number(styleCfg.size) || 6);
    let mainLayer = null;

    if (shape === "circle" || shape === "hollow" || shape === "target") {
      if (all3Yr) {
        L.circleMarker([lat, lng], {
          renderer,
          pane: paneName,
          radius: sz + (shape === "target" ? 5 : 3.8),
          color: "#7A496B",
          weight: 2.1,
          fill: false,
          interactive: false,
        }).addTo(group);
      }

      if (shape === "circle") {
        mainLayer = L.circleMarker([lat, lng], {
          renderer,
          pane: paneName,
          radius: sz,
          color: "#ffffff",
          weight: 1.3,
          fillColor: color,
          fillOpacity: 0.9,
        }).addTo(group);
      } else if (shape === "hollow") {
        mainLayer = L.circleMarker([lat, lng], {
          renderer,
          pane: paneName,
          radius: sz,
          color: color,
          weight: 2.1,
          fillColor: color,
          fillOpacity: 0.14,
        }).addTo(group);
      } else {
        // target (雙圈同心標靶)
        mainLayer = L.circleMarker([lat, lng], {
          renderer,
          pane: paneName,
          radius: sz + 1.4,
          color: color,
          weight: 2.0,
          fillColor: "#ffffff",
          fillOpacity: 0.84,
        }).addTo(group);

        L.circleMarker([lat, lng], {
          renderer,
          pane: paneName,
          radius: Math.max(2.4, sz * 0.48),
          color: color,
          weight: 1,
          fillColor: color,
          fillOpacity: 1.0,
          interactive: false,
        }).addTo(group);
      }
    } else {
      const sym = buildSymbolSvg(shape, color, sz, all3Yr);
      const icon = L.divIcon({
        className: "custom-pt-icon",
        html: sym.svg,
        iconSize: [sym.box, sym.box],
        iconAnchor: shape === "pin" ? [sym.half, sym.box - 2] : [sym.half, sym.half],
        popupAnchor: [0, -sz - 4],
      });
      mainLayer = L.marker([lat, lng], { pane: paneName, icon }).addTo(group);
    }

    if (mainLayer && onClickPopupHtmlFn) {
      mainLayer.bindPopup(() => onClickPopupHtmlFn(), { maxWidth: 375, minWidth: 305 });
    }
    return mainLayer;
  }

  function updateToolbarSymbolPreviews() {
    document.querySelectorAll("[data-sym-preview]").forEach((el) => {
      const key = el.getAttribute("data-sym-preview");
      const st = state.styles[key];
      if (!st) return;
      const sym = buildSymbolSvg(st.shape, st.color, 5, false);
      el.innerHTML = sym.svg;
    });
  }

  // ==================== BASEMAP & UNIFIED OVERLAY ORDER STACK ====================
  function applyBasemap(basemapId) {
    const bm = BASEMAP_DEFS.find((b) => b.id === basemapId) || BASEMAP_DEFS[0];
    state.basemapId = bm.id;
    basemapGroup.clearLayers();
    bm.layers.forEach((lDef) => {
      const tl = L.tileLayer(lDef.url, {
        ...lDef.opts,
        opacity: state.basemapOpacity,
      });
      basemapGroup.addLayer(tl);
    });
    const tag = document.getElementById("active-basemap-crs-tag");
    if (tag) tag.textContent = `${bm.nativeCrs}｜${bm.dateLabel}`;
    renderBasemapList();
  }

  function updateBasemapOpacity(val0to1) {
    state.basemapOpacity = val0to1;
    basemapGroup.eachLayer((tl) => {
      if (tl.setOpacity) tl.setOpacity(val0to1);
    });
  }

  function ensureStackPane(stackId, allowPointer) {
    const paneName = `stack_${stackId}`;
    let pane = map.getPane(paneName);
    if (!pane) {
      pane = map.createPane(paneName);
    }
    pane.style.pointerEvents = allowPointer ? "auto" : "none";
    return paneName;
  }

  // 依據 state.layerStack 順序（index 0 為最頂層）動態同步所有疊加圖層的 CSS z-index
  function syncStackZOrder() {
    const total = state.layerStack.length;
    state.layerStack.forEach((entry, idx) => {
      const pane = map.getPane(entry.paneName);
      if (pane) {
        // 底圖為 200，疊加圖層介於 310 ~ 410，最上層 idx=0 獲得最高 zIndex
        const z = 310 + (total - 1 - idx) * 3;
        pane.style.zIndex = String(z);
      }
    });
    updateZoningLegendBox();
  }

  function buildParcelVectorLayer(fieldKey, paneName, opacity) {
    const palette = fieldKey === "zoning" ? ZONING_PALETTE : LANDTYPE_PALETTE;
    const titleLabel = fieldKey === "zoning" ? "非都市土地使用分區" : "非都市使用地編定類別";
    const group = L.layerGroup();

    (DATA.changePoints || []).forEach((cp) => {
      const val = (cp[fieldKey] || "").trim();
      if (!val || !cp.poly || cp.poly.length < 3) return;
      const col = palette[val] || (fieldKey === "zoning" ? ZONING_PALETTE.其他分區 : LANDTYPE_PALETTE.其他用地);
      const poly = L.polygon(cp.poly, {
        pane: paneName,
        color: col,
        weight: 2.2,
        opacity: Math.min(1, opacity + 0.15),
        fillColor: col,
        fillOpacity: Math.max(0.22, opacity * 0.58),
      });
      const locText = `${cp.district}${cp.section ? " " + cp.section : ""}${cp.lot ? " " + cp.lot + "地號" : ""}`;
      poly.bindPopup(
        `<div class="pop-top">
           <span class="tag tag-code">${esc(titleLabel)}</span>
           <span class="date-tag">113–115年地籍屬性</span>
         </div>
         <h4 class="pop-title">${esc(val)}</h4>
         <div class="pop-kv">
           <span class="pop-k">地段地號</span><span class="pop-v">${esc(locText)}</span>
           <span class="pop-k">使用分區</span><span class="pop-v">${esc(cp.zoning || "—")}</span>
           <span class="pop-k">使用地類別</span><span class="pop-v">${esc(cp.landType || "—")}</span>
           <span class="pop-k">面積</span><span class="pop-v">${(cp.area || 0).toLocaleString()} ㎡</span>
           <span class="pop-k">座標(${esc(state.crs)})</span><span class="pop-v">${esc(formatPointCoords(cp, state.crs))}</span>
         </div>`,
        { maxWidth: 340 }
      );
      group.addLayer(poly);
    });
    return group;
  }

  function applyLayerEntryOpacity(entry, opacity) {
    entry.opacity = opacity;
    const lyr = entry.leafletLayer;
    if (!lyr) return;
    if (lyr.setOpacity) {
      lyr.setOpacity(opacity);
    } else if (lyr.setStyle) {
      lyr.setStyle({
        opacity: Math.min(1, opacity + 0.12),
        fillOpacity: Math.max(0.15, opacity * 0.55),
      });
    } else if (lyr.eachLayer) {
      lyr.eachLayer((sub) => {
        if (sub.setOpacity) sub.setOpacity(opacity);
        else if (sub.setStyle) {
          sub.setStyle({
            opacity: Math.min(1, opacity + 0.15),
            fillOpacity: Math.max(0.2, opacity * 0.58),
          });
        }
      });
    }
  }

  function toggleCatalogOverlay(ovId, forceOn) {
    const existingIdx = state.layerStack.findIndex((e) => e.id === ovId);
    const shouldOn = typeof forceOn === "boolean" ? forceOn : existingIdx === -1;

    if (!shouldOn) {
      if (existingIdx !== -1) {
        const [removed] = state.layerStack.splice(existingIdx, 1);
        if (removed.leafletLayer) map.removeLayer(removed.leafletLayer);
        syncStackZOrder();
        renderLayerStackUI();
        renderOverlayCatalogUI();
      }
      return;
    }

    if (existingIdx !== -1) return;
    const def = OVERLAY_DEFS.find((d) => d.id === ovId);
    if (!def) return;

    const isVector = def.kind === "parcel_vector";
    const paneName = ensureStackPane(def.id, isVector);
    let leafletLayer = null;

    if (isVector) {
      leafletLayer = buildParcelVectorLayer(def.field, paneName, def.defaultOpacity);
    } else {
      leafletLayer = L.tileLayer(def.url, {
        pane: paneName,
        maxNativeZoom: def.maxNativeZoom || 18,
        maxZoom: 21,
        opacity: def.defaultOpacity,
      });
    }

    leafletLayer.addTo(map);
    state.layerStack.unshift({
      id: def.id,
      source: "catalog",
      name: def.name,
      dateLabel: def.dateLabel,
      crsLabel: def.nativeCrs,
      regionNote: "全桃園市範圍適用",
      minHintZoom: def.minHintZoom || 0,
      opacity: def.defaultOpacity,
      paneName,
      leafletLayer,
    });

    if (def.minHintZoom && map.getZoom() < def.minHintZoom) {
      map.setZoom(def.minHintZoom);
      showToast(`已自動放大至 Zoom ${def.minHintZoom} 以顯示「${def.name}」細部圖資`, 3600);
    }

    syncStackZOrder();
    renderLayerStackUI();
    renderOverlayCatalogUI();
  }

  function moveStackItem(stackId, dir) {
    const idx = state.layerStack.findIndex((e) => e.id === stackId);
    if (idx === -1) return;
    const targetIdx = idx + dir; // dir = -1 (上移), +1 (下移)
    if (targetIdx < 0 || targetIdx >= state.layerStack.length) return;
    const tmp = state.layerStack[idx];
    state.layerStack[idx] = state.layerStack[targetIdx];
    state.layerStack[targetIdx] = tmp;
    syncStackZOrder();
    renderLayerStackUI();
  }

  function removeStackItem(stackId) {
    const idx = state.layerStack.findIndex((e) => e.id === stackId);
    if (idx !== -1) {
      const [removed] = state.layerStack.splice(idx, 1);
      if (removed.leafletLayer) map.removeLayer(removed.leafletLayer);
    }
    const imp = state.importedLayers.find((x) => x.id === stackId);
    if (imp) imp.visible = false;

    syncStackZOrder();
    renderLayerStackUI();
    renderOverlayCatalogUI();
    renderImportedLayersUI();
  }

  function updateZoningLegendBox() {
    const box = document.getElementById("zoning-legend-box");
    if (!box) return;
    const hasZoning = state.layerStack.some((e) => e.id === "PARCEL_ZONING");
    const hasLandType = state.layerStack.some((e) => e.id === "PARCEL_LANDTYPE");
    if (!hasZoning && !hasLandType) {
      box.classList.add("hidden");
      box.innerHTML = "";
      return;
    }

    const blocks = [];
    if (hasZoning) {
      const items = Object.entries(ZONING_PALETTE)
        .slice(0, 8)
        .map(
          ([lbl, col]) =>
            `<div class="z-leg-item"><span class="z-leg-swatch" style="background:${col}"></span><span>${esc(lbl)}</span></div>`
        )
        .join("");
      blocks.push(
        `<div class="zoning-legend-title">非都市使用分區（113–115年地籍）</div><div class="zoning-legend-grid">${items}</div>`
      );
    }
    if (hasLandType) {
      const items = Object.entries(LANDTYPE_PALETTE)
        .slice(0, 8)
        .map(
          ([lbl, col]) =>
            `<div class="z-leg-item"><span class="z-leg-swatch" style="background:${col}"></span><span>${esc(lbl)}</span></div>`
        )
        .join("");
      blocks.push(
        `<div class="zoning-legend-title" style="${hasZoning ? "margin-top:7px" : ""}">非都市使用地類別（113–115年地籍）</div><div class="zoning-legend-grid">${items}</div>`
      );
    }

    box.innerHTML = blocks.join("");
    box.classList.remove("hidden");
  }

  // ==================== FILTERING & SEPARATED DATA GETTERS ====================
  function getAllCases() {
    const deletedSet = new Set(state.deletedCaseIds || []);
    const customCases = state.customRecords
      .filter((r) => r.recordKind === "case" && !deletedSet.has(r.id))
      .map((r) => ({ ...r, _statusLabel: "手動新增" }));

    const builtinCases = (DATA.curatedCases || [])
      .filter((c) => !deletedSet.has(c.id))
      .map((c) => {
        const ov = state.caseOverrides && state.caseOverrides[c.id];
        if (ov) {
          return { ...c, ...ov, _statusLabel: "已編輯更新" };
        }
        return { ...c, _statusLabel: "預設蒐集" };
      });

    return [...customCases, ...builtinCases];
  }

  function getAllOfficialT1Points() {
    const customT1 = state.customRecords.filter((r) => r.recordKind === "point" && r.tier === "違規點");
    return [...customT1, ...(DATA.officialViolationPoints || [])];
  }

  function getAllChangePoints() {
    const customCp = state.customRecords.filter((r) => r.recordKind === "point" && r.tier !== "違規點");
    return [...customCp, ...(DATA.changePoints || [])];
  }

  function matchDistrict(dist) {
    if (state.district === "ALL") return true;
    if (state.district === "TARGET3") {
      return dist === "龍潭區" || dist === "復興區" || dist === "龜山區";
    }
    return dist === state.district;
  }

  function matchKeyword(haystack) {
    if (!state.search) return true;
    return haystack.toLowerCase().includes(state.search.toLowerCase());
  }

  // 1. 獨立相關違規／開發案件篩選（完全不混入 4 種違規點或三年皆違規篩選）
  function getFilteredCases() {
    return getAllCases().filter((c) => {
      if (!matchDistrict(c.district)) return false;
      if (state.year !== "ALL" && !String(c.year).includes(state.year)) return false;
      if (state.code !== "ALL") {
        if (state.code === "NON_CODE") {
          if (c.code !== "policy") return false;
        } else if (c.code !== state.code) {
          return false;
        }
      }
      if (state.caseSrcPill !== "ALL" && c.sourceType !== state.caseSrcPill) return false;
      if (state.search) {
        const hay = `${c.id} ${c.title} ${c.district} ${c.locationLabel} ${c.section || ""} ${c.lot || ""} ${c.behaviorLabel || ""} ${c.sourceName || ""} ${c.summary || ""}`;
        if (!matchKeyword(hay)) return false;
      }
      return true;
    });
  }

  // 2. 本案 4 種違規及變異點篩選（支援「每月 vs 跨季」與「連續三年皆違規」）
  function getFilteredViolationAndChangePoints() {
    const t1List = [];
    const t2List = [];
    const t3List = [];
    const t4List = [];

    // (A) 1. 違規點（水保署山坡地管理系統年度列管點，僅在自訂點位標有每月/跨季且不符時排除）
    getAllOfficialT1Points().forEach((ov) => {
      if (!matchDistrict(ov.district)) return;
      if (state.year !== "ALL" && String(ov.year) !== state.year) return;
      if (state.freq !== "ALL" && ov.kind && ov.kind !== state.freq) return;
      if (state.onlyAll3Yr && !ov.all3Yr) return;
      if (state.code !== "ALL") {
        if (state.code === "NON_CODE") return;
        if (ov.code !== state.code) return;
      }
      if (state.search) {
        const hay = `${ov.id} ${ov.caseNo} ${ov.district} ${ov.village || ""} ${ov.section || ""} ${ov.lot || ""} ${ov.violType || ""} ${ov.status || ""}`;
        if (!matchKeyword(hay)) return;
      }
      t1List.push(ov);
    });

    // (B) 2. 違規變異點、3. 疑似違規變異點、4. 通報變異點（嚴格區分「每月」與「跨季」）
    getAllChangePoints().forEach((cp) => {
      if (!matchDistrict(cp.district)) return;
      if (state.year !== "ALL" && String(cp.year) !== state.year) return;
      if (state.freq !== "ALL" && cp.kind !== state.freq) return;
      if (state.onlyAll3Yr && !cp.all3Yr) return;
      if (state.code !== "ALL") {
        if (state.code === "NON_CODE") {
          if (cp.code && cp.code !== "none") return;
        } else if (cp.code !== state.code) {
          return;
        }
      }
      if (state.search) {
        const hay = `${cp.uid} ${cp.origId} ${cp.district} ${cp.village || ""} ${cp.section || ""} ${cp.lot || ""} ${cp.kind || ""} ${cp.periodLabel || ""} ${cp.zoning || ""} ${cp.landType || ""} ${cp.desc || ""}`;
        if (!matchKeyword(hay)) return;
      }

      if (cp.tier === "違規變異點") {
        t2List.push(cp);
      } else if (cp.tier === "疑似違規變異點") {
        t3List.push(cp);
      } else {
        t4List.push(cp);
      }
    });

    // 通報變異點顯示模式：預設「非違規一般通報點」，切換「全部母體」時包含全數衛星通報變異點
    const t4Display = state.t4ShowAll ? [...t2List, ...t3List, ...t4List] : t4List;

    return { t1List, t2List, t3List, t4List, t4Display };
  }

  // ==================== POPUP BUILDERS (SEPARATED CASES VS POINTS) ====================
  function buildExternalButtonsHtml(item) {
    const district = item.district || "";
    const section = String(item.section || "").replace(/^區.+里/, "");
    const lot = item.lot && item.lot !== "—" ? String(item.lot) : "";
    const copyFull = buildParcelCopyString({
      district,
      section,
      lot,
      locationLabel: item.locationLabel || item.village || "",
    });
    const safeCopy = esc(copyFull).replace(/'/g, "\\'");
    const atisUrl = `https://gis.asrs.gov.tw/atisweb/@${Number(item.lng).toFixed(6)},${Number(item.lat).toFixed(6)},17z`;

    return `
      <div class="pop-ext-hint">外部圖台對照（點擊自動複製「${esc(copyFull || district)}」可直接貼上查詢）：</div>
      <div class="pop-ext-bar">
        <button type="button" class="gh-btn gh-btn-sm" onclick="window.__openSmartExtQuery('https://winfo.tycg.gov.tw/SLOPE/','桃園山坡地查詢系統','${safeCopy}')">桃園山坡地系統</button>
        <button type="button" class="gh-btn gh-btn-sm" onclick="window.__openSmartExtQuery('https://landuse.tycg.gov.tw/sys/querylanduse/querylanduse.aspx','桃園土地使用分區查詢','${safeCopy}')">桃園土地分區</button>
        <button type="button" class="gh-btn gh-btn-sm" onclick="window.__openSmartExtQuery('https://taobao.tycg.gov.tw/Normal#','桃寶網非都編定','${safeCopy}')">桃寶網</button>
        <a class="gh-btn gh-btn-sm" href="${atisUrl}" target="_blank" rel="noopener">航遙測歷史影像</a>
        <button type="button" class="gh-btn gh-btn-sm" onclick="window.__openSmartExtQuery('https://maps.nlsc.gov.tw/T09/mapshow.action','國土測繪圖資服務雲','${safeCopy}')">測繪雲地籍</button>
      </div>`;
  }

  // (A) 獨立相關案件彈窗（無三年違規代號條，清楚呈現 6 大欄位、來源連結與管理者編輯／刪除按鈕）
  function buildCasePopupHtml(c) {
    const areaStr = c.areaM2 ? `${Number(c.areaM2).toLocaleString()} ㎡` : "依計畫／標案範圍";
    const behavior = c.behaviorLabel || getSuspectCodeName(c.code);
    const safeId = esc(c.id).replace(/'/g, "\\'");
    const statusBadge =
      c._statusLabel && c._statusLabel !== "預設蒐集"
        ? `<span class="tag tag-edited">${esc(c._statusLabel)}</span>`
        : "";
    const linkedHtml = c.linkedViolationNote
      ? `<div style="margin-top:6px;padding:4px 7px;background:#fdf4f1;border:1px solid rgba(166,58,58,0.28);border-radius:4px;font-size:11.5px;color:#8a2c2c"><strong>關聯列管違規點：</strong>${esc(c.linkedViolationNote)}</div>`
      : "";
    const adminCrudBtns = state.isAdmin
      ? `<button type="button" class="gh-btn gh-btn-sm" onclick="window.__editCase('${safeId}')">編輯更新案件</button>
         <button type="button" class="gh-btn gh-btn-sm gh-btn-danger" onclick="window.__deleteCase('${safeId}')">刪除案件</button>`
      : "";
    const adminHtml =
      state.isAdmin && c.adminRef
        ? `<div class="pop-admin-box"><strong>管理者參照出處（0401）</strong>${esc(c.adminRef)}</div>`
        : "";

    return `
      <div>
        <div class="pop-top">
          <div class="rec-badges">
            <span class="tag tag-code">獨立相關案件</span>
            <span class="tag">${esc(c.sourceType)}</span>
            ${statusBadge}
          </div>
        </div>
        <h4 class="pop-title">${esc(c.title)}</h4>
        <div class="pop-kv">
          <span class="pop-k">行政區域</span><span class="pop-v">${esc(c.district)}</span>
          <span class="pop-k">案件年份</span><span class="pop-v">${esc(c.year)}</span>
          <span class="pop-k">可能行為</span><span class="pop-v">${esc(behavior)}</span>
          <span class="pop-k">涉及面積</span><span class="pop-v">${esc(areaStr)}</span>
          <span class="pop-k">資料來源</span><span class="pop-v">${esc(c.sourceName || c.sourceType)}</span>
          <span class="pop-k">地段位置</span><span class="pop-v">${esc(c.locationLabel || `${c.section || ""} ${c.lot || ""}`)}</span>
        </div>
        <div class="pop-crs-box">
          <div class="pop-crs-head">
            <span>座標系統：${esc(CRS_META[state.crs].label)}</span>
          </div>
          <div>${esc(formatPointCoords(c, state.crs))}</div>
        </div>
        <p class="pop-desc">${esc(c.summary || "")}</p>
        ${linkedHtml}
        <div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap">
          ${
            c.url
              ? `<a href="${esc(c.url)}" target="_blank" rel="noopener" class="gh-btn gh-btn-sm gh-btn-primary">前往案件原始網址 ↗</a>`
              : ""
          }
          ${adminCrudBtns}
        </div>
        ${buildExternalButtonsHtml(c)}
        ${adminHtml}
      </div>`;
  }

  // (B) 本案 4 種違規及變異點彈窗（含每月/跨季標示、三年完整中文違規事由表）
  function buildViolationPointPopupHtml(pt, tierLabel) {
    const isT1 = tierLabel === "1. 違規點";
    const freqBadge = isT1
      ? `<span class="tag">${esc(pt.kind ? `${pt.kind}通報` : "水保署年度列管")}</span>`
      : `<span class="tag ${pt.kind === "跨季" ? "tag-freq-q" : "tag-freq-m"}">${esc(pt.kind)}・${esc(pt.periodLabel || "")}</span>`;

    const all3Badge = pt.all3Yr ? `<span class="tag tag-3yr">113–115 三年皆違規</span>` : "";
    const codeText =
      pt.code && pt.code !== "none"
        ? `${getPlainCodeName(pt.code)}${pt.violType && pt.violType !== getPlainCodeName(pt.code) ? `（${pt.violType}）` : ""}`
        : "無違規（一般地表變異通報）";

    const locStr = [
      pt.village || pt.district,
      pt.section ? `${pt.section}` : "",
      pt.lot && pt.lot !== "—" ? `${pt.lot}地號` : "",
    ]
      .filter(Boolean)
      .join(" ");

    const zoningLine =
      !isT1 && (pt.zoning || pt.landType)
        ? `<span class="pop-k">分區編定</span><span class="pop-v">${esc([pt.zoning, pt.landType].filter(Boolean).join(" ／ "))}</span>`
        : "";

    const imgDateLine =
      !isT1 && (pt.preDate || pt.postDate)
        ? `<span class="pop-k">前後期影像</span><span class="pop-v">${esc(pt.preDate || "—")} → ${esc(pt.postDate || "—")}</span>`
        : "";

    const y3 = pt.y3 || {
      "113": { v: false, t: "無違規" },
      "114": { v: false, t: "無違規" },
      "115": { v: false, t: "無違規" },
    };

    const y3Rows = ["113", "114", "115"]
      .map((yr) => {
        const cell = y3[yr] || { v: false, t: "無違規" };
        return `<tr>
          <td class="pop-y3-yr">${yr}年</td>
          <td class="${cell.v ? "pop-y3-viol" : "pop-y3-ok"}">${esc(cell.t || cell.s || "無違規")}</td>
        </tr>`;
      })
      .join("");

    const adminHtml =
      state.isAdmin && pt.adminRef
        ? `<div class="pop-admin-box"><strong>管理者原始清冊／圖資出處（0401）</strong>${esc(pt.adminRef)}</div>`
        : "";

    return `
      <div>
        <div class="pop-top">
          <div class="rec-badges">
            <span class="tag tag-code">${esc(tierLabel)}</span>
            ${freqBadge}
            ${all3Badge}
          </div>
        </div>
        <h4 class="pop-title">${esc(locStr)}</h4>
        <div class="pop-kv">
          <span class="pop-k">點位編號</span><span class="pop-v">${esc(pt.origId || pt.caseNo || pt.id)}（${esc(pt.year)}年）</span>
          <span class="pop-k">違規行為</span><span class="pop-v">${esc(codeText)}</span>
          <span class="pop-k">變異面積</span><span class="pop-v">${Number(pt.area || 0).toLocaleString()} ㎡</span>
          ${zoningLine}
          ${imgDateLine}
        </div>
        <div class="pop-crs-box">
          <div class="pop-crs-head">
            <span>座標系統：${esc(CRS_META[state.crs].label)}</span>
          </div>
          <div>${esc(formatPointCoords(pt, state.crs))}</div>
        </div>
        <div class="pop-y3-box">
          <div class="pop-y3-title">113–115 三年間違規狀態變化：</div>
          <table class="pop-y3-table"><tbody>${y3Rows}</tbody></table>
        </div>
        ${pt.desc ? `<p class="pop-desc">現地說明：${esc(pt.desc)}</p>` : ""}
        ${pt.confirmNote ? `<p class="pop-desc" style="color:#8a2c2c;font-weight:500">${esc(pt.confirmNote)}</p>` : ""}
        ${buildExternalButtonsHtml(pt)}
        ${adminHtml}
      </div>`;
  }

  // ==================== RENDER MAP MARKERS & POLYGONS ====================
  function renderMapPointsAndPolygons(filteredCases, filteredPts) {
    Object.values(pointGroups).forEach((g) => g.clearLayers());
    markerIndex.cases.clear();
    markerIndex.points.clear();

    // 1. 獨立相關案件
    if (state.layersOn.cases) {
      filteredCases.forEach((c) => {
        if (!isFinite(c.lat) || !isFinite(c.lng)) return;
        const m = addStyledMarkerToGroup(
          pointGroups.cases,
          c.lat,
          c.lng,
          state.styles.cases,
          false, // 獨立相關案件絕不套用三年皆違規外圈
          "casesPane",
          canvasRenderers.cases,
          () => {
            setSelectedContext(c);
            return buildCasePopupHtml(c);
          }
        );
        if (m) markerIndex.cases.set(c.id, { marker: m, record: c });
      });
    }

    // 2. 4. 通報變異點
    if (state.layersOn.t4) {
      filteredPts.t4Display.forEach((cp) => {
        if (!isFinite(cp.lat) || !isFinite(cp.lng)) return;
        const m = addStyledMarkerToGroup(
          pointGroups.t4,
          cp.lat,
          cp.lng,
          state.styles.t4,
          Boolean(cp.all3Yr),
          "t4Pane",
          canvasRenderers.t4,
          () => {
            setSelectedContext(cp);
            return buildViolationPointPopupHtml(cp, "4. 通報變異點");
          }
        );
        if (m && !markerIndex.points.has(cp.uid)) {
          markerIndex.points.set(cp.uid, { marker: m, record: cp, tierLabel: "4. 通報變異點" });
        }
      });
    }

    // 3. 3. 疑似違規變異點
    if (state.layersOn.t3) {
      filteredPts.t3List.forEach((cp) => {
        if (!isFinite(cp.lat) || !isFinite(cp.lng)) return;
        const m = addStyledMarkerToGroup(
          pointGroups.t3,
          cp.lat,
          cp.lng,
          state.styles.t3,
          Boolean(cp.all3Yr),
          "t3Pane",
          canvasRenderers.t3,
          () => {
            setSelectedContext(cp);
            return buildViolationPointPopupHtml(cp, "3. 疑似違規變異點");
          }
        );
        if (m) markerIndex.points.set(cp.uid, { marker: m, record: cp, tierLabel: "3. 疑似違規變異點" });
      });
    }

    // 4. 2. 違規變異點
    if (state.layersOn.t2) {
      filteredPts.t2List.forEach((cp) => {
        if (!isFinite(cp.lat) || !isFinite(cp.lng)) return;
        const m = addStyledMarkerToGroup(
          pointGroups.t2,
          cp.lat,
          cp.lng,
          state.styles.t2,
          Boolean(cp.all3Yr),
          "t2Pane",
          canvasRenderers.t2,
          () => {
            setSelectedContext(cp);
            return buildViolationPointPopupHtml(cp, "2. 違規變異點");
          }
        );
        if (m) markerIndex.points.set(cp.uid, { marker: m, record: cp, tierLabel: "2. 違規變異點" });
      });
    }

    // 5. 1. 違規點（水保署山坡地管理系統列管）
    if (state.layersOn.t1) {
      filteredPts.t1List.forEach((ov) => {
        if (!isFinite(ov.lat) || !isFinite(ov.lng)) return;
        const m = addStyledMarkerToGroup(
          pointGroups.t1,
          ov.lat,
          ov.lng,
          state.styles.t1,
          Boolean(ov.all3Yr),
          "t1Pane",
          canvasRenderers.t1,
          () => {
            setSelectedContext(ov);
            return buildViolationPointPopupHtml(ov, "1. 違規點");
          }
        );
        if (m) markerIndex.points.set(ov.id, { marker: m, record: ov, tierLabel: "1. 違規點" });
      });
    }

    renderChangePolygons(filteredPts);
  }

  function renderChangePolygons(filteredPts) {
    polyGroup.clearLayers();
    if (!state.layersOn.poly || map.getZoom() < 14) return;
    const pts = filteredPts || getFilteredViolationAndChangePoints();
    const visibleCps = [
      ...(state.layersOn.t2 ? pts.t2List : []),
      ...(state.layersOn.t3 ? pts.t3List : []),
      ...(state.layersOn.t4 ? pts.t4List : []),
    ];

    const bounds = map.getBounds().pad(0.2);
    visibleCps.forEach((cp) => {
      if (!cp.poly || cp.poly.length < 3) return;
      if (!bounds.contains([cp.lat, cp.lng])) return;
      const col =
        cp.tier === "違規變異點"
          ? state.styles.t2.color
          : cp.tier === "疑似違規變異點"
          ? state.styles.t3.color
          : state.styles.t4.color;
      L.polygon(cp.poly, {
        renderer: canvasRenderers.poly,
        pane: "polyPane",
        color: col,
        weight: 1.8,
        dashArray: cp.tier === "通報變異點" ? "4,3" : null,
        fillColor: col,
        fillOpacity: 0.16,
        interactive: false,
      }).addTo(polyGroup);
    });
  }

  function setSelectedContext(item) {
    state.selectedContext = {
      district: item.district || "",
      section: item.section || "",
      lot: item.lot || "",
      locationLabel: item.locationLabel || item.village || "",
      lat: item.lat,
      lng: item.lng,
      title: item.title || item.origId || item.caseNo || "",
    };
    syncSidebarExternalLinks();
  }

  function jumpToCase(caseId) {
    const entry = markerIndex.cases.get(caseId);
    const rec = entry ? entry.record : getAllCases().find((c) => c.id === caseId);
    if (!rec) return;
    setSelectedContext(rec);
    highlightGroup.clearLayers();
    L.circleMarker([rec.lat, rec.lng], {
      pane: "highlightPane",
      radius: 15,
      color: "#2F4B6E",
      weight: 2.5,
      fillColor: "#2F4B6E",
      fillOpacity: 0.15,
      interactive: false,
    }).addTo(highlightGroup);

    map.setView([rec.lat, rec.lng], Math.max(map.getZoom(), 16));
    if (entry && entry.marker) {
      entry.marker.openPopup();
    } else {
      L.popup({ maxWidth: 375, minWidth: 305 })
        .setLatLng([rec.lat, rec.lng])
        .setContent(buildCasePopupHtml(rec))
        .openOn(map);
    }
  }

  function jumpToViolationPoint(ptKey) {
    const entry = markerIndex.points.get(ptKey);
    let rec = entry ? entry.record : null;
    let tierLabel = entry ? entry.tierLabel : "違規／變異點";
    if (!rec) {
      rec =
        getAllChangePoints().find((p) => p.uid === ptKey) ||
        getAllOfficialT1Points().find((p) => p.id === ptKey);
      if (rec) {
        tierLabel =
          rec.tier === "違規變異點"
            ? "2. 違規變異點"
            : rec.tier === "疑似違規變異點"
            ? "3. 疑似違規變異點"
            : rec.tier === "通報變異點"
            ? "4. 通報變異點"
            : "1. 違規點";
      }
    }
    if (!rec) return;
    setSelectedContext(rec);
    highlightGroup.clearLayers();
    if (rec.poly && rec.poly.length >= 3) {
      L.polygon(rec.poly, {
        pane: "highlightPane",
        color: "#7A496B",
        weight: 3,
        fillColor: "#7A496B",
        fillOpacity: 0.22,
        interactive: false,
      }).addTo(highlightGroup);
    } else {
      L.circleMarker([rec.lat, rec.lng], {
        pane: "highlightPane",
        radius: 15,
        color: "#A63A3A",
        weight: 2.5,
        fillColor: "#A63A3A",
        fillOpacity: 0.16,
        interactive: false,
      }).addTo(highlightGroup);
    }

    map.setView([rec.lat, rec.lng], Math.max(map.getZoom(), 16));
    if (entry && entry.marker) {
      entry.marker.openPopup();
    } else {
      L.popup({ maxWidth: 375, minWidth: 305 })
        .setLatLng([rec.lat, rec.lng])
        .setContent(buildViolationPointPopupHtml(rec, tierLabel))
        .openOn(map);
    }
  }

  // ==================== SIDEBAR RENDERERS ====================
  // 分頁 1：獨立相關案件卡片（清晰 6 欄：區域、年份、違規／開發行為、面積、資料來源、地段號；無三年違規代號條）
  function renderCasesListUI(cases) {
    const container = document.getElementById("cases-list");
    if (!container) return;
    if (!cases.length) {
      container.innerHTML = `<div class="empty-note">目前篩選條件下無符合之相關案件。可按「重設」檢視全部案件。</div>`;
      return;
    }

    container.innerHTML = cases
      .map((c) => {
        const behavior = c.behaviorLabel || getSuspectCodeName(c.code);
        const areaStr = c.areaM2 ? `${Number(c.areaM2).toLocaleString()} ㎡` : "依計畫／標案範圍";
        const locStr = c.locationLabel || [c.section, c.lot ? `${c.lot}地號` : ""].filter(Boolean).join(" ") || c.district;
        const statusTag =
          c._statusLabel && c._statusLabel !== "預設蒐集"
            ? `<span class="tag tag-edited">${esc(c._statusLabel)}</span>`
            : "";
        const adminActionsHtml = state.isAdmin
          ? `<span class="card-admin-actions">
               <button type="button" class="gh-btn gh-btn-sm" data-edit-case="${esc(c.id)}" title="編輯更新此案件">編輯</button>
               <button type="button" class="gh-btn gh-btn-sm gh-btn-danger" data-del-case="${esc(c.id)}" title="刪除此案件">刪除</button>
             </span>`
          : "";

        return `
        <article class="rec-card" data-case-id="${esc(c.id)}">
          <div class="rec-head">
            <div class="rec-badges">
              <span class="tag tag-code">${esc(behavior)}</span>
              <span class="tag">${esc(c.sourceType)}</span>
              ${statusTag}
            </div>
            <span class="mono-val">${esc(c.year)}</span>
          </div>
          <h4 class="rec-title">${esc(c.title)}</h4>
          <div class="case-fields-grid">
            <span class="cf-k">區域</span><span class="cf-v">${esc(c.district)}</span>
            <span class="cf-k">年份</span><span class="cf-v">${esc(c.year)}</span>
            <span class="cf-k">可能行為</span><span class="cf-v">${esc(behavior)}</span>
            <span class="cf-k">面積</span><span class="cf-v">${esc(areaStr)}</span>
            <span class="cf-k">資料來源</span><span class="cf-v">${esc(c.sourceName || c.sourceType)}</span>
            <span class="cf-k">地段號</span><span class="cf-v">${esc(locStr)}</span>
          </div>
          <div class="rec-coord-line">
            <span>${esc(state.crs)}：${esc(formatPointCoords(c, state.crs))}</span>
            <span style="display:inline-flex;align-items:center;gap:6px">
              ${
                c.url
                  ? `<a href="${esc(c.url)}" target="_blank" rel="noopener" class="link-btn" onclick="event.stopPropagation()">來源網址 ↗</a>`
                  : ""
              }
              ${adminActionsHtml}
            </span>
          </div>
        </article>`;
      })
      .join("");

    container.querySelectorAll("[data-case-id]").forEach((card) => {
      card.addEventListener("click", () => {
        jumpToCase(card.getAttribute("data-case-id"));
      });
    });
    container.querySelectorAll("[data-edit-case]").forEach((btn) => {
      btn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        if (window.__editCase) window.__editCase(btn.getAttribute("data-edit-case"));
      });
    });
    container.querySelectorAll("[data-del-case]").forEach((btn) => {
      btn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        if (window.__deleteCase) window.__deleteCase(btn.getAttribute("data-del-case"));
      });
    });
  }

  // 分頁 2：本案 4 種違規及變異點清單（含每月/跨季標示、三年中文違規行為文字條）
  function renderPointsListUI(pts) {
    const allCps = [...pts.t2List, ...pts.t3List, ...pts.t4List];
    const monthlyCnt = allCps.filter((p) => p.kind === "每月").length;
    const quarterlyCnt = allCps.filter((p) => p.kind === "跨季").length;
    const all3Cnt =
      pts.t1List.filter((p) => p.all3Yr).length + allCps.filter((p) => p.all3Yr).length;

    document.getElementById("kpi-monthly").textContent = monthlyCnt.toLocaleString();
    document.getElementById("kpi-quarterly").textContent = quarterlyCnt.toLocaleString();
    document.getElementById("kpi-t1").textContent = pts.t1List.length.toLocaleString();
    document.getElementById("kpi-3yr").textContent = all3Cnt.toLocaleString();

    let listItems = [];
    const wrap = (arr, tierCode, tierLabel) =>
      arr.map((item) => ({ key: item.uid || item.id, tierCode, tierLabel, item }));

    if (state.ptTierPill === "t1") {
      listItems = wrap(pts.t1List, "t1", "1. 違規點");
    } else if (state.ptTierPill === "t2") {
      listItems = wrap(pts.t2List, "t2", "2. 違規變異點");
    } else if (state.ptTierPill === "t3") {
      listItems = wrap(pts.t3List, "t3", "3. 疑似違規變異點");
    } else if (state.ptTierPill === "t4") {
      listItems = wrap(pts.t4Display, "t4", "4. 通報變異點");
    } else if (state.ptTierPill === "ALL3YR") {
      listItems = [
        ...wrap(pts.t2List.filter((p) => p.all3Yr), "t2", "2. 違規變異點"),
        ...wrap(pts.t1List.filter((p) => p.all3Yr), "t1", "1. 違規點"),
        ...wrap(pts.t3List.filter((p) => p.all3Yr), "t3", "3. 疑似違規變異點"),
        ...wrap(pts.t4List.filter((p) => p.all3Yr), "t4", "4. 通報變異點"),
      ];
    } else {
      // ALL_VIOL: 預設列出違規與疑似違規；若已指定「僅看每月」或「僅看跨季」變異點，清單僅列出該頻率之變異點
      const t1ForList = state.freq === "ALL" ? pts.t1List : pts.t1List.filter((p) => p.kind === state.freq);
      listItems = [
        ...wrap(pts.t2List, "t2", "2. 違規變異點"),
        ...wrap(t1ForList, "t1", "1. 違規點"),
        ...wrap(pts.t3List, "t3", "3. 疑似違規變異點"),
      ];
    }

    const container = document.getElementById("points-list");
    if (!container) return;
    if (!listItems.length) {
      const freqNote =
        state.ptTierPill === "t1" && state.freq !== "ALL"
          ? "（「1. 違規點」為水保署年度列管清冊，不分每月／跨季；請將上方頻率切回「每月＋跨季」檢視）"
          : "";
      container.innerHTML = `<div class="empty-note">目前篩選條件下無符合之違規／變異點位${esc(freqNote)}。</div>`;
      return;
    }

    const shown = listItems.slice(0, state.pointsListLimit);
    const cardsHtml = shown
      .map(({ key, tierLabel, item }) => {
        const isT1 = tierLabel === "1. 違規點";
        const freqTag = isT1
          ? `<span class="tag">${esc(item.kind ? `${item.kind}` : "年度列管")}</span>`
          : `<span class="tag ${item.kind === "跨季" ? "tag-freq-q" : "tag-freq-m"}">${esc(item.kind)} ${esc(item.periodLabel || "")}</span>`;
        const all3Tag = item.all3Yr ? `<span class="tag tag-3yr">三年皆違規</span>` : "";
        const behaviorText =
          item.code && item.code !== "none"
            ? getPlainCodeName(item.code)
            : "無違規（地表變異）";

        const titleLoc = [
          item.district,
          item.section || (item.village ? item.village.replace(item.district, "") : ""),
          item.lot && item.lot !== "—" ? `${item.lot}地號` : "",
        ]
          .filter(Boolean)
          .join(" ");

        const y3 = item.y3 || {};
        const yCells = ["113", "114", "115"]
          .map((yr) => {
            const c = y3[yr] || { v: false, s: "無違規", t: "無違規" };
            const txt = c.s || (c.v ? behaviorText : "無違規");
            return `<div class="y3-cell ${c.v ? "viol" : "ok"}" title="${yr}年：${esc(c.t || txt)}">${yr} ${esc(txt)}</div>`;
          })
          .join("");

        return `
        <article class="rec-card" data-pt-key="${esc(key)}">
          <div class="rec-head">
            <div class="rec-badges">
              <span class="tag tag-code">${esc(tierLabel)}</span>
              ${freqTag}
              ${all3Tag}
            </div>
            <span class="mono-val">${esc(item.year)}年｜${Number(item.area || 0).toLocaleString()}㎡</span>
          </div>
          <h4 class="rec-title">${esc(titleLoc)} — ${esc(behaviorText)}</h4>
          <div class="rec-loc">${esc(item.origId || item.caseNo || item.id)}${item.zoning ? `｜${esc(item.zoning)}` : ""}${item.landType ? `・${esc(item.landType)}` : ""}</div>
          <div class="rec-coord-line">
            <span>${esc(state.crs)}：${esc(formatPointCoords(item, state.crs))}</span>
          </div>
          <div class="y3-mini-grid">${yCells}</div>
        </article>`;
      })
      .join("");

    const moreBtnHtml =
      listItems.length > state.pointsListLimit
        ? `<button type="button" id="btn-load-more-pts" class="gh-btn" style="width:100%;margin-top:4px">顯示更多點位（目前 ${shown.length} / 共 ${listItems.length.toLocaleString()} 筆）</button>`
        : "";

    container.innerHTML = cardsHtml + moreBtnHtml;

    container.querySelectorAll("[data-pt-key]").forEach((card) => {
      card.addEventListener("click", () => {
        jumpToViolationPoint(card.getAttribute("data-pt-key"));
      });
    });

    const moreBtn = document.getElementById("btn-load-more-pts");
    if (moreBtn) {
      moreBtn.addEventListener("click", () => {
        state.pointsListLimit += 150;
        renderPointsListUI(pts);
      });
    }
  }

  // 分頁 3A：已開啟疊加圖層順序管理（支援多圖層＋匯入 SHP 並調整上下遮蓋順序與透明度）
  function renderLayerStackUI() {
    const container = document.getElementById("active-stack-list");
    if (!container) return;
    if (!state.layerStack.length) {
      container.innerHTML = `<div class="empty-note">尚未開啟疊加圖層。可於下方勾選「坡地非都市土地使用分區」、「地段外圍圖」、「國土利用現況」或匯入本機 SHP 圖資。</div>`;
      return;
    }

    container.innerHTML = state.layerStack
      .map((entry, idx) => {
        const pct = Math.round(entry.opacity * 100);
        const zoomBtn =
          entry.minHintZoom && map.getZoom() < entry.minHintZoom
            ? `<button type="button" class="gh-btn gh-btn-sm" data-zoom-hint="${entry.minHintZoom}" style="margin-top:4px">放大至 Zoom ${entry.minHintZoom} 檢視圖資</button>`
            : "";
        return `
        <div class="stack-item">
          <div class="stack-top">
            <div class="stack-title">
              <span class="stack-rank">${idx + 1}</span>
              <span>${esc(entry.name)}</span>
            </div>
            <div class="stack-actions">
              <button type="button" class="ord-btn" data-stack-up="${esc(entry.id)}" ${idx === 0 ? "disabled" : ""} title="上移一層（覆蓋於其他疊圖上方）">▲</button>
              <button type="button" class="ord-btn" data-stack-down="${esc(entry.id)}" ${idx === state.layerStack.length - 1 ? "disabled" : ""} title="下移一層">▼</button>
              ${
                entry.bounds
                  ? `<button type="button" class="ord-btn" data-stack-fit="${esc(entry.id)}" title="縮放至圖層範圍">⌖</button>`
                  : ""
              }
              <button type="button" class="ord-btn" data-stack-del="${esc(entry.id)}" title="關閉此疊加圖層">×</button>
            </div>
          </div>
          <div class="ov-sub" style="margin-left:22px">
            <span class="date-tag">${esc(entry.dateLabel || "本機匯入")}</span>
            <span class="crs-tag">${esc(entry.crsLabel || "WGS84")}</span>
            ${entry.regionNote ? `<div style="margin-top:3px;color:#2f4b6e;font-weight:500">${esc(entry.regionNote)}</div>` : ""}
          </div>
          <div class="ov-slider" style="margin-left:22px">
            <span class="mono-val">透明度</span>
            <input type="range" min="10" max="100" value="${pct}" data-stack-opa="${esc(entry.id)}" />
            <span class="mono-val" id="stack-opa-lbl-${esc(entry.id)}">${pct}%</span>
          </div>
          ${zoomBtn}
        </div>`;
      })
      .join("");

    container.querySelectorAll("[data-stack-up]").forEach((btn) => {
      btn.addEventListener("click", () => moveStackItem(btn.getAttribute("data-stack-up"), -1));
    });
    container.querySelectorAll("[data-stack-down]").forEach((btn) => {
      btn.addEventListener("click", () => moveStackItem(btn.getAttribute("data-stack-down"), 1));
    });
    container.querySelectorAll("[data-stack-del]").forEach((btn) => {
      btn.addEventListener("click", () => removeStackItem(btn.getAttribute("data-stack-del")));
    });
    container.querySelectorAll("[data-stack-fit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const entry = state.layerStack.find((e) => e.id === btn.getAttribute("data-stack-fit"));
        if (entry && entry.bounds) map.fitBounds(entry.bounds, { padding: [28, 28] });
      });
    });
    container.querySelectorAll("[data-zoom-hint]").forEach((btn) => {
      btn.addEventListener("click", () => {
        map.setZoom(Number(btn.getAttribute("data-zoom-hint")) || 15);
        renderLayerStackUI();
      });
    });
    container.querySelectorAll("[data-stack-opa]").forEach((rng) => {
      rng.addEventListener("input", () => {
        const id = rng.getAttribute("data-stack-opa");
        const entry = state.layerStack.find((e) => e.id === id);
        if (!entry) return;
        const pct = Number(rng.value);
        applyLayerEntryOpacity(entry, pct / 100);
        const lbl = document.getElementById(`stack-opa-lbl-${id}`);
        if (lbl) lbl.textContent = `${pct}%`;
      });
    });
  }

  // 分頁 3B：本機匯入之 GIS 圖層清單（顯示自動判識之涵蓋行政區）
  function renderImportedLayersUI() {
    const container = document.getElementById("imported-layers-list");
    if (!container) return;
    if (!state.importedLayers.length) {
      container.innerHTML = `<div class="empty-note">尚未匯入本機圖層（支援 .shp / .zip / .kml / .kmz / .tif / .img+.hdr）。</div>`;
      return;
    }

    container.innerHTML = state.importedLayers
      .map(
        (imp) => `
        <div class="ov-item">
          <div class="ov-top">
            <label class="ov-label">
              <input type="checkbox" data-imp-tog="${esc(imp.id)}" ${imp.visible ? "checked" : ""} />
              <span>${esc(imp.name)}</span>
            </label>
            <div style="display:flex;gap:4px;align-items:center">
              <span class="crs-tag">${esc(imp.crsLabel)}</span>
              ${
                imp.bounds
                  ? `<button type="button" class="gh-btn gh-btn-sm" data-imp-fit="${esc(imp.id)}">定位</button>`
                  : ""
              }
            </div>
          </div>
          <div class="ov-sub" style="color:#2f4b6e;font-weight:500">${esc(imp.regionNote)}</div>
        </div>`
      )
      .join("");

    container.querySelectorAll("[data-imp-tog]").forEach((chk) => {
      chk.addEventListener("change", () => {
        const imp = state.importedLayers.find((x) => x.id === chk.getAttribute("data-imp-tog"));
        if (!imp) return;
        if (chk.checked) {
          imp.visible = true;
          if (!state.layerStack.some((e) => e.id === imp.id)) {
            imp.leafletLayer.addTo(map);
            state.layerStack.unshift({
              id: imp.id,
              source: "imported",
              name: imp.name,
              dateLabel: imp.dateLabel,
              crsLabel: imp.crsLabel,
              regionNote: imp.regionNote,
              bounds: imp.bounds,
              opacity: imp.opacity,
              paneName: imp.paneName,
              leafletLayer: imp.leafletLayer,
            });
            syncStackZOrder();
          }
        } else {
          removeStackItem(imp.id);
        }
        renderLayerStackUI();
      });
    });

    container.querySelectorAll("[data-imp-fit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const imp = state.importedLayers.find((x) => x.id === btn.getAttribute("data-imp-fit"));
        if (imp && imp.bounds) map.fitBounds(imp.bounds, { padding: [28, 28] });
      });
    });
  }

  // 分頁 3C：疊加圖庫清單（全數標示版次年月與原生座標系）
  function renderOverlayCatalogUI() {
    const container = document.getElementById("overlay-catalog-list");
    if (!container) return;
    container.innerHTML = OVERLAY_DEFS.map((ov) => {
      const isOn = state.layerStack.some((e) => e.id === ov.id);
      return `
        <div class="ov-item">
          <div class="ov-top">
            <label class="ov-label">
              <input type="checkbox" data-ov-id="${esc(ov.id)}" ${isOn ? "checked" : ""} />
              <span>${esc(ov.name)}</span>
            </label>
            <div style="display:flex;gap:4px;align-items:center">
              <span class="date-tag">${esc(ov.dateLabel)}</span>
              <span class="crs-tag">${esc(ov.nativeCrs)}</span>
            </div>
          </div>
          <div class="ov-sub">${esc(ov.sub)}</div>
        </div>`;
    }).join("");

    container.querySelectorAll("[data-ov-id]").forEach((chk) => {
      chk.addEventListener("change", () => {
        toggleCatalogOverlay(chk.getAttribute("data-ov-id"), chk.checked);
      });
    });
  }

  // 分頁 3D：底圖清單
  function renderBasemapList() {
    const container = document.getElementById("basemap-list");
    if (!container) return;
    container.innerHTML = BASEMAP_DEFS.map((bm) => {
      const active = bm.id === state.basemapId;
      return `
        <label class="bm-item ${active ? "active" : ""}">
          <input type="radio" name="basemap-radio" value="${esc(bm.id)}" ${active ? "checked" : ""} />
          <div class="bm-info">
            <div style="display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap;align-items:center">
              <span class="bm-title">${esc(bm.name)}</span>
              <span class="date-tag">${esc(bm.dateLabel)}</span>
            </div>
            <div class="bm-crs">${esc(bm.crsNote)}</div>
          </div>
        </label>`;
    }).join("");

    container.querySelectorAll('input[name="basemap-radio"]').forEach((rad) => {
      rad.addEventListener("change", () => {
        if (rad.checked) applyBasemap(rad.value);
      });
    });
  }

  function syncSidebarExternalLinks() {
    const c = state.selectedContext
      ? { lat: state.selectedContext.lat, lng: state.selectedContext.lng }
      : map.getCenter();
    const z = Math.max(14, map.getZoom());
    const atisEl = document.getElementById("ext-atis");
    if (atisEl) {
      atisEl.href = `https://gis.asrs.gov.tw/atisweb/@${c.lng.toFixed(6)},${c.lat.toFixed(6)},${z}z`;
    }
    const lbl = document.getElementById("ext-center-label");
    if (lbl) {
      if (state.selectedContext) {
        const copyStr = buildParcelCopyString(state.selectedContext);
        lbl.textContent = copyStr || formatLatLngHud(c.lat, c.lng, state.crs);
      } else {
        lbl.textContent = formatLatLngHud(c.lat, c.lng, state.crs);
      }
    }
  }

  // 分頁 4：近三年統計（含「每月 vs 跨季」對照表、8大違規行為橫條、各區統計、村里熱區）
  function renderStatsTab(filteredPts) {
    // 1. 每月 vs 跨季統計表（依目前行政區範圍統計 113-115 各年度每月/跨季通報與疑似違規數）
    const freqTblEl = document.getElementById("stats-freq-table");
    if (freqTblEl) {
      const cpsInDist = getAllChangePoints().filter((cp) => matchDistrict(cp.district));
      const rowsHtml = ["113", "114", "115"]
        .map((yr) => {
          const mAll = cpsInDist.filter((p) => String(p.year) === yr && p.kind === "每月");
          const mViol = mAll.filter((p) => p.tier !== "通報變異點");
          const qAll = cpsInDist.filter((p) => String(p.year) === yr && p.kind === "跨季");
          const qViol = qAll.filter((p) => p.tier !== "通報變異點");
          return `
            <tr>
              <td><strong>${yr}年</strong></td>
              <td>${mAll.length} <span class="hint-inline">(違規/疑似 ${mViol.length})</span></td>
              <td>${qAll.length} <span class="hint-inline">(違規/疑似 ${qViol.length})</span></td>
            </tr>`;
        })
        .join("");

      freqTblEl.innerHTML = `
        <table class="clean-table">
          <thead>
            <tr><th>年度</th><th>每月變異點</th><th>跨季變異點</th></tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>`;
    }

    // 2. 8 大違規行為橫條圖
    const barsEl = document.getElementById("stats-code-bars");
    if (barsEl) {
      const counts = {};
      (DATA.violationCodes || []).forEach((vc) => {
        counts[vc.code] = 0;
      });
      [...filteredPts.t1List, ...filteredPts.t2List, ...filteredPts.t3List].forEach((p) => {
        if (p.code && counts[p.code] !== undefined) counts[p.code] += 1;
      });
      const maxVal = Math.max(1, ...Object.values(counts));
      barsEl.innerHTML = (DATA.violationCodes || [])
        .map((vc) => {
          const n = counts[vc.code] || 0;
          const pct = Math.round((n / maxVal) * 100);
          return `
            <div class="cbar-row" data-stat-code="${esc(vc.code)}" title="點擊篩選「${esc(vc.name)}」">
              <div class="cbar-top">
                <span><strong>${esc(vc.name)}</strong> <span class="hint-inline">（代號${esc(vc.code)}）</span></span>
                <span class="mono-val">${n} 點</span>
              </div>
              <div class="cbar-track">
                <div class="cbar-fill" style="width:${pct}%;background:${esc(vc.color)}"></div>
              </div>
            </div>`;
        })
        .join("");

      barsEl.querySelectorAll("[data-stat-code]").forEach((row) => {
        row.addEventListener("click", () => {
          const code = row.getAttribute("data-stat-code");
          state.code = state.code === code ? "ALL" : code;
          document.getElementById("sel-code").value = state.code;
          switchSidebarTab("points");
          refreshAll();
        });
      });
    }

    // 3. 各行政區水保署列管違規點表
    const distTblEl = document.getElementById("stats-district-table");
    if (distTblEl && DATA.officialStats && DATA.officialStats.ardswcByDistrictYear) {
      const entries = Object.entries(DATA.officialStats.ardswcByDistrictYear);
      distTblEl.innerHTML = `
        <table class="clean-table">
          <thead>
            <tr><th>行政區</th><th>113年</th><th>114年</th><th>115年</th><th>三年合計</th></tr>
          </thead>
          <tbody>
            ${entries
              .map(
                ([d, st]) => `
              <tr class="clickable-row" data-jump-dist="${esc(d)}">
                <td><strong>${esc(d)}</strong></td>
                <td>${st["113"]}</td>
                <td>${st["114"]}</td>
                <td>${st["115"]}</td>
                <td><strong>${st.sum3yr}</strong></td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>`;

      distTblEl.querySelectorAll("[data-jump-dist]").forEach((tr) => {
        tr.addEventListener("click", () => {
          const d = tr.getAttribute("data-jump-dist");
          if (d === "龍潭區" || d === "復興區" || d === "龜山區") {
            setDistrictFilter(d, true);
          } else {
            setDistrictFilter("ALL", false);
            state.search = d;
            document.getElementById("inp-search").value = d;
            refreshAll();
          }
        });
      });
    }

    // 4. 重點違規村里熱區
    const vilTblEl = document.getElementById("stats-village-table");
    if (vilTblEl && DATA.officialStats && DATA.officialStats.topVillages114_115) {
      vilTblEl.innerHTML = `
        <table class="clean-table">
          <thead>
            <tr><th>區里名稱</th><th>114年</th><th>115年</th><th>增減</th><th>確認違規</th></tr>
          </thead>
          <tbody>
            ${DATA.officialStats.topVillages114_115
              .map(
                (v) => `
              <tr class="clickable-row" data-jump-vil="${esc(v.village)}">
                <td><strong>${esc(v.village)}</strong></td>
                <td>${v.y114}</td>
                <td>${v.y115}</td>
                <td>${esc(v.delta)}</td>
                <td>${v.confirmed115m}</td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>`;

      vilTblEl.querySelectorAll("[data-jump-vil]").forEach((tr) => {
        tr.addEventListener("click", () => {
          const vil = tr.getAttribute("data-jump-vil");
          const hit = getAllChangePoints().find((p) => p.village === vil);
          if (hit) {
            map.setView([hit.lat, hit.lng], 14);
          }
          state.search = vil;
          document.getElementById("inp-search").value = vil;
          switchSidebarTab("points");
          refreshAll();
        });
      });
    }
  }

  // 分頁 5：名詞定義（簡潔嚴謹，不混雜內部檔案比對註記）
  function renderGlossaryTab() {
    const container = document.getElementById("glossary-cards");
    if (!container) return;
    const symKeyMap = {
      違規點: "t1",
      違規變異點: "t2",
      疑似違規變異點: "t3",
      通報變異點: "t4",
    };
    const itemsHtml = (DATA.glossary || [])
      .map((g) => {
        const sKey = symKeyMap[g.key] || "t3";
        const st = state.styles[sKey];
        const svg = buildSymbolSvg(st.shape, st.color, 6, false).svg;
        return `
          <div class="gloss-item">
            <div class="gloss-title">${svg}<span>${esc(g.title)}</span></div>
            <p class="gloss-def">${esc(g.definition)}</p>
            ${g.note ? `<p class="gloss-note">${esc(g.note)}</p>` : ""}
          </div>`;
      })
      .join("");

    const extraCard = `
      <div class="gloss-item">
        <div class="gloss-title">${buildSymbolSvg(state.styles.cases.shape, state.styles.cases.color, 6, false).svg}<span>獨立相關案件（新聞／政府公告／開放資料／標案）</span></div>
        <p class="gloss-def">蒐集自新聞報導、政府查詢平台、開放資料與 EZBid 政府採購標案之近三年坡地開發、土地編定變更與疑似違規事件。</p>
        <p class="gloss-note">與上述四類官方衛星變異點及水保署列管違規點各自獨立呈現，僅標註可能涉及之疑似行為類別以供趨勢對照。</p>
      </div>`;

    container.innerHTML = itemsHtml + extraCard;
  }

  // ==================== MASTER REFRESH ====================
  function refreshAll() {
    const filteredCases = getFilteredCases();
    const filteredPts = getFilteredViolationAndChangePoints();

    const totalOfficialPts =
      filteredPts.t1List.length +
      filteredPts.t2List.length +
      filteredPts.t3List.length +
      filteredPts.t4List.length;

    const all3YrCount =
      filteredPts.t1List.filter((p) => p.all3Yr).length +
      filteredPts.t2List.filter((p) => p.all3Yr).length +
      filteredPts.t3List.filter((p) => p.all3Yr).length +
      filteredPts.t4List.filter((p) => p.all3Yr).length;

    document.getElementById("cnt-cases").textContent = filteredCases.length.toLocaleString();
    document.getElementById("cnt-t1").textContent = filteredPts.t1List.length.toLocaleString();
    document.getElementById("cnt-t2").textContent = filteredPts.t2List.length.toLocaleString();
    document.getElementById("cnt-t3").textContent = filteredPts.t3List.length.toLocaleString();
    document.getElementById("cnt-t4").textContent = filteredPts.t4Display.length.toLocaleString();
    document.getElementById("cnt-all3yr").textContent = all3YrCount.toLocaleString();

    document.getElementById("tabcnt-cases").textContent = filteredCases.length.toLocaleString();
    document.getElementById("tabcnt-pts").textContent = totalOfficialPts.toLocaleString();

    renderMapPointsAndPolygons(filteredCases, filteredPts);
    renderCasesListUI(filteredCases);
    renderPointsListUI(filteredPts);
    renderStatsTab(filteredPts);
    updateToolbarSymbolPreviews();
  }

  // ==================== CRS SELECTION (ENTRY + ANYTIME RE-SELECTION) ====================
  function setCoordinateSystem(crsKey, switchDefaultBasemap) {
    if (!CRS_META[crsKey]) return;
    state.crs = crsKey;

    document.querySelectorAll("#crs-seg .seg-item").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-crs") === crsKey);
    });

    const hudBadge = document.getElementById("hud-crs-badge");
    if (hudBadge) hudBadge.textContent = CRS_META[crsKey].label;

    const expLbl = document.getElementById("export-crs-label");
    if (expLbl) expLbl.textContent = CRS_META[crsKey].label;

    if (switchDefaultBasemap) {
      applyBasemap(CRS_META[crsKey].defaultBasemap);
    }

    const c = map.getCenter();
    const hudCoords = document.getElementById("hud-coords");
    if (hudCoords) hudCoords.textContent = formatLatLngHud(c.lat, c.lng, state.crs);

    syncSidebarExternalLinks();
    refreshAll();
    // 若地圖上正開啟氣泡，即時更新氣泡內座標系統讀值
    map.closePopup();
  }

  // ==================== GIS LAYER IMPORT (.SHP / .ZIP / .KML / .KMZ / .TIF / .IMG) ====================
  function detectNearestTaoyuanDistrict(lat, lng) {
    if (!isFinite(lat) || !isFinite(lng)) return null;
    if (lat < 24.55 || lat > 25.15 || lng < 120.95 || lng > 121.52) {
      return "桃園市外／跨縣市";
    }
    let bestDist = Infinity;
    let bestName = "桃園市其他區";
    DISTRICT_CENTROIDS.forEach((dc) => {
      dc.pts.forEach(([plat, plng]) => {
        const d2 = (lat - plat) * (lat - plat) + (lng - plng) * (lng - plng);
        if (d2 < bestDist) {
          bestDist = d2;
          bestName = dc.district;
        }
      });
    });
    return bestName;
  }

  function extractSampleLatLngFromGeom(geom) {
    if (!geom || !geom.coordinates) return null;
    let c = geom.coordinates;
    while (Array.isArray(c) && Array.isArray(c[0])) {
      c = c[0];
    }
    if (Array.isArray(c) && c.length >= 2 && isFinite(c[0]) && isFinite(c[1])) {
      return [c[1], c[0]]; // [lat, lng]
    }
    return null;
  }

  function summarizeImportedCoverage(res) {
    const counts = {};
    let featCount = 0;

    if (res.geojson && Array.isArray(res.geojson.features)) {
      res.geojson.features.forEach((f) => {
        const ll = extractSampleLatLngFromGeom(f.geometry);
        if (!ll) return;
        featCount += 1;
        const propDist =
          f.properties &&
          (f.properties.DISTRICT || f.properties.鄉鎮市區 || f.properties.行政區 || f.properties.TOWNNAME);
        const dName = propDist ? String(propDist).trim() : detectNearestTaoyuanDistrict(ll[0], ll[1]);
        if (dName) counts[dName] = (counts[dName] || 0) + 1;
      });
    } else if (res.bounds && res.bounds.length === 2) {
      const [[s, w], [n, e]] = res.bounds;
      const pts = [
        [(s + n) / 2, (w + e) / 2],
        [s, w],
        [n, e],
      ];
      pts.forEach(([lat, lng]) => {
        const dName = detectNearestTaoyuanDistrict(lat, lng);
        if (dName) counts[dName] = (counts[dName] || 0) + 1;
      });
    }

    const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    if (!entries.length) {
      return "歸入「圖層與地籍」獨立疊加層（不受單一區域篩選隱藏）";
    }
    if (featCount > 0) {
      const topTxt = entries
        .slice(0, 4)
        .map(([d, n]) => `${d} ${n} 筆`)
        .join("、");
      return `涵蓋區域：${topTxt}（共 ${featCount} 筆｜歸入獨立疊加層，不受區域篩選隱藏）`;
    }
    const distNames = entries.map(([d]) => d).join("、");
    return `影像涵蓋：${distNames}（歸入獨立疊加層，不受區域篩選隱藏）`;
  }

  function createLeafletLayerFromImport(res, paneName, strokeColor) {
    const group = L.featureGroup();

    if ((res.kind === "vector" || res.kind === "kml") && res.geojson) {
      const gjLayer = L.geoJSON(res.geojson, {
        pane: paneName,
        style: () => ({
          color: strokeColor || "#2F4B6E",
          weight: 2.3,
          opacity: 0.92,
          fillColor: strokeColor || "#2F4B6E",
          fillOpacity: 0.24,
        }),
        pointToLayer: (_feat, latlng) =>
          L.circleMarker(latlng, {
            pane: paneName,
            radius: 6,
            color: "#ffffff",
            weight: 1.5,
            fillColor: strokeColor || "#2F4B6E",
            fillOpacity: 0.92,
          }),
        onEachFeature: (feat, lyr) => {
          const props = feat.properties || {};
          const rows = Object.entries(props)
            .filter(([, v]) => v !== null && v !== undefined && String(v).trim() !== "")
            .slice(0, 14)
            .map(([k, v]) => `<span class="pop-k">${esc(k)}</span><span class="pop-v">${esc(v)}</span>`)
            .join("");
          const ll = extractSampleLatLngFromGeom(feat.geometry);
          const coordHtml = ll
            ? `<div class="pop-crs-box"><div class="pop-crs-head"><span>座標 (${esc(state.crs)})</span></div><div>${esc(formatLatLngHud(ll[0], ll[1], state.crs))}</div></div>`
            : "";
          lyr.bindPopup(
            `<div>
               <div class="pop-top"><span class="tag tag-code">匯入圖資：${esc(res.name)}</span></div>
               <div class="pop-kv">${rows || `<span class="pop-k">幾何類型</span><span class="pop-v">${esc(feat.geometry?.type || "Feature")}</span>`}</div>
               ${coordHtml}
             </div>`,
            { maxWidth: 360 }
          );
        },
      });
      group.addLayer(gjLayer);
    }

    if (res.kind === "kml" && Array.isArray(res.overlays)) {
      res.overlays.forEach((ov) => {
        if (ov.dataUrl && ov.bounds) {
          group.addLayer(L.imageOverlay(ov.dataUrl, ov.bounds, { pane: paneName, opacity: 0.85 }));
        }
      });
    }

    if (res.kind === "raster" && res.dataUrl && res.bounds) {
      group.addLayer(L.imageOverlay(res.dataUrl, res.bounds, { pane: paneName, opacity: 0.85 }));
    }

    let bounds = null;
    try {
      const b = group.getBounds();
      if (b && b.isValid()) {
        bounds = [
          [b.getSouth(), b.getWest()],
          [b.getNorth(), b.getEast()],
        ];
      }
    } catch (_e) {}
    if (!bounds && res.bounds) bounds = res.bounds;

    return { leafletLayer: group, bounds };
  }

  // ==================== STYLE CUSTOMIZER MODAL ====================
  function renderStyleControlsModal() {
    const container = document.getElementById("style-controls-list");
    if (!container) return;

    container.innerHTML = Object.entries(state.styles)
      .map(([key, st]) => {
        const shapeOpts = SHAPE_OPTIONS.map(
          (opt) => `<option value="${opt.value}" ${st.shape === opt.value ? "selected" : ""}>${esc(opt.label)}</option>`
        ).join("");
        const swatches = MINERAL_SWATCHES.map(
          (hex) =>
            `<button type="button" data-sty-swatch="${key}:${hex}" title="${hex}" style="width:16px;height:16px;border-radius:3px;border:1px solid rgba(0,0,0,0.22);background:${hex};cursor:pointer;padding:0"></button>`
        ).join("");

        return `
          <div class="style-row">
            <div class="style-row-title">
              <span id="sty-prev-${key}">${buildSymbolSvg(st.shape, st.color, 6, false).svg}</span>
              <span>${esc(st.label)}</span>
            </div>
            <div class="style-row-inputs">
              <input type="color" class="gh-color-input" data-sty-color="${key}" value="${esc(st.color)}" />
              <div style="display:inline-flex;gap:3px">${swatches}</div>
              <select class="gh-select" style="width:118px" data-sty-shape="${key}">${shapeOpts}</select>
              <label class="mono-val" style="display:inline-flex;align-items:center;gap:4px">
                <span>大小</span>
                <input type="range" min="4" max="13" value="${st.size}" data-sty-size="${key}" style="width:72px" />
                <span id="sty-sz-val-${key}">${st.size}px</span>
              </label>
            </div>
          </div>`;
      })
      .join("");

    const saveAndApply = (key) => {
      try {
        localStorage.setItem(STORAGE_KEYS.STYLES, JSON.stringify(state.styles));
      } catch (_e) {}
      const prev = document.getElementById(`sty-prev-${key}`);
      if (prev) {
        prev.innerHTML = buildSymbolSvg(state.styles[key].shape, state.styles[key].color, 6, false).svg;
      }
      renderGlossaryTab();
      refreshAll();
    };

    container.querySelectorAll("[data-sty-color]").forEach((inp) => {
      inp.addEventListener("input", () => {
        const k = inp.getAttribute("data-sty-color");
        state.styles[k].color = inp.value;
        saveAndApply(k);
      });
    });
    container.querySelectorAll("[data-sty-swatch]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [k, hex] = btn.getAttribute("data-sty-swatch").split(":");
        state.styles[k].color = hex;
        const cInp = container.querySelector(`[data-sty-color="${k}"]`);
        if (cInp) cInp.value = hex;
        saveAndApply(k);
      });
    });
    container.querySelectorAll("[data-sty-shape]").forEach((sel) => {
      sel.addEventListener("change", () => {
        const k = sel.getAttribute("data-sty-shape");
        state.styles[k].shape = sel.value;
        saveAndApply(k);
      });
    });
    container.querySelectorAll("[data-sty-size]").forEach((rng) => {
      rng.addEventListener("input", () => {
        const k = rng.getAttribute("data-sty-size");
        state.styles[k].size = Number(rng.value);
        const lbl = document.getElementById(`sty-sz-val-${k}`);
        if (lbl) lbl.textContent = `${rng.value}px`;
        saveAndApply(k);
      });
    });
  }

  // ==================== EXPORT HANDLERS (ARCMAP SHP / GOOGLE EARTH KML / GEOJSON / CSV) ====================
  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 500);
  }

  function collectExportDatasets() {
    const cases = state.layersOn.cases ? getFilteredCases() : [];
    const pts = getFilteredViolationAndChangePoints();

    const flatItems = [];
    const kmlGroups = [];

    if (cases.length) {
      const cMapped = cases.map((c) => ({
        tier: "獨立相關案件",
        idNo: c.id,
        name: `[相關案件] ${c.title}`,
        year: String(c.year),
        district: c.district,
        village: "",
        section: c.section || "",
        lot: c.lot || "",
        location: c.locationLabel || c.district,
        code: c.code || "policy",
        codeLabel: c.behaviorLabel || getSuspectCodeName(c.code),
        area: c.areaM2 || 0,
        all3Yr: false,
        y113: "獨立相關案件（非三年變異點）",
        y114: "獨立相關案件（非三年變異點）",
        y115: "獨立相關案件（非三年變異點）",
        lat: c.lat,
        lng: c.lng,
        e97: c.e97,
        n97: c.n97,
        e67: c.e67,
        n67: c.n67,
        coordDisplay: formatPointCoords(c, state.crs),
        desc: c.summary || "",
        url: c.url || "",
      }));
      flatItems.push(...cMapped);
      kmlGroups.push({ folderName: "獨立相關案件", styleId: "sty_case", items: cMapped });
    }

    const tierConfigs = [
      ["t1", "1. 違規點", "sty_t1", state.layersOn.t1 ? pts.t1List : []],
      ["t2", "2. 違規變異點", "sty_t2", state.layersOn.t2 ? pts.t2List : []],
      ["t3", "3. 疑似違規變異點", "sty_t3", state.layersOn.t3 ? pts.t3List : []],
      ["t4", "4. 通報變異點", "sty_t4", state.layersOn.t4 ? pts.t4Display : []],
    ];

    tierConfigs.forEach(([, label, styId, arr]) => {
      if (!arr.length) return;
      const mapped = arr.map((p) => {
        const freqTxt = p.kind ? `${p.kind} ${p.periodLabel || ""}`.trim() : "水保署年度列管";
        const codeTxt = p.code && p.code !== "none" ? getPlainCodeName(p.code) : "無違規";
        return {
          tier: `${label} (${freqTxt})`,
          idNo: p.origId || p.caseNo || p.id,
          name: `${p.district}${p.section || ""}${p.lot && p.lot !== "—" ? p.lot + "地號" : ""} (${codeTxt})`,
          year: `${p.year}年`,
          district: p.district,
          village: p.village || "",
          section: p.section || "",
          lot: p.lot || "",
          location: `${p.section || ""} ${p.lot || ""}`.trim() || p.village || p.district,
          code: p.code || "none",
          codeLabel: codeTxt,
          area: p.area || 0,
          all3Yr: Boolean(p.all3Yr),
          y113: p.y3?.["113"]?.t || "無違規",
          y114: p.y3?.["114"]?.t || "無違規",
          y115: p.y3?.["115"]?.t || "無違規",
          lat: p.lat,
          lng: p.lng,
          e97: p.e97,
          n97: p.n97,
          e67: p.e67,
          n67: p.n67,
          coordDisplay: formatPointCoords(p, state.crs),
          desc: p.desc || p.status || "",
          url: p.url || "",
        };
      });
      flatItems.push(...mapped);
      kmlGroups.push({ folderName: label, styleId: styId, items: mapped });
    });

    const polyPoints = [
      ...(state.layersOn.t2 ? pts.t2List : []),
      ...(state.layersOn.t3 ? pts.t3List : []),
      ...(state.layersOn.t4 ? pts.t4List : []),
    ];

    return { flatItems, kmlGroups, polyPoints };
  }

  // ==================== ADMIN MODE (PASSWORD 0401) ====================
  function syncAdminUI() {
    const adminBtn = document.getElementById("btn-admin");
    const adminLbl = document.getElementById("admin-btn-label");
    const uploadBtn = document.getElementById("btn-open-upload");
    const editCutoffBtn = document.getElementById("btn-edit-cutoff");
    const loginView = document.getElementById("admin-login-view");
    const activeView = document.getElementById("admin-active-view");
    const manageCasesBtn = document.getElementById("btn-manage-cases");
    const manageCasesLbl = document.getElementById("manage-cases-btn-label");

    if (state.isAdmin) {
      adminBtn.classList.add("gh-btn-admin-on");
      adminLbl.textContent = "管理者(已解鎖)";
      uploadBtn.classList.remove("hidden");
      editCutoffBtn.classList.remove("hidden");
      loginView.classList.add("hidden");
      activeView.classList.remove("hidden");
      document.getElementById("inp-cutoff-edit").value = state.cutoffText;
      if (manageCasesBtn && manageCasesLbl) {
        manageCasesBtn.classList.add("gh-btn-primary");
        manageCasesLbl.textContent = "+ 新增案件";
      }
    } else {
      adminBtn.classList.remove("gh-btn-admin-on");
      adminLbl.textContent = "管理者";
      uploadBtn.classList.add("hidden");
      editCutoffBtn.classList.add("hidden");
      loginView.classList.remove("hidden");
      activeView.classList.add("hidden");
      if (manageCasesBtn && manageCasesLbl) {
        manageCasesBtn.classList.remove("gh-btn-primary");
        manageCasesLbl.textContent = "編刪／新增案件";
      }
    }
  }

  function applyCutoffText(newText) {
    state.cutoffText = newText.trim() || "截至 115年第11期";
    localStorage.setItem(STORAGE_KEYS.CUTOFF, state.cutoffText);
    document.getElementById("cutoff-text").textContent = state.cutoffText;
    const gTag = document.getElementById("glossary-cutoff-tag");
    if (gTag) gTag.textContent = state.cutoffText;
  }

  // ==================== NAVIGATION & UI EVENT BINDINGS ====================
  function switchSidebarTab(tabName) {
    state.activeTab = tabName;
    document.querySelectorAll(".side-tab").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-tab") === tabName);
    });
    document.querySelectorAll(".tab-pane").forEach((p) => {
      p.classList.toggle("active", p.id === `pane-${tabName}`);
    });
    if (tabName === "layers") {
      renderLayerStackUI();
      renderOverlayCatalogUI();
      renderImportedLayersUI();
      renderBasemapList();
      syncSidebarExternalLinks();
    }
  }

  function setDistrictFilter(distVal, flyMap) {
    state.district = distVal;
    state.pointsListLimit = 120;
    document.querySelectorAll("#district-seg .seg-item").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-dist") === distVal);
    });
    if (flyMap && DISTRICT_VIEWS[distVal]) {
      map.setView(DISTRICT_VIEWS[distVal].center, DISTRICT_VIEWS[distVal].zoom);
    }
    refreshAll();
  }

  function openModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove("hidden");
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add("hidden");
  }

  function bindEvents() {
    // 1. 入口與隨時重新開啟之座標系統選擇視窗
    document.querySelectorAll("[data-select-crs]").forEach((card) => {
      card.addEventListener("click", () => {
        const chosen = card.getAttribute("data-select-crs");
        state.hasEnteredCrs = true;
        document.getElementById("btn-close-crs-modal").classList.remove("hidden");
        closeModal("crs-entry-modal");
        setCoordinateSystem(chosen, true);
        showToast(`已切換為 ${CRS_META[chosen].label} 並套用對應預設底圖`, 3200);
      });
    });

    document.getElementById("btn-reopen-crs").addEventListener("click", () => {
      document.getElementById("btn-close-crs-modal").classList.remove("hidden");
      openModal("crs-entry-modal");
    });

    document.getElementById("btn-close-crs-modal").addEventListener("click", () => {
      closeModal("crs-entry-modal");
    });

    // 頂部座標系即時切換器
    document.querySelectorAll("#crs-seg .seg-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        const crsKey = btn.getAttribute("data-crs");
        setCoordinateSystem(crsKey, false);
        showToast(`已切換全圖台座標標示為 ${CRS_META[crsKey].label}`, 2600);
      });
    });

    // 2. 側欄收合／展開與自由拖曳調整寬度
    const savedW = Number(localStorage.getItem(STORAGE_KEYS.SIDEBAR_W));
    if (savedW >= 290 && savedW <= 680) {
      document.documentElement.style.setProperty("--sidebar-w", `${savedW}px`);
    }

    const toggleSidebar = () => {
      const ws = document.getElementById("workspace");
      const collapsed = ws.classList.toggle("sidebar-collapsed");
      document.getElementById("btn-float-expand").classList.toggle("hidden", !collapsed);
      setTimeout(() => map.invalidateSize(), 60);
    };
    document.getElementById("btn-toggle-sidebar").addEventListener("click", toggleSidebar);
    document.getElementById("btn-float-expand").addEventListener("click", toggleSidebar);

    const resizer = document.getElementById("sidebar-resizer");
    let isResizing = false;
    resizer.addEventListener("mousedown", (e) => {
      isResizing = true;
      resizer.classList.add("dragging");
      document.body.style.userSelect = "none";
      e.preventDefault();
    });
    window.addEventListener("mousemove", (e) => {
      if (!isResizing) return;
      const w = Math.max(290, Math.min(680, e.clientX));
      document.documentElement.style.setProperty("--sidebar-w", `${w}px`);
      localStorage.setItem(STORAGE_KEYS.SIDEBAR_W, String(w));
      map.invalidateSize({ pan: false });
    });
    window.addEventListener("mouseup", () => {
      if (!isResizing) return;
      isResizing = false;
      resizer.classList.remove("dragging");
      document.body.style.userSelect = "";
      map.invalidateSize();
    });

    // 3. 頂欄功能按鈕與通用彈窗關閉
    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => closeModal(btn.getAttribute("data-close-modal")));
    });

    document.getElementById("btn-goto-layers").addEventListener("click", () => {
      const ws = document.getElementById("workspace");
      if (ws.classList.contains("sidebar-collapsed")) toggleSidebar();
      switchSidebarTab("layers");
    });

    document.getElementById("btn-open-glossary").addEventListener("click", () => {
      const ws = document.getElementById("workspace");
      if (ws.classList.contains("sidebar-collapsed")) toggleSidebar();
      switchSidebarTab("glossary");
    });

    document.getElementById("btn-open-gis-import").addEventListener("click", () => openModal("gis-import-modal"));
    document.getElementById("btn-inline-import").addEventListener("click", () => openModal("gis-import-modal"));

    document.getElementById("btn-open-style").addEventListener("click", () => {
      renderStyleControlsModal();
      openModal("style-modal");
    });

    document.getElementById("btn-reset-styles").addEventListener("click", () => {
      state.styles = JSON.parse(JSON.stringify(DEFAULT_LAYER_STYLES));
      localStorage.removeItem(STORAGE_KEYS.STYLES);
      renderStyleControlsModal();
      renderGlossaryTab();
      refreshAll();
    });

    document.getElementById("btn-open-export").addEventListener("click", () => {
      document.getElementById("export-crs-label").textContent = CRS_META[state.crs].label;
      openModal("export-modal");
    });

    // 4. 圖層快捷列開關（相關案件 vs 1~4 違規與變異點 vs 變異多邊形 vs 三年皆違規）
    const layerMap = [
      ["tog-cases", "chip-cases", "cases"],
      ["tog-t1", "chip-t1", "t1"],
      ["tog-t2", "chip-t2", "t2"],
      ["tog-t3", "chip-t3", "t3"],
      ["tog-t4", "chip-t4", "t4"],
      ["tog-poly", "chip-poly", "poly"],
    ];
    layerMap.forEach(([chkId, chipId, key]) => {
      const chk = document.getElementById(chkId);
      const chip = document.getElementById(chipId);
      chk.addEventListener("change", () => {
        state.layersOn[key] = chk.checked;
        chip.classList.toggle("active", chk.checked);
        refreshAll();
      });
    });

    document.getElementById("btn-t4-mode").addEventListener("click", (e) => {
      state.t4ShowAll = !state.t4ShowAll;
      e.currentTarget.textContent = state.t4ShowAll ? "全部母體" : "非違規";
      e.currentTarget.classList.toggle("active", state.t4ShowAll);
      refreshAll();
    });

    document.getElementById("btn-filter-all3yr").addEventListener("click", (e) => {
      state.onlyAll3Yr = !state.onlyAll3Yr;
      e.currentTarget.classList.toggle("active", state.onlyAll3Yr);
      if (state.onlyAll3Yr) {
        state.ptTierPill = "ALL3YR";
        document.querySelectorAll("#pt-tier-pills .src-pill").forEach((p) => {
          p.classList.toggle("active", p.getAttribute("data-pttier") === "ALL3YR");
        });
        switchSidebarTab("points");
      } else if (state.ptTierPill === "ALL3YR") {
        state.ptTierPill = "ALL_VIOL";
        document.querySelectorAll("#pt-tier-pills .src-pill").forEach((p) => {
          p.classList.toggle("active", p.getAttribute("data-pttier") === "ALL_VIOL");
        });
      }
      refreshAll();
    });

    // 5. 側欄行政區（龍潭、復興、龜山）、年份、每月/跨季、8大違規行為、搜尋
    document.querySelectorAll("#district-seg .seg-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        setDistrictFilter(btn.getAttribute("data-dist"), true);
      });
    });

    document.getElementById("sel-year").addEventListener("change", (e) => {
      state.year = e.target.value;
      state.pointsListLimit = 120;
      refreshAll();
    });

    document.getElementById("sel-freq").addEventListener("change", (e) => {
      state.freq = e.target.value;
      state.pointsListLimit = 120;
      if (state.freq !== "ALL" && state.activeTab === "cases") {
        switchSidebarTab("points");
      }
      refreshAll();
    });

    document.getElementById("sel-code").addEventListener("change", (e) => {
      state.code = e.target.value;
      state.pointsListLimit = 120;
      refreshAll();
    });

    document.getElementById("inp-search").addEventListener("input", (e) => {
      state.search = e.target.value.trim();
      state.pointsListLimit = 120;
      refreshAll();
    });

    document.getElementById("btn-reset").addEventListener("click", () => {
      state.district = "TARGET3";
      state.year = "ALL";
      state.freq = "ALL";
      state.code = "ALL";
      state.search = "";
      state.onlyAll3Yr = false;
      state.caseSrcPill = "ALL";
      state.ptTierPill = "ALL_VIOL";
      state.pointsListLimit = 120;

      document.getElementById("sel-year").value = "ALL";
      document.getElementById("sel-freq").value = "ALL";
      document.getElementById("sel-code").value = "ALL";
      document.getElementById("inp-search").value = "";
      document.getElementById("btn-filter-all3yr").classList.remove("active");
      document.querySelectorAll("#district-seg .seg-item").forEach((b) => {
        b.classList.toggle("active", b.getAttribute("data-dist") === "TARGET3");
      });
      document.querySelectorAll("#case-source-pills .src-pill").forEach((b) => {
        b.classList.toggle("active", b.getAttribute("data-src") === "ALL");
      });
      document.querySelectorAll("#pt-tier-pills .src-pill").forEach((b) => {
        b.classList.toggle("active", b.getAttribute("data-pttier") === "ALL_VIOL");
      });

      highlightGroup.clearLayers();
      map.setView(DISTRICT_VIEWS.TARGET3.center, DISTRICT_VIEWS.TARGET3.zoom);
      refreshAll();
    });

    // 6. 側欄分頁與子篩選膠囊
    document.querySelectorAll(".side-tab").forEach((tabBtn) => {
      tabBtn.addEventListener("click", () => switchSidebarTab(tabBtn.getAttribute("data-tab")));
    });

    document.querySelectorAll("#case-source-pills .src-pill").forEach((pill) => {
      pill.addEventListener("click", () => {
        state.caseSrcPill = pill.getAttribute("data-src");
        document.querySelectorAll("#case-source-pills .src-pill").forEach((p) => {
          p.classList.toggle("active", p === pill);
        });
        refreshAll();
      });
    });

    document.querySelectorAll("#pt-tier-pills .src-pill").forEach((pill) => {
      pill.addEventListener("click", () => {
        state.ptTierPill = pill.getAttribute("data-pttier");
        state.pointsListLimit = 120;
        document.querySelectorAll("#pt-tier-pills .src-pill").forEach((p) => {
          p.classList.toggle("active", p === pill);
        });
        refreshAll();
      });
    });

    // 7. 底圖透明度、一鍵清除疊圖、側欄外部資源點擊自動複製地段地號
    document.getElementById("rng-basemap-opacity").addEventListener("input", (e) => {
      const pct = Number(e.target.value);
      document.getElementById("val-basemap-opacity").textContent = `${pct}%`;
      updateBasemapOpacity(pct / 100);
    });

    document.getElementById("btn-clear-overlays").addEventListener("click", () => {
      state.layerStack.forEach((entry) => {
        if (entry.leafletLayer) map.removeLayer(entry.leafletLayer);
      });
      state.layerStack = [];
      state.importedLayers.forEach((imp) => {
        imp.visible = false;
      });
      syncStackZOrder();
      renderLayerStackUI();
      renderOverlayCatalogUI();
      renderImportedLayersUI();
    });

    ["ext-tyslope", "ext-tylanduse", "ext-taobao", "ext-nlsc", "ext-easymap", "ext-oldnewlot", "ext-nlma"].forEach(
      (id) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.addEventListener("click", async () => {
          if (state.selectedContext) {
            const copyStr = buildParcelCopyString(state.selectedContext);
            if (copyStr) {
              const ok = await copyTextToClipboard(copyStr);
              if (ok) {
                showToast(`已自動複製選取點位「${copyStr}」，可於新開查詢網頁直接貼上！`, 4500);
              }
            }
          }
        });
      }
    );

    // 8. 手動匯入本機 GIS 圖層 (.shp / .zip / .kml / .kmz / .tif / .img) 與自訂圖磚
    document.getElementById("btn-run-gis-import").addEventListener("click", async () => {
      const fileInp = document.getElementById("inp-gis-files");
      const statusEl = document.getElementById("gis-import-status");
      if (!fileInp.files || !fileInp.files.length) {
        statusEl.textContent = "請先選擇要匯入的圖資檔案（.shp/.zip/.kml/.kmz/.tif/.img）";
        return;
      }
      statusEl.textContent = "正在解析圖資與轉換座標...";

      try {
        const crsChoice = document.getElementById("sel-import-crs").value;
        const strokeColor = document.getElementById("inp-import-color").value;
        const manualBounds = {
          west: parseFloat(document.getElementById("mb-west").value),
          south: parseFloat(document.getElementById("mb-south").value),
          east: parseFloat(document.getElementById("mb-east").value),
          north: parseFloat(document.getElementById("mb-north").value),
        };

        const res = await GIS.importGisFiles(fileInp.files, crsChoice, manualBounds);
        const impId = `IMP_${Date.now().toString(36)}`;
        const isVector = res.kind === "vector" || res.kind === "kml";
        const paneName = ensureStackPane(impId, isVector);
        const { leafletLayer, bounds } = createLeafletLayerFromImport(res, paneName, strokeColor);
        const regionNote = summarizeImportedCoverage(res);
        const crsLabel = res.detectedEpsg || (crsChoice === "AUTO" ? "EPSG:4326" : crsChoice);

        leafletLayer.addTo(map);
        const impRecord = {
          id: impId,
          name: res.name,
          dateLabel: "手動匯入圖資",
          crsLabel,
          regionNote,
          bounds,
          opacity: 0.9,
          visible: true,
          paneName,
          leafletLayer,
        };
        state.importedLayers.unshift(impRecord);
        state.layerStack.unshift({
          id: impId,
          source: "imported",
          name: res.name,
          dateLabel: "手動匯入圖資",
          crsLabel,
          regionNote,
          bounds,
          opacity: 0.9,
          paneName,
          leafletLayer,
        });

        syncStackZOrder();
        statusEl.textContent = "";
        fileInp.value = "";
        closeModal("gis-import-modal");
        switchSidebarTab("layers");

        if (bounds) {
          map.fitBounds(bounds, { padding: [36, 36], maxZoom: 17 });
        }
        showToast(`成功匯入「${res.name}」！${regionNote}`, 5200);
      } catch (err) {
        console.error(err);
        statusEl.textContent = `匯入失敗：${err.message || err}`;
      }
    });

    document.getElementById("btn-add-tile-url").addEventListener("click", () => {
      const name = document.getElementById("inp-tile-name").value.trim() || "自訂衛星／WMTS 圖磚";
      const url = document.getElementById("inp-tile-url").value.trim();
      const statusEl = document.getElementById("gis-import-status");
      if (!url || !url.includes("{z}")) {
        statusEl.textContent = "請輸入包含 {z}、{x}、{y} 之有效圖磚網址";
        return;
      }
      const impId = `TILE_${Date.now().toString(36)}`;
      const paneName = ensureStackPane(impId, false);
      const tl = L.tileLayer(url, { pane: paneName, maxZoom: 21, opacity: 0.9 }).addTo(map);
      const regionNote = "自訂圖磚服務（全區套疊，不受單一行政區篩選隱藏）";

      state.importedLayers.unshift({
        id: impId,
        name,
        dateLabel: "自訂圖磚",
        crsLabel: "EPSG:3857",
        regionNote,
        bounds: null,
        opacity: 0.9,
        visible: true,
        paneName,
        leafletLayer: tl,
      });
      state.layerStack.unshift({
        id: impId,
        source: "imported",
        name,
        dateLabel: "自訂圖磚",
        crsLabel: "EPSG:3857",
        regionNote,
        bounds: null,
        opacity: 0.9,
        paneName,
        leafletLayer: tl,
      });

      syncStackZOrder();
      document.getElementById("inp-tile-name").value = "";
      document.getElementById("inp-tile-url").value = "";
      closeModal("gis-import-modal");
      switchSidebarTab("layers");
      showToast(`已加入圖磚圖層「${name}」至最上層疊加順序`, 3600);
    });

    // 9. 匯出功能（相關案件專屬 Excel .xlsx / ArcMap .shp.zip / Google Earth .kml / GeoJSON / CSV）
    const exportAllCasesToExcel = async () => {
      try {
        const allCases = getAllCases();
        const filteredCases = getFilteredCases();
        if (!allCases.length) {
          showToast("目前無相關案件可匯出", 3000);
          return;
        }
        const blob = await GIS.buildCasesExcelXlsx(allCases, filteredCases, state.cutoffText);
        downloadBlob(blob, `桃園坡地相關案件清冊_113-115年.xlsx`);
        showToast(
          `已匯出相關案件 Excel 活頁簿（共 ${allCases.length} 筆案件＋統計摘要表）`,
          4000
        );
      } catch (err) {
        console.error(err);
        showToast(`匯出 Excel 失敗：${err.message || err}`, 4200);
      }
    };

    document.getElementById("btn-export-cases-xlsx").addEventListener("click", exportAllCasesToExcel);
    document.getElementById("btn-exp-cases-xlsx").addEventListener("click", exportAllCasesToExcel);

    document.getElementById("btn-exp-shp").addEventListener("click", async () => {
      try {
        const { flatItems, polyPoints } = collectExportDatasets();
        if (!flatItems.length) {
          showToast("目前無符合篩選之點位可匯出", 3000);
          return;
        }
        const blob = await GIS.buildArcMapShapefileZip(flatItems, polyPoints, state.crs);
        downloadBlob(blob, `taoyuan_slopeland_${state.crs}.zip`);
        showToast(`已匯出 ArcMap Shapefile 壓縮包（座標系：${state.crs}）`, 3600);
      } catch (err) {
        showToast(`匯出失敗：${err.message}`, 4000);
      }
    });

    document.getElementById("btn-exp-kml").addEventListener("click", () => {
      const { kmlGroups, polyPoints } = collectExportDatasets();
      const kmlTxt = GIS.buildGoogleEarthKml(kmlGroups, polyPoints, state.crs, {
        case: state.styles.cases.color,
        t1: state.styles.t1.color,
        t2: state.styles.t2.color,
        t3: state.styles.t3.color,
        t4: state.styles.t4.color,
      });
      downloadBlob(
        new Blob([kmlTxt], { type: "application/vnd.google-earth.kml+xml;charset=utf-8" }),
        `taoyuan_slopeland_${state.crs}.kml`
      );
      showToast("已匯出 Google Earth KML 圖資檔", 3200);
    });

    document.getElementById("btn-exp-geojson").addEventListener("click", () => {
      const { flatItems } = collectExportDatasets();
      const fc = {
        type: "FeatureCollection",
        features: flatItems.map((it) => ({
          type: "Feature",
          properties: it,
          geometry: { type: "Point", coordinates: [it.lng, it.lat] },
        })),
      };
      downloadBlob(
        new Blob([JSON.stringify(fc, null, 2)], { type: "application/geo+json;charset=utf-8" }),
        `taoyuan_slopeland_WGS84.geojson`
      );
      showToast("已匯出標準 GeoJSON 圖資檔", 3200);
    });

    document.getElementById("btn-exp-csv").addEventListener("click", () => {
      const { flatItems } = collectExportDatasets();
      const cols = [
        "分類",
        "編號",
        "年度",
        "行政區",
        "村里",
        "地段",
        "地號",
        "行為或違規事由",
        "面積_m2",
        "連續三年違規",
        "113年狀態",
        "114年狀態",
        "115年狀態",
        "TWD97_E",
        "TWD97_N",
        "TWD67_E",
        "TWD67_N",
        "WGS84_Lat",
        "WGS84_Lng",
        "說明",
        "網址",
      ];
      const csvEsc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
      const lines = [cols.join(",")];
      flatItems.forEach((it) => {
        const [e97, n97] = it.e97 ? [it.e97, it.n97] : GIS.fromWgs84(it.lng, it.lat, "TWD97").map(Math.round);
        const [e67, n67] = it.e67 ? [it.e67, it.n67] : GIS.fromWgs84(it.lng, it.lat, "TWD67").map(Math.round);
        lines.push(
          [
            it.tier,
            it.idNo,
            it.year,
            it.district,
            it.village,
            it.section,
            it.lot,
            it.codeLabel,
            it.area,
            it.all3Yr ? "是" : "否",
            it.y113,
            it.y114,
            it.y115,
            e97,
            n97,
            e67,
            n67,
            it.lat,
            it.lng,
            it.desc,
            it.url,
          ]
            .map(csvEsc)
            .join(",")
        );
      });
      downloadBlob(
        new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" }),
        `taoyuan_slopeland_report.csv`
      );
      showToast("已匯出含三套座標與三年狀態之 CSV 清冊", 3200);
    });

    // 10. 管理者驗證（密碼 0401）與相關案件新增／編輯更新／刪除
    const syncAddFormTypeFields = () => {
      const isCase = document.getElementById("add-type").value === "case";
      document.getElementById("add-y3-fields").classList.toggle("hidden", isCase);
      document.getElementById("case-extra-fields").classList.toggle("hidden", !isCase);
      document.getElementById("case-loc-row").classList.toggle("hidden", !isCase);
      document.getElementById("add-kind").disabled = isCase;
    };

    const syncAddCrsLabels = () => {
      const c = document.getElementById("add-crs").value;
      document.getElementById("lbl-add-x").textContent = c === "WGS84" ? "經度 (Longitude)" : `${c} X 橫座標 (E)`;
      document.getElementById("lbl-add-y").textContent = c === "WGS84" ? "緯度 (Latitude)" : `${c} Y 縱座標 (N)`;
    };

    const openCreateRecordModal = (defaultType) => {
      state.editingCaseId = null;
      document.getElementById("upload-modal-title").textContent = "管理者新增點位或相關案件";
      document.getElementById("btn-submit-record").textContent = "儲存並標繪至地圖";
      document.getElementById("btn-delete-editing-case").classList.add("hidden");
      document.getElementById("lbl-batch-import").classList.remove("hidden");

      const typeSel = document.getElementById("add-type");
      typeSel.disabled = false;
      typeSel.value = defaultType || "case";

      document.getElementById("add-district").value =
        state.district === "龍潭區" || state.district === "復興區" || state.district === "龜山區"
          ? state.district
          : "龍潭區";
      document.getElementById("add-year").value =
        state.year !== "ALL" ? state.year : "115";
      document.getElementById("add-title").value = "";
      document.getElementById("add-code").value = "10";
      document.getElementById("add-srctype").value = "新聞報導";
      document.getElementById("add-srcname").value = "";
      document.getElementById("add-behavior-label").value = "";
      document.getElementById("add-sec").value = "";
      document.getElementById("add-lot").value = "";
      document.getElementById("add-area").value = "0";
      document.getElementById("add-loc-label").value = "";
      document.getElementById("add-linked-note").value = "";
      document.getElementById("add-crs").value = state.crs;
      document.getElementById("add-x").value = "";
      document.getElementById("add-y").value = "";
      document.getElementById("add-url").value = "";
      document.getElementById("add-adminref").value = "";
      document.getElementById("add-desc").value = "";
      syncAddFormTypeFields();
      syncAddCrsLabels();
      openModal("upload-modal");
    };

    const requireAdminOrPrompt = (afterUnlockFn) => {
      if (state.isAdmin) {
        if (afterUnlockFn) afterUnlockFn();
        return;
      }
      state.pendingAdminCallback = afterUnlockFn || null;
      document.getElementById("admin-err-msg").textContent = "";
      document.getElementById("inp-admin-pwd").value = "";
      syncAdminUI();
      openModal("admin-modal");
    };

    const openEditCaseModal = (caseId) => {
      requireAdminOrPrompt(() => {
        const target = getAllCases().find((c) => c.id === caseId);
        if (!target) {
          showToast("找不到該筆相關案件", 3000);
          return;
        }
        state.editingCaseId = target.id;
        document.getElementById("upload-modal-title").textContent = `編輯更新相關案件（${target.id}）`;
        document.getElementById("btn-submit-record").textContent = "儲存案件更新";
        document.getElementById("btn-delete-editing-case").classList.remove("hidden");
        document.getElementById("lbl-batch-import").classList.add("hidden");

        const typeSel = document.getElementById("add-type");
        typeSel.value = "case";
        typeSel.disabled = true;

        const distSel = document.getElementById("add-district");
        if ([...distSel.options].some((o) => o.value === target.district)) {
          distSel.value = target.district;
        } else {
          distSel.value = "龍潭區";
        }

        const yrMatch = String(target.year || "115").match(/(113|114|115)/);
        document.getElementById("add-year").value = yrMatch ? yrMatch[1] : "115";
        document.getElementById("add-title").value = target.title || "";

        const codeSel = document.getElementById("add-code");
        codeSel.value = [...codeSel.options].some((o) => o.value === target.code)
          ? target.code
          : "policy";

        const srcSel = document.getElementById("add-srctype");
        srcSel.value = [...srcSel.options].some((o) => o.value === target.sourceType)
          ? target.sourceType
          : "政府查詢平台/公告";

        document.getElementById("add-srcname").value = target.sourceName || "";
        document.getElementById("add-behavior-label").value = target.behaviorLabel || "";
        document.getElementById("add-sec").value = String(target.section || "").replace(/^區.+里/, "");
        document.getElementById("add-lot").value = target.lot || "";
        document.getElementById("add-area").value = Number(target.areaM2 || 0);
        document.getElementById("add-loc-label").value = target.locationLabel || "";
        document.getElementById("add-linked-note").value = target.linkedViolationNote || "";

        document.getElementById("add-crs").value = state.crs;
        syncAddCrsLabels();
        if (state.crs === "WGS84") {
          document.getElementById("add-x").value = Number(target.lng).toFixed(6);
          document.getElementById("add-y").value = Number(target.lat).toFixed(6);
        } else if (state.crs === "TWD67") {
          const [x67, y67] =
            target.e67 && target.n67
              ? [target.e67, target.n67]
              : GIS.fromWgs84(target.lng, target.lat, "TWD67").map(Math.round);
          document.getElementById("add-x").value = Math.round(x67);
          document.getElementById("add-y").value = Math.round(y67);
        } else {
          const [x97, y97] =
            target.e97 && target.n97
              ? [target.e97, target.n97]
              : GIS.fromWgs84(target.lng, target.lat, "TWD97").map(Math.round);
          document.getElementById("add-x").value = Math.round(x97);
          document.getElementById("add-y").value = Math.round(y97);
        }

        document.getElementById("add-url").value = target.url || "";
        document.getElementById("add-adminref").value = target.adminRef || "";
        document.getElementById("add-desc").value = target.summary || "";

        syncAddFormTypeFields();
        openModal("upload-modal");
      });
    };

    const promptDeleteCase = (caseId) => {
      requireAdminOrPrompt(() => {
        const target = getAllCases().find((c) => c.id === caseId);
        if (!target) return;
        state.pendingDeleteCaseId = target.id;
        document.getElementById("confirm-delete-title").textContent = `[${target.district}・${target.year}] ${target.title}`;
        openModal("confirm-delete-modal");
      });
    };

    const executeDeleteCase = (caseId) => {
      if (!caseId) return;
      const target = getAllCases().find((c) => c.id === caseId);
      const custIdx = state.customRecords.findIndex((r) => r.recordKind === "case" && r.id === caseId);
      if (custIdx !== -1) {
        state.customRecords.splice(custIdx, 1);
        saveCustomRecords();
      } else {
        if (!state.deletedCaseIds.includes(caseId)) {
          state.deletedCaseIds.push(caseId);
          saveDeletedCaseIds();
        }
      }
      state.pendingDeleteCaseId = null;
      if (state.editingCaseId === caseId) state.editingCaseId = null;
      closeModal("confirm-delete-modal");
      closeModal("upload-modal");
      map.closePopup();
      highlightGroup.clearLayers();
      refreshAll();
      showToast(`已刪除相關案件：「${target ? target.title : caseId}」`, 3600);
    };

    window.__editCase = openEditCaseModal;
    window.__deleteCase = promptDeleteCase;

    document.getElementById("btn-manage-cases").addEventListener("click", () => {
      if (!state.isAdmin) {
        requireAdminOrPrompt(() => {
          showToast("已解鎖案件編刪與新增模式：各案件卡片皆已顯示「編輯／刪除」按鈕", 4200);
        });
      } else {
        openCreateRecordModal("case");
      }
    });

    document.getElementById("btn-delete-editing-case").addEventListener("click", () => {
      if (state.editingCaseId) promptDeleteCase(state.editingCaseId);
    });

    document.getElementById("btn-confirm-delete-yes").addEventListener("click", () => {
      if (state.pendingDeleteCaseId) executeDeleteCase(state.pendingDeleteCaseId);
    });

    document.getElementById("btn-admin").addEventListener("click", () => {
      state.pendingAdminCallback = null;
      document.getElementById("admin-err-msg").textContent = "";
      document.getElementById("inp-admin-pwd").value = "";
      syncAdminUI();
      openModal("admin-modal");
    });

    document.getElementById("btn-edit-cutoff").addEventListener("click", () => {
      syncAdminUI();
      openModal("admin-modal");
    });

    document.getElementById("form-admin-login").addEventListener("submit", (e) => {
      e.preventDefault();
      const pwd = document.getElementById("inp-admin-pwd").value.trim();
      if (pwd === "0401") {
        state.isAdmin = true;
        sessionStorage.setItem(STORAGE_KEYS.ADMIN_SESSION, "1");
        syncAdminUI();
        refreshAll();
        const cb = state.pendingAdminCallback;
        state.pendingAdminCallback = null;
        if (cb) {
          closeModal("admin-modal");
          cb();
        } else {
          showToast("已解鎖管理者專區（0401）：可新增、編輯、刪除相關案件並檢視原始出處", 4000);
        }
      } else {
        document.getElementById("admin-err-msg").textContent = "密碼錯誤，請重新輸入。";
      }
    });

    document.getElementById("btn-save-cutoff").addEventListener("click", () => {
      applyCutoffText(document.getElementById("inp-cutoff-edit").value);
      showToast(`已更新圖資截止標示為「${state.cutoffText}」`, 3000);
    });

    document.getElementById("btn-admin-logout").addEventListener("click", () => {
      state.isAdmin = false;
      sessionStorage.removeItem(STORAGE_KEYS.ADMIN_SESSION);
      syncAdminUI();
      closeModal("admin-modal");
      refreshAll();
      showToast("已退出管理者模式", 2500);
    });

    document.getElementById("btn-restore-builtin-cases").addEventListener("click", () => {
      state.caseOverrides = {};
      state.deletedCaseIds = [];
      saveCaseOverrides();
      saveDeletedCaseIds();
      refreshAll();
      showToast("已還原全部 90 筆預設相關案件（恢復已編輯與已刪除項目）", 3800);
    });

    document.getElementById("btn-clear-custom-records").addEventListener("click", () => {
      state.customRecords = [];
      saveCustomRecords();
      refreshAll();
      showToast("已清除本機手動新增之點位與案件", 3000);
    });

    document.getElementById("btn-open-upload").addEventListener("click", () => {
      if (!state.isAdmin) return;
      openCreateRecordModal("case");
    });

    document.getElementById("add-type").addEventListener("change", syncAddFormTypeFields);
    document.getElementById("add-crs").addEventListener("change", syncAddCrsLabels);

    document.getElementById("btn-pick-coord").addEventListener("click", () => {
      state.pickingCoordMode = true;
      closeModal("upload-modal");
      showToast("請直接於地圖上點選欲標定之座標位置...", 5000);
    });

    document.getElementById("inp-batch-records").addEventListener("change", async (e) => {
      if (!state.isAdmin || !e.target.files || !e.target.files.length) return;
      const f = e.target.files[0];
      try {
        const txt = await f.text();
        let rows = [];
        if (f.name.toLowerCase().endsWith(".csv")) {
          const lines = txt.split(/\r?\n/).filter((l) => l.trim());
          if (lines.length >= 2) {
            const hdr = lines[0].split(",").map((h) => h.replace(/^"|"$/g, "").trim());
            rows = lines.slice(1).map((line) => {
              const vals = line.split(",").map((v) => v.replace(/^"|"$/g, "").trim());
              const obj = {};
              hdr.forEach((h, i) => {
                obj[h] = vals[i] || "";
              });
              return obj;
            });
          }
        } else {
          const parsed = JSON.parse(txt);
          if (Array.isArray(parsed)) rows = parsed;
          else if (parsed.features) {
            rows = parsed.features.map((ft) => ({
              ...(ft.properties || {}),
              lng: ft.geometry?.coordinates?.[0],
              lat: ft.geometry?.coordinates?.[1],
            }));
          }
        }

        let added = 0;
        rows.forEach((r, idx) => {
          const rawX = parseFloat(r.lng ?? r.WGS84_Lng ?? r.TWD97_E ?? r.x ?? r.X);
          const rawY = parseFloat(r.lat ?? r.WGS84_Lat ?? r.TWD97_N ?? r.y ?? r.Y);
          if (!isFinite(rawX) || !isFinite(rawY)) return;
          const epsg = Math.abs(rawX) <= 180 ? "EPSG:4326" : "EPSG:3826";
          const [lng, lat] = GIS.toWgs84(rawX, rawY, epsg);
          const [e97, n97] = GIS.fromWgs84(lng, lat, "TWD97").map(Math.round);
          const [e67, n67] = GIS.fromWgs84(lng, lat, "TWD67").map(Math.round);
          const dist = r.district || r.行政區 || detectNearestTaoyuanDistrict(lat, lng) || "龍潭區";
          const title = r.title || r.name || r.案名 || `批次匯入紀錄 #${idx + 1}`;
          state.customRecords.unshift({
            recordKind: "case",
            id: `BATCH_${Date.now().toString(36)}_${idx}`,
            title,
            district: dist,
            year: String(r.year || r.年度 || "115年"),
            lat,
            lng,
            e97,
            n97,
            e67,
            n67,
            areaM2: Number(r.area || r.面積_m2 || 0),
            code: String(r.code || "10"),
            behaviorLabel: r.behaviorLabel || r.行為或違規事由 || "疑似開挖整地",
            sourceType: "政府查詢平台/公告",
            sourceName: `批次匯入 (${f.name})`,
            section: r.section || r.地段 || "",
            lot: r.lot || r.地號 || "",
            locationLabel: `${dist} ${r.section || r.地段 || ""} ${r.lot || r.地號 || ""}`.trim(),
            summary: r.desc || r.說明 || title,
            url: r.url || r.網址 || "",
            adminRef: `批次檔案匯入：${f.name} 第 ${idx + 1} 筆`,
          });
          added += 1;
        });
        e.target.value = "";
        if (added > 0) {
          saveCustomRecords();
          closeModal("upload-modal");
          refreshAll();
          showToast(`成功批次匯入 ${added} 筆紀錄！`, 3800);
        } else {
          showToast("未偵測到有效座標欄位（需含 lng/lat 或 TWD97_E/TWD97_N）", 4200);
        }
      } catch (err) {
        showToast(`批次匯入失敗：${err.message}`, 4200);
      }
    });

    document.getElementById("form-manual-add").addEventListener("submit", (e) => {
      e.preventDefault();
      if (!state.isAdmin) return;

      const addType = document.getElementById("add-type").value;
      const district = document.getElementById("add-district").value;
      const year = document.getElementById("add-year").value;
      const kind = document.getElementById("add-kind").value;
      const title = document.getElementById("add-title").value.trim();
      const code = document.getElementById("add-code").value;
      const sourceType = document.getElementById("add-srctype").value;
      const sourceName = document.getElementById("add-srcname").value.trim() || sourceType;
      const customBehavior = document.getElementById("add-behavior-label").value.trim();
      const section = document.getElementById("add-sec").value.trim();
      const lot = document.getElementById("add-lot").value.trim();
      const area = Number(document.getElementById("add-area").value) || 0;
      const customLocLabel = document.getElementById("add-loc-label").value.trim();
      const linkedNote = document.getElementById("add-linked-note").value.trim();
      const inCrs = document.getElementById("add-crs").value;
      const inX = parseFloat(document.getElementById("add-x").value);
      const inY = parseFloat(document.getElementById("add-y").value);
      const url = document.getElementById("add-url").value.trim();
      const adminRef = document.getElementById("add-adminref").value.trim() || "管理者維護紀錄";
      const desc = document.getElementById("add-desc").value.trim();

      const [lng, lat] = GIS.toWgs84(inX, inY, GIS.crsKeyToEpsg(inCrs));
      const [e97, n97] = GIS.fromWgs84(lng, lat, "TWD97").map(Math.round);
      const [e67, n67] = GIS.fromWgs84(lng, lat, "TWD67").map(Math.round);

      if (state.editingCaseId) {
        const editId = state.editingCaseId;
        const updatedFields = {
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
          behaviorLabel: customBehavior || getSuspectCodeName(code),
          sourceType,
          sourceName,
          section,
          lot,
          locationLabel:
            customLocLabel ||
            `${district}${section ? " " + section : ""}${lot ? " " + lot + "地號" : ""}`,
          linkedViolationNote: linkedNote,
          summary: desc || title,
          url,
          adminRef,
        };

        const custIdx = state.customRecords.findIndex(
          (r) => r.recordKind === "case" && r.id === editId
        );
        if (custIdx !== -1) {
          state.customRecords[custIdx] = {
            ...state.customRecords[custIdx],
            ...updatedFields,
          };
          saveCustomRecords();
        } else {
          state.caseOverrides[editId] = updatedFields;
          saveCaseOverrides();
        }

        state.editingCaseId = null;
        closeModal("upload-modal");
        switchSidebarTab("cases");
        refreshAll();
        jumpToCase(editId);
        showToast(`已更新相關案件：「${title}」`, 3800);
        return;
      }

      if (addType === "case") {
        const newCase = {
          recordKind: "case",
          id: `CUST_C_${Date.now().toString(36)}`,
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
          behaviorLabel: customBehavior || getSuspectCodeName(code),
          sourceType,
          sourceName: sourceName || "管理者新增案件",
          section,
          lot,
          locationLabel:
            customLocLabel ||
            `${district}${section ? " " + section : ""}${lot ? " " + lot + "地號" : ""}`,
          linkedViolationNote: linkedNote,
          summary: desc || title,
          url,
          adminRef,
        };
        state.customRecords.unshift(newCase);
        saveCustomRecords();
        closeModal("upload-modal");
        switchSidebarTab("cases");
        refreshAll();
        jumpToCase(newCase.id);
      } else {
        const y113Txt = document.getElementById("add-y113").value.trim() || "無違規";
        const y114Txt = document.getElementById("add-y114").value.trim() || "無違規";
        const y115Txt = document.getElementById("add-y115").value.trim() || "無違規";
        const mkY = (txt) => {
          const isV = txt !== "無違規" && txt !== "未違規";
          return { v: isV, c: isV ? code : "none", s: txt, t: txt };
        };
        const y3 = { "113": mkY(y113Txt), "114": mkY(y114Txt), "115": mkY(y115Txt) };
        const all3Yr = y3["113"].v && y3["114"].v && y3["115"].v;
        const uid = `CUST_P_${Date.now().toString(36)}`;

        const newPt = {
          recordKind: "point",
          id: uid,
          uid,
          origId: uid,
          caseNo: title,
          tier: addType,
          district,
          village: district,
          year,
          kind,
          periodLabel: kind === "跨季" ? "新增跨季" : "新增每月",
          section,
          lot,
          area,
          code: addType === "通報變異點" ? "none" : code,
          violType: getPlainCodeName(code),
          lat,
          lng,
          e97,
          n97,
          e67,
          n67,
          y3,
          all3Yr,
          desc: desc || title,
          url,
          adminRef,
        };
        state.customRecords.unshift(newPt);
        saveCustomRecords();
        closeModal("upload-modal");
        switchSidebarTab("points");
        refreshAll();
        jumpToViolationPoint(uid);
      }
      showToast(`已儲存並定位新增紀錄：「${title}」`, 3600);
    });

    // 11. 地圖游標座標讀值、縮放重繪多邊形與地圖取點事件
    map.on("mousemove", (e) => {
      const hud = document.getElementById("hud-coords");
      if (hud) hud.textContent = formatLatLngHud(e.latlng.lat, e.latlng.lng, state.crs);
    });

    map.on("moveend zoomend", () => {
      renderChangePolygons();
      syncSidebarExternalLinks();
      if (state.activeTab === "layers" && state.layerStack.some((e) => e.minHintZoom)) {
        renderLayerStackUI();
      }
    });

    map.on("click", (e) => {
      if (!state.pickingCoordMode) return;
      state.pickingCoordMode = false;
      const targetCrs = document.getElementById("add-crs").value;
      if (targetCrs === "WGS84") {
        document.getElementById("add-x").value = e.latlng.lng.toFixed(6);
        document.getElementById("add-y").value = e.latlng.lat.toFixed(6);
      } else {
        const [x, y] = GIS.fromWgs84(e.latlng.lng, e.latlng.lat, targetCrs);
        document.getElementById("add-x").value = Math.round(x);
        document.getElementById("add-y").value = Math.round(y);
      }
      openModal("upload-modal");
    });

    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        [
          "style-modal",
          "gis-import-modal",
          "export-modal",
          "admin-modal",
          "upload-modal",
          "confirm-delete-modal",
        ].forEach(closeModal);
        if (state.hasEnteredCrs) closeModal("crs-entry-modal");
      }
    });
  }

  // ==================== BOOTSTRAP ====================
  applyCutoffText(state.cutoffText);
  syncAdminUI();
  applyBasemap(state.basemapId);
  renderOverlayCatalogUI();
  renderLayerStackUI();
  renderImportedLayersUI();
  renderGlossaryTab();
  bindEvents();
  refreshAll();
})();
