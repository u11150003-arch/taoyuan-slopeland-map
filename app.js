(function () {
  "use strict";

  const DATA = window.SLOPELAND_DATA;
  if (!DATA) {
    console.error("SLOPELAND_DATA failed to load.");
    return;
  }

  const STORAGE_KEY = "taoyuan_slopeland_custom_cases_v1";

  // Bidirectional Coordinate Conversion: TWD97 TM2 (EPSG:3826) <-> WGS84
  function twd97ToWgs84(x, y) {
    const a = 6378137.0;
    const f = 1 / 298.257222101;
    const b = a * (1 - f);
    const e2 = (a * a - b * b) / (a * a);
    const ep2 = (a * a - b * b) / (b * b);
    const k0 = 0.9999;
    const lon0 = (121.0 * Math.PI) / 180.0;
    const dx = x - 250000.0;
    const M = y / k0;
    const mu = M / (a * (1 - e2 / 4 - (3 * e2 * e2) / 64 - (5 * e2 * e2 * e2) / 256));
    const e1 = (1 - Math.sqrt(1 - e2)) / (1 + Math.sqrt(1 - e2));
    const J1 = (3 * e1) / 2 - (27 * Math.pow(e1, 3)) / 32;
    const J2 = (21 * e1 * e1) / 16 - (55 * Math.pow(e1, 4)) / 32;
    const J3 = (151 * Math.pow(e1, 3)) / 96;
    const J4 = (1097 * Math.pow(e1, 4)) / 512;
    const fp =
      mu +
      J1 * Math.sin(2 * mu) +
      J2 * Math.sin(4 * mu) +
      J3 * Math.sin(6 * mu) +
      J4 * Math.sin(8 * mu);
    const C1 = ep2 * Math.pow(Math.cos(fp), 2);
    const T1 = Math.pow(Math.tan(fp), 2);
    const R1 = (a * (1 - e2)) / Math.pow(1 - e2 * Math.pow(Math.sin(fp), 2), 1.5);
    const N1 = a / Math.sqrt(1 - e2 * Math.pow(Math.sin(fp), 2));
    const D = dx / (N1 * k0);
    const Q1 = (N1 * Math.tan(fp)) / R1;
    const Q2 = (D * D) / 2;
    const Q3 =
      ((5 + 3 * T1 + 10 * C1 - 4 * C1 * C1 - 9 * ep2) * Math.pow(D, 4)) / 24;
    const Q4 =
      ((61 + 90 * T1 + 298 * C1 + 45 * T1 * T1 - 3 * C1 * C1 - 252 * ep2) *
        Math.pow(D, 6)) /
      720;
    const lat = fp - Q1 * (Q2 - Q3 + Q4);
    const Q5 = D;
    const Q6 = ((1 + 2 * T1 + C1) * Math.pow(D, 3)) / 6;
    const Q7 =
      ((5 - 2 * C1 + 28 * T1 - 3 * C1 * C1 + 8 * ep2 + 24 * T1 * T1) *
        Math.pow(D, 5)) /
      120;
    const lon = lon0 + (Q5 - Q6 + Q7) / Math.cos(fp);
    return {
      lat: Number(((lat * 180.0) / Math.PI).toFixed(6)),
      lng: Number(((lon * 180.0) / Math.PI).toFixed(6)),
    };
  }

  function wgs84ToTwd97(latDeg, lonDeg) {
    const a = 6378137.0;
    const f = 1 / 298.257222101;
    const b = a * (1 - f);
    const e2 = (a * a - b * b) / (a * a);
    const ep2 = (a * a - b * b) / (b * b);
    const k0 = 0.9999;
    const lon0 = (121.0 * Math.PI) / 180.0;
    const lat = (latDeg * Math.PI) / 180.0;
    const lon = (lonDeg * Math.PI) / 180.0;
    const N = a / Math.sqrt(1 - e2 * Math.pow(Math.sin(lat), 2));
    const T = Math.pow(Math.tan(lat), 2);
    const C = ep2 * Math.pow(Math.cos(lat), 2);
    const A = (lon - lon0) * Math.cos(lat);
    const M =
      a *
      ((1 - e2 / 4 - (3 * e2 * e2) / 64 - (5 * Math.pow(e2, 3)) / 256) * lat -
        ((3 * e2) / 8 + (3 * e2 * e2) / 32 + (45 * Math.pow(e2, 3)) / 1024) *
          Math.sin(2 * lat) +
        ((15 * e2 * e2) / 256 + (45 * Math.pow(e2, 3)) / 1024) *
          Math.sin(4 * lat) -
        ((35 * Math.pow(e2, 3)) / 3072) * Math.sin(6 * lat));
    const x =
      250000.0 +
      k0 *
        N *
        (A +
          ((1 - T + C) * Math.pow(A, 3)) / 6 +
          ((5 - 18 * T + T * T + 72 * C - 58 * ep2) * Math.pow(A, 5)) / 120);
    const y =
      k0 *
      (M +
        N *
          Math.tan(lat) *
          ((A * A) / 2 +
            ((5 - T + 9 * C + 4 * C * C) * Math.pow(A, 4)) / 24 +
            ((61 - 58 * T + T * T + 600 * C - 330 * ep2) * Math.pow(A, 6)) /
              720));
    return { e97: Math.round(x), n97: Math.round(y) };
  }

  function guessNearestDistrict(lat, lng) {
    let bestDist = "龍潭區";
    let bestD2 = Infinity;
    for (let i = 0; i < DATA.changePoints.length; i += 4) {
      const cp = DATA.changePoints[i];
      const d2 = (cp.lat - lat) * (cp.lat - lat) + (cp.lng - lng) * (cp.lng - lng);
      if (d2 < bestD2) {
        bestD2 = d2;
        bestDist = cp.district;
      }
    }
    return bestDist;
  }

  const CODE_META = {};
  DATA.violationCodes.forEach((vc) => {
    CODE_META[vc.code] = vc;
  });
  CODE_META["01a"] = {
    code: "01a",
    name: "違規農業使用（114–115年細分項）",
    shortName: "代號01a 違規農業",
    law: "水土保持法第12條、第22條",
    color: "#16A34A",
  };
  CODE_META["12"] = {
    code: "12",
    name: "未依規定期限改正",
    shortName: "代號12 逾期未改",
    law: "水土保持法第23條、第33條",
    color: "#475569",
  };
  CODE_META["policy"] = {
    code: "policy",
    name: "土地編定變更與國土計畫／重大開發",
    shortName: "土地編定／重大開發",
    color: "#0D5C4D",
  };
  CODE_META["tender"] = {
    code: "tender",
    name: "EZBid 政府採購與坡地治理標案",
    shortName: "EZBid 政府標案",
    color: "#6D28D9",
  };

  // District camera presets
  const VIEWS = {
    target3: { center: [24.855, 121.295], zoom: 11 },
    "龍潭區": { center: [24.852, 121.212], zoom: 13 },
    "復興區": { center: [24.765, 121.355], zoom: 11 },
    "龜山區": { center: [25.008, 121.348], zoom: 13 },
    all: { center: [24.89, 121.27], zoom: 11 },
  };

  function loadCustomCases() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    } catch (err) {
      console.warn("Failed to read custom cases from localStorage:", err);
      return [];
    }
  }

  function saveCustomCases(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch (err) {
      console.warn("Failed to save custom cases:", err);
    }
  }

  // State
  const state = {
    district: "target3", // target3 | 龍潭區 | 復興區 | 龜山區 | all
    year: "all",         // all | 113 | 114 | 115
    code: "all",         // all | 10 | 2 | 11 | 01b | 9 | 4 | 6 | 8 | 01a | policy_tender
    search: "",
    sourceFilter: "all",
    showCases: true,
    showT1: true,        // 1. 違規點
    showT2: true,        // 2. 違規變異點
    showT3: true,        // 3. 疑似違規變異點
    showT4: true,        // 4. 通報變異點
    t4ShowAllMother: false, // false = 僅非違規通報點 (1407), true = 全部通報母體 (2141)
    pickingMapCoord: false,
    customCases: loadCustomCases(),
    selectedCaseId: null,
    ledgerPage: 1,
    pageSize: 25,
    filteredLedger: [],
  };

  function getAllCases() {
    return [...state.customCases, ...DATA.curatedCases];
  }

  // Initialize Leaflet Map with Canvas renderer
  const canvasRenderer = L.canvas({ padding: 0.5 });
  const map = L.map("map", {
    center: VIEWS.target3.center,
    zoom: VIEWS.target3.zoom,
    preferCanvas: true,
    zoomControl: true,
  });

  // Official Taiwan NLSC WMTS & Satellite Base Layers
  const nlscEmap = L.tileLayer(
    "https://wmts.nlsc.gov.tw/wmts/EMAP/default/GoogleMapsCompatible/{z}/{y}/{x}",
    {
      maxZoom: 19,
      attribution: '&copy; <a href="https://maps.nlsc.gov.tw/" target="_blank" rel="noopener">內政部國土測繪中心</a> 臺灣通用電子地圖',
    }
  );

  const nlscPhoto = L.layerGroup([
    L.tileLayer(
      "https://wmts.nlsc.gov.tw/wmts/PHOTO2/default/GoogleMapsCompatible/{z}/{y}/{x}",
      {
        maxZoom: 19,
        attribution: '&copy; <a href="https://maps.nlsc.gov.tw/" target="_blank" rel="noopener">內政部國土測繪中心</a> 正射影像圖',
      }
    ),
    L.tileLayer(
      "https://wmts.nlsc.gov.tw/wmts/EMAP2/default/GoogleMapsCompatible/{z}/{y}/{x}",
      { maxZoom: 19, opacity: 0.85 }
    ),
  ]);

  const esriSat = L.layerGroup([
    L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      {
        maxZoom: 19,
        attribution: "Tiles &copy; Esri World Imagery",
      }
    ),
    L.tileLayer(
      "https://wmts.nlsc.gov.tw/wmts/EMAP2/default/GoogleMapsCompatible/{z}/{y}/{x}",
      { maxZoom: 19, opacity: 0.8 }
    ),
  ]);

  const openTopo = L.tileLayer("https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png", {
    maxZoom: 17,
    attribution: "&copy; OpenStreetMap, SRTM | &copy; OpenTopoMap",
  });

  const osmStd = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "&copy; OpenStreetMap contributors",
  });

  nlscEmap.addTo(map);

  L.control
    .layers(
      {
        "國土測繪中心 臺灣通用電子地圖": nlscEmap,
        "國土測繪中心 航照正射影像＋路網": nlscPhoto,
        "Esri 全球衛星影像＋路網": esriSat,
        "等高線地形圖 (OpenTopoMap)": openTopo,
        "OpenStreetMap 街道底圖": osmStd,
      },
      {},
      { position: "topright" }
    )
    .addTo(map);

  // Layer Groups in strict z-order (bottom to top)
  const polyLayerGroup = L.layerGroup().addTo(map);
  const highlightPolyLayer = L.layerGroup().addTo(map);
  const t4LayerGroup = L.layerGroup().addTo(map);
  const t3LayerGroup = L.layerGroup().addTo(map);
  const t2LayerGroup = L.layerGroup().addTo(map);
  const t1LayerGroup = L.layerGroup().addTo(map);
  const caseLayerGroup = L.layerGroup().addTo(map);

  const caseMarkersById = {};

  function esc(str) {
    if (str === null || str === undefined) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatRocDate(raw) {
    if (!raw || raw.length < 6) return raw || "—";
    if (raw.length === 7) {
      return `${raw.slice(0, 3)}/${raw.slice(3, 5)}/${raw.slice(5, 7)}`;
    }
    return raw;
  }

  function formatAreaText(areaM2) {
    const n = Number(areaM2 || 0);
    if (!n || n <= 0) return "未標註單筆面積（政策／標案或跨區計畫）";
    const ha = (n / 10000).toFixed(4);
    return `${n.toLocaleString()} ㎡（${ha} 公頃）`;
  }

  function formatCodeLabel(code, fallbackText) {
    if (!code || code === "none") {
      return "無違規代號（現地查證非違規／一般農業或合法水保變異）";
    }
    const cm = CODE_META[code];
    if (cm) {
      return `${cm.shortName}${cm.law ? "｜" + cm.law : ""}`;
    }
    return fallbackText || `代號 ${code}`;
  }

  // Filter predicates
  function matchDistrict(dist, isTarget3) {
    if (state.district === "target3") return Boolean(isTarget3);
    if (state.district === "all") return true;
    return dist === state.district;
  }

  function matchYearForPoint(yr) {
    if (state.year === "all") return true;
    return String(yr) === state.year;
  }

  function matchYearForCase(yrText) {
    if (state.year === "all") return true;
    if (!yrText) return true;
    if (yrText.includes("–") || yrText.includes("-")) {
      const nums = yrText.match(/\d{3}/g);
      if (nums && nums.length >= 2) {
        const y = parseInt(state.year, 10);
        return y >= parseInt(nums[0], 10) && y <= parseInt(nums[1], 10);
      }
    }
    return yrText.includes(state.year);
  }

  function matchCodeForPoint(code) {
    if (state.code === "all") return true;
    if (state.code === "policy_tender") return false;
    return code === state.code;
  }

  function matchCodeForCase(c) {
    if (state.code === "all") return true;
    if (state.code === "policy_tender") {
      return c.code === "policy" || c.code === "tender" || c.category !== "8大違規執法與監測";
    }
    return c.code === state.code;
  }

  function matchSearchText(haystack) {
    if (!state.search) return true;
    return haystack.toLowerCase().includes(state.search.toLowerCase());
  }

  // Build Popup HTML for Related / Custom Case
  function buildCasePopup(c) {
    const cm = CODE_META[c.code] || { shortName: c.category || "相關案件" };
    const targetUrl = c.url || `https://www.google.com/maps?q=${c.lat},${c.lng}`;
    const customBadge = c.isCustom ? `<span class="badge badge-custom" style="margin-left:4px">使用者手動新增</span>` : "";
    const customActions = c.isCustom
      ? `<div style="margin-top:6px;display:flex;gap:6px">
           <button type="button" class="sm-btn" onclick="window.__editCustomCase('${esc(c.id)}')">✎ 編輯此案</button>
           <button type="button" class="sm-btn danger-btn" onclick="window.__deleteCustomCase('${esc(c.id)}')">🗑 刪除</button>
         </div>`
      : "";

    return `
      <div>
        <span class="pop-tier-tag pop-case">${esc(c.sourceType)}｜${esc(cm.shortName)}</span>${customBadge}
        <h3 class="pop-title">${esc(c.title)}</h3>
        <div class="pop-kv">
          <div><strong>行政區／年度：</strong>${esc(c.district)}（${esc(c.year)}）</div>
          <div><strong>違規代號／類別：</strong>${esc(cm.shortName)}</div>
          <div><strong>案件位置：</strong>${esc(c.locationLabel)}</div>
          <div><strong>案件面積：</strong><span class="tabular-nums">${esc(formatAreaText(c.areaM2))}</span></div>
          <div><strong>資料出處：</strong>${esc(c.sourceName || c.sourceType)}</div>
          <div><strong>座標 (TWD97 / WGS84)：</strong><span class="tabular-nums">${c.e97}, ${c.n97} (${c.lat.toFixed(5)}, ${c.lng.toFixed(5)})</span></div>
        </div>
        <div class="pop-desc">${esc(c.summary)}</div>
        <div class="pop-btn-row">
          <a class="pop-link-btn" href="${esc(targetUrl)}" target="_blank" rel="noopener noreferrer">
            前往該案件網址 ↗
          </a>
          <a class="pop-link-btn pop-link-sec" href="https://winfo.tycg.gov.tw/SLOPE/" target="_blank" rel="noopener noreferrer">
            坡地查詢平台
          </a>
        </div>
        ${customActions}
      </div>
    `;
  }

  // Build Popup HTML for Tier 1 Official ARDSWC Violation Point (1. 違規點)
  function buildT1Popup(p) {
    return `
      <div>
        <span class="pop-tier-tag pop-t1">1. 違規點（農村水保署山坡地管理系統登載）</span>
        <h3 class="pop-title">${esc(p.location)}</h3>
        <div class="pop-kv">
          <div><strong>行政區／村里：</strong>${esc(p.district)}｜${esc(p.village || p.district)}</div>
          <div><strong>列管年度／編號：</strong>${esc(p.year)}年（${parseInt(p.year, 10) + 1911}）｜<span class="tabular-nums">${esc(p.caseNo)}</span></div>
          <div><strong>違規代號與樣態：</strong>${esc(formatCodeLabel(p.code, p.violType))}（${esc(p.violType)}）</div>
          <div><strong>違規面積：</strong><span class="tabular-nums">${esc(formatAreaText(p.area))}</span></div>
          <div><strong>通報來源：</strong>${esc(p.reportSource)}</div>
          <div><strong>查處／追蹤狀態：</strong>${esc(p.status)}</div>
          <div><strong>座標定位說明：</strong>${esc(p.coordPrecision)}</div>
          <div><strong>TWD97 / WGS84：</strong><span class="tabular-nums">E ${p.e97}, N ${p.n97} (${p.lat.toFixed(5)}, ${p.lng.toFixed(5)})</span></div>
        </div>
        <div class="pop-desc">
          <strong>嚴謹名詞定義：</strong>農業部農村發展及水土保持署山坡地管理系統登載之違規點。
        </div>
        <div class="pop-btn-row">
          <a class="pop-link-btn" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">
            農村水保署／開放資料清冊 ↗
          </a>
          <a class="pop-link-btn pop-link-sec" href="https://www.google.com/maps?q=${p.lat},${p.lng}" target="_blank" rel="noopener noreferrer">
            Google 衛星檢視
          </a>
        </div>
      </div>
    `;
  }

  // Build Popup HTML for Tiers 2, 3, 4 Satellite Change Points
  function buildChangePointPopup(cp, forceAsT4Mother) {
    let tagClass = "pop-t4";
    let displayTier = cp.tier;
    let defLine = "指透過衛星影像變遷分析所偵測出之變異位置。";

    if (!forceAsT4Mother && cp.tier === "違規變異點") {
      tagClass = "pop-t2";
      displayTier = "2. 違規變異點";
      defLine = "指本案疑似違規變異點，經與農業部農村發展及水土保持署山坡地管理系統登載之違規點比對，確認有違規使用情形者。";
    } else if (!forceAsT4Mother && cp.tier === "疑似違規變異點") {
      tagClass = "pop-t3";
      displayTier = "3. 疑似違規變異點";
      defLine = "指通報變異點經本案現地查證人員實地勘查後，發現有疑似違規使用情形者。";
    } else {
      displayTier = cp.tier === "通報變異點"
        ? "4. 通報變異點（現地查證非違規）"
        : `4. 通報變異點母體（後續轉列：${cp.tier}）`;
    }

    const zoningStr =
      cp.zoning || cp.landType
        ? `${cp.zoning || "未標註分區"}／${cp.landType || "未標註使用地"}`
        : "都市計畫區或未標註非都編定";

    return `
      <div>
        <span class="pop-tier-tag ${tagClass}">${esc(displayTier)}</span>
        <h3 class="pop-title">${esc(cp.district)} ${esc(cp.section)} ${esc(cp.lot ? cp.lot + "地號" : "")}</h3>
        <div class="pop-kv">
          <div><strong>行政區／村里：</strong>${esc(cp.district)}｜${esc(cp.village || cp.district)}</div>
          <div><strong>監測年度與期別：</strong>${esc(cp.year)}年（${cp.yearAd}）${esc(cp.kind)} ${esc(cp.periodLabel)}</div>
          <div><strong>變異點編號：</strong><span class="tabular-nums">${esc(cp.origId)}${cp.reportNo ? "（" + esc(cp.reportNo) + "）" : ""}</span></div>
          <div><strong>違規代號與樣態：</strong>${esc(formatCodeLabel(cp.code))}</div>
          <div><strong>變異面積：</strong><span class="tabular-nums">${esc(formatAreaText(cp.area))}</span></div>
          ${cp.landInfo ? `<div><strong>涉及地號占比：</strong>${esc(cp.landInfo)}</div>` : ""}
          <div><strong>土地使用編定：</strong>${esc(zoningStr)}${cp.legalFlag === "Y" ? "（曾有合法水保申請紀錄）" : ""}</div>
          <div><strong>前後期衛星影像日：</strong><span class="tabular-nums">${esc(formatRocDate(cp.preDate))} → ${esc(formatRocDate(cp.postDate))}</span></div>
          <div><strong>TWD97 座標：</strong><span class="tabular-nums">E ${cp.e97}, N ${cp.n97}</span></div>
          <div><strong>WGS84 經緯度：</strong><span class="tabular-nums">${cp.lat.toFixed(6)}, ${cp.lng.toFixed(6)}</span></div>
        </div>
        <div class="pop-desc">
          <strong>現地查證說明：</strong>${esc(cp.desc || "無補充說明")}<br/>
          ${cp.confirmNote ? `<span style="color:#9A3412;font-weight:600">系統比對確認依據：${esc(cp.confirmNote)}</span><br/>` : ""}
          <span style="color:#526770;font-size:0.75rem">嚴謹名詞定義：${esc(defLine)}</span>
        </div>
        <div class="pop-btn-row">
          <a class="pop-link-btn" href="https://winfo.tycg.gov.tw/SLOPE/" target="_blank" rel="noopener noreferrer">
            桃園坡地範圍查詢 ↗
          </a>
          <a class="pop-link-btn pop-link-sec" href="https://www.google.com/maps?q=${cp.lat},${cp.lng}" target="_blank" rel="noopener noreferrer">
            Google 衛星對照
          </a>
        </div>
      </div>
    `;
  }

  function highlightPolygon(cp) {
    highlightPolyLayer.clearLayers();
    if (cp.poly && cp.poly.length >= 3) {
      const col =
        cp.tier === "違規變異點"
          ? "#EA580C"
          : cp.tier === "疑似違規變異點"
          ? "#D97706"
          : "#0284C7";
      L.polygon(cp.poly, {
        color: col,
        weight: 3,
        fillColor: col,
        fillOpacity: 0.26,
        renderer: canvasRenderer,
      }).addTo(highlightPolyLayer);
    }
  }

  let activeChangePoints = [];
  let activeOfficialViolPoints = [];
  let activeCuratedCases = [];

  function isChangePointVisibleOnMap(cp) {
    if (cp.tier === "違規變異點" && state.showT2) return true;
    if (cp.tier === "疑似違規變異點" && state.showT3) return true;
    if (state.showT4 && (cp.tier === "通報變異點" || state.t4ShowAllMother)) return true;
    return false;
  }

  function renderPolygonsForCurrentZoom() {
    polyLayerGroup.clearLayers();
    if (map.getZoom() < 14) return;
    const bounds = map.getBounds();
    activeChangePoints.forEach((cp) => {
      if (!cp.poly || cp.poly.length < 3) return;
      if (!isChangePointVisibleOnMap(cp)) return;
      if (!bounds.contains([cp.lat, cp.lng])) return;

      const stroke =
        cp.tier === "違規變異點" && state.showT2
          ? "#C2410C"
          : cp.tier === "疑似違規變異點" && state.showT3
          ? "#B45309"
          : "#0284C7";
      L.polygon(cp.poly, {
        color: stroke,
        weight: 1.8,
        dashArray: stroke === "#0284C7" ? "4,3" : null,
        fillColor: stroke,
        fillOpacity: stroke === "#0284C7" ? 0.09 : 0.2,
        interactive: false,
        renderer: canvasRenderer,
      }).addTo(polyLayerGroup);
    });
  }

  function updateCustomCountBadges() {
    const cnt = state.customCases.length;
    const hdrBadge = document.getElementById("hdr-custom-cnt");
    if (hdrBadge) {
      hdrBadge.style.display = cnt > 0 ? "inline-block" : "none";
      hdrBadge.textContent = String(cnt);
    }
    const chipBtn = document.getElementById("chip-custom-src");
    if (chipBtn) {
      chipBtn.textContent = cnt > 0 ? `手動新增 (${cnt})` : "手動新增";
    }
  }

  // Main Refresh Pipeline
  function refreshAll() {
    updateCustomCountBadges();

    // 1. Filter All Cases (Custom + Curated 48)
    const allCases = getAllCases();
    activeCuratedCases = allCases.filter((c) => {
      const isT3 = ["龍潭區", "復興區", "龜山區"].includes(c.district);
      if (!matchDistrict(c.district, isT3)) return false;
      if (!matchYearForCase(c.year)) return false;
      if (!matchCodeForCase(c)) return false;
      if (state.sourceFilter !== "all") {
        if (state.sourceFilter === "使用者手動新增") {
          if (!c.isCustom && c.sourceType !== "使用者手動新增") return false;
        } else if (c.sourceType !== state.sourceFilter) {
          return false;
        }
      }
      const hay = `${c.title} ${c.district} ${c.locationLabel} ${c.summary} ${c.sourceName} ${c.code}`;
      return matchSearchText(hay);
    });

    // 2. Filter Official ARDSWC Violation Points (1. 違規點 - strictly 113-115)
    activeOfficialViolPoints = DATA.officialViolationPoints.filter((p) => {
      if (!matchDistrict(p.district, p.isTarget3)) return false;
      if (!matchYearForPoint(p.year)) return false;
      if (!matchCodeForPoint(p.code)) return false;
      const hay = `${p.caseNo} ${p.district} ${p.village} ${p.location} ${p.violType} ${p.reportSource} ${p.status} ${p.code}`;
      return matchSearchText(hay);
    });

    // 3. Filter Satellite Change Points (Tiers 2, 3, 4 - strictly 113-115)
    activeChangePoints = DATA.changePoints.filter((cp) => {
      if (!matchDistrict(cp.district, cp.isTarget3)) return false;
      if (!matchYearForPoint(cp.year)) return false;
      if (state.code !== "all") {
        if (state.code === "policy_tender") return false;
        if (cp.code !== state.code) return false;
      }
      const hay = `${cp.origId} ${cp.reportNo || ""} ${cp.district} ${cp.village} ${cp.section} ${cp.lot} ${cp.desc} ${cp.zoning} ${cp.landType} ${cp.code}`;
      return matchSearchText(hay);
    });

    const t2Points = activeChangePoints.filter((cp) => cp.tier === "違規變異點");
    const t3Points = activeChangePoints.filter((cp) => cp.tier === "疑似違規變異點");
    const t4NonViolPoints = activeChangePoints.filter((cp) => cp.tier === "通報變異點");
    const totalMotherReported = activeChangePoints.length;

    // Update Top Pill Counts
    document.getElementById("cnt-cases").textContent = activeCuratedCases.length;
    document.getElementById("cnt-t1").textContent = activeOfficialViolPoints.length;
    document.getElementById("cnt-t2").textContent = t2Points.length;
    document.getElementById("cnt-t3").textContent = t3Points.length;
    document.getElementById("cnt-t4").textContent = state.t4ShowAllMother
      ? `${totalMotherReported} (母體)`
      : `${t4NonViolPoints.length} / ${totalMotherReported}`;

    // Render Map Layers
    t4LayerGroup.clearLayers();
    t3LayerGroup.clearLayers();
    t2LayerGroup.clearLayers();
    t1LayerGroup.clearLayers();
    caseLayerGroup.clearLayers();
    highlightPolyLayer.clearLayers();
    Object.keys(caseMarkersById).forEach((k) => delete caseMarkersById[k]);

    // Tier 4: 通報變異點 (Either non-violation 1,407 OR full satellite-detected mother 2,141)
    if (state.showT4) {
      const t4Pool = state.t4ShowAllMother ? activeChangePoints : t4NonViolPoints;
      t4Pool.forEach((cp) => {
        // When T2 or T3 is active on top of this point, still draw the subtle mother ring if t4ShowAllMother is true
        const isOnlyT4 =
          cp.tier === "通報變異點" ||
          (cp.tier === "違規變異點" && !state.showT2) ||
          (cp.tier === "疑似違規變異點" && !state.showT3);
        const m = L.circleMarker([cp.lat, cp.lng], {
          renderer: canvasRenderer,
          radius: isOnlyT4 ? 4.4 : 8.8,
          color: "#0284C7",
          weight: isOnlyT4 ? 1.7 : 1.2,
          fillColor: "#38BDF8",
          fillOpacity: isOnlyT4 ? 0.18 : 0.05,
          interactive: isOnlyT4,
        });
        if (isOnlyT4) {
          m.on("click", () => {
            if (state.pickingMapCoord) return;
            highlightPolygon(cp);
            L.popup()
              .setLatLng([cp.lat, cp.lng])
              .setContent(buildChangePointPopup(cp, cp.tier !== "通報變異點"))
              .openOn(map);
          });
        }
        m.addTo(t4LayerGroup);
      });
    }

    // Tier 3: 疑似違規變異點 - Amber Solid Circle
    if (state.showT3) {
      t3Points.forEach((cp) => {
        const m = L.circleMarker([cp.lat, cp.lng], {
          renderer: canvasRenderer,
          radius: 5.3,
          color: "#92400E",
          weight: 1.5,
          fillColor: "#F59E0B",
          fillOpacity: 0.88,
        });
        m.on("click", () => {
          if (state.pickingMapCoord) return;
          highlightPolygon(cp);
          L.popup()
            .setLatLng([cp.lat, cp.lng])
            .setContent(buildChangePointPopup(cp, false))
            .openOn(map);
        });
        m.addTo(t3LayerGroup);
      });
    }

    // Tier 2: 違規變異點 - Orange-Red Double-Ring Bullseye Target
    if (state.showT2) {
      t2Points.forEach((cp) => {
        const outer = L.circleMarker([cp.lat, cp.lng], {
          renderer: canvasRenderer,
          radius: 7.4,
          color: "#EA580C",
          weight: 2.2,
          fillColor: "#FFF7ED",
          fillOpacity: 0.94,
        });
        const inner = L.circleMarker([cp.lat, cp.lng], {
          renderer: canvasRenderer,
          radius: 3.1,
          color: "#C2410C",
          weight: 1,
          fillColor: "#C2410C",
          fillOpacity: 1,
          interactive: false,
        });
        outer.on("click", () => {
          if (state.pickingMapCoord) return;
          highlightPolygon(cp);
          L.popup()
            .setLatLng([cp.lat, cp.lng])
            .setContent(buildChangePointPopup(cp, false))
            .openOn(map);
        });
        outer.addTo(t2LayerGroup);
        inner.addTo(t2LayerGroup);
      });
    }

    // Tier 1: 違規點（農村水保署山坡地管理系統登載）- Deep Crimson Diamond
    if (state.showT1) {
      activeOfficialViolPoints.forEach((p) => {
        const icon = L.divIcon({
          className: "viol-diamond-icon",
          iconSize: [17, 17],
          iconAnchor: [8, 8],
          html: `<svg width="17" height="17" viewBox="0 0 18 18"><polygon points="9,1 17,9 9,17 1,9" fill="#B91C1C" stroke="#FFFFFF" stroke-width="1.5"/><circle cx="9" cy="9" r="2.1" fill="#FFFFFF"/></svg>`,
        });
        const marker = L.marker([p.lat, p.lng], { icon, zIndexOffset: 650 });
        marker.on("click", () => {
          if (state.pickingMapCoord) return;
          L.popup().setLatLng([p.lat, p.lng]).setContent(buildT1Popup(p)).openOn(map);
        });
        marker.addTo(t1LayerGroup);
      });
    }

    // Related 3-Year Cases + Custom User Cases
    if (state.showCases) {
      activeCuratedCases.forEach((c) => {
        const shortTag =
          c.code === "policy"
            ? "編定"
            : c.code === "tender"
            ? "標案"
            : c.code === "01b"
            ? "1b"
            : c.code === "01a"
            ? "1a"
            : String(c.code).padStart(2, "0");
        const catCls = c.isCustom
          ? "cat-custom"
          : c.code === "policy"
          ? "cat-policy"
          : c.code === "tender"
          ? "cat-tender"
          : "cat-viol";
        const icon = L.divIcon({
          className: "case-pin-marker",
          iconSize: [28, 28],
          iconAnchor: [14, 14],
          html: `<div class="case-pin-bubble ${catCls}" title="${esc(c.title)}">${esc(shortTag)}</div>`,
        });
        const marker = L.marker([c.lat, c.lng], { icon, zIndexOffset: c.isCustom ? 980 : 920 });
        marker.bindPopup(buildCasePopup(c));
        marker.on("click", () => {
          if (state.pickingMapCoord) return;
          state.selectedCaseId = c.id;
          highlightSelectedCaseCard();
        });
        marker.addTo(caseLayerGroup);
        caseMarkersById[c.id] = marker;
      });
    }

    renderPolygonsForCurrentZoom();
    renderCaseTab();
    renderStatsTab();
    rebuildLedger();
    renderCustomManageList();
  }

  // Strictly 113-115 Three-Year Regional Trend Summary Cards
  function renderTrendSummaryCards() {
    const container = document.getElementById("trend-summary-cards");
    const cards = [
      {
        dist: "復興區",
        cls: "dist-fx",
        metrics: "113–115年：通報 1,039｜疑似 276｜違規點 158（3→102→53）",
        desc: "全市唯一全境山坡地行政區。近三年間（113–115年）水保署違規點達158點居全市第1（總面積26.86公頃），樣態高度集中於「原保地／集水區宜林地超限利用（代號01b，29點占三區94%）」及「山坡地露營場開挖整地（代號10，150點）、部落陡坡私闢水泥農路（代號4，14點）與新建鋼棚（代號2，63點）」；114年新光段13.61公頃公告特定水保區禁建，115年則推行偏遠露營場簡化建管與水保輔導轉型。",
      },
      {
        dist: "龍潭區",
        cls: "dist-lt",
        metrics: "113–115年：通報 678｜疑似 265｜違規點 73（3→43→27）",
        desc: "近三年間受「山坡地劃出後分區檢討變更（金龍段、中原段）」與「115年國發會通過龍科三期104公頃擴建案」帶動，毗鄰未劃出坡地開發劇增；113–115年「未依核定水保計畫施工（代號11，58點）」與「115每月確認違規變異面積（6.22公頃，大平里占3.05公頃）」均居三區之首，並爆發假免費水保真傾倒營建廢土集團案（代號9）與高平里龍源段大規模堆土案（代號6）。",
      },
      {
        dist: "龜山區",
        cls: "dist-gs",
        metrics: "113–115年：通報 424｜疑似 193（疑似率45.5%最高）｜違規點 66（23→31→12）",
        desc: "緊鄰林口／華亞科技園區與雙北都會圈，113–115年衛星通報點雖較少但疑似違規率高達45.5%居全市最高（113年違規點23點亦居全市第1）。近三年主要為保護區與台地邊坡「大型鐵皮倉儲搶建（代號2，如陳厝段強拆案、大坑段7,052㎡連續搶建）」及「雙北外溢營建土石方堆積／廢棄物棄置（代號6、9）」；水務局常態導入5cm UAV無人機3D航攝科技執法。",
      },
    ];

    const visible = cards.filter(
      (c) => state.district === "target3" || state.district === "all" || state.district === c.dist
    );

    container.innerHTML = visible
      .map(
        (c) => `
      <div class="district-trend-card ${c.cls}">
        <div class="dtc-head">
          <span class="dtc-title">${esc(c.dist)}近三年（113–115）變化趨勢</span>
          <span class="dtc-metrics">${esc(c.metrics)}</span>
        </div>
        <p class="dtc-desc">${esc(c.desc)}</p>
      </div>
    `
      )
      .join("");
  }

  function renderCaseTab() {
    renderTrendSummaryCards();
    document.getElementById("case-count-label").textContent =
      `符合條件共 ${activeCuratedCases.length} 案（內建 48 案＋手動新增 ${state.customCases.length} 案）`;
    const listEl = document.getElementById("case-list");

    if (activeCuratedCases.length === 0) {
      listEl.innerHTML = `<div class="stat-card" style="text-align:center;color:#526770">目前篩選條件下無符合案件，可點擊「重設篩選」檢視全部案件，或點擊「+ 手動新增／匯入」新增點位。</div>`;
      return;
    }

    listEl.innerHTML = activeCuratedCases
      .map((c) => {
        const cm = CODE_META[c.code] || { shortName: c.category || "相關案件" };
        const selCls = state.selectedCaseId === c.id ? "selected" : "";
        const targetUrl = c.url || `https://www.google.com/maps?q=${c.lat},${c.lng}`;
        return `
        <article class="case-card ${selCls}" data-case-id="${esc(c.id)}">
          <div class="case-tags">
            <span class="badge badge-dist">${esc(c.district)}</span>
            <span class="badge badge-year">${esc(c.year)}</span>
            <span class="badge badge-code">${esc(cm.shortName)}</span>
            <span class="badge ${c.isCustom ? "badge-custom" : "badge-src"}">${esc(c.isCustom ? "手動新增" : c.sourceType)}</span>
            ${c.areaM2 ? `<span class="badge badge-year">${Number(c.areaM2).toLocaleString()}㎡</span>` : ""}
          </div>
          <h3 class="case-title">${esc(c.title)}</h3>
          <div class="case-loc">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
            <span>${esc(c.locationLabel)}</span>
          </div>
          <p class="case-summary">${esc(c.summary)}</p>
          <div class="case-actions">
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <button type="button" class="locate-btn" data-fly-case="${esc(c.id)}">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3"/></svg>
                地圖定位
              </button>
              ${
                c.isCustom
                  ? `<button type="button" class="sm-btn" data-edit-case="${esc(c.id)}">編輯</button>
                     <button type="button" class="sm-btn danger-btn" data-del-case="${esc(c.id)}">刪除</button>`
                  : ""
              }
            </div>
            <a class="ext-link" href="${esc(targetUrl)}" target="_blank" rel="noopener noreferrer">
              前往案件網址 ↗
            </a>
          </div>
        </article>
      `;
      })
      .join("");

    listEl.querySelectorAll("[data-fly-case]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const cid = btn.getAttribute("data-fly-case");
        const target = getAllCases().find((x) => x.id === cid);
        if (!target) return;
        state.selectedCaseId = cid;
        if (!state.showCases) {
          state.showCases = true;
          document.getElementById("chk-cases").checked = true;
          document.getElementById("chk-cases").closest(".layer-pill").classList.remove("unchecked");
          refreshAll();
        }
        switchMobileToMap();
        map.flyTo([target.lat, target.lng], 15, { duration: 0.6 });
        setTimeout(() => {
          const mk = caseMarkersById[cid];
          if (mk) mk.openPopup();
        }, 350);
        highlightSelectedCaseCard();
      });
    });

    listEl.querySelectorAll("[data-edit-case]").forEach((btn) => {
      btn.addEventListener("click", () => {
        window.__editCustomCase(btn.getAttribute("data-edit-case"));
      });
    });

    listEl.querySelectorAll("[data-del-case]").forEach((btn) => {
      btn.addEventListener("click", () => {
        window.__deleteCustomCase(btn.getAttribute("data-del-case"));
      });
    });
  }

  function highlightSelectedCaseCard() {
    document.querySelectorAll(".case-card").forEach((el) => {
      el.classList.toggle("selected", el.getAttribute("data-case-id") === state.selectedCaseId);
    });
  }

  function renderGlossaryContent() {
    const symbolSvg = {
      diamond: `<svg width="18" height="18" viewBox="0 0 18 18"><polygon points="9,1 17,9 9,17 1,9" fill="#B91C1C" stroke="#7F1D1D" stroke-width="1.2"/><circle cx="9" cy="9" r="2.2" fill="#FFFFFF"/></svg>`,
      target: `<svg width="18" height="18" viewBox="0 0 18 18"><circle cx="9" cy="9" r="7" fill="#FFF7ED" stroke="#EA580C" stroke-width="2.2"/><circle cx="9" cy="9" r="3.3" fill="#C2410C"/></svg>`,
      "solid-circle": `<svg width="18" height="18" viewBox="0 0 18 18"><circle cx="9" cy="9" r="6" fill="#F59E0B" stroke="#92400E" stroke-width="1.8"/></svg>`,
      "hollow-circle": `<svg width="18" height="18" viewBox="0 0 18 18"><circle cx="9" cy="9" r="5.6" fill="rgba(14,165,233,0.18)" stroke="#0284C7" stroke-width="2"/></svg>`,
    };

    const html = DATA.glossary
      .map(
        (g) => `
      <div class="glossary-card">
        <div class="gc-header">
          <div class="gc-name">
            ${symbolSvg[g.symbol] || ""}
            <span>${esc(g.title)}</span>
          </div>
        </div>
        <blockquote class="gc-verbatim">法定／計畫嚴謹定義：「${esc(g.definition)}」</blockquote>
        <p class="gc-detail"><strong>實務判定與界限：</strong>${esc(g.scopeNote)}</p>
        <p class="gc-detail" style="margin-bottom:0"><strong>原三年間（113–115年）數據變化：</strong>${esc(g.statsNote)}</p>
      </div>
    `
      )
      .join("");

    document.getElementById("glossary-cards-container").innerHTML = html;
    document.getElementById("modal-glossary-body").innerHTML =
      `<p style="margin-top:0;font-size:0.84rem;color:#32464F">以下四項名詞嚴格依據本案定義及農業部農村發展及水土保持署標準列示，圖層開關、統計與點位彈窗均嚴格區分不混用：</p>` +
      html;
  }

  // Render Statistics Tab (Strictly 113-115 Three-Year Changes across 8 Violation Codes)
  function renderStatsTab() {
    const suspectedPool = DATA.changePoints.filter((cp) => {
      if (!cp.isSuspected) return false;
      if (!matchDistrict(cp.district, cp.isTarget3)) return false;
      if (!matchYearForPoint(cp.year)) return false;
      return true;
    });

    const countsByCode = {};
    const areaByCode = {};
    const byYearByCode = {};
    DATA.violationCodes.forEach((vc) => {
      countsByCode[vc.code] = 0;
      areaByCode[vc.code] = 0;
      byYearByCode[vc.code] = { "113": 0, "114": 0, "115": 0 };
    });

    suspectedPool.forEach((cp) => {
      const k = countsByCode[cp.code] !== undefined ? cp.code : "10";
      countsByCode[k] = (countsByCode[k] || 0) + 1;
      areaByCode[k] = (areaByCode[k] || 0) + cp.area;
      if (byYearByCode[k] && byYearByCode[k][cp.year] !== undefined) {
        byYearByCode[k][cp.year]++;
      }
    });

    const ardCountsByCode = {};
    const ardAreaByCode = {};
    DATA.officialViolationPoints.forEach((p) => {
      if (!matchDistrict(p.district, p.isTarget3)) return;
      if (!matchYearForPoint(p.year)) return;
      ardCountsByCode[p.code] = (ardCountsByCode[p.code] || 0) + 1;
      ardAreaByCode[p.code] = (ardAreaByCode[p.code] || 0) + (p.area || 0);
    });

    const caseCountsByCode = {};
    getAllCases().forEach((c) => {
      const isT3 = ["龍潭區", "復興區", "龜山區"].includes(c.district);
      if (!matchDistrict(c.district, isT3)) return;
      if (!matchYearForCase(c.year)) return;
      caseCountsByCode[c.code] = (caseCountsByCode[c.code] || 0) + 1;
    });

    const maxCnt = Math.max(
      1,
      ...DATA.violationCodes.map((vc) => (countsByCode[vc.code] || 0) + (ardCountsByCode[vc.code] || 0))
    );
    const barsEl = document.getElementById("code-bars-container");
    barsEl.innerHTML = DATA.violationCodes
      .map((vc) => {
        const cnt = countsByCode[vc.code] || 0;
        const areaHa = ((areaByCode[vc.code] || 0) / 10000).toFixed(2);
        const ardCnt = ardCountsByCode[vc.code] || 0;
        const ardHa = ((ardAreaByCode[vc.code] || 0) / 10000).toFixed(2);
        const cCnt = caseCountsByCode[vc.code] || 0;
        const yBreak = byYearByCode[vc.code];
        const pct = Math.max(cnt + ardCnt > 0 ? 4 : 0, Math.round(((cnt + ardCnt) / maxCnt) * 100));
        const activeStyle =
          state.code === vc.code
            ? "background:#EFF6FF;border:1px solid #1E40AF;padding:6px;border-radius:6px;"
            : "padding:3px 0;";
        return `
        <div class="bar-row clickable" data-pick-code="${esc(vc.code)}" style="${activeStyle}" title="點擊篩選 ${esc(vc.name)}">
          <div class="bar-label-line">
            <span style="font-weight:700;color:#102027">${esc(vc.shortName)}</span>
            <span class="tabular-nums" style="color:#32464F;font-size:0.75rem">
              變異 <strong>${cnt}</strong> 點 (${areaHa}ha)｜違規點 <strong>${ardCnt}</strong> 點 (${ardHa}ha)｜案件 <strong>${cCnt}</strong>
            </span>
          </div>
          <div class="bar-track">
            <div class="bar-fill" style="width:${pct}%;background:${vc.color}"></div>
          </div>
          <div style="font-size:0.73rem;color:#526770;margin-top:2px">
            三年疑似/確認變異變化：113年 ${yBreak["113"]} → 114年 ${yBreak["114"]} → 115年 ${yBreak["115"]} ｜ ${esc(vc.desc)}
          </div>
        </div>
      `;
      })
      .join("");

    barsEl.querySelectorAll("[data-pick-code]").forEach((row) => {
      row.addEventListener("click", () => {
        const picked = row.getAttribute("data-pick-code");
        state.code = state.code === picked ? "all" : picked;
        document.getElementById("sel-code").value = state.code;
        refreshAll();
      });
    });

    // 2. 113 -> 114 -> 115 Yearly Count & Area Change Table
    const targetDists =
      state.district === "all"
        ? ["復興區", "龍潭區", "龜山區", "大溪區", "楊梅區", "蘆竹區", "桃園區", "平鎮區"]
        : state.district === "target3"
        ? ["復興區", "龍潭區", "龜山區"]
        : [state.district];

    const rowsHtml = [];
    ["113", "114", "115"].forEach((yr) => {
      if (state.year !== "all" && state.year !== yr) return;
      let rep = 0,
        repArea = 0,
        susp = 0,
        suspArea = 0,
        conf = 0,
        ard = 0,
        ardArea = 0;
      DATA.changePoints.forEach((cp) => {
        if (cp.year === yr && targetDists.includes(cp.district)) {
          if (state.code !== "all" && state.code !== "policy_tender" && cp.code !== state.code) return;
          rep++;
          repArea += cp.area;
          if (cp.isSuspected) {
            susp++;
            suspArea += cp.area;
          }
          if (cp.tier === "違規變異點") conf++;
        }
      });
      DATA.officialViolationPoints.forEach((p) => {
        if (p.year === yr && targetDists.includes(p.district)) {
          if (state.code !== "all" && state.code !== "policy_tender" && p.code !== state.code) return;
          ard++;
          ardArea += p.area || 0;
        }
      });
      rowsHtml.push(`
        <tr>
          <td><strong>${yr}年 (${parseInt(yr, 10) + 1911})</strong></td>
          <td class="num">${rep.toLocaleString()}<br/><span style="color:#526770;font-size:0.71rem">${(repArea / 10000).toFixed(1)} ha</span></td>
          <td class="num">${susp.toLocaleString()}<br/><span style="color:#B45309;font-size:0.71rem">${(suspArea / 10000).toFixed(1)} ha</span></td>
          <td class="num">${conf.toLocaleString()}</td>
          <td class="num"><strong>${ard.toLocaleString()}</strong><br/><span style="color:#B91C1C;font-size:0.71rem">${(ardArea / 10000).toFixed(1)} ha</span></td>
        </tr>
      `);
    });

    document.getElementById("yearly-trend-table").innerHTML = `
      <thead>
        <tr>
          <th>年度</th>
          <th class="num">4.通報母體</th>
          <th class="num">3.疑似違規</th>
          <th class="num">2.違規變異點</th>
          <th class="num">1.違規點</th>
        </tr>
      </thead>
      <tbody>${rowsHtml.join("")}</tbody>
    `;

    // 3. Village Hotspot Table (114-115 changes)
    const vRows = DATA.officialStats.topVillages114_115.filter((v) => {
      if (state.district === "target3" || state.district === "all") return true;
      return v.village.startsWith(state.district);
    });

    document.getElementById("village-hotspot-table").innerHTML = `
      <thead>
        <tr>
          <th>行政區村里</th>
          <th class="num">114違規點</th>
          <th class="num">115違規點</th>
          <th class="num">年度增減</th>
          <th class="num">115每月違規變異點</th>
        </tr>
      </thead>
      <tbody>
        ${vRows
          .map(
            (v) => `
          <tr class="clickable" data-search-li="${esc(v.village)}" title="點擊搜尋定位 ${esc(v.village)}">
            <td><strong>${esc(v.village)}</strong></td>
            <td class="num">${v.y114}</td>
            <td class="num">${v.y115}</td>
            <td class="num" style="color:${v.delta.startsWith("+") ? "#B91C1C" : "#0D5C4D"};font-weight:700">${esc(v.delta)}</td>
            <td class="num">${v.confirmed115m}</td>
          </tr>
        `
          )
          .join("")}
      </tbody>
    `;

    document.querySelectorAll("[data-search-li]").forEach((tr) => {
      tr.addEventListener("click", () => {
        const li = tr.getAttribute("data-search-li");
        state.search = li;
        document.getElementById("inp-search").value = li;
        refreshAll();
        const hit = activeChangePoints.find((cp) => cp.village === li);
        if (hit) {
          switchMobileToMap();
          map.flyTo([hit.lat, hit.lng], 14, { duration: 0.6 });
        }
      });
    });
  }

  // Build Unified Coordinate Ledger & Exports (every entry shows district, code, area, year, coordinates)
  function rebuildLedger() {
    const items = [];

    if (state.showT1) {
      activeOfficialViolPoints.forEach((p) => {
        const cm = CODE_META[p.code];
        items.push({
          tierOrder: 1,
          tier: "1. 違規點",
          badgeCls: "pop-t1",
          title: `${p.district}｜${p.location}`,
          sub: `${p.year}年｜${cm ? cm.shortName : "代號" + p.code}｜面積 ${(p.area || 0).toLocaleString()}㎡｜編號 ${p.caseNo}`,
          coords: `TWD97(${p.e97}, ${p.n97}) / WGS84(${p.lat.toFixed(5)}, ${p.lng.toFixed(5)})`,
          lat: p.lat,
          lng: p.lng,
          raw: p,
          kind: "t1",
        });
      });
    }

    activeChangePoints.forEach((cp) => {
      if (!isChangePointVisibleOnMap(cp)) return;

      const order = cp.tier === "違規變異點" ? 2 : cp.tier === "疑似違規變異點" ? 3 : 4;
      const bCls = order === 2 ? "pop-t2" : order === 3 ? "pop-t3" : "pop-t4";
      const cm = CODE_META[cp.code];
      const codeTxt = cp.code === "none" ? "非違規一般變異" : cm ? cm.shortName : `代號${cp.code}`;

      items.push({
        tierOrder: order,
        tier: `${order}. ${cp.tier}`,
        badgeCls: bCls,
        title: `${cp.district}（${cp.village || cp.district}）${cp.section} ${cp.lot ? cp.lot + "地號" : ""}`,
        sub: `${cp.year}年${cp.kind}(${cp.periodLabel})｜${codeTxt}｜面積 ${cp.area.toLocaleString()}㎡｜${cp.desc || "一般變異"}`,
        coords: `TWD97(${cp.e97}, ${cp.n97}) / WGS84(${cp.lat.toFixed(5)}, ${cp.lng.toFixed(5)})`,
        lat: cp.lat,
        lng: cp.lng,
        raw: cp,
        kind: "cp",
      });
    });

    items.sort((a, b) => a.tierOrder - b.tierOrder);
    state.filteredLedger = items;
    state.ledgerPage = 1;
    renderLedgerPage();
  }

  function renderLedgerPage() {
    const total = state.filteredLedger.length;
    const totalPages = Math.max(1, Math.ceil(total / state.pageSize));
    if (state.ledgerPage > totalPages) state.ledgerPage = totalPages;

    const start = (state.ledgerPage - 1) * state.pageSize;
    const slice = state.filteredLedger.slice(start, start + state.pageSize);

    document.getElementById("ledger-summary-text").textContent = `篩選點位共 ${total.toLocaleString()} 筆`;
    document.getElementById("page-indicator").textContent = `${state.ledgerPage} / ${totalPages}`;
    document.getElementById("btn-prev-page").disabled = state.ledgerPage <= 1;
    document.getElementById("btn-next-page").disabled = state.ledgerPage >= totalPages;

    const container = document.getElementById("ledger-list");
    if (slice.length === 0) {
      container.innerHTML = `<div class="stat-card" style="text-align:center;color:#526770">無符合篩選條件與圖層開關之點位。</div>`;
      return;
    }

    container.innerHTML = slice
      .map(
        (it, idx) => `
      <div class="ledger-item clickable" data-ledger-idx="${start + idx}">
        <div class="li-top">
          <span class="li-title">${esc(it.title)}</span>
          <span class="pop-tier-tag ${it.badgeCls}" style="margin:0">${esc(it.tier)}</span>
        </div>
        <div class="li-meta">${esc(it.sub)}</div>
        <div class="li-coords">${esc(it.coords)}</div>
      </div>
    `
      )
      .join("");

    container.querySelectorAll("[data-ledger-idx]").forEach((el) => {
      el.addEventListener("click", () => {
        const idx = parseInt(el.getAttribute("data-ledger-idx"), 10);
        const item = state.filteredLedger[idx];
        if (!item) return;
        switchMobileToMap();
        map.flyTo([item.lat, item.lng], 16, { duration: 0.6 });
        if (item.kind === "cp") {
          highlightPolygon(item.raw);
          L.popup()
            .setLatLng([item.lat, item.lng])
            .setContent(buildChangePointPopup(item.raw, false))
            .openOn(map);
        } else {
          L.popup()
            .setLatLng([item.lat, item.lng])
            .setContent(buildT1Popup(item.raw))
            .openOn(map);
        }
      });
    });
  }

  // Export GeoJSON & CSV
  function downloadBlob(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 200);
  }

  function exportFilteredGeoJSON() {
    const features = [];

    activeCuratedCases.forEach((c) => {
      features.push({
        type: "Feature",
        geometry: { type: "Point", coordinates: [c.lng, c.lat] },
        properties: {
          layerType: c.isCustom ? "使用者手動新增案件" : "近三年相關案件（8大違規／開發）",
          id: c.id,
          title: c.title,
          district: c.district,
          year: c.year,
          category: c.category,
          violationCode: c.code,
          area_m2: c.areaM2 || 0,
          sourceType: c.sourceType,
          sourceName: c.sourceName,
          locationLabel: c.locationLabel,
          url: c.url,
          summary: c.summary,
          twd97_e: c.e97,
          twd97_n: c.n97,
        },
      });
    });

    state.filteredLedger.forEach((item) => {
      if (item.kind === "t1") {
        const p = item.raw;
        features.push({
          type: "Feature",
          geometry: { type: "Point", coordinates: [p.lng, p.lat] },
          properties: {
            strictTier: "1. 違規點",
            caseNo: p.caseNo,
            year: p.year,
            district: p.district,
            village: p.village,
            location: p.location,
            area_m2: p.area,
            violationCode: p.code,
            violType: p.violType,
            reportSource: p.reportSource,
            status: p.status,
            coordPrecision: p.coordPrecision,
            twd97_e: p.e97,
            twd97_n: p.n97,
            url: p.url,
          },
        });
      } else {
        const cp = item.raw;
        features.push({
          type: "Feature",
          geometry: { type: "Point", coordinates: [cp.lng, cp.lat] },
          properties: {
            strictTier: item.tier,
            id: cp.origId,
            reportNo: cp.reportNo,
            year: cp.year,
            kind: cp.kind,
            period: cp.periodLabel,
            district: cp.district,
            village: cp.village,
            section: cp.section,
            lot: cp.lot,
            area_m2: cp.area,
            zoning: cp.zoning,
            landType: cp.landType,
            violationCode: cp.code,
            inspectionDesc: cp.desc,
            confirmNote: cp.confirmNote,
            twd97_e: cp.e97,
            twd97_n: cp.n97,
          },
        });
      }
    });

    const fc = {
      type: "FeatureCollection",
      name: "桃園坡地近三年變異點與違規案件_WGS84",
      features,
    };
    downloadBlob(
      "taoyuan_slopeland_113_115_wgs84.geojson",
      JSON.stringify(fc, null, 2),
      "application/geo+json;charset=utf-8"
    );
  }

  function exportFilteredCSV() {
    const header = [
      "嚴謹點位分級",
      "編號",
      "年度",
      "期別或來源",
      "行政區",
      "區里",
      "地段",
      "地號",
      "面積_m2",
      "使用分區",
      "使用地",
      "違規代號",
      "查證或列管說明",
      "TWD97_E",
      "TWD97_N",
      "WGS84_Lat",
      "WGS84_Lng",
    ];
    const rows = [header.join(",")];
    const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;

    state.filteredLedger.forEach((item) => {
      if (item.kind === "t1") {
        const p = item.raw;
        rows.push(
          [
            q("1. 違規點"),
            q(p.caseNo),
            q(p.year),
            q(p.reportSource),
            q(p.district),
            q(p.village),
            q(p.section),
            q(p.lot),
            p.area || 0,
            q(""),
            q(""),
            q(p.code),
            q(`${p.violType}｜${p.status}`),
            p.e97,
            p.n97,
            p.lat,
            p.lng,
          ].join(",")
        );
      } else {
        const cp = item.raw;
        rows.push(
          [
            q(item.tier),
            q(cp.origId),
            q(cp.year),
            q(`${cp.kind}-${cp.periodLabel}`),
            q(cp.district),
            q(cp.village),
            q(cp.section),
            q(cp.lot),
            cp.area,
            q(cp.zoning),
            q(cp.landType),
            q(cp.code),
            q(cp.desc),
            cp.e97,
            cp.n97,
            cp.lat,
            cp.lng,
          ].join(",")
        );
      }
    });

    downloadBlob(
      "taoyuan_slopeland_113_115_coordinates.csv",
      "\uFEFF" + rows.join("\n"),
      "text/csv;charset=utf-8"
    );
  }

  // ==================== MANUAL CASE UPLOAD & BATCH IMPORT ====================
  function openUploadModal(switchTabId) {
    const modal = document.getElementById("upload-modal");
    modal.classList.add("open");
    if (switchTabId) {
      activateUploadSubtab(switchTabId);
    }
  }

  function closeUploadModal() {
    document.getElementById("upload-modal").classList.remove("open");
  }

  function activateUploadSubtab(tabId) {
    document.querySelectorAll(".utab-btn").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-utab") === tabId);
    });
    document.querySelectorAll(".utab-pane").forEach((p) => {
      p.classList.toggle("active", p.id === tabId);
    });
  }

  function resetManualForm() {
    document.getElementById("uf-edit-id").value = "";
    document.getElementById("uf-title").value = "";
    document.getElementById("uf-district").value = "龍潭區";
    document.getElementById("uf-year").value = "115年";
    document.getElementById("uf-code").value = "10";
    document.getElementById("uf-src-type").value = "使用者手動新增";
    document.getElementById("uf-src-name").value = "";
    document.getElementById("uf-location").value = "";
    document.getElementById("uf-area").value = "";
    document.getElementById("uf-lat").value = "";
    document.getElementById("uf-lng").value = "";
    document.getElementById("uf-e97").value = "";
    document.getElementById("uf-n97").value = "";
    document.getElementById("uf-url").value = "";
    document.getElementById("uf-summary").value = "";
    document.getElementById("uf-feedback").textContent = "";
    document.getElementById("btn-submit-uf").textContent = "儲存並標示於地圖";
  }

  window.__editCustomCase = function (cid) {
    const target = state.customCases.find((c) => c.id === cid);
    if (!target) return;
    document.getElementById("uf-edit-id").value = target.id;
    document.getElementById("uf-title").value = target.title || "";
    document.getElementById("uf-district").value = target.district || "龍潭區";
    document.getElementById("uf-year").value = target.year || "115年";
    document.getElementById("uf-code").value = target.code || "10";
    document.getElementById("uf-src-type").value = target.sourceType || "使用者手動新增";
    document.getElementById("uf-src-name").value = target.sourceName || "";
    document.getElementById("uf-location").value = target.locationLabel || "";
    document.getElementById("uf-area").value = target.areaM2 || "";
    document.getElementById("uf-lat").value = target.lat;
    document.getElementById("uf-lng").value = target.lng;
    document.getElementById("uf-e97").value = target.e97;
    document.getElementById("uf-n97").value = target.n97;
    document.getElementById("uf-url").value = target.url || "";
    document.getElementById("uf-summary").value = target.summary || "";
    document.getElementById("btn-submit-uf").textContent = "更新案件並定位";
    document.getElementById("uf-feedback").textContent = `正在編輯：${target.title}`;
    openUploadModal("utab-single");
  };

  window.__deleteCustomCase = function (cid) {
    const idx = state.customCases.findIndex((c) => c.id === cid);
    if (idx === -1) return;
    state.customCases.splice(idx, 1);
    saveCustomCases(state.customCases);
    map.closePopup();
    refreshAll();
  };

  function renderCustomManageList() {
    const box = document.getElementById("custom-case-manage-list");
    if (!box) return;
    if (state.customCases.length === 0) {
      box.innerHTML = `<div class="stat-card" style="text-align:center;color:#526770">目前本機尚無手動新增案件。您可於「① 單筆手動新增」或「② 批次檔案上傳」加入新案件。</div>`;
      return;
    }
    box.innerHTML = state.customCases
      .map((c) => {
        const cm = CODE_META[c.code] || { shortName: c.code };
        return `
        <div class="ledger-item" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
          <div style="min-width:0;flex:1">
            <div class="li-title">${esc(c.title)}</div>
            <div class="li-meta">${esc(c.district)}｜${esc(c.year)}｜${esc(cm.shortName)}｜${esc(c.locationLabel)}${c.areaM2 ? "｜" + Number(c.areaM2).toLocaleString() + "㎡" : ""}</div>
            <div class="li-coords">TWD97(${c.e97}, ${c.n97}) / WGS84(${c.lat.toFixed(5)}, ${c.lng.toFixed(5)})</div>
          </div>
          <div style="display:flex;gap:6px">
            <button type="button" class="sm-btn" data-mng-edit="${esc(c.id)}">編輯</button>
            <button type="button" class="sm-btn danger-btn" data-mng-del="${esc(c.id)}">刪除</button>
          </div>
        </div>
      `;
      })
      .join("");

    box.querySelectorAll("[data-mng-edit]").forEach((b) => {
      b.addEventListener("click", () => window.__editCustomCase(b.getAttribute("data-mng-edit")));
    });
    box.querySelectorAll("[data-mng-del]").forEach((b) => {
      b.addEventListener("click", () => window.__deleteCustomCase(b.getAttribute("data-mng-del")));
    });
  }

  // RFC-4180 CSV parser
  function parseCsvRows(text) {
    const clean = text.replace(/^\uFEFF/, "");
    const rows = [];
    let row = [];
    let cur = "";
    let inQuotes = false;
    for (let i = 0; i < clean.length; i++) {
      const ch = clean[i];
      if (inQuotes) {
        if (ch === '"') {
          if (clean[i + 1] === '"') {
            cur += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          cur += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        row.push(cur.trim());
        cur = "";
      } else if (ch === "\n" || ch === "\r") {
        if (ch === "\r" && clean[i + 1] === "\n") i++;
        row.push(cur.trim());
        if (row.some((cell) => cell !== "")) rows.push(row);
        row = [];
        cur = "";
      } else {
        cur += ch;
      }
    }
    row.push(cur.trim());
    if (row.some((cell) => cell !== "")) rows.push(row);
    return rows;
  }

  function normalizeImportedRecord(obj, idx) {
    const pick = (...keys) => {
      for (const k of keys) {
        if (obj[k] !== undefined && obj[k] !== null && String(obj[k]).trim() !== "") {
          return String(obj[k]).trim();
        }
      }
      return "";
    };

    const title = pick("title", "案件名稱", "標題", "name");
    if (!title) return null;

    let lat = parseFloat(pick("lat", "latitude", "緯度", "WGS84_Lat"));
    let lng = parseFloat(pick("lng", "lon", "longitude", "經度", "WGS84_Lng"));
    let e97 = parseFloat(pick("e97", "twd97_e", "TWD97_E", "X坐標", "x"));
    let n97 = parseFloat(pick("n97", "twd97_n", "TWD97_N", "Y坐標", "y"));

    if ((!isFinite(lat) || !isFinite(lng)) && isFinite(e97) && isFinite(n97)) {
      const w = twd97ToWgs84(e97, n97);
      lat = w.lat;
      lng = w.lng;
    } else if (isFinite(lat) && isFinite(lng) && (!isFinite(e97) || !isFinite(n97))) {
      const t = wgs84ToTwd97(lat, lng);
      e97 = t.e97;
      n97 = t.n97;
    }
    if (!isFinite(lat) || !isFinite(lng)) return null;

    let district = pick("district", "行政區", "鄉鎮市區") || guessNearestDistrict(lat, lng);
    if (!district.endsWith("區")) district += "區";

    let year = pick("year", "年度") || "115年";
    if (/^\d{3}$/.test(year)) year += "年";

    let rawCode = pick("code", "violationCode", "違規代號") || "10";
    if (rawCode === "02") rawCode = "2";
    if (rawCode === "04") rawCode = "4";
    if (rawCode === "06") rawCode = "6";
    if (rawCode === "08") rawCode = "8";
    if (rawCode === "09") rawCode = "9";
    if (rawCode === "1b") rawCode = "01b";
    if (rawCode === "1a") rawCode = "01a";

    const category =
      rawCode === "policy"
        ? "土地編定與國土計畫"
        : rawCode === "tender"
        ? "重大開發與政府標案"
        : "8大違規執法與監測";

    return {
      id: pick("id") || `USER_${Date.now()}_${idx}`,
      isCustom: true,
      title,
      district,
      year,
      e97: Math.round(e97),
      n97: Math.round(n97),
      lat: Number(lat.toFixed(6)),
      lng: Number(lng.toFixed(6)),
      areaM2: Number(pick("areaM2", "area_m2", "面積", "面積_m2") || 0) || 0,
      category,
      code: rawCode,
      sourceType: pick("sourceType", "來源分類") || "使用者手動新增",
      sourceName: pick("sourceName", "出處", "資料出處") || "使用者匯入案件",
      locationLabel: pick("locationLabel", "地點", "位置", "location") || district,
      summary: pick("summary", "說明", "案件說明", "description") || title,
      url: pick("url", "網址", "link") || `https://www.google.com/maps?q=${lat.toFixed(6)},${lng.toFixed(6)}`,
    };
  }

  function handleBatchFileImport(file) {
    const msgEl = document.getElementById("batch-result-msg");
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const txt = String(reader.result || "");
        const imported = [];
        if (file.name.toLowerCase().endsWith(".csv")) {
          const rows = parseCsvRows(txt);
          if (rows.length < 2) {
            msgEl.textContent = "CSV 檔案無有效資料列。";
            return;
          }
          const headers = rows[0];
          for (let i = 1; i < rows.length; i++) {
            const obj = {};
            headers.forEach((h, colIdx) => {
              obj[h] = rows[i][colIdx] ?? "";
            });
            const rec = normalizeImportedRecord(obj, i);
            if (rec) imported.push(rec);
          }
        } else {
          const parsed = JSON.parse(txt);
          if (parsed && parsed.type === "FeatureCollection" && Array.isArray(parsed.features)) {
            parsed.features.forEach((feat, idx) => {
              if (feat.geometry && feat.geometry.type === "Point") {
                const [lng, lat] = feat.geometry.coordinates;
                const rec = normalizeImportedRecord({ ...(feat.properties || {}), lat, lng }, idx);
                if (rec) imported.push(rec);
              }
            });
          } else if (Array.isArray(parsed)) {
            parsed.forEach((item, idx) => {
              const rec = normalizeImportedRecord(item, idx);
              if (rec) imported.push(rec);
            });
          }
        }

        if (imported.length === 0) {
          msgEl.textContent = "未解析到有效案件（請確認包含案件名稱及 WGS84 或 TWD97 座標欄位）。";
          return;
        }

        state.customCases = [...imported, ...state.customCases];
        saveCustomCases(state.customCases);
        refreshAll();
        msgEl.textContent = `成功匯入 ${imported.length} 筆案件並已標示於地圖！`;
        map.flyTo([imported[0].lat, imported[0].lng], 14, { duration: 0.6 });
      } catch (err) {
        msgEl.textContent = `檔案解析失敗：${err.message}`;
      }
    };
    reader.readAsText(file, "utf-8");
  }

  function downloadCsvTemplate() {
    const sample = [
      "案件名稱,行政區,年度,違規代號,地點,面積,緯度,經度,TWD97_E,TWD97_N,來源分類,出處,網址,說明",
      "\"龍潭區高平里山坡地未申請水保開挖整地範例\",\"龍潭區\",\"115年\",\"10\",\"龍潭區高平里龍源段範例地號\",1200,24.8152,121.2165,271950,2745340,\"使用者手動新增\",\"現地勘查紀錄\",\"https://winfo.tycg.gov.tw/SLOPE/\",\"未經核准於山坡地農牧用地開挖整坡鋪設碎石地坪\"",
    ].join("\n");
    downloadBlob("桃園坡地新增案件匯入範本.csv", "\uFEFF" + sample, "text/csv;charset=utf-8");
  }

  // Mobile Responsive Switcher
  function switchMobileToMap() {
    if (window.innerWidth >= 1024) return;
    document.getElementById("map-stage").classList.add("mob-active");
    document.getElementById("side-panel").classList.remove("mob-active");
    document.getElementById("mob-btn-map").classList.add("active");
    document.getElementById("mob-btn-panel").classList.remove("active");
    setTimeout(() => map.invalidateSize(), 120);
  }

  function switchMobileToPanel() {
    if (window.innerWidth >= 1024) return;
    document.getElementById("side-panel").classList.add("mob-active");
    document.getElementById("map-stage").classList.remove("mob-active");
    document.getElementById("mob-btn-panel").classList.add("active");
    document.getElementById("mob-btn-map").classList.remove("active");
  }

  function startMapCoordPicker() {
    state.pickingMapCoord = true;
    closeUploadModal();
    switchMobileToMap();
    document.getElementById("pick-coord-banner").style.display = "flex";
    document.getElementById("map").classList.add("picking-coord");
  }

  function stopMapCoordPicker(reopenModal) {
    state.pickingMapCoord = false;
    document.getElementById("pick-coord-banner").style.display = "none";
    document.getElementById("map").classList.remove("picking-coord");
    if (reopenModal) openUploadModal("utab-single");
  }

  // Bind UI Events
  function bindEvents() {
    // District quick buttons
    document.querySelectorAll("[data-fly]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-fly");
        document.querySelectorAll("[data-fly]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        state.district = key;
        document.getElementById("sel-district").value = key;
        const v = VIEWS[key] || VIEWS.target3;
        map.flyTo(v.center, v.zoom, { duration: 0.65 });
        refreshAll();
      });
    });

    // Dropdown filters
    document.getElementById("sel-district").addEventListener("change", (e) => {
      state.district = e.target.value;
      document.querySelectorAll("[data-fly]").forEach((b) => {
        b.classList.toggle("active", b.getAttribute("data-fly") === state.district);
      });
      const v = VIEWS[state.district] || VIEWS.target3;
      map.flyTo(v.center, v.zoom, { duration: 0.65 });
      refreshAll();
    });

    document.getElementById("sel-year").addEventListener("change", (e) => {
      state.year = e.target.value;
      refreshAll();
    });

    document.getElementById("sel-code").addEventListener("change", (e) => {
      state.code = e.target.value;
      refreshAll();
    });

    let searchTimer = null;
    document.getElementById("inp-search").addEventListener("input", (e) => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => {
        state.search = e.target.value.trim();
        refreshAll();
      }, 180);
    });

    document.getElementById("btn-reset").addEventListener("click", () => {
      state.district = "target3";
      state.year = "all";
      state.code = "all";
      state.search = "";
      state.sourceFilter = "all";
      document.getElementById("sel-district").value = "target3";
      document.getElementById("sel-year").value = "all";
      document.getElementById("sel-code").value = "all";
      document.getElementById("inp-search").value = "";
      document.querySelectorAll("[data-fly]").forEach((b) => {
        b.classList.toggle("active", b.getAttribute("data-fly") === "target3");
      });
      document.querySelectorAll("#source-chips .chip-btn").forEach((b) => {
        b.classList.toggle("active", b.getAttribute("data-src") === "all");
      });
      map.flyTo(VIEWS.target3.center, VIEWS.target3.zoom, { duration: 0.6 });
      refreshAll();
    });

    // Layer Pill Checkboxes
    const layerBindings = [
      ["chk-cases", "showCases"],
      ["chk-t1", "showT1"],
      ["chk-t2", "showT2"],
      ["chk-t3", "showT3"],
      ["chk-t4", "showT4"],
    ];
    layerBindings.forEach(([id, prop]) => {
      const el = document.getElementById(id);
      el.addEventListener("change", () => {
        state[prop] = el.checked;
        el.closest(".layer-pill").classList.toggle("unchecked", !el.checked);
        refreshAll();
      });
    });

    // Tier 4 Scope Mode Toggle (僅非違規 vs 全部通報母體)
    const btnT4Scope = document.getElementById("btn-t4-scope");
    btnT4Scope.addEventListener("click", () => {
      state.t4ShowAllMother = !state.t4ShowAllMother;
      btnT4Scope.classList.toggle("mode-all", state.t4ShowAllMother);
      btnT4Scope.textContent = state.t4ShowAllMother ? "顯示：全部母體" : "顯示：非違規";
      if (!state.showT4) {
        state.showT4 = true;
        const chk4 = document.getElementById("chk-t4");
        chk4.checked = true;
        chk4.closest(".layer-pill").classList.remove("unchecked");
      }
      refreshAll();
    });

    // Quick Layer Presets
    document.getElementById("btn-layers-only-4").addEventListener("click", () => {
      state.showCases = false;
      state.showT1 = true;
      state.showT2 = true;
      state.showT3 = true;
      state.showT4 = true;
      layerBindings.forEach(([id, prop]) => {
        const el = document.getElementById(id);
        el.checked = state[prop];
        el.closest(".layer-pill").classList.toggle("unchecked", !state[prop]);
      });
      refreshAll();
    });

    document.getElementById("btn-layers-all").addEventListener("click", () => {
      state.showCases = true;
      state.showT1 = true;
      state.showT2 = true;
      state.showT3 = true;
      state.showT4 = true;
      layerBindings.forEach(([id]) => {
        const el = document.getElementById(id);
        el.checked = true;
        el.closest(".layer-pill").classList.remove("unchecked");
      });
      refreshAll();
    });

    // Source Filter Chips
    document.querySelectorAll("#source-chips .chip-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#source-chips .chip-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        state.sourceFilter = btn.getAttribute("data-src");
        refreshAll();
      });
    });

    // Panel Tabs
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const targetId = btn.getAttribute("data-tab");
        document.querySelectorAll(".tab-btn").forEach((b) => {
          const isAct = b === btn;
          b.classList.toggle("active", isAct);
          b.setAttribute("aria-selected", isAct ? "true" : "false");
        });
        document.querySelectorAll(".tab-pane").forEach((p) => {
          p.classList.toggle("active", p.id === targetId);
        });
      });
    });

    // Mobile View Switcher
    document.getElementById("mob-btn-map").addEventListener("click", switchMobileToMap);
    document.getElementById("mob-btn-panel").addEventListener("click", switchMobileToPanel);

    // Ledger Pagination & Exports
    document.getElementById("btn-prev-page").addEventListener("click", () => {
      if (state.ledgerPage > 1) {
        state.ledgerPage--;
        renderLedgerPage();
      }
    });
    document.getElementById("btn-next-page").addEventListener("click", () => {
      state.ledgerPage++;
      renderLedgerPage();
    });
    document.getElementById("btn-export-geojson").addEventListener("click", exportFilteredGeoJSON);
    document.getElementById("btn-export-csv").addEventListener("click", exportFilteredCSV);

    // Legend collapse
    document.getElementById("btn-toggle-legend").addEventListener("click", (e) => {
      const body = document.getElementById("legend-body");
      const hidden = body.style.display === "none";
      body.style.display = hidden ? "block" : "none";
      e.target.textContent = hidden ? "收合" : "展開";
      e.target.setAttribute("aria-expanded", hidden ? "true" : "false");
    });

    // Glossary Modal
    const glossaryModal = document.getElementById("glossary-modal");
    document.getElementById("btn-open-glossary").addEventListener("click", () => {
      glossaryModal.classList.add("open");
    });
    document.getElementById("btn-close-modal").addEventListener("click", () => {
      glossaryModal.classList.remove("open");
    });
    glossaryModal.addEventListener("click", (e) => {
      if (e.target === glossaryModal) glossaryModal.classList.remove("open");
    });

    // Upload Modal & Subtabs
    const uploadModal = document.getElementById("upload-modal");
    document.getElementById("btn-open-upload").addEventListener("click", () => openUploadModal());
    document.getElementById("btn-inline-upload").addEventListener("click", () => openUploadModal());
    document.getElementById("btn-close-upload").addEventListener("click", closeUploadModal);
    uploadModal.addEventListener("click", (e) => {
      if (e.target === uploadModal) closeUploadModal();
    });

    document.querySelectorAll(".utab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        activateUploadSubtab(btn.getAttribute("data-utab"));
      });
    });

    // Two-way coordinate auto-conversion in Manual Form
    const latIn = document.getElementById("uf-lat");
    const lngIn = document.getElementById("uf-lng");
    const e97In = document.getElementById("uf-e97");
    const n97In = document.getElementById("uf-n97");

    function syncWgsToTwd() {
      const lat = parseFloat(latIn.value);
      const lng = parseFloat(lngIn.value);
      if (isFinite(lat) && isFinite(lng) && lat > 20 && lat < 27 && lng > 118 && lng < 123) {
        const t = wgs84ToTwd97(lat, lng);
        e97In.value = t.e97;
        n97In.value = t.n97;
      }
    }

    function syncTwdToWgs() {
      const e = parseFloat(e97In.value);
      const n = parseFloat(n97In.value);
      if (isFinite(e) && isFinite(n) && e > 150000 && e < 400000 && n > 2400000 && n < 2900000) {
        const w = twd97ToWgs84(e, n);
        latIn.value = w.lat;
        lngIn.value = w.lng;
      }
    }

    latIn.addEventListener("input", syncWgsToTwd);
    lngIn.addEventListener("input", syncWgsToTwd);
    e97In.addEventListener("input", syncTwdToWgs);
    n97In.addEventListener("input", syncTwdToWgs);

    document.getElementById("btn-pick-on-map").addEventListener("click", startMapCoordPicker);
    document.getElementById("btn-cancel-pick").addEventListener("click", () => stopMapCoordPicker(true));

    map.on("click", (e) => {
      if (!state.pickingMapCoord) return;
      const lat = Number(e.latlng.lat.toFixed(6));
      const lng = Number(e.latlng.lng.toFixed(6));
      const t = wgs84ToTwd97(lat, lng);
      latIn.value = lat;
      lngIn.value = lng;
      e97In.value = t.e97;
      n97In.value = t.n97;
      const nearDist = guessNearestDistrict(lat, lng);
      document.getElementById("uf-district").value = nearDist;
      document.getElementById("uf-feedback").textContent =
        `已拾取地圖座標：${nearDist} (${lat}, ${lng} / TWD97 ${t.e97}, ${t.n97})`;
      stopMapCoordPicker(true);
    });

    document.getElementById("btn-reset-uf").addEventListener("click", resetManualForm);

    document.getElementById("form-manual-case").addEventListener("submit", (e) => {
      e.preventDefault();
      syncTwdToWgs();
      syncWgsToTwd();
      const lat = parseFloat(latIn.value);
      const lng = parseFloat(lngIn.value);
      if (!isFinite(lat) || !isFinite(lng)) {
        document.getElementById("uf-feedback").textContent = "請填寫有效座標或點擊地圖拾取位置。";
        return;
      }
      const t = wgs84ToTwd97(lat, lng);
      const code = document.getElementById("uf-code").value;
      const category =
        code === "policy"
          ? "土地編定與國土計畫"
          : code === "tender"
          ? "重大開發與政府標案"
          : "8大違規執法與監測";
      const editId = document.getElementById("uf-edit-id").value;
      const newCase = {
        id: editId || `USER_${Date.now()}`,
        isCustom: true,
        title: document.getElementById("uf-title").value.trim(),
        district: document.getElementById("uf-district").value,
        year: document.getElementById("uf-year").value,
        e97: parseInt(e97In.value, 10) || t.e97,
        n97: parseInt(n97In.value, 10) || t.n97,
        lat: Number(lat.toFixed(6)),
        lng: Number(lng.toFixed(6)),
        areaM2: Number(document.getElementById("uf-area").value || 0) || 0,
        category,
        code,
        sourceType: document.getElementById("uf-src-type").value,
        sourceName: document.getElementById("uf-src-name").value.trim() || "使用者手動新增",
        locationLabel: document.getElementById("uf-location").value.trim(),
        summary: document.getElementById("uf-summary").value.trim(),
        url:
          document.getElementById("uf-url").value.trim() ||
          `https://www.google.com/maps?q=${lat.toFixed(6)},${lng.toFixed(6)}`,
      };

      if (editId) {
        const idx = state.customCases.findIndex((x) => x.id === editId);
        if (idx >= 0) state.customCases[idx] = newCase;
        else state.customCases.unshift(newCase);
      } else {
        state.customCases.unshift(newCase);
      }

      saveCustomCases(state.customCases);
      state.showCases = true;
      document.getElementById("chk-cases").checked = true;
      document.getElementById("chk-cases").closest(".layer-pill").classList.remove("unchecked");
      state.selectedCaseId = newCase.id;
      resetManualForm();
      closeUploadModal();
      refreshAll();
      switchMobileToMap();
      map.flyTo([newCase.lat, newCase.lng], 15, { duration: 0.6 });
      setTimeout(() => {
        const mk = caseMarkersById[newCase.id];
        if (mk) mk.openPopup();
      }, 350);
    });

    // Batch import & template
    document.getElementById("btn-dl-template").addEventListener("click", downloadCsvTemplate);
    document.getElementById("inp-batch-file").addEventListener("change", (e) => {
      const f = e.target.files && e.target.files[0];
      if (f) handleBatchFileImport(f);
      e.target.value = "";
    });

    // Export / Copy Custom Cases for AI permanent integration
    document.getElementById("btn-export-custom-json").addEventListener("click", () => {
      const fb = document.getElementById("manage-feedback");
      if (state.customCases.length === 0) {
        fb.textContent = "目前尚無手動新增案件可匯出。";
        return;
      }
      downloadBlob(
        "taoyuan_custom_cases_for_ai.json",
        JSON.stringify(state.customCases, null, 2),
        "application/json;charset=utf-8"
      );
      fb.textContent = `已匯出 ${state.customCases.length} 筆新增案件 JSON，可直接傳給 AI 永久寫入圖台！`;
    });

    document.getElementById("btn-copy-custom-text").addEventListener("click", async () => {
      const fb = document.getElementById("manage-feedback");
      if (state.customCases.length === 0) {
        fb.textContent = "目前尚無手動新增案件可複製。";
        return;
      }
      const lines = state.customCases.map(
        (c, i) =>
          `${i + 1}. [${c.district}｜${c.year}｜代號:${c.code}] ${c.title}\n   位置：${c.locationLabel}（面積：${c.areaM2 || 0}㎡，TWD97: ${c.e97},${c.n97} / WGS84: ${c.lat},${c.lng}）\n   出處：${c.sourceType} - ${c.sourceName}\n   網址：${c.url}\n   說明：${c.summary}`
      );
      const payload = `請幫我將以下新發現的山坡地案件整理歸納並永久新增至桃園坡地圖台：\n\n${lines.join("\n\n")}`;
      try {
        await navigator.clipboard.writeText(payload);
        fb.textContent = "已複製至剪貼簿！可直接貼回對話視窗傳給 AI 整理新增。";
      } catch (err) {
        fb.textContent = "瀏覽器限制自動複製，請改點「匯出新增案件 JSON」。";
      }
    });

    document.getElementById("btn-clear-custom").addEventListener("click", () => {
      if (state.customCases.length === 0) return;
      state.customCases = [];
      saveCustomCases([]);
      refreshAll();
      document.getElementById("manage-feedback").textContent = "已清空本機手動新增案件。";
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (state.pickingMapCoord) stopMapCoordPicker(true);
        if (glossaryModal.classList.contains("open")) glossaryModal.classList.remove("open");
        if (uploadModal.classList.contains("open")) closeUploadModal();
      }
    });

    // Map Zoom / Move & Mouse Coordinates
    map.on("zoomend moveend", renderPolygonsForCurrentZoom);
    map.on("mousemove", (e) => {
      const z = map.getZoom();
      const t = wgs84ToTwd97(e.latlng.lat, e.latlng.lng);
      document.getElementById("coord-hud").textContent =
        `WGS84: ${e.latlng.lat.toFixed(5)}, ${e.latlng.lng.toFixed(5)} ｜ TWD97: ${t.e97}, ${t.n97} ｜ 縮放 ${z} ${z >= 14 ? "（已顯示變異多邊形）" : "（放大至14級顯示多邊形）"}`;
    });
  }

  renderGlossaryContent();
  bindEvents();
  refreshAll();
})();
