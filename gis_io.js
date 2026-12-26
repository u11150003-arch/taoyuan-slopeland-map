(function () {
  "use strict";

  // Official Proj4 CRS definitions for Taiwan & Global GIS
  function initProj4() {
    if (!window.proj4) return;
    window.proj4.defs([
      [
        "EPSG:4326",
        "+title=WGS 84 (long/lat) +proj=longlat +datum=WGS84 +no_defs",
      ],
      [
        "EPSG:3857",
        "+title=WGS 84 / Pseudo-Mercator +proj=merc +a=6378137 +b=6378137 +lat_ts=0.0 +lon_0=0.0 +x_0=0.0 +y_0=0 +k=1.0 +units=m +nadgrids=@null +no_defs",
      ],
      [
        "EPSG:3826",
        "+title=TWD97 / TM2 zone 121 +proj=tmerc +lat_0=0 +lon_0=121 +k=0.9999 +x_0=250000 +y_0=0 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs",
      ],
      [
        "EPSG:3828",
        "+title=TWD67 / TM2 zone 121 +proj=tmerc +lat_0=0 +lon_0=121 +k=0.9999 +x_0=250000 +y_0=0 +ellps=aust_SA +towgs84=-752,-358,-179,-0.0000011698,0.0000018398,0.0000009822,0.00002329 +units=m +no_defs",
      ],
    ]);
  }

  initProj4();

  const ESRI_PRJ = {
    WGS84:
      'GEOGCS["GCS_WGS_1984",DATUM["D_WGS_1984",SPHEROID["WGS_1984",6378137.0,298.257223563]],PRIMEM["Greenwich",0.0],UNIT["Degree",0.0174532925199433]]',
    TWD97:
      'PROJCS["TWD_1997_TM_Taiwan",GEOGCS["GCS_TWD_1997",DATUM["D_TWD_1997",SPHEROID["GRS_1980",6378137.0,298.257222101]],PRIMEM["Greenwich",0.0],UNIT["Degree",0.0174532925199433]],PROJECTION["Transverse_Mercator"],PARAMETER["False_Easting",250000.0],PARAMETER["False_Northing",0.0],PARAMETER["Central_Meridian",121.0],PARAMETER["Scale_Factor",0.9999],PARAMETER["Latitude_Of_Origin",0.0],UNIT["Meter",1.0]]',
    TWD67:
      'PROJCS["TWD_1967_TM_Taiwan",GEOGCS["GCS_TWD_1967",DATUM["D_TWD_1967",SPHEROID["GRS_1967_Truncated",6378160.0,298.25]],PRIMEM["Greenwich",0.0],UNIT["Degree",0.0174532925199433]],PROJECTION["Transverse_Mercator"],PARAMETER["False_Easting",250000.0],PARAMETER["False_Northing",0.0],PARAMETER["Central_Meridian",121.0],PARAMETER["Scale_Factor",0.9999],PARAMETER["Latitude_Of_Origin",0.0],UNIT["Meter",1.0]]',
  };

  function crsKeyToEpsg(crsKey) {
    if (crsKey === "TWD97" || crsKey === "EPSG:3826") return "EPSG:3826";
    if (crsKey === "TWD67" || crsKey === "EPSG:3828") return "EPSG:3828";
    if (crsKey === "EPSG:3857") return "EPSG:3857";
    return "EPSG:4326";
  }

  function detectEpsgFromPrjText(prjText) {
    if (!prjText) return null;
    const u = prjText.toUpperCase();
    if (u.includes("TWD_1967") || u.includes("TWD67") || u.includes("AUST") || u.includes("1967")) {
      return "EPSG:3828";
    }
    if (u.includes("TWD_1997") || u.includes("TWD97") || (u.includes("GRS_1980") && u.includes("250000"))) {
      return "EPSG:3826";
    }
    if (u.includes("PSEUDO_MERCATOR") || u.includes("WEB_MERCATOR") || u.includes("3857") || u.includes("MERCATOR_AUXILIARY")) {
      return "EPSG:3857";
    }
    if (u.includes("WGS_1984") || u.includes("WGS84") || u.includes("4326")) {
      return "EPSG:4326";
    }
    return null;
  }

  function guessEpsgFromSampleXY(x, y, fallbackCrsKey) {
    if (Math.abs(x) <= 180 && Math.abs(y) <= 90) return "EPSG:4326";
    if (x >= 120000 && x <= 420000 && y >= 2350000 && y <= 2900000) {
      return fallbackCrsKey === "TWD67" ? "EPSG:3828" : "EPSG:3826";
    }
    if (Math.abs(x) > 10000000 && Math.abs(y) > 1000000) {
      return "EPSG:3857";
    }
    return crsKeyToEpsg(fallbackCrsKey || "WGS84");
  }

  function toWgs84(x, y, srcEpsg) {
    if (!isFinite(x) || !isFinite(y)) return [0, 0];
    if (!srcEpsg || srcEpsg === "EPSG:4326") return [x, y];
    if (window.proj4) {
      const out = window.proj4(srcEpsg, "EPSG:4326", [x, y]);
      return [Number(out[0].toFixed(6)), Number(out[1].toFixed(6))];
    }
    return [x, y];
  }

  function fromWgs84(lng, lat, dstCrsKey) {
    const epsg = crsKeyToEpsg(dstCrsKey);
    if (epsg === "EPSG:4326") return [Number(lng.toFixed(6)), Number(lat.toFixed(6))];
    if (window.proj4) {
      const out = window.proj4("EPSG:4326", epsg, [lng, lat]);
      return [Number(out[0].toFixed(2)), Number(out[1].toFixed(2))];
    }
    return [lng, lat];
  }

  // ==================== DBF & SHP PARSER (Pure JS, supports UTF-8 & Big5) ====================
  function decodeBytes(uint8, preferredEncoding) {
    if (preferredEncoding && preferredEncoding.toLowerCase().includes("big5")) {
      try {
        return new TextDecoder("big5").decode(uint8).replace(/\0/g, "").trim();
      } catch (_) {}
    }
    try {
      return new TextDecoder("utf-8", { fatal: true }).decode(uint8).replace(/\0/g, "").trim();
    } catch (_) {
      try {
        return new TextDecoder("big5").decode(uint8).replace(/\0/g, "").trim();
      } catch (e2) {
        return new TextDecoder("utf-8").decode(uint8).replace(/\0/g, "").trim();
      }
    }
  }

  function parseDbfBuffer(buf, cpgText) {
    const dv = new DataView(buf);
    const u8 = new Uint8Array(buf);
    const numRec = dv.getUint32(4, true);
    const hdrLen = dv.getUint16(8, true);
    const recLen = dv.getUint16(10, true);
    const ldid = u8[29];
    const enc =
      (cpgText && cpgText.trim()) ||
      (ldid === 0x4d || ldid === 0x78 ? "big5" : "");

    const fields = [];
    let offset = 32;
    while (offset + 32 <= hdrLen && u8[offset] !== 0x0d) {
      const nameBytes = u8.subarray(offset, offset + 11);
      const zeroIdx = nameBytes.indexOf(0);
      const cleanNameBytes = zeroIdx >= 0 ? nameBytes.subarray(0, zeroIdx) : nameBytes;
      const fname = decodeBytes(cleanNameBytes, enc);
      const ftype = String.fromCharCode(u8[offset + 11]);
      const flen = u8[offset + 16];
      fields.push({ name: fname, type: ftype, len: flen });
      offset += 32;
    }

    const rows = [];
    let pos = hdrLen;
    for (let i = 0; i < numRec; i++) {
      if (pos + recLen > buf.byteLength) break;
      const deleted = u8[pos] === 0x2a;
      let fpos = pos + 1;
      const row = {};
      for (const f of fields) {
        const slice = u8.subarray(fpos, fpos + f.len);
        const valStr = decodeBytes(slice, enc);
        if (f.type === "N" || f.type === "F") {
          const num = Number(valStr);
          row[f.name] = valStr !== "" && isFinite(num) ? num : valStr;
        } else {
          row[f.name] = valStr;
        }
        fpos += f.len;
      }
      if (!deleted) rows.push(row);
      pos += recLen;
    }
    return rows;
  }

  function parseShpBuffer(shpBuf, dbfRows, srcEpsg, fallbackCrsKey) {
    const dv = new DataView(shpBuf);
    const xmin = dv.getFloat64(36, true);
    const ymin = dv.getFloat64(44, true);
    const resolvedEpsg = srcEpsg || guessEpsgFromSampleXY(xmin, ymin, fallbackCrsKey);

    const features = [];
    let offset = 100;
    let recIdx = 0;

    while (offset + 8 <= shpBuf.byteLength) {
      const contentWords = dv.getInt32(offset + 4, false); // big-endian 16-bit words
      const contentBytes = contentWords * 2;
      offset += 8;
      if (offset + contentBytes > shpBuf.byteLength || contentBytes < 4) break;

      const stype = dv.getInt32(offset, true);
      const props = (dbfRows && dbfRows[recIdx]) || { FID: recIdx };
      recIdx++;

      if (stype === 1 || stype === 11 || stype === 21) {
        const x = dv.getFloat64(offset + 4, true);
        const y = dv.getFloat64(offset + 12, true);
        features.push({
          type: "Feature",
          properties: props,
          geometry: { type: "Point", coordinates: toWgs84(x, y, resolvedEpsg) },
        });
      } else if (stype === 8 || stype === 18 || stype === 28) {
        const numPts = dv.getInt32(offset + 36, true);
        const coords = [];
        for (let i = 0; i < numPts; i++) {
          const px = dv.getFloat64(offset + 40 + i * 16, true);
          const py = dv.getFloat64(offset + 48 + i * 16, true);
          coords.push(toWgs84(px, py, resolvedEpsg));
        }
        features.push({
          type: "Feature",
          properties: props,
          geometry: { type: "MultiPoint", coordinates: coords },
        });
      } else if (
        stype === 3 || stype === 13 || stype === 23 ||
        stype === 5 || stype === 15 || stype === 25
      ) {
        const numParts = dv.getInt32(offset + 36, true);
        const numPoints = dv.getInt32(offset + 40, true);
        const parts = [];
        for (let p = 0; p < numParts; p++) {
          parts.push(dv.getInt32(offset + 44 + p * 4, true));
        }
        const ptsStart = offset + 44 + numParts * 4;
        const rings = [];
        for (let p = 0; p < numParts; p++) {
          const startIdx = parts[p];
          const endIdx = p + 1 < numParts ? parts[p + 1] : numPoints;
          const ring = [];
          for (let i = startIdx; i < endIdx; i++) {
            const px = dv.getFloat64(ptsStart + i * 16, true);
            const py = dv.getFloat64(ptsStart + i * 16 + 8, true);
            ring.push(toWgs84(px, py, resolvedEpsg));
          }
          if (ring.length > 0) rings.push(ring);
        }
        const isPoly = stype === 5 || stype === 15 || stype === 25;
        if (rings.length > 0) {
          features.push({
            type: "Feature",
            properties: props,
            geometry: isPoly
              ? { type: "Polygon", coordinates: rings }
              : rings.length === 1
              ? { type: "LineString", coordinates: rings[0] }
              : { type: "MultiLineString", coordinates: rings },
          });
        }
      }

      offset += contentBytes;
    }

    return {
      geojson: { type: "FeatureCollection", features },
      detectedEpsg: resolvedEpsg,
    };
  }

  // ==================== KML / KMZ PARSER (Vectors + GroundOverlay Rasters) ====================
  function parseKmlCoords(coordText) {
    return coordText
      .trim()
      .split(/\s+/)
      .map((tuple) => {
        const parts = tuple.split(",").map(Number);
        return parts.length >= 2 && isFinite(parts[0]) && isFinite(parts[1])
          ? [parts[0], parts[1]]
          : null;
      })
      .filter(Boolean);
  }

  function extractKmlGeom(parentEl) {
    const geoms = [];
    const pts = parentEl.getElementsByTagName("Point");
    for (let i = 0; i < pts.length; i++) {
      const cEl = pts[i].getElementsByTagName("coordinates")[0];
      if (cEl) {
        const c = parseKmlCoords(cEl.textContent);
        if (c[0]) geoms.push({ type: "Point", coordinates: c[0] });
      }
    }
    const lines = parentEl.getElementsByTagName("LineString");
    for (let i = 0; i < lines.length; i++) {
      const cEl = lines[i].getElementsByTagName("coordinates")[0];
      if (cEl) {
        const c = parseKmlCoords(cEl.textContent);
        if (c.length >= 2) geoms.push({ type: "LineString", coordinates: c });
      }
    }
    const polys = parentEl.getElementsByTagName("Polygon");
    for (let i = 0; i < polys.length; i++) {
      const rings = [];
      const outer = polys[i].getElementsByTagName("outerBoundaryIs")[0];
      if (outer) {
        const cEl = outer.getElementsByTagName("coordinates")[0];
        if (cEl) {
          const r = parseKmlCoords(cEl.textContent);
          if (r.length >= 3) rings.push(r);
        }
      }
      const inners = polys[i].getElementsByTagName("innerBoundaryIs");
      for (let j = 0; j < inners.length; j++) {
        const cEl = inners[j].getElementsByTagName("coordinates")[0];
        if (cEl) {
          const r = parseKmlCoords(cEl.textContent);
          if (r.length >= 3) rings.push(r);
        }
      }
      if (rings.length > 0) geoms.push({ type: "Polygon", coordinates: rings });
    }
    if (geoms.length === 0) return null;
    if (geoms.length === 1) return geoms[0];
    return { type: "GeometryCollection", geometries: geoms };
  }

  async function parseKmlText(kmlText, zipAssetResolver) {
    const xml = new DOMParser().parseFromString(kmlText, "text/xml");
    const features = [];
    const groundOverlays = [];

    const placemarks = xml.getElementsByTagName("Placemark");
    for (let i = 0; i < placemarks.length; i++) {
      const pm = placemarks[i];
      const name = pm.getElementsByTagName("name")[0]?.textContent?.trim() || `KML圖徵 #${i + 1}`;
      const desc = pm.getElementsByTagName("description")[0]?.textContent?.trim() || "";
      const props = { 名稱: name };
      if (desc) props["說明"] = desc.replace(/<[^>]+>/g, " ").trim().slice(0, 240);

      const simpleDatas = pm.getElementsByTagName("SimpleData");
      for (let s = 0; s < simpleDatas.length; s++) {
        const k = simpleDatas[s].getAttribute("name");
        if (k) props[k] = simpleDatas[s].textContent.trim();
      }
      const datas = pm.getElementsByTagName("Data");
      for (let d = 0; d < datas.length; d++) {
        const k = datas[d].getAttribute("name");
        const v = datas[d].getElementsByTagName("value")[0]?.textContent?.trim();
        if (k && v !== undefined) props[k] = v;
      }

      const geom = extractKmlGeom(pm);
      if (geom) {
        features.push({ type: "Feature", properties: props, geometry: geom });
      }
    }

    const gos = xml.getElementsByTagName("GroundOverlay");
    for (let i = 0; i < gos.length; i++) {
      const go = gos[i];
      const name = go.getElementsByTagName("name")[0]?.textContent?.trim() || `KML影像套疊 #${i + 1}`;
      const href = go.getElementsByTagName("Icon")[0]?.getElementsByTagName("href")[0]?.textContent?.trim();
      const box = go.getElementsByTagName("LatLonBox")[0];
      if (href && box) {
        const north = parseFloat(box.getElementsByTagName("north")[0]?.textContent);
        const south = parseFloat(box.getElementsByTagName("south")[0]?.textContent);
        const east = parseFloat(box.getElementsByTagName("east")[0]?.textContent);
        const west = parseFloat(box.getElementsByTagName("west")[0]?.textContent);
        if ([north, south, east, west].every(isFinite)) {
          let imgUrl = href;
          if (zipAssetResolver && !/^https?:\/\//i.test(href)) {
            const resolved = await zipAssetResolver(href);
            if (resolved) imgUrl = resolved;
          }
          groundOverlays.push({
            name,
            imageUrl: imgUrl,
            bounds: [
              [south, west],
              [north, east],
            ],
          });
        }
      }
    }

    return {
      geojson: { type: "FeatureCollection", features },
      groundOverlays,
      detectedEpsg: "EPSG:4326",
    };
  }

  // ==================== GEOTIFF & ENVI .IMG RASTER RENDERER ====================
  function percentileStretchBand(bandArr, nodataVal) {
    const samples = [];
    const step = Math.max(1, Math.floor(bandArr.length / 25000));
    for (let i = 0; i < bandArr.length; i += step) {
      const v = bandArr[i];
      if (!isFinite(v) || v === 0 || (nodataVal !== null && v === nodataVal)) continue;
      samples.push(v);
    }
    if (samples.length === 0) return { min: 0, max: 255 };
    samples.sort((a, b) => a - b);
    const p2 = samples[Math.floor(samples.length * 0.02)];
    const p98 = samples[Math.floor(samples.length * 0.98)];
    return { min: p2, max: p98 > p2 ? p98 : p2 + 1 };
  }

  async function parseGeoTiffBuffer(arrayBuf, worldFileText, userCrsChoice) {
    if (!window.GeoTIFF) {
      throw new Error("GeoTIFF 解析元件尚未載入完成，請稍候重試。");
    }
    const tiff = await window.GeoTIFF.fromArrayBuffer(arrayBuf);
    const image = await tiff.getImage();
    const origW = image.getWidth();
    const origH = image.getHeight();
    const scale = Math.min(1, 1800 / Math.max(origW, origH));
    const w = Math.max(1, Math.round(origW * scale));
    const h = Math.max(1, Math.round(origH * scale));

    let epsg = userCrsChoice && userCrsChoice !== "AUTO" ? crsKeyToEpsg(userCrsChoice) : null;
    if (!epsg) {
      const gk = image.getGeoKeys() || {};
      const code = gk.ProjectedCSTypeGeoKey || gk.GeographicTypeGeoKey;
      if (code === 3826) epsg = "EPSG:3826";
      else if (code === 3828) epsg = "EPSG:3828";
      else if (code === 3857 || code === 900913) epsg = "EPSG:3857";
      else if (code === 4326) epsg = "EPSG:4326";
    }

    let bbox = null;
    if (worldFileText) {
      const nums = worldFileText.trim().split(/\s+/).map(Number);
      if (nums.length >= 6 && nums.every(isFinite)) {
        const [A, , , E, C, F] = nums;
        const minX = C - A * 0.5;
        const maxY = F - E * 0.5;
        const maxX = minX + A * origW;
        const minY = maxY + E * origH;
        bbox = [Math.min(minX, maxX), Math.min(minY, maxY), Math.max(minX, maxX), Math.max(minY, maxY)];
      }
    }
    if (!bbox) {
      try {
        bbox = image.getBoundingBox();
      } catch (_) {}
    }
    if (!bbox || bbox.length < 4) {
      throw new Error("此 TIF 缺少空間座標標籤（GeoKeys / TFW 世界檔），請一併選取 .tfw/.wld 世界檔或改用標準 GeoTIFF。");
    }

    if (!epsg) {
      epsg = guessEpsgFromSampleXY(bbox[0], bbox[1], "TWD97");
    }

    const sw = toWgs84(bbox[0], bbox[1], epsg);
    const ne = toWgs84(bbox[2], bbox[3], epsg);
    const nw = toWgs84(bbox[0], bbox[3], epsg);
    const se = toWgs84(bbox[2], bbox[1], epsg);
    const minLat = Math.min(sw[1], ne[1], nw[1], se[1]);
    const maxLat = Math.max(sw[1], ne[1], nw[1], se[1]);
    const minLng = Math.min(sw[0], ne[0], nw[0], se[0]);
    const maxLng = Math.max(sw[0], ne[0], nw[0], se[0]);

    const rasters = await image.readRasters({ width: w, height: h, interleave: false });
    const nodata = image.getGDALNoData();
    const numBands = rasters.length;
    const isByte = rasters[0] instanceof Uint8Array;

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    const imgData = ctx.createImageData(w, h);
    const out = imgData.data;

    if (numBands >= 3) {
      const bR = rasters[0];
      const bG = rasters[1];
      const bB = rasters[2];
      const bA = numBands >= 4 && isByte ? rasters[3] : null;
      const stR = isByte ? { min: 0, max: 255 } : percentileStretchBand(bR, nodata);
      const stG = isByte ? { min: 0, max: 255 } : percentileStretchBand(bG, nodata);
      const stB = isByte ? { min: 0, max: 255 } : percentileStretchBand(bB, nodata);

      for (let i = 0; i < w * h; i++) {
        const r0 = bR[i], g0 = bG[i], b0 = bB[i];
        if ((r0 === 0 && g0 === 0 && b0 === 0) || (nodata !== null && r0 === nodata)) {
          out[i * 4 + 3] = 0;
          continue;
        }
        out[i * 4] = Math.max(0, Math.min(255, Math.round(((r0 - stR.min) / (stR.max - stR.min)) * 255)));
        out[i * 4 + 1] = Math.max(0, Math.min(255, Math.round(((g0 - stG.min) / (stG.max - stG.min)) * 255)));
        out[i * 4 + 2] = Math.max(0, Math.min(255, Math.round(((b0 - stB.min) / (stB.max - stB.min)) * 255)));
        out[i * 4 + 3] = bA ? bA[i] : 255;
      }
    } else {
      const b0 = rasters[0];
      const st = isByte ? { min: 0, max: 255 } : percentileStretchBand(b0, nodata);
      for (let i = 0; i < w * h; i++) {
        const v0 = b0[i];
        if (!isFinite(v0) || (nodata !== null && v0 === nodata) || (!isByte && v0 <= -9990)) {
          out[i * 4 + 3] = 0;
          continue;
        }
        const g = Math.max(0, Math.min(255, Math.round(((v0 - st.min) / (st.max - st.min)) * 255)));
        out[i * 4] = g;
        out[i * 4 + 1] = g;
        out[i * 4 + 2] = g;
        out[i * 4 + 3] = 255;
      }
    }

    ctx.putImageData(imgData, 0, 0);
    return {
      dataUrl: canvas.toDataURL("image/png"),
      bounds: [
        [minLat, minLng],
        [maxLat, maxLng],
      ],
      detectedEpsg: epsg,
      dimensions: `${origW}×${origH}（${numBands} 波段）`,
    };
  }

  function parseEnviImgBuffer(imgBuf, hdrText, userCrsChoice) {
    const getVal = (key) => {
      const m = hdrText.match(new RegExp(key + "\\s*=\\s*(\\{[^}]+\\}|[^\\r\\n]+)", "i"));
      return m ? m[1].trim() : null;
    };
    const samples = parseInt(getVal("samples"), 10);
    const lines = parseInt(getVal("lines"), 10);
    const bands = parseInt(getVal("bands") || "1", 10);
    const dtype = parseInt(getVal("data type") || "1", 10);
    const interleave = (getVal("interleave") || "bsq").toLowerCase();
    const mapInfoRaw = getVal("map info");
    if (!samples || !lines || !mapInfoRaw) {
      throw new Error("ENVI .hdr 缺少 samples、lines 或 map info 座標範圍欄位。");
    }
    const mp = mapInfoRaw.replace(/[{}]/g, "").split(",").map((s) => s.trim());
    const refX = parseFloat(mp[1]);
    const refY = parseFloat(mp[2]);
    const eastX = parseFloat(mp[3]);
    const northY = parseFloat(mp[4]);
    const dx = Math.abs(parseFloat(mp[5]));
    const dy = Math.abs(parseFloat(mp[6]));
    const minX = eastX - (refX - 1) * dx;
    const maxY = northY + (refY - 1) * dy;
    const maxX = minX + samples * dx;
    const minY = maxY - lines * dy;

    let epsg = userCrsChoice && userCrsChoice !== "AUTO" ? crsKeyToEpsg(userCrsChoice) : null;
    if (!epsg) {
      epsg = detectEpsgFromPrjText(hdrText) || guessEpsgFromSampleXY(minX, minY, "TWD97");
    }

    let typed;
    if (dtype === 1) typed = new Uint8Array(imgBuf);
    else if (dtype === 2) typed = new Int16Array(imgBuf);
    else if (dtype === 12) typed = new Uint16Array(imgBuf);
    else if (dtype === 4) typed = new Float32Array(imgBuf);
    else throw new Error(`不支援的 ENVI 數值型別 (data type=${dtype})，請於 ArcMap 轉存為 GeoTIFF (.tif)。`);

    const scale = Math.min(1, 1600 / Math.max(samples, lines));
    const w = Math.max(1, Math.round(samples * scale));
    const h = Math.max(1, Math.round(lines * scale));
    const pixTotal = samples * lines;

    const readPixelBand = (b, col, row) => {
      if (interleave === "bip") return typed[(row * samples + col) * bands + b];
      if (interleave === "bil") return typed[row * samples * bands + b * samples + col];
      return typed[b * pixTotal + row * samples + col];
    };

    const extractBandSampled = (b) => {
      const arr = new Float32Array(w * h);
      for (let r = 0; r < h; r++) {
        const srcR = Math.min(lines - 1, Math.floor(r / scale));
        for (let c = 0; c < w; c++) {
          const srcC = Math.min(samples - 1, Math.floor(c / scale));
          arr[r * w + c] = readPixelBand(b, srcC, srcR);
        }
      }
      return arr;
    };

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    const imgData = ctx.createImageData(w, h);
    const out = imgData.data;

    if (bands >= 3) {
      const bR = extractBandSampled(0);
      const bG = extractBandSampled(1);
      const bB = extractBandSampled(2);
      const stR = percentileStretchBand(bR, 0);
      const stG = percentileStretchBand(bG, 0);
      const stB = percentileStretchBand(bB, 0);
      for (let i = 0; i < w * h; i++) {
        if (bR[i] === 0 && bG[i] === 0 && bB[i] === 0) {
          out[i * 4 + 3] = 0;
          continue;
        }
        out[i * 4] = Math.max(0, Math.min(255, Math.round(((bR[i] - stR.min) / (stR.max - stR.min)) * 255)));
        out[i * 4 + 1] = Math.max(0, Math.min(255, Math.round(((bG[i] - stG.min) / (stG.max - stG.min)) * 255)));
        out[i * 4 + 2] = Math.max(0, Math.min(255, Math.round(((bB[i] - stB.min) / (stB.max - stB.min)) * 255)));
        out[i * 4 + 3] = 255;
      }
    } else {
      const b0 = extractBandSampled(0);
      const st = percentileStretchBand(b0, 0);
      for (let i = 0; i < w * h; i++) {
        if (b0[i] === 0) {
          out[i * 4 + 3] = 0;
          continue;
        }
        const g = Math.max(0, Math.min(255, Math.round(((b0[i] - st.min) / (st.max - st.min)) * 255)));
        out[i * 4] = g;
        out[i * 4 + 1] = g;
        out[i * 4 + 2] = g;
        out[i * 4 + 3] = 255;
      }
    }

    ctx.putImageData(imgData, 0, 0);
    const sw = toWgs84(minX, minY, epsg);
    const ne = toWgs84(maxX, maxY, epsg);
    return {
      dataUrl: canvas.toDataURL("image/png"),
      bounds: [
        [Math.min(sw[1], ne[1]), Math.min(sw[0], ne[0])],
        [Math.max(sw[1], ne[1]), Math.max(sw[0], ne[0])],
      ],
      detectedEpsg: epsg,
      dimensions: `${samples}×${lines}（ENVI ${bands}波段）`,
    };
  }

  // Unified Multi-File GIS Importer
  async function importGisFiles(fileList, userCrsChoice, manualBounds) {
    const files = Array.from(fileList || []);
    if (files.length === 0) throw new Error("請選擇至少一個圖資檔案。");

    const byExt = {};
    files.forEach((f) => {
      const lower = f.name.toLowerCase();
      if (lower.endsWith(".aux.xml")) byExt["aux.xml"] = f;
      else {
        const ext = lower.split(".").pop();
        byExt[ext] = f;
      }
    });

    const explicitEpsg = userCrsChoice && userCrsChoice !== "AUTO" ? crsKeyToEpsg(userCrsChoice) : null;

    // 1. KMZ Archive
    if (byExt.kmz) {
      const zip = await window.JSZip.loadAsync(await byExt.kmz.arrayBuffer());
      const kmlEntry = Object.values(zip.files).find((zf) => zf.name.toLowerCase().endsWith(".kml"));
      if (!kmlEntry) throw new Error("KMZ 壓縮檔內找不到 .kml 檔案。");
      const kmlText = await kmlEntry.async("string");
      const resolver = async (relPath) => {
        const clean = relPath.replace(/^\.\//, "");
        const hit =
          zip.file(clean) ||
          Object.values(zip.files).find((zf) => zf.name.toLowerCase().endsWith(clean.toLowerCase()));
        if (!hit) return null;
        const blob = await hit.async("blob");
        return URL.createObjectURL(blob);
      };
      const res = await parseKmlText(kmlText, resolver);
      return { kind: "kml", name: byExt.kmz.name, ...res };
    }

    // 2. KML File
    if (byExt.kml) {
      const kmlText = await byExt.kml.text();
      const res = await parseKmlText(kmlText, null);
      return { kind: "kml", name: byExt.kml.name, ...res };
    }

    // 3. GeoJSON / JSON
    if (byExt.geojson || byExt.json) {
      const f = byExt.geojson || byExt.json;
      const gj = JSON.parse(await f.text());
      return {
        kind: "vector",
        name: f.name,
        geojson: gj.type === "FeatureCollection" ? gj : { type: "FeatureCollection", features: [gj] },
        detectedEpsg: "EPSG:4326",
      };
    }

    // 4. ZIP (Shapefile bundle or zipped KML/GeoTIFF)
    if (byExt.zip) {
      const zip = await window.JSZip.loadAsync(await byExt.zip.arrayBuffer());
      const entries = Object.values(zip.files).filter((z) => !z.dir);
      const shpEnt = entries.find((z) => z.name.toLowerCase().endsWith(".shp"));
      if (shpEnt) {
        const base = shpEnt.name.slice(0, -4).toLowerCase();
        const dbfEnt = entries.find((z) => z.name.toLowerCase() === base + ".dbf") || entries.find((z) => z.name.toLowerCase().endsWith(".dbf"));
        const prjEnt = entries.find((z) => z.name.toLowerCase() === base + ".prj") || entries.find((z) => z.name.toLowerCase().endsWith(".prj"));
        const cpgEnt = entries.find((z) => z.name.toLowerCase() === base + ".cpg") || entries.find((z) => z.name.toLowerCase().endsWith(".cpg"));
        const prjTxt = prjEnt ? await prjEnt.async("string") : "";
        const cpgTxt = cpgEnt ? await cpgEnt.async("string") : "";
        const dbfRows = dbfEnt ? parseDbfBuffer(await dbfEnt.async("arraybuffer"), cpgTxt) : null;
        const epsg = explicitEpsg || detectEpsgFromPrjText(prjTxt);
        const parsed = parseShpBuffer(await shpEnt.async("arraybuffer"), dbfRows, epsg, userCrsChoice);
        return { kind: "vector", name: byExt.zip.name, ...parsed };
      }
      const tifEnt = entries.find((z) => /\.(tif|tiff)$/i.test(z.name));
      if (tifEnt) {
        const wldEnt = entries.find((z) => /\.(tfw|wld)$/i.test(z.name));
        const wldTxt = wldEnt ? await wldEnt.async("string") : "";
        const parsed = await parseGeoTiffBuffer(await tifEnt.async("arraybuffer"), wldTxt, userCrsChoice);
        return { kind: "raster", name: tifEnt.name, ...parsed };
      }
      throw new Error("ZIP 壓縮檔內未找到 .shp 或 .tif 圖資檔案。");
    }

    // 5. Loose Shapefile (.shp + optional .dbf, .prj, .cpg selected together)
    if (byExt.shp) {
      const prjTxt = byExt.prj ? await byExt.prj.text() : "";
      const cpgTxt = byExt.cpg ? await byExt.cpg.text() : "";
      const dbfRows = byExt.dbf ? parseDbfBuffer(await byExt.dbf.arrayBuffer(), cpgTxt) : null;
      const epsg = explicitEpsg || detectEpsgFromPrjText(prjTxt);
      const parsed = parseShpBuffer(await byExt.shp.arrayBuffer(), dbfRows, epsg, userCrsChoice);
      return { kind: "vector", name: byExt.shp.name, ...parsed };
    }

    // 6. GeoTIFF (.tif / .tiff + optional .tfw / .wld)
    if (byExt.tif || byExt.tiff) {
      const f = byExt.tif || byExt.tiff;
      const wldFile = byExt.tfw || byExt.wld;
      const wldTxt = wldFile ? await wldFile.text() : "";
      const parsed = await parseGeoTiffBuffer(await f.arrayBuffer(), wldTxt, userCrsChoice);
      return { kind: "raster", name: f.name, ...parsed };
    }

    // 7. Satellite .IMG (ENVI .img + .hdr OR ERDAS IMAGINE HFA .img diagnostic)
    if (byExt.img) {
      const buf = await byExt.img.arrayBuffer();
      const headAscii = new TextDecoder("ascii").decode(new Uint8Array(buf.slice(0, 32)));
      if (headAscii.startsWith("EHFA_HEADER_TAG")) {
        throw new Error(
          "偵測到 ArcMap / ERDAS IMAGINE 專屬壓縮格式 (.img HFA)。瀏覽器端無專有小波解碼器，建議：(1) 於 ArcMap 右鍵該影像 → Data → Export Data，格式選「TIFF (.tif)」即可直接匯入本圖台精準套疊；或 (2) 點擊本圖台「匯出 ArcMap Shapefile (.zip)」將所有違規點與多邊形直接拉進 ArcMap 疊合該 .img 衛星影像！"
        );
      }
      if (byExt.hdr) {
        const hdrTxt = await byExt.hdr.text();
        const parsed = parseEnviImgBuffer(buf, hdrTxt, userCrsChoice);
        return { kind: "raster", name: byExt.img.name, ...parsed };
      }
      throw new Error("匯入 ENVI 衛星影像 .img 時，請同時選取同名的 .hdr 標頭檔；若為 ArcMap ERDAS .img，請於 ArcMap 轉出為 GeoTIFF (.tif) 後匯入。");
    }

    // 8. Standard Raster Image (.png / .jpg / .jpeg / .webp) + World File (.pgw / .jgw / .wld) or Manual Bounds
    const imgFile = byExt.png || byExt.jpg || byExt.jpeg || byExt.webp;
    if (imgFile) {
      const dataUrl = URL.createObjectURL(imgFile);
      const dims = await new Promise((resolve, reject) => {
        const im = new Image();
        im.onload = () => resolve({ w: im.naturalWidth, h: im.naturalHeight });
        im.onerror = () => reject(new Error("影像讀取失敗"));
        im.src = dataUrl;
      });

      const wldFile = byExt.jgw || byExt.pgw || byExt.wld || byExt.tfw;
      const epsg = explicitEpsg || "EPSG:3826";
      let bounds = null;

      if (wldFile) {
        const nums = (await wldFile.text()).trim().split(/\s+/).map(Number);
        if (nums.length >= 6 && nums.every(isFinite)) {
          const [A, , , E, C, F] = nums;
          const minX = C - A * 0.5;
          const maxY = F - E * 0.5;
          const maxX = minX + A * dims.w;
          const minY = maxY + E * dims.h;
          const realEpsg = explicitEpsg || guessEpsgFromSampleXY(minX, minY, "TWD97");
          const sw = toWgs84(Math.min(minX, maxX), Math.min(minY, maxY), realEpsg);
          const ne = toWgs84(Math.max(minX, maxX), Math.max(minY, maxY), realEpsg);
          bounds = [
            [sw[1], sw[0]],
            [ne[1], ne[0]],
          ];
        }
      } else if (manualBounds && [manualBounds.west, manualBounds.south, manualBounds.east, manualBounds.north].every(isFinite)) {
        const realEpsg = explicitEpsg || guessEpsgFromSampleXY(manualBounds.west, manualBounds.south, "TWD97");
        const sw = toWgs84(manualBounds.west, manualBounds.south, realEpsg);
        const ne = toWgs84(manualBounds.east, manualBounds.north, realEpsg);
        bounds = [
          [Math.min(sw[1], ne[1]), Math.min(sw[0], ne[0])],
          [Math.max(sw[1], ne[1]), Math.max(sw[0], ne[0])],
        ];
      }

      if (!bounds) {
        throw new Error("匯入一般圖片 (.jpg/.png) 請一併選取世界座標檔 (.jgw/.pgw/.wld)，或在下方填寫影像四角座標範圍。");
      }

      return {
        kind: "raster",
        name: imgFile.name,
        dataUrl,
        bounds,
        detectedEpsg: epsg,
        dimensions: `${dims.w}×${dims.h}`,
      };
    }

    throw new Error("不支援的檔案格式。請選擇 .shp(含.dbf/.prj或.zip)、.kml、.kmz、.tif(GeoTIFF)、.img(+.hdr) 或 .geojson。");
  }

  // ==================== ARCMAP SHAPEFILE (.ZIP) BINARY WRITER ====================
  function buildDbfBinary(records, fieldSpecs) {
    const enc = new TextEncoder();
    const numRec = records.length;
    const hdrLen = 32 + fieldSpecs.length * 32 + 1;
    const recLen = 1 + fieldSpecs.reduce((acc, f) => acc + f.len, 0);
    const buf = new ArrayBuffer(hdrLen + numRec * recLen + 1);
    const u8 = new Uint8Array(buf);
    const dv = new DataView(buf);

    u8[0] = 0x03;
    const now = new Date();
    u8[1] = now.getFullYear() - 1900;
    u8[2] = now.getMonth() + 1;
    u8[3] = now.getDate();
    dv.setUint32(4, numRec, true);
    dv.setUint16(8, hdrLen, true);
    dv.setUint16(10, recLen, true);

    let off = 32;
    fieldSpecs.forEach((f) => {
      const nb = enc.encode(f.name.slice(0, 10));
      u8.set(nb, off);
      u8[off + 11] = f.type.charCodeAt(0);
      u8[off + 16] = f.len;
      u8[off + 17] = f.dec || 0;
      off += 32;
    });
    u8[off] = 0x0d;

    let pos = hdrLen;
    records.forEach((rec) => {
      u8[pos] = 0x20; // active record
      let fpos = pos + 1;
      fieldSpecs.forEach((f) => {
        u8.fill(0x20, fpos, fpos + f.len);
        const rawVal = rec[f.name] ?? "";
        if (f.type === "N") {
          const s =
            f.dec > 0
              ? Number(rawVal || 0).toFixed(f.dec)
              : String(Math.round(Number(rawVal || 0)));
          const sb = enc.encode(s.slice(0, f.len));
          u8.set(sb, fpos + Math.max(0, f.len - sb.length));
        } else {
          let bytes = enc.encode(String(rawVal));
          if (bytes.length > f.len) {
            // Safe UTF-8 truncation at char boundary
            let str = String(rawVal);
            while (bytes.length > f.len && str.length > 0) {
              str = str.slice(0, -1);
              bytes = enc.encode(str);
            }
          }
          u8.set(bytes, fpos);
        }
        fpos += f.len;
      });
      pos += recLen;
    });
    u8[pos] = 0x1a;
    return buf;
  }

  function buildPointShpShx(pointsXY) {
    const n = pointsXY.length;
    const shpBytes = 100 + n * 28;
    const shxBytes = 100 + n * 8;
    const shpBuf = new ArrayBuffer(shpBytes);
    const shxBuf = new ArrayBuffer(shxBytes);
    const shpDv = new DataView(shpBuf);
    const shxDv = new DataView(shxBuf);

    let xmin = Infinity, ymin = Infinity, xmax = -Infinity, ymax = -Infinity;
    pointsXY.forEach(([x, y]) => {
      if (x < xmin) xmin = x;
      if (y < ymin) ymin = y;
      if (x > xmax) xmax = x;
      if (y > ymax) ymax = y;
    });
    if (!isFinite(xmin)) {
      xmin = ymin = xmax = ymax = 0;
    }

    [
      [shpDv, shpBytes / 2],
      [shxDv, shxBytes / 2],
    ].forEach(([dv, wordLen]) => {
      dv.setInt32(0, 9994, false);
      dv.setInt32(24, wordLen, false);
      dv.setInt32(28, 1000, true);
      dv.setInt32(32, 1, true);
      dv.setFloat64(36, xmin, true);
      dv.setFloat64(44, ymin, true);
      dv.setFloat64(52, xmax, true);
      dv.setFloat64(60, ymax, true);
    });

    let shpOff = 100;
    let shxOff = 100;
    pointsXY.forEach(([x, y], idx) => {
      shxDv.setInt32(shxOff, shpOff / 2, false);
      shxDv.setInt32(shxOff + 4, 10, false);
      shxOff += 8;

      shpDv.setInt32(shpOff, idx + 1, false);
      shpDv.setInt32(shpOff + 4, 10, false); // 20 bytes = 10 words
      shpDv.setInt32(shpOff + 8, 1, true);   // Point
      shpDv.setFloat64(shpOff + 12, x, true);
      shpDv.setFloat64(shpOff + 20, y, true);
      shpOff += 28;
    });

    return { shpBuf, shxBuf };
  }

  function ensureClockwiseRing(ringXY) {
    const pts = ringXY.slice();
    const first = pts[0];
    const last = pts[pts.length - 1];
    if (first[0] !== last[0] || first[1] !== last[1]) {
      pts.push([first[0], first[1]]);
    }
    // Signed area in planar coordinates: negative = clockwise
    let area2 = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      area2 += pts[i][0] * pts[i + 1][1] - pts[i + 1][0] * pts[i][1];
    }
    if (area2 > 0) pts.reverse();
    return pts;
  }

  function buildPolygonShpShx(ringsXY) {
    const closedRings = ringsXY.map(ensureClockwiseRing);
    let totalContentBytes = 0;
    closedRings.forEach((r) => {
      totalContentBytes += 8 + 44 + 4 + r.length * 16;
    });

    const shpBytes = 100 + totalContentBytes;
    const shxBytes = 100 + closedRings.length * 8;
    const shpBuf = new ArrayBuffer(shpBytes);
    const shxBuf = new ArrayBuffer(shxBytes);
    const shpDv = new DataView(shpBuf);
    const shxDv = new DataView(shxBuf);

    let xmin = Infinity, ymin = Infinity, xmax = -Infinity, ymax = -Infinity;
    closedRings.forEach((r) => {
      r.forEach(([x, y]) => {
        if (x < xmin) xmin = x;
        if (y < ymin) ymin = y;
        if (x > xmax) xmax = x;
        if (y > ymax) ymax = y;
      });
    });
    if (!isFinite(xmin)) xmin = ymin = xmax = ymax = 0;

    [
      [shpDv, shpBytes / 2],
      [shxDv, shxBytes / 2],
    ].forEach(([dv, wordLen]) => {
      dv.setInt32(0, 9994, false);
      dv.setInt32(24, wordLen, false);
      dv.setInt32(28, 1000, true);
      dv.setInt32(32, 5, true);
      dv.setFloat64(36, xmin, true);
      dv.setFloat64(44, ymin, true);
      dv.setFloat64(52, xmax, true);
      dv.setFloat64(60, ymax, true);
    });

    let shpOff = 100;
    let shxOff = 100;
    closedRings.forEach((ring, idx) => {
      let rxmin = Infinity, rymin = Infinity, rxmax = -Infinity, rymax = -Infinity;
      ring.forEach(([x, y]) => {
        if (x < rxmin) rxmin = x;
        if (y < rymin) rymin = y;
        if (x > rxmax) rxmax = x;
        if (y > rymax) rymax = y;
      });

      const recBytes = 44 + 4 + ring.length * 16;
      const recWords = recBytes / 2;

      shxDv.setInt32(shxOff, shpOff / 2, false);
      shxDv.setInt32(shxOff + 4, recWords, false);
      shxOff += 8;

      shpDv.setInt32(shpOff, idx + 1, false);
      shpDv.setInt32(shpOff + 4, recWords, false);
      shpDv.setInt32(shpOff + 8, 5, true); // Polygon
      shpDv.setFloat64(shpOff + 12, rxmin, true);
      shpDv.setFloat64(shpOff + 20, rymin, true);
      shpDv.setFloat64(shpOff + 28, rxmax, true);
      shpDv.setFloat64(shpOff + 36, rymax, true);
      shpDv.setInt32(shpOff + 44, 1, true); // numParts = 1
      shpDv.setInt32(shpOff + 48, ring.length, true); // numPoints
      shpDv.setInt32(shpOff + 52, 0, true); // parts[0] = 0

      let pOff = shpOff + 56;
      ring.forEach(([x, y]) => {
        shpDv.setFloat64(pOff, x, true);
        shpDv.setFloat64(pOff + 8, y, true);
        pOff += 16;
      });

      shpOff += 8 + recBytes;
    });

    return { shpBuf, shxBuf };
  }

  async function buildArcMapShapefileZip(pointItems, polyChangePoints, crsKey) {
    if (!window.JSZip) throw new Error("JSZip 尚未載入完成");
    const zip = new window.JSZip();
    const prjStr = ESRI_PRJ[crsKey] || ESRI_PRJ.TWD97;
    const isDeg = crsKey === "WGS84";

    const ptSpecs = [
      { name: "TIER", type: "C", len: 28 },
      { name: "ID_NO", type: "C", len: 26 },
      { name: "YEAR", type: "C", len: 12 },
      { name: "DISTRICT", type: "C", len: 16 },
      { name: "VILLAGE", type: "C", len: 24 },
      { name: "SECTION", type: "C", len: 28 },
      { name: "LOT", type: "C", len: 24 },
      { name: "CODE", type: "C", len: 10 },
      { name: "AREA_M2", type: "N", len: 11, dec: 0 },
      { name: "ALL3YR", type: "C", len: 6 },
      { name: "Y113_INFO", type: "C", len: 64 },
      { name: "Y114_INFO", type: "C", len: 64 },
      { name: "Y115_INFO", type: "C", len: 64 },
      { name: "CRS_SYS", type: "C", len: 12 },
      { name: "COORD_X", type: "N", len: 14, dec: isDeg ? 6 : 2 },
      { name: "COORD_Y", type: "N", len: 14, dec: isDeg ? 6 : 2 },
      { name: "DESC_TXT", type: "C", len: 110 },
    ];

    const ptCoords = [];
    const ptAttrs = [];

    pointItems.forEach((it) => {
      let x, y;
      if (crsKey === "TWD97" && it.e97) {
        x = it.e97;
        y = it.n97;
      } else if (crsKey === "TWD67" && it.e67) {
        x = it.e67;
        y = it.n67;
      } else {
        [x, y] = fromWgs84(it.lng, it.lat, crsKey);
      }
      ptCoords.push([x, y]);
      ptAttrs.push({
        TIER: it.tier,
        ID_NO: it.idNo,
        YEAR: it.year,
        DISTRICT: it.district,
        VILLAGE: it.village || "",
        SECTION: it.section || "",
        LOT: it.lot || "",
        CODE: it.code || "",
        AREA_M2: it.area || 0,
        ALL3YR: it.all3Yr ? "YES" : "NO",
        Y113_INFO: it.y113 || "無違規",
        Y114_INFO: it.y114 || "無違規",
        Y115_INFO: it.y115 || "無違規",
        CRS_SYS: crsKey,
        COORD_X: x,
        COORD_Y: y,
        DESC_TXT: it.desc || "",
      });
    });

    const ptBin = buildPointShpShx(ptCoords);
    const ptDbf = buildDbfBinary(ptAttrs, ptSpecs);
    const ptBase = `taoyuan_points_${crsKey}`;
    zip.file(`${ptBase}.shp`, ptBin.shpBuf);
    zip.file(`${ptBase}.shx`, ptBin.shxBuf);
    zip.file(`${ptBase}.dbf`, ptDbf);
    zip.file(`${ptBase}.prj`, prjStr);
    zip.file(`${ptBase}.cpg`, "UTF-8");

    const validPolys = (polyChangePoints || []).filter((cp) => cp.poly && cp.poly.length >= 3);
    if (validPolys.length > 0) {
      const ringsXY = [];
      const polyAttrs = [];
      validPolys.forEach((cp) => {
        const ring = cp.poly.map(([plat, plng]) => fromWgs84(plng, plat, crsKey));
        ringsXY.push(ring);
        const [cx, cy] =
          crsKey === "TWD97"
            ? [cp.e97, cp.n97]
            : crsKey === "TWD67"
            ? [cp.e67, cp.n67]
            : [cp.lng, cp.lat];
        polyAttrs.push({
          TIER: cp.tier,
          ID_NO: cp.origId,
          YEAR: cp.year,
          DISTRICT: cp.district,
          VILLAGE: cp.village || "",
          SECTION: cp.section || "",
          LOT: cp.lot || "",
          CODE: cp.code || "",
          AREA_M2: cp.area || 0,
          ALL3YR: cp.all3Yr ? "YES" : "NO",
          Y113_INFO: cp.y3?.["113"]?.t || "無違規",
          Y114_INFO: cp.y3?.["114"]?.t || "無違規",
          Y115_INFO: cp.y3?.["115"]?.t || "無違規",
          CRS_SYS: crsKey,
          COORD_X: cx,
          COORD_Y: cy,
          DESC_TXT: cp.desc || "",
        });
      });
      const polyBin = buildPolygonShpShx(ringsXY);
      const polyDbf = buildDbfBinary(polyAttrs, ptSpecs);
      const polyBase = `taoyuan_polygons_${crsKey}`;
      zip.file(`${polyBase}.shp`, polyBin.shpBuf);
      zip.file(`${polyBase}.shx`, polyBin.shxBuf);
      zip.file(`${polyBase}.dbf`, polyDbf);
      zip.file(`${polyBase}.prj`, prjStr);
      zip.file(`${polyBase}.cpg`, "UTF-8");
    }

    return await zip.generateAsync({ type: "blob", compression: "DEFLATE" });
  }

  // ==================== GOOGLE EARTH KML WRITER ====================
  function xmlEsc(s) {
    return String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function hexToKmlAbgr(hex, alphaHex) {
    const clean = (hex || "#3A5373").replace("#", "");
    const r = clean.slice(0, 2);
    const g = clean.slice(2, 4);
    const b = clean.slice(4, 6);
    return `${alphaHex || "ff"}${b}${g}${r}`.toLowerCase();
  }

  function buildGoogleEarthKml(groups, polyChangePoints, crsKey, markerColors) {
    const styles = [
      ["sty_case", markerColors.case || "#3A5373"],
      ["sty_t1", markerColors.t1 || "#A63A3A"],
      ["sty_t2", markerColors.t2 || "#C26B38"],
      ["sty_t3", markerColors.t3 || "#B88B32"],
      ["sty_t4", markerColors.t4 || "#4A789C"],
    ]
      .map(
        ([id, col]) => `
    <Style id="${id}">
      <IconStyle>
        <color>${hexToKmlAbgr(col, "ff")}</color>
        <scale>1.05</scale>
        <Icon><href>http://maps.google.com/mapfiles/kml/shapes/placemark_circle.png</href></Icon>
      </IconStyle>
      <LineStyle><color>${hexToKmlAbgr(col, "ff")}</color><width>2.2</width></LineStyle>
      <PolyStyle><color>${hexToKmlAbgr(col, "55")}</color></PolyStyle>
    </Style>`
      )
      .join("");

    const foldersXml = groups
      .map((grp) => {
        const pms = grp.items
          .map((it) => {
            const descHtml = `<![CDATA[
              <div style="font-family:sans-serif;font-size:13px;line-height:1.5">
                <div><b>分類：</b>${it.tier}${it.all3Yr ? "（連續三年違規）" : ""}</div>
                <div><b>行政區／地點：</b>${it.district} ${it.location}</div>
                <div><b>年度／編號：</b>${it.year}｜${it.idNo}</div>
                <div><b>違規代號／面積：</b>${it.codeLabel}｜${(it.area || 0).toLocaleString()} ㎡</div>
                <div><b>座標 (${crsKey})：</b>${it.coordDisplay}</div>
                <hr style="border:none;border-top:1px solid #ccc;margin:6px 0"/>
                <div><b>113年：</b>${it.y113}</div>
                <div><b>114年：</b>${it.y114}</div>
                <div><b>115年：</b>${it.y115}</div>
                <hr style="border:none;border-top:1px solid #ccc;margin:6px 0"/>
                <div>${it.desc}</div>
                ${it.url ? `<div style="margin-top:6px"><a href="${it.url}">開啟案件／查詢連結</a></div>` : ""}
              </div>
            ]]>`;
            return `
      <Placemark>
        <name>${xmlEsc(it.name)}</name>
        <styleUrl>#${grp.styleId}</styleUrl>
        <description>${descHtml}</description>
        <Point><coordinates>${it.lng},${it.lat},0</coordinates></Point>
      </Placemark>`;
          })
          .join("");
        return `
    <Folder>
      <name>${xmlEsc(grp.folderName)} (${grp.items.length})</name>
      ${pms}
    </Folder>`;
      })
      .join("");

    const validPolys = (polyChangePoints || []).filter((cp) => cp.poly && cp.poly.length >= 3);
    let polyFolder = "";
    if (validPolys.length > 0) {
      const polyPms = validPolys
        .map((cp) => {
          const st =
            cp.tier === "違規變異點" ? "sty_t2" : cp.tier === "疑似違規變異點" ? "sty_t3" : "sty_t4";
          const ring = cp.poly.slice();
          if (ring[0][0] !== ring[ring.length - 1][0] || ring[0][1] !== ring[ring.length - 1][1]) {
            ring.push(ring[0]);
          }
          const coordStr = ring.map(([plat, plng]) => `${plng},${plat},0`).join(" ");
          return `
      <Placemark>
        <name>${xmlEsc(`${cp.district}${cp.section}${cp.lot ? cp.lot + "地號" : ""} (${cp.year}年)`)}</name>
        <styleUrl>#${st}</styleUrl>
        <Polygon><outerBoundaryIs><LinearRing><coordinates>${coordStr}</coordinates></LinearRing></outerBoundaryIs></Polygon>
      </Placemark>`;
        })
        .join("");
      polyFolder = `
    <Folder>
      <name>變異範圍多邊形 (${validPolys.length})</name>
      ${polyPms}
    </Folder>`;
    }

    return `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
  <Document>
    <name>桃園坡地近三年變異點與違規案件 (${xmlEsc(crsKey)})</name>
    ${styles}
    ${foldersXml}
    ${polyFolder}
  </Document>
</kml>`;
  }

  // ==================== MICROSOFT EXCEL (.XLSX) WORKBOOK WRITER ====================
  function xlsxColName(colIdx0) {
    let n = colIdx0 + 1;
    let s = "";
    while (n > 0) {
      const rem = (n - 1) % 26;
      s = String.fromCharCode(65 + rem) + s;
      n = Math.floor((n - 1) / 26);
    }
    return s;
  }

  function sanitizeXlsxText(val) {
    // Strip illegal XML 1.0 control chars except TAB, LF, CR
    return String(val ?? "").replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, "");
  }

  function buildWorksheetXml(rows, colWidths, enableAutoFilter) {
    const numCols = colWidths.length;
    const colsXml =
      "<cols>" +
      colWidths
        .map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`)
        .join("") +
      "</cols>";

    const rowsXml = rows
      .map((rCells, rIdx) => {
        const rowNum = rIdx + 1;
        const isHeader = rIdx === 0;
        const htAttr = isHeader ? ' ht="24" customHeight="1"' : "";
        const cellsXml = rCells
          .map((cell, cIdx) => {
            const ref = `${xlsxColName(cIdx)}${rowNum}`;
            if (isHeader) {
              return `<c r="${ref}" s="1" t="inlineStr"><is><t xml:space="preserve">${xmlEsc(
                sanitizeXlsxText(cell)
              )}</t></is></c>`;
            }
            if (cell && typeof cell === "object" && cell.type === "num" && isFinite(cell.v)) {
              const sty = cell.dec ? "4" : "3";
              return `<c r="${ref}" s="${sty}"><v>${cell.v}</v></c>`;
            }
            const rawVal = cell && typeof cell === "object" ? cell.v : cell;
            if (typeof rawVal === "number" && isFinite(rawVal)) {
              const sty = Number.isInteger(rawVal) ? "3" : "4";
              return `<c r="${ref}" s="${sty}"><v>${rawVal}</v></c>`;
            }
            return `<c r="${ref}" s="2" t="inlineStr"><is><t xml:space="preserve">${xmlEsc(
              sanitizeXlsxText(rawVal)
            )}</t></is></c>`;
          })
          .join("");
        return `<row r="${rowNum}"${htAttr}>${cellsXml}</row>`;
      })
      .join("");

    const lastCol = xlsxColName(Math.max(0, numCols - 1));
    const lastRow = Math.max(1, rows.length);
    const autoFilterXml =
      enableAutoFilter && rows.length > 1 ? `<autoFilter ref="A1:${lastCol}${lastRow}"/>` : "";

    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetViews>
    <sheetView workbookViewId="0">
      <pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>
    </sheetView>
  </sheetViews>
  <sheetFormatPr defaultRowHeight="19"/>
  ${colsXml}
  <sheetData>${rowsXml}</sheetData>
  ${autoFilterXml}
</worksheet>`;
  }

  function formatCasesToSheetRows(caseList) {
    const header = [
      "序號",
      "案件編號",
      "行政區域",
      "案件年份",
      "案件名稱",
      "疑似違規或開發行為",
      "完整地段位置",
      "地段",
      "地號",
      "涉及面積(㎡)",
      "資料來源類別",
      "資料來源單位/媒體",
      "案件內容說明",
      "關聯列管違規點備註",
      "案件原始網址",
      "TWD97_X(E)",
      "TWD97_Y(N)",
      "WGS84_緯度(Lat)",
      "WGS84_經度(Lng)",
      "TWD67_X(E)",
      "TWD67_Y(N)",
      "紀錄狀態",
    ];
    const colWidths = [7, 14, 11, 11, 38, 22, 28, 15, 13, 14, 18, 22, 52, 26, 42, 13, 14, 15, 15, 13, 14, 13];
    const rows = [header];

    caseList.forEach((c, idx) => {
      const [e97, n97] =
        c.e97 && c.n97
          ? [Math.round(c.e97), Math.round(c.n97)]
          : fromWgs84(c.lng, c.lat, "TWD97").map(Math.round);
      const [e67, n67] =
        c.e67 && c.n67
          ? [Math.round(c.e67), Math.round(c.n67)]
          : fromWgs84(c.lng, c.lat, "TWD67").map(Math.round);
      const cleanSec = String(c.section || "").replace(/^區.+里/, "");

      rows.push([
        { type: "num", v: idx + 1, dec: false },
        c.id || "",
        c.district || "",
        c.year || "",
        c.title || "",
        c.behaviorLabel || "",
        c.locationLabel || `${c.district || ""} ${cleanSec} ${c.lot || ""}`.trim(),
        cleanSec,
        c.lot || "",
        c.areaM2 ? { type: "num", v: Number(c.areaM2), dec: false } : 0,
        c.sourceType || "",
        c.sourceName || c.sourceType || "",
        c.summary || "",
        c.linkedViolationNote || "",
        c.url || "",
        { type: "num", v: e97, dec: false },
        { type: "num", v: n97, dec: false },
        { type: "num", v: Number(Number(c.lat).toFixed(6)), dec: true },
        { type: "num", v: Number(Number(c.lng).toFixed(6)), dec: true },
        { type: "num", v: e67, dec: false },
        { type: "num", v: n67, dec: false },
        c._statusLabel || "預設蒐集",
      ]);
    });

    return { rows, colWidths };
  }

  async function buildCasesExcelXlsx(allCases, filteredCases, cutoffText) {
    if (!window.JSZip) throw new Error("JSZip 尚未載入完成");
    const zip = new window.JSZip();

    const sheets = [];
    // Sheet 1: 全部相關案件清冊
    const allSpec = formatCasesToSheetRows(allCases);
    sheets.push({
      name: "全部相關案件總表",
      xml: buildWorksheetXml(allSpec.rows, allSpec.colWidths, true),
    });

    // Sheet 2 (optional): 若目前有篩選條件且筆數不同，額外附上目前篩選結果工作表
    if (
      Array.isArray(filteredCases) &&
      filteredCases.length > 0 &&
      filteredCases.length !== allCases.length
    ) {
      const filtSpec = formatCasesToSheetRows(filteredCases);
      sheets.push({
        name: "目前篩選相關案件",
        xml: buildWorksheetXml(filtSpec.rows, filtSpec.colWidths, true),
      });
    }

    // Summary Sheet: 各行政區、年份、來源與行為統計摘要
    const byDist = {};
    const byYear = {};
    const bySrc = {};
    const byBeh = {};
    allCases.forEach((c) => {
      const d = c.district || "未分類";
      const y = c.year || "未標註";
      const s = c.sourceType || "其他";
      const b = c.behaviorLabel || "其他";
      byDist[d] = (byDist[d] || 0) + 1;
      byYear[y] = (byYear[y] || 0) + 1;
      bySrc[s] = (bySrc[s] || 0) + 1;
      byBeh[b] = (byBeh[b] || 0) + 1;
    });

    const sumRows = [["統計維度", "項目名稱", "案件筆數", "備註"]];
    sumRows.push(["總計", "全部相關案件總數", { type: "num", v: allCases.length, dec: false }, cutoffText || ""]);
    Object.entries(byDist)
      .sort((a, b) => b[1] - a[1])
      .forEach(([k, v]) => sumRows.push(["依行政區域", k, { type: "num", v, dec: false }, ""]));
    Object.entries(byYear)
      .sort((a, b) => String(a[0]).localeCompare(String(b[0])))
      .forEach(([k, v]) => sumRows.push(["依案件年份", k, { type: "num", v, dec: false }, ""]));
    Object.entries(bySrc)
      .sort((a, b) => b[1] - a[1])
      .forEach(([k, v]) => sumRows.push(["依資料來源類別", k, { type: "num", v, dec: false }, ""]));
    Object.entries(byBeh)
      .sort((a, b) => b[1] - a[1])
      .forEach(([k, v]) => sumRows.push(["依疑似違規或開發行為", k, { type: "num", v, dec: false }, ""]));

    sheets.push({
      name: "各區與行為統計摘要",
      xml: buildWorksheetXml(sumRows, [22, 34, 14, 38], true),
    });

    const sheetOverrides = sheets
      .map(
        (_, idx) =>
          `<Override PartName="/xl/worksheets/sheet${idx + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
      )
      .join("");

    zip.file(
      "[Content_Types].xml",
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  ${sheetOverrides}
</Types>`
    );

    zip.file(
      "_rels/.rels",
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`
    );

    const wbSheetsXml = sheets
      .map(
        (s, idx) =>
          `<sheet name="${xmlEsc(s.name)}" sheetId="${idx + 1}" r:id="rId${idx + 1}"/>`
      )
      .join("");

    zip.file(
      "xl/workbook.xml",
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>${wbSheetsXml}</sheets>
</workbook>`
    );

    const wbRelsXml =
      sheets
        .map(
          (_, idx) =>
            `<Relationship Id="rId${idx + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${idx + 1}.xml"/>`
        )
        .join("") +
      `<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>`;

    zip.file(
      "xl/_rels/workbook.xml.rels",
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${wbRelsXml}
</Relationships>`
    );

    zip.file(
      "xl/styles.xml",
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="2">
    <numFmt numFmtId="164" formatCode="#,##0"/>
    <numFmt numFmtId="165" formatCode="0.000000"/>
  </numFmts>
  <fonts count="2">
    <font><sz val="11"/><color rgb="FF1F2328"/><name val="Microsoft JhengHei"/></font>
    <font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Microsoft JhengHei"/></font>
  </fonts>
  <fills count="3">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF2F4B6E"/><bgColor indexed="64"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFD0D7DE"/></left>
      <right style="thin"><color rgb="FFD0D7DE"/></right>
      <top style="thin"><color rgb="FFD0D7DE"/></top>
      <bottom style="thin"><color rgb="FFD0D7DE"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
  </cellStyleXfs>
  <cellXfs count="5">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center" wrapText="1"/>
    </xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1">
      <alignment vertical="top" wrapText="1"/>
    </xf>
    <xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="right" vertical="top"/>
    </xf>
    <xf numFmtId="165" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="right" vertical="top"/>
    </xf>
  </cellXfs>
</styleSheet>`
    );

    sheets.forEach((s, idx) => {
      zip.file(`xl/worksheets/sheet${idx + 1}.xml`, s.xml);
    });

    return await zip.generateAsync({
      type: "blob",
      mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      compression: "DEFLATE",
    });
  }

  window.GIS_IO = {
    ESRI_PRJ,
    crsKeyToEpsg,
    toWgs84,
    fromWgs84,
    importGisFiles,
    buildArcMapShapefileZip,
    buildGoogleEarthKml,
    buildCasesExcelXlsx,
  };
})();
