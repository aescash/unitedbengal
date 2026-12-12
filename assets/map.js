/* ═══════════════════════════════════════════════════════════
   UNITED BENGAL — the land in 3D
   MapLibre GL with Terrarium 3D elevation, optional Sentinel-2
   cloudless texture, geoBoundaries national & district shapes,
   OSM Sundarbans & OpenFreeMap rivers, sourced climate & erosion
   overlays, and all 21 units of the founding circle's 2026 vision.

   All data sources and licences are listed on the page.
   No API key is used.
   ═══════════════════════════════════════════════════════════ */

(function () {
  "use strict";

  var stage = document.getElementById("mapStage");
  if (!stage) return;

  var $ = function (id) { return document.getElementById(id); };
  var statusEl = $("mapStatus");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  function setStatus(text) { if (statusEl) statusEl.textContent = text; }

  /* ── capability checks ──────────────────────────────── */
  function webglOK() {
    try {
      var canvas = document.createElement("canvas");
      return !!(window.WebGLRenderingContext &&
        (canvas.getContext("webgl") || canvas.getContext("experimental-webgl")));
    } catch (e) { return false; }
  }

  if (!window.maplibregl) {
    $("mapMissing").hidden = false;
    setStatus("The map library did not load.");
    return;
  }
  if (!webglOK()) {
    $("mapFallback").hidden = false;
    setStatus("WebGL is not available.");
    return;
  }

  /* ── camera presets ─────────────────────────────────── */
  var VIEWS = {
    today: { center: [90.25, 23.5], zoom: 6.55, pitch: 54, bearing: -10 },
    vision: { center: [89.4, 24.1], zoom: 5.15, pitch: 44, bearing: 2 },
    hills: { center: [92.15, 22.35], zoom: 8.1, pitch: 64, bearing: 32 },
    sundarbans: { center: [89.55, 22.02], zoom: 8.4, pitch: 50, bearing: -16 }
  };

  /* ── cities ─────────────────────────────────────────── */
  var CITIES = [
    { name: "Dhaka", coord: [90.4125, 23.8103], role: "Capital" },
    { name: "Chattogram", coord: [91.7832, 22.3569], role: "Port & hills" },
    { name: "Khulna", coord: [89.5403, 22.8456], role: "Southwest delta" },
    { name: "Rajshahi", coord: [88.6042, 24.3745], role: "Padma bank" },
    { name: "Sylhet", coord: [91.8687, 24.8949], role: "Northeast basin" },
    { name: "Barishal", coord: [90.3538, 22.7010], role: "Lower delta" }
  ];

  /* ── major river name labels at overview zooms ──────── */
  var RIVER_LABELS = [
    { name: "Brahmaputra", coord: [91.7, 26.2] },
    { name: "Jamuna", coord: [89.73, 24.65] },
    { name: "Ganges", coord: [87.8, 24.95] },
    { name: "Padma", coord: [89.7, 23.62] },
    { name: "Meghna", coord: [90.75, 23.15] },
    { name: "Surma", coord: [91.65, 24.88] },
    { name: "Karnaphuli", coord: [92.05, 22.46] },
    { name: "Teesta", coord: [89.18, 25.95] }
  ];

  /* ── major geographical regions ─────────────────────── */
  var REGIONS = [
    {
      id: "reg-delta",
      name: "Bengal Delta Plains",
      coord: [89.95, 23.45],
      summary: "Low-lying Holocene floodplain formed by the Ganges–Padma, Brahmaputra–Jamuna and Meghna sediments. Much of the central and southern plain sits within a few metres of sea level."
    },
    {
      id: "reg-sundarbans",
      name: "The Sundarbans",
      coord: [89.48, 22.04],
      summary: "Largest contiguous mangrove forest on earth (~10,000 km², ~60% in Bangladesh). Acts as a living storm-surge buffer and tidal nursery; UNESCO World Heritage Site facing salinity intrusion and sea-level rise."
    },
    {
      id: "reg-cht",
      name: "Chattogram & Chittagong Hill Tracts",
      coord: [92.22, 22.52],
      summary: "Folded north–south Tertiary hill ranges in southeast Bangladesh (Bandarban, Rangamati, Khagrachhari), rising above 900 m along the eastern border and drained by the Karnaphuli, Sangu and Matamuhuri."
    },
    {
      id: "reg-haor",
      name: "Sylhet Haor Basin",
      coord: [91.22, 24.58],
      summary: "Tectonically subsiding northeast depression receiving intense monsoon runoff from the Meghalaya escarpment, forming vast seasonal freshwater wetlands (haors) feeding the Surma–Meghna system."
    },
    {
      id: "reg-barind",
      name: "Barind & Madhupur Tracts",
      coord: [88.65, 24.85],
      summary: "Slightly elevated Pleistocene terraced clay uplands standing above the active Holocene floodplains in northwest and central Bangladesh."
    }
  ];

  /* ── all 21 units of the original artwork ───────────── */
  var UNITS = [
    { id: 1, name: "Bihar", group: "05 · Jharkhand and Bihar plateaus", coord: [85.4, 25.7], setting: "Middle Gangetic alluvial plain south to the Chotanagpur rim, drained by the Ganges, Kosi and Gandak." },
    { id: 2, name: "Jharkhand", group: "05 · Jharkhand and Bihar plateaus", coord: [85.4, 23.6], setting: "Chotanagpur plateau uplands and Damodar–Subarnarekha headwaters west of the Bengal basin." },
    { id: 3, name: "Odisha", group: "06 · Odisha and the Mahanadi mouth", coord: [85.1, 20.9], setting: "Eastern plateau and coastal plain around the Mahanadi delta bordering the western Bay of Bengal." },
    { id: 4, name: "West Bengal", group: "02 · West Bengal", coord: [87.9, 22.9], setting: "Western Bengal delta along the Bhagirathi–Hooghly distributary, from the Darjeeling foothills to the western Sundarbans." },
    { id: 5, name: "Sikkim", group: "03 · North Bengal & Himalayan margin", coord: [88.52, 27.52], setting: "Eastern Himalayan Teesta basin between Nepal and Bhutan, feeding the northern plains of Bengal." },
    { id: 6, name: "Rangpur", group: "03 · North Bengal", coord: [89.2, 25.8], setting: "Northern Teesta–Brahmaputra floodplain and alluvial fan on the northwest margin of Bangladesh." },
    { id: 7, name: "Rajshahi", group: "03 · North Bengal", coord: [88.6, 24.4], setting: "Barind Tract terraces and northern Padma bank along the western river border." },
    { id: 8, name: "Mymensingh", group: "01 · Bengal delta", coord: [90.4, 24.75], setting: "Old Brahmaputra floodplain and Garo foothills border north of the Madhupur Tract." },
    { id: 9, name: "Sylhet", group: "04 · Sylhet and the Barak valley", coord: [91.9, 24.9], setting: "Surma–Kushiyara valley and haor basin below the Shillong plateau." },
    { id: 10, name: "Dhaka", group: "01 · Bengal delta", coord: [90.4, 23.8], setting: "Central delta confluence zone where the Buriganga, Shitalakshya, Padma and Meghna meet." },
    { id: 11, name: "Khulna", group: "01 · Bengal delta", coord: [89.5, 22.8], setting: "Southwest moribund and tidal delta opening into the Sundarbans mangrove coast." },
    { id: 12, name: "Barishal", group: "01 · Bengal delta", coord: [90.4, 22.7], setting: "Active lower delta islands and estuarine channels between the Padma mouth and the Bay of Bengal." },
    { id: 13, name: "Chattogram", group: "01 · Bengal delta", coord: [91.8, 22.3], setting: "Southeast coastal corridor, Karnaphuli port estuary and the Chittagong Hill Tracts." },
    { id: 14, name: "Assam", group: "07 · Assam, Meghalaya and the hill states", coord: [92.9, 26.2], setting: "Brahmaputra and Barak river valleys upstream of the Bangladesh delta." },
    { id: 15, name: "Meghalaya", group: "07 · Assam, Meghalaya and the hill states", coord: [91.4, 25.5], setting: "Shillong plateau escarpment overlooking the Sylhet haor basin and receiving extreme monsoon rainfall." },
    { id: 16, name: "Tripura", group: "08 · Tripura, Mizoram, Manipur, Nagaland", coord: [91.7, 23.9], setting: "North–south folded hills and valleys bordering eastern Bangladesh from Sylhet to Chattogram." },
    { id: 17, name: "Mizoram", group: "08 · Tripura, Mizoram, Manipur, Nagaland", coord: [92.9, 23.2], setting: "Lushai hill ridges east of the Chittagong Hill Tracts draining via the Karnaphuli and Kaladan." },
    { id: 18, name: "Manipur", group: "08 · Tripura, Mizoram, Manipur, Nagaland", coord: [93.9, 24.7], setting: "Eastern highland valley and Loktak basin between the Barak and Chindwin watersheds." },
    { id: 19, name: "Nagaland", group: "08 · Tripura, Mizoram, Manipur, Nagaland", coord: [94.6, 26.1], setting: "Northeastern Patkai–Naga hill ranges bordering upper Assam." },
    { id: 20, name: "Arunachal Pradesh", group: "07 · Assam, Meghalaya and the hill states", coord: [94.7, 28.2], setting: "Eastern Himalayan headwaters of the Siang–Brahmaputra entering the Assam valley." },
    { id: 21, name: "Arakan", group: "08 · Southeast coastal margin", coord: [93.35, 20.15], setting: "Rakhine–Arakan coastal strip and Yoma foothills south of Chattogram along the eastern Bay of Bengal." }
  ];

  /* ── climate & erosion observation markers ──────────── */
  var CLIMATE_STATIONS = [
    {
      id: "slr-hiron",
      name: "Hiron Point",
      coord: [89.46, 21.78],
      rise2050: "+0.25 m",
      rise2100: "+0.76 m",
      extra: "Measured land subsidence adds ~0.12 m by 2100 (relative to 1995–2014 baseline).",
      source: "World Bank Climate Risk Country Profile: Bangladesh (2024); Bangladesh Delta Plan 2100"
    },
    {
      id: "slr-khepupara",
      name: "Khepupara (Kalapara)",
      coord: [90.22, 21.98],
      rise2050: "+0.44 m",
      rise2100: "+1.17 m",
      extra: "Central coast gauge projection under high-emissions scenario; Sidr-strength surge risk expands 53% by 2100.",
      source: "World Bank Climate Risk Country Profile: Bangladesh (2024); Bangladesh Delta Plan 2100"
    },
    {
      id: "slr-sundarbans",
      name: "Eastern Sundarbans",
      coord: [89.85, 22.02],
      rise2050: "Salinity & surge stress",
      rise2100: "+0.53 m subsidence",
      extra: "Sinking delta sediment adds ~0.53 m relative sea-level pressure by 2100 near the eastern mangrove edge.",
      source: "World Bank (2024); UNESCO World Heritage Centre"
    },
    {
      id: "slr-salinity",
      name: "Southwest Salinity Zone",
      coord: [90.15, 22.38],
      rise2050: "17.5%–24% zone",
      rise2100: "17%–21% national risk (1 m)",
      extra: "Coastal area above 1 ppt salinity projected from 10% (2005) to 17.5% (2050 extreme); 5 ppt from 16% to 24%. Patuakhali rice yields already ~40% below national average.",
      source: "GED, Bangladesh Delta Plan 2100 (abridged)"
    }
  ];

  var EROSION_NODES = [
    {
      id: "er-jamuna",
      name: "Jamuna–Padma erosion reach",
      coord: [89.72, 24.42],
      period: "1970–2025",
      stat: "~5,000 ha/yr (1970–2000); ~3,000 ha/yr since",
      detail: "Roughly 200,000 hectares lost over forty years along the braided Jamuna and Padma channels. 127 km of bank protection built with ADB financing; 85 km planned before 2030.",
      source: "ADB, Adaptive Approach to River Erosion Risk Management (2025)"
    },
    {
      id: "er-balance",
      name: "Three-river 50-year balance",
      coord: [89.85, 23.48],
      period: "1973–2023 (5 decades)",
      stat: "1,153 km² net loss (433 km² new char accretion)",
      detail: "Satellite analysis across the Jamuna, Padma and Lower Meghna found ~1,153 km² net land loss after ~433 km² re-emerged as char islands; likely over 2 million people displaced over fifty years.",
      source: "CEGIS satellite analysis, reported in The Daily Star (6 Sept 2026)"
    },
    {
      id: "er-meghna",
      name: "Lower Meghna accretion & islands",
      coord: [90.78, 22.65],
      period: "Ongoing delta dynamics",
      stat: "Simultaneous bank loss & tidal char growth",
      detail: "Combined outflow of the Padma and Meghna continuously reshapes Bhola, Hatiya and Sandwip islands, eroding upstream margins while depositing new alluvial chars southward.",
      source: "ADB (2025); Bangladesh Delta Plan 2100"
    }
  ];

  var COASTAL_DISTRICTS = new Set([
    "Bagerhat", "Barguna", "Barisal", "Bhola", "Chittagong", "Cox's Bazar",
    "Feni", "Jhalokati", "Khulna", "Lakshmipur", "Noakhali", "Patuakhali",
    "Pirojpur", "Satkhira"
  ]);

  function pointCollection(list) {
    return {
      type: "FeatureCollection",
      features: list.map(function (item, idx) {
        return {
          type: "Feature",
          id: item.id != null ? item.id : idx + 1,
          properties: item,
          geometry: { type: "Point", coordinates: item.coord }
        };
      })
    };
  }

  /* ── the style ──────────────────────────────────────── */
  function baseStyle() {
    return {
      version: 8,
      glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
      sources: {
        omt: { type: "vector", url: "https://tiles.openfreemap.org/planet" },
        terrain: {
          type: "raster-dem",
          tiles: ["https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"],
          encoding: "terrarium",
          tileSize: 256,
          maxzoom: 13,
          attribution: "Elevation: NASA SRTM / Terrarium, AWS Open Data"
        },
        satellite: {
          type: "raster",
          tiles: ["https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2021_3857/default/g/{z}/{y}/{x}.jpg"],
          tileSize: 256,
          maxzoom: 13,
          attribution: "Sentinel-2 cloudless by EOX IT Services GmbH (CC BY 4.0)"
        },
        bangladesh: { type: "geojson", data: "assets/geo/bangladesh.geojson" },
        districts: { type: "geojson", data: "assets/geo/districts.geojson", promoteId: "id" },
        coastalDistricts: { type: "geojson", data: { type: "FeatureCollection", features: [] } },
        sundarbans: { type: "geojson", data: "assets/geo/sundarbans.geojson" },
        riversOverview: { type: "geojson", data: "assets/geo/rivers.geojson" },
        erosion: { type: "geojson", data: "assets/geo/erosion.geojson" },
        erosionNodes: { type: "geojson", data: pointCollection(EROSION_NODES), promoteId: "id" },
        climateStations: { type: "geojson", data: pointCollection(CLIMATE_STATIONS), promoteId: "id" },
        riverLabels: { type: "geojson", data: pointCollection(RIVER_LABELS) },
        regions: { type: "geojson", data: pointCollection(REGIONS), promoteId: "id" },
        cities: { type: "geojson", data: pointCollection(CITIES) },
        units: { type: "geojson", data: pointCollection(UNITS), promoteId: "id" }
      },
      layers: [
        { id: "bg", type: "background", paint: { "background-color": "#091510" } },
        {
          id: "satellite-layer",
          type: "raster",
          source: "satellite",
          layout: { visibility: "none" },
          paint: {
            "raster-opacity": 0,
            "raster-opacity-transition": { duration: 350 },
            "raster-saturation": -0.2,
            "raster-brightness-max": 0.72,
            "raster-contrast": 0.12
          }
        },
        {
          id: "landcover",
          type: "fill",
          source: "omt",
          "source-layer": "landcover",
          minzoom: 5,
          paint: {
            "fill-color": [
              "match", ["get", "class"],
              "wood", "#153322",
              "forest", "#153322",
              "grass", "#142c21",
              "farmland", "#15281e",
              "wetland", "#0f2d34",
              "sand", "#2c2b1e",
              "#11231b"
            ],
            "fill-opacity": 0.85,
            "fill-opacity-transition": { duration: 350 }
          }
        },
        {
          id: "water",
          type: "fill",
          source: "omt",
          "source-layer": "water",
          paint: { "fill-color": "#0b2e3e" }
        },
        {
          id: "waterway",
          type: "line",
          source: "omt",
          "source-layer": "waterway",
          minzoom: 8,
          paint: {
            "line-color": "#3f83a0",
            "line-width": ["interpolate", ["linear"], ["zoom"], 8, 0.4, 14, 2.4],
            "line-opacity": 0.9
          }
        },
        {
          id: "waterway-label",
          type: "symbol",
          source: "omt",
          "source-layer": "waterway",
          minzoom: 9,
          filter: ["all", ["has", "name"], ["==", ["get", "class"], "river"]],
          layout: {
            "symbol-placement": "line",
            "text-field": ["get", "name"],
            "text-font": ["Noto Sans Regular"],
            "text-size": 11,
            "text-letter-spacing": 0.08,
            "symbol-spacing": 420
          },
          paint: {
            "text-color": "#8fd0e6",
            "text-halo-color": "#04121a",
            "text-halo-width": 1.2
          }
        },
        {
          id: "rivers-overview",
          type: "line",
          source: "riversOverview",
          paint: {
            "line-color": "#4f93ae",
            "line-width": ["interpolate", ["linear"], ["zoom"], 4, 0.8, 10, 2.2],
            "line-opacity": 0.85,
            "line-opacity-transition": { duration: 350 }
          }
        },
        {
          id: "river-labels-overview",
          type: "symbol",
          source: "riverLabels",
          minzoom: 4.5,
          maxzoom: 10.5,
          layout: {
            "text-field": ["get", "name"],
            "text-font": ["Noto Sans Italic"],
            "text-size": ["interpolate", ["linear"], ["zoom"], 4.5, 9.5, 8, 11.5],
            "text-letter-spacing": 0.06,
            "text-allow-overlap": false
          },
          paint: {
            "text-color": "#8fd0e6",
            "text-halo-color": "#04121a",
            "text-halo-width": 1.4,
            "text-opacity": 0.88
          }
        },
        {
          id: "coastal-zone-fill",
          type: "fill",
          source: "coastalDistricts",
          layout: { visibility: "none" },
          paint: {
            "fill-color": "#2f8f6b",
            "fill-opacity": 0.14,
            "fill-opacity-transition": { duration: 350 }
          }
        },
        {
          id: "coastal-zone-line",
          type: "line",
          source: "coastalDistricts",
          layout: { visibility: "none" },
          paint: {
            "line-color": "#3eb489",
            "line-width": 0.9,
            "line-dasharray": [3, 2],
            "line-opacity": 0.65
          }
        },
        {
          id: "sundarbans-fill",
          type: "fill",
          source: "sundarbans",
          layout: { visibility: "none" },
          paint: {
            "fill-color": "#2f9f74",
            "fill-opacity": 0.34,
            "fill-opacity-transition": { duration: 350 }
          }
        },
        {
          id: "sundarbans-line",
          type: "line",
          source: "sundarbans",
          layout: { visibility: "none" },
          paint: {
            "line-color": "#5be0aa",
            "line-width": 1.5,
            "line-opacity": 0.9
          }
        },
        {
          id: "climate-slr-fill",
          type: "fill",
          source: "coastalDistricts",
          layout: { visibility: "none" },
          paint: {
            "fill-color": "#38bdf8",
            "fill-opacity": 0.2,
            "fill-opacity-transition": { duration: 350 }
          }
        },
        {
          id: "climate-slr-line",
          type: "line",
          source: "coastalDistricts",
          layout: { visibility: "none" },
          paint: {
            "line-color": "#67d4f6",
            "line-width": 1.2,
            "line-dasharray": [4, 2],
            "line-opacity": 0.85
          }
        },
        {
          id: "admin-line",
          type: "line",
          source: "omt",
          "source-layer": "boundary",
          filter: ["!=", ["get", "admin_level"], 2],
          paint: {
            "line-color": "#f4ede0",
            "line-width": 0.5,
            "line-opacity": 0.16
          }
        },
        {
          id: "districts-fill",
          type: "fill",
          source: "districts",
          layout: { visibility: "none" },
          paint: { "fill-color": "#c9a227", "fill-opacity": 0.05 }
        },
        {
          id: "districts-line",
          type: "line",
          source: "districts",
          layout: { visibility: "none" },
          paint: { "line-color": "#c9a227", "line-opacity": 0.45, "line-width": 0.7 }
        },
        {
          id: "districts-hover",
          type: "fill",
          source: "districts",
          layout: { visibility: "none" },
          paint: {
            "fill-color": "#f4ede0",
            "fill-opacity": ["case", ["boolean", ["feature-state", "hover"], false], 0.18, 0]
          }
        },
        {
          id: "country-fill",
          type: "fill",
          source: "bangladesh",
          paint: { "fill-color": "#c9a227", "fill-opacity": 0.08 }
        },
        {
          id: "country-line",
          type: "line",
          source: "bangladesh",
          paint: {
            "line-color": "#f0cf6b",
            "line-width": ["interpolate", ["linear"], ["zoom"], 5, 1.4, 10, 2.6],
            "line-opacity": 0.95
          }
        },
        {
          id: "erosion-line",
          type: "line",
          source: "erosion",
          layout: { visibility: "none" },
          paint: {
            "line-color": "#e87a4d",
            "line-width": ["interpolate", ["linear"], ["zoom"], 5, 2.4, 10, 4.5],
            "line-opacity": 0.88
          }
        },
        {
          id: "erosion-nodes-dot",
          type: "circle",
          source: "erosionNodes",
          layout: { visibility: "none" },
          paint: {
            "circle-radius": ["case", ["boolean", ["feature-state", "hover"], false], 8, 6],
            "circle-color": "#e87a4d",
            "circle-stroke-color": "#fff2e6",
            "circle-stroke-width": 1.8
          }
        },
        {
          id: "climate-stations-dot",
          type: "circle",
          source: "climateStations",
          layout: { visibility: "none" },
          paint: {
            "circle-radius": ["case", ["boolean", ["feature-state", "hover"], false], 8.5, 6.5],
            "circle-color": "#67d4f6",
            "circle-stroke-color": "#041620",
            "circle-stroke-width": 2
          }
        },
        {
          id: "climate-stations-label",
          type: "symbol",
          source: "climateStations",
          layout: {
            visibility: "none",
            "text-field": ["get", "name"],
            "text-font": ["Noto Sans Regular"],
            "text-size": 10.5,
            "text-offset": [0, 1.15],
            "text-anchor": "top"
          },
          paint: {
            "text-color": "#bfefff",
            "text-halo-color": "#04141d",
            "text-halo-width": 1.5
          }
        },
        {
          id: "regions-dot",
          type: "circle",
          source: "regions",
          layout: { visibility: "none" },
          paint: {
            "circle-radius": ["case", ["boolean", ["feature-state", "hover"], false], 7.5, 5.5],
            "circle-color": "#5be0aa",
            "circle-stroke-color": "#07120e",
            "circle-stroke-width": 1.6
          }
        },
        {
          id: "regions-label",
          type: "symbol",
          source: "regions",
          layout: {
            visibility: "none",
            "text-field": ["get", "name"],
            "text-font": ["Noto Sans Regular"],
            "text-size": 11,
            "text-offset": [0, 1.1],
            "text-anchor": "top"
          },
          paint: {
            "text-color": "#a8f3d2",
            "text-halo-color": "#04120e",
            "text-halo-width": 1.6
          }
        },
        {
          id: "cities-dot",
          type: "circle",
          source: "cities",
          paint: {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 5, 3.2, 10, 5.2],
            "circle-color": "#f4ede0",
            "circle-stroke-color": "#07120e",
            "circle-stroke-width": 1.5
          }
        },
        {
          id: "cities-label",
          type: "symbol",
          source: "cities",
          layout: {
            "text-field": ["get", "name"],
            "text-font": ["Noto Sans Regular"],
            "text-size": 12,
            "text-offset": [0, 1.1],
            "text-anchor": "top"
          },
          paint: {
            "text-color": "#f4ede0",
            "text-halo-color": "#04120e",
            "text-halo-width": 1.5
          }
        },
        {
          id: "units-halo",
          type: "circle",
          source: "units",
          layout: { visibility: "none" },
          paint: {
            "circle-radius": [
              "case",
              ["any", ["boolean", ["feature-state", "hover"], false], ["boolean", ["feature-state", "selected"], false]],
              19,
              14
            ],
            "circle-color": "#c9a227",
            "circle-opacity": [
              "case",
              ["boolean", ["feature-state", "selected"], false], 0.34,
              ["boolean", ["feature-state", "hover"], false], 0.24,
              0.001
            ],
            "circle-stroke-width": [
              "case",
              ["any", ["boolean", ["feature-state", "hover"], false], ["boolean", ["feature-state", "selected"], false]],
              1.4,
              0
            ],
            "circle-stroke-color": "#f0cf6b"
          }
        },
        {
          id: "units-dot",
          type: "circle",
          source: "units",
          layout: { visibility: "none" },
          paint: {
            "circle-radius": [
              "case",
              ["any", ["boolean", ["feature-state", "hover"], false], ["boolean", ["feature-state", "selected"], false]],
              7,
              4.8
            ],
            "circle-color": [
              "case",
              ["boolean", ["feature-state", "selected"], false], "#f0cf6b",
              "#f4ede0"
            ],
            "circle-stroke-color": "#c9a227",
            "circle-stroke-width": 2
          }
        },
        {
          id: "units-label",
          type: "symbol",
          source: "units",
          layout: {
            visibility: "none",
            "text-field": ["get", "name"],
            "text-font": ["Noto Sans Regular"],
            "text-size": 10.5,
            "text-offset": [0, 1.15],
            "text-anchor": "top",
            "text-allow-overlap": true,
            "text-ignore-placement": false
          },
          paint: {
            "text-color": "#ffe9a8",
            "text-halo-color": "#141004",
            "text-halo-width": 1.6
          }
        },
        {
          id: "place-label",
          type: "symbol",
          source: "omt",
          "source-layer": "place",
          minzoom: 4,
          filter: ["in", ["get", "class"], ["literal", ["country"]]],
          layout: {
            "text-field": ["coalesce", ["get", "name:en"], ["get", "name"]],
            "text-font": ["Noto Sans Regular"],
            "text-size": ["interpolate", ["linear"], ["zoom"], 4, 9, 9, 13],
            "text-letter-spacing": 0.12,
            "text-transform": "uppercase",
            "text-padding": 12
          },
          paint: {
            "text-color": ["match", ["get", "class"], "country", "#f4ede0", "#cfd8cf"],
            "text-halo-color": "#06110d",
            "text-halo-width": 1.4
          }
        }
      ]
    };
  }

  /* ── panel content builders ─────────────────────────── */
  var PANEL_TODAY = {
    kicker: "Present-day geography",
    title: "Bangladesh",
    html:
      "<dl class='map-facts'>" +
      "<div><dt>Present-day country</dt><dd>People's Republic of Bangladesh — the internationally recognised territory.</dd></div>" +
      "<div><dt>Total area</dt><dd>148,460 km² <span class='map-src'>CIA World Factbook</span></dd></div>" +
      "<div><dt>Land area</dt><dd>130,170 km² <span class='map-src'>CIA World Factbook</span></dd></div>" +
      "<div><dt>Inland water</dt><dd>18,290 km² — rivers, canals and reservoirs inside the total above <span class='map-src'>CIA World Factbook</span></dd></div>" +
      "<div><dt>Population</dt><dd>175.7 million <span class='map-src'>World Bank, 2025</span></dd></div>" +
      "</dl>" +
      "<div class='map-focus-row'>" +
      "<button type='button' class='map-focus-btn' data-focus='hills'>Chattogram Hills</button>" +
      "<button type='button' class='map-focus-btn' data-focus='sundarbans'>Sundarbans</button>" +
      "<button type='button' class='map-focus-btn' data-focus='today'>Whole delta</button>" +
      "</div>" +
      "<h3>Rivers</h3>" +
      "<p>The Padma carries the Ganges into the delta. The Jamuna is the Brahmaputra's main channel. The Meghna gathers the Surma and the Barak in the east. The three meet south of Chandpur, and the Karnaphuli carries the southeast hills to Chattogram.</p>" +
      "<h3>Ground</h3>" +
      "<p>Most of the country is delta plain within a few metres of sea level. The southeast rises into the hills of Chattogram and the Chittagong Hill Tracts. The southwest coast holds the Sundarbans, the largest mangrove forest in the world.</p>" +
      "<p class='map-note'>Total area and land area differ because the total includes inland water. Some sources give 147,570 km² for the same territory; both describe Bangladesh, measured differently.</p>"
  };

  function visionPanelHtml(activeId) {
    var chips = UNITS.map(function (u) {
      var cls = "map-unit-chip" + (u.id === activeId ? " is-active" : "");
      return "<button type='button' class='" + cls + "' data-unit-id='" + u.id + "'>" + u.name + "</button>";
    }).join("");

    return "<p class='map-note map-note-strong'>Proposed territorial vision — not an existing political boundary.</p>" +
      "<p>The founding circle's original artwork is shown beside the map, unchanged. Its legend reads “21 States of the Regime”. All 21 named units are placed individually on the terrain below and listed here.</p>" +
      "<p>The artwork is a drawing, not a survey: existing international borders remain drawn on top so the proposal and present-day boundaries stay clearly separate.</p>" +
      "<h3>Select any of the 21 units</h3>" +
      "<div class='map-unit-chips'>" + chips + "</div>";
  }

  function unitHtml(unit) {
    return "<p class='map-note map-note-strong'>Proposed unit (" + unit.id + " of 21) — not an existing political boundary.</p>" +
      "<dl class='map-facts'>" +
      "<div><dt>Geographical grouping</dt><dd>" + unit.group + "</dd></div>" +
      "<div><dt>Physical setting</dt><dd>" + unit.setting + "</dd></div>" +
      "</dl>" +
      "<p>The founding circle's 2026 artwork draws the 21-unit concept; this map places the unit at its real geographical location over measured terrain without inventing a surveyed boundary.</p>" +
      "<p><button type='button' class='map-focus-btn' data-back-vision='1'>All 21 units</button> · <a href='our-vision.html#geography'>The vision</a> · <a href='the-movement.html#governance'>Governance proposals</a></p>";
  }

  function districtHtml(name) {
    return "<p class='map-note'>Administrative district — present-day Bangladesh.</p>" +
      "<h3>" + name + " district</h3>" +
      "<p>One of the 64 districts of Bangladesh, drawn from geoBoundaries ADM2 (CC BY 3.0 IGO). District lines are an existing administrative fact, not a proposal.</p>";
  }

  function regionHtml(props) {
    return "<p class='map-note'>Physical geography — present-day region.</p>" +
      "<p>" + props.summary + "</p>" +
      "<p>Physical regions follow relief, sediment and watershed history rather than administrative lines.</p>";
  }

  function climateHtml(props, horizon) {
    return "<p class='map-note map-note-strong'>Climate projection (" + horizon + " scenario) — not today's coastline.</p>" +
      "<dl class='map-facts'>" +
      "<div><dt>2050 projection</dt><dd>" + props.rise2050 + "</dd></div>" +
      "<div><dt>2100 projection</dt><dd>" + props.rise2100 + "</dd></div>" +
      "<div><dt>Notes</dt><dd>" + props.extra + "</dd></div>" +
      "<div><dt>Source</dt><dd>" + props.source + "</dd></div>" +
      "</dl>" +
      "<p>Coastal district shading marks the Bangladesh Delta Plan 2100 coastal exposure zone. See <a href='future.html#coast'>The Future of Bengal</a> for the full climate evidence.</p>";
  }

  function erosionHtml(props) {
    return "<p class='map-note'>Measured river erosion &amp; accretion observation.</p>" +
      "<dl class='map-facts'>" +
      "<div><dt>Period</dt><dd>" + props.period + "</dd></div>" +
      "<div><dt>Observed rate / balance</dt><dd>" + props.stat + "</dd></div>" +
      "<div><dt>Detail</dt><dd>" + props.detail + "</dd></div>" +
      "<div><dt>Source</dt><dd>" + props.source + "</dd></div>" +
      "</dl>" +
      "<p>Note: complete pre-1787 historical river courses are documented in survey literature rather than overlaid as simplified guesses.</p>";
  }

  var panel = {
    kicker: $("panelKicker"),
    title: $("panelTitle"),
    body: $("panelBody")
  };

  function showPanel(data) {
    panel.kicker.textContent = data.kicker;
    panel.title.textContent = data.title;
    panel.body.innerHTML = data.html;
  }

  /* ── map setup ──────────────────────────────────────── */
  var styleObject = baseStyle();
  window.__ubStyle = styleObject;

  var map = new maplibregl.Map({
    container: "ubMap",
    style: styleObject,
    center: VIEWS.today.center,
    zoom: 4.4,
    pitch: 0,
    bearing: 0,
    maxPitch: 78,
    minZoom: 3.2,
    maxZoom: 14,
    attributionControl: false,
    dragRotate: true,
    pitchWithRotate: true
  });

  window.__ubMap = map;
  window.__errs = [];
  map.on("error", function (e) {
    window.__errs.push(String((e && e.error && e.error.message) || e));
    if (e && e.error && /style|sprite|glyphs|source/i.test(String(e.error.message || ""))) {
      setStatus("Part of the map data did not load.");
    }
  });

  map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "bottom-right");
  map.addControl(new maplibregl.AttributionControl({
    compact: true,
    customAttribution:
      "Boundaries: geoBoundaries · Rivers & Sundarbans: OSM, Natural Earth"
  }), "bottom-left");

  var loaded = false;
  var mode = "today";
  var texture = "terrain";
  var slrScenario = "off";
  var selectedUnitId = null;

  var state = {
    borders: true,
    districts: false,
    vision: false,
    rivers: true,
    coastal: false,
    regions: false,
    cities: true,
    terrain: true,
    hillshade: true,
    erosion: false
  };

  /* Build coastal districts GeoJSON from districts.geojson once fetched */
  fetch("assets/geo/districts.geojson")
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (data) {
      if (!data || !Array.isArray(data.features)) return;
      var coastal = {
        type: "FeatureCollection",
        features: data.features.filter(function (f) {
          return f.properties && COASTAL_DISTRICTS.has(f.properties.name);
        })
      };
      var applyCoastalSource = function () {
        var src = map.getSource("coastalDistricts");
        if (src) src.setData(coastal);
      };
      if (loaded) applyCoastalSource();
      else map.once("load", applyCoastalSource);
    })
    .catch(function () { /* non-fatal; sundarbans.geojson still renders */ });

  map.on("load", function () {
    loaded = true;
    setStatus("Drag to rotate · scroll to zoom");

    if (state.terrain) map.setTerrain({ source: "terrain", exaggeration: 1.85 });
    applyLayers();
    showPanel(PANEL_TODAY);
    intro();
  });

  /* ── layers, texture and modes ──────────────────────── */
  function vis(id, on) {
    if (!map.getLayer(id)) return;
    map.setLayoutProperty(id, "visibility", on ? "visible" : "none");
  }

  function applyLayers() {
    if (!loaded) return;

    vis("country-line", state.borders);
    vis("country-fill", state.borders);
    ["districts-fill", "districts-line", "districts-hover"].forEach(function (id) {
      vis(id, state.districts);
    });

    vis("waterway", state.rivers);
    vis("waterway-label", state.rivers);
    vis("rivers-overview", state.rivers);
    vis("river-labels-overview", state.rivers);

    ["coastal-zone-fill", "coastal-zone-line", "sundarbans-fill", "sundarbans-line"].forEach(function (id) {
      vis(id, state.coastal);
    });

    vis("regions-dot", state.regions);
    vis("regions-label", state.regions);

    vis("cities-dot", state.cities);
    vis("cities-label", state.cities);

    vis("units-halo", state.vision);
    vis("units-dot", state.vision);
    vis("units-label", state.vision);

    vis("erosion-line", state.erosion);
    vis("erosion-nodes-dot", state.erosion);

    var slrOn = slrScenario !== "off";
    ["climate-slr-fill", "climate-slr-line", "climate-stations-dot", "climate-stations-label"].forEach(function (id) {
      vis(id, slrOn);
    });
    if (slrOn && map.getLayer("climate-slr-fill")) {
      map.setPaintProperty("climate-slr-fill", "fill-opacity", slrScenario === "2100" ? 0.3 : 0.18);
      map.setPaintProperty("climate-slr-fill", "fill-color", slrScenario === "2100" ? "#2bb5ef" : "#5bcdf7");
    }

    var satOn = texture === "satellite";
    vis("satellite-layer", satOn);
    if (map.getLayer("satellite-layer")) {
      map.setPaintProperty("satellite-layer", "raster-opacity", satOn ? 0.72 : 0);
    }
    if (map.getLayer("landcover")) {
      map.setPaintProperty("landcover", "fill-opacity", satOn ? 0.16 : 0.85);
    }

    var plate = $("mapPlate");
    if (plate) plate.hidden = !state.vision;
    $("visionNote").hidden = !state.vision;

    var cNote = $("climateNote");
    if (cNote) {
      cNote.hidden = !slrOn;
      if (slrOn) {
        cNote.textContent = "Projection (" + slrScenario + " scenario) — not today's coastline.";
      }
    }

    if (state.terrain) {
      if (!map.getTerrain()) map.setTerrain({ source: "terrain", exaggeration: 1.85 });
    } else if (map.getTerrain()) {
      map.setTerrain(null);
    }

    if (state.hillshade) {
      if (!map.getLayer("hillshade")) {
        map.addLayer({
          id: "hillshade",
          type: "hillshade",
          source: "terrain",
          paint: {
            "hillshade-exaggeration": 0.56,
            "hillshade-shadow-color": "#030d09",
            "hillshade-highlight-color": "#6f8a62",
            "hillshade-accent-color": "#0b1a13"
          }
        }, "admin-line");
      }
    } else if (map.getLayer("hillshade")) {
      map.removeLayer("hillshade");
    }
  }

  function clearSelectedUnit() {
    if (selectedUnitId !== null && map.getSource("units")) {
      map.setFeatureState({ source: "units", id: selectedUnitId }, { selected: false });
    }
    selectedUnitId = null;
  }

  function selectUnit(unit) {
    clearSelectedUnit();
    selectedUnitId = unit.id;
    if (map.getSource("units")) {
      map.setFeatureState({ source: "units", id: unit.id }, { selected: true });
    }
    showPanel({
      kicker: "Proposed unit · " + unit.id + " of 21",
      title: unit.name,
      html: unitHtml(unit)
    });
    setStatus(unit.name + " — proposed unit (" + unit.id + " of 21)");
  }

  function setMode(next, animate) {
    mode = next;
    state.vision = next === "vision";
    var visionInput = $("layerVision");
    if (visionInput) visionInput.checked = state.vision;

    $("modeToday").classList.toggle("is-on", next === "today");
    $("modeVision").classList.toggle("is-on", next === "vision");
    $("modeToday").setAttribute("aria-pressed", String(next === "today"));
    $("modeVision").setAttribute("aria-pressed", String(next === "vision"));

    if (!state.vision) clearSelectedUnit();
    applyLayers();

    if (next === "vision") {
      showPanel({
        kicker: "Proposed territorial vision",
        title: "The 21-unit proposal",
        html: visionPanelHtml(selectedUnitId)
      });
    } else {
      showPanel(PANEL_TODAY);
    }

    var view = VIEWS[next];
    map.easeTo({
      center: view.center,
      zoom: view.zoom,
      pitch: view.pitch,
      bearing: view.bearing,
      duration: animate === false || reduce.matches ? 0 : 1500,
      essential: true
    });
    setStatus(next === "vision"
      ? "Proposal view · 21 named units · drag to explore"
      : "Present-day Bangladesh · drag to explore");
  }

  /* ── intro animation, once per session ──────────────── */
  function intro() {
    var seen = false;
    try { seen = sessionStorage.getItem("ub-map-intro") === "1"; } catch (e) { /* private mode */ }
    if (seen || reduce.matches) {
      setMode("today", false);
      return;
    }
    try { sessionStorage.setItem("ub-map-intro", "1"); } catch (e) { /* ignore */ }

    map.jumpTo({ center: [89.2, 22.6], zoom: 4.1, pitch: 0, bearing: -22 });
    showPanel(PANEL_TODAY);

    map.flyTo({
      center: VIEWS.today.center,
      zoom: VIEWS.today.zoom,
      pitch: VIEWS.today.pitch,
      bearing: VIEWS.today.bearing,
      duration: 5000,
      curve: 1.32,
      essential: true
    });
  }

  /* ── controls ───────────────────────────────────────── */
  $("modeToday").addEventListener("click", function () { setMode("today"); });
  $("modeVision").addEventListener("click", function () { setMode("vision"); });

  $("styleTerrain").addEventListener("click", function () {
    texture = "terrain";
    $("styleTerrain").classList.add("is-on");
    $("styleSatellite").classList.remove("is-on");
    $("styleTerrain").setAttribute("aria-pressed", "true");
    $("styleSatellite").setAttribute("aria-pressed", "false");
    applyLayers();
  });
  $("styleSatellite").addEventListener("click", function () {
    texture = "satellite";
    $("styleSatellite").classList.add("is-on");
    $("styleTerrain").classList.remove("is-on");
    $("styleSatellite").setAttribute("aria-pressed", "true");
    $("styleTerrain").setAttribute("aria-pressed", "false");
    applyLayers();
  });

  $("mapReset").addEventListener("click", function () { setMode(mode); });

  $("mapTour").addEventListener("click", function () {
    try { sessionStorage.removeItem("ub-map-intro"); } catch (e) { /* ignore */ }
    if (reduce.matches) {
      map.easeTo({ center: [89.2, 22.6], zoom: 4.1, pitch: 0, bearing: -22, duration: 0 });
      map.easeTo({ center: VIEWS[mode].center, zoom: VIEWS[mode].zoom, pitch: VIEWS[mode].pitch, bearing: VIEWS[mode].bearing, duration: 0 });
      return;
    }
    map.flyTo({ center: [89.2, 22.6], zoom: 4.1, pitch: 0, bearing: -22, duration: 1400, essential: true });
    map.once("moveend", function () {
      map.flyTo({
        center: VIEWS[mode].center, zoom: VIEWS[mode].zoom,
        pitch: VIEWS[mode].pitch, bearing: VIEWS[mode].bearing,
        duration: 3400, curve: 1.3, essential: true
      });
    });
  });

  $("mapFull").addEventListener("click", function () {
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else if (stage.requestFullscreen) {
      stage.requestFullscreen();
    }
  });

  document.addEventListener("fullscreenchange", function () {
    if (map) setTimeout(function () { map.resize(); }, 120);
  });

  var toggles = {
    layerBorders: "borders",
    layerDistricts: "districts",
    layerVision: "vision",
    layerRivers: "rivers",
    layerCoastal: "coastal",
    layerRegions: "regions",
    layerCities: "cities",
    layerTerrain: "terrain",
    layerHillshade: "hillshade",
    layerErosion: "erosion"
  };

  Object.keys(toggles).forEach(function (id) {
    var input = $(id);
    if (!input) return;
    input.addEventListener("change", function () {
      var key = toggles[id];
      state[key] = input.checked;
      if (key === "vision" && input.checked && mode !== "vision") {
        mode = "vision";
        $("modeToday").classList.remove("is-on");
        $("modeVision").classList.add("is-on");
        $("modeToday").setAttribute("aria-pressed", "false");
        $("modeVision").setAttribute("aria-pressed", "true");
        showPanel({
          kicker: "Proposed territorial vision",
          title: "The 21-unit proposal",
          html: visionPanelHtml(selectedUnitId)
        });
      } else if (key === "vision" && !input.checked && mode === "vision") {
        clearSelectedUnit();
      }
      applyLayers();
    });
  });

  document.querySelectorAll(".map-slr-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      slrScenario = btn.getAttribute("data-slr") || "off";
      document.querySelectorAll(".map-slr-btn").forEach(function (b) {
        var on = b === btn;
        b.classList.toggle("is-on", on);
        b.setAttribute("aria-pressed", String(on));
      });
      applyLayers();
      if (slrScenario !== "off") {
        setStatus("Projection (" + slrScenario + ") — click a station for figures");
      } else {
        setStatus(mode === "vision" ? "Proposal view · 21 named units" : "Present-day Bangladesh");
      }
    });
  });

  /* panel button delegation (focus presets & 21-unit chips) */
  panel.body.addEventListener("click", function (event) {
    var focusBtn = event.target.closest("[data-focus]");
    if (focusBtn) {
      var target = focusBtn.getAttribute("data-focus");
      var v = VIEWS[target];
      if (v) {
        if (target === "sundarbans" && !state.coastal) {
          state.coastal = true;
          if ($("layerCoastal")) $("layerCoastal").checked = true;
          applyLayers();
        }
        map.easeTo({
          center: v.center, zoom: v.zoom, pitch: v.pitch, bearing: v.bearing,
          duration: reduce.matches ? 0 : 1400, essential: true
        });
      }
      return;
    }

    var chip = event.target.closest("[data-unit-id]");
    if (chip) {
      var uid = Number(chip.getAttribute("data-unit-id"));
      var unit = UNITS.find(function (u) { return u.id === uid; });
      if (unit) {
        selectUnit(unit);
        map.easeTo({
          center: unit.coord, zoom: Math.max(map.getZoom(), 6.1),
          duration: reduce.matches ? 0 : 1000, essential: true
        });
      }
      return;
    }

    if (event.target.closest("[data-back-vision]")) {
      clearSelectedUnit();
      showPanel({
        kicker: "Proposed territorial vision",
        title: "The 21-unit proposal",
        html: visionPanelHtml(null)
      });
      setStatus("Proposal view · 21 named units");
    }
  });

  /* ── hover and click ────────────────────────────────── */
  var hoveredDistrict = null;
  var hoveredPoint = null;

  function clearHover() {
    if (hoveredDistrict !== null && map.getSource("districts")) {
      map.setFeatureState({ source: "districts", id: hoveredDistrict }, { hover: false });
    }
    hoveredDistrict = null;
    if (hoveredPoint && map.getSource(hoveredPoint.source)) {
      map.setFeatureState({ source: hoveredPoint.source, id: hoveredPoint.id }, { hover: false });
    }
    hoveredPoint = null;
  }

  map.on("mousemove", function (event) {
    if (!loaded) return;
    var activeLayers = ["units-halo", "climate-stations-dot", "erosion-nodes-dot", "regions-dot", "districts-fill"]
      .filter(function (id) { return map.getLayer(id) && map.getLayoutProperty(id, "visibility") !== "none"; });

    if (!activeLayers.length) {
      map.getCanvas().style.cursor = "";
      clearHover();
      return;
    }

    var features = map.queryRenderedFeatures(event.point, { layers: activeLayers });
    var top = features[0];
    if (!top) {
      map.getCanvas().style.cursor = "";
      clearHover();
      return;
    }

    map.getCanvas().style.cursor = "pointer";
    clearHover();

    if (top.layer.id === "districts-fill") {
      hoveredDistrict = top.id;
      map.setFeatureState({ source: "districts", id: hoveredDistrict }, { hover: true });
    } else if (top.id != null) {
      hoveredPoint = { source: top.source, id: top.id };
      map.setFeatureState(hoveredPoint, { hover: true });
    }
  });

  map.on("mouseleave", function () {
    map.getCanvas().style.cursor = "";
    clearHover();
  });

  map.on("click", function (event) {
    if (!loaded) return;
    var point = event.point;

    if (state.vision) {
      var unitHit = map.queryRenderedFeatures(point, { layers: ["units-halo"] });
      if (unitHit.length) {
        var uid = unitHit[0].properties.id;
        var unit = UNITS.find(function (u) { return u.id === uid || u.name === unitHit[0].properties.name; });
        if (unit) { selectUnit(unit); return; }
      }
    }

    if (slrScenario !== "off") {
      var clHit = map.queryRenderedFeatures(point, { layers: ["climate-stations-dot"] });
      if (clHit.length) {
        var cp = clHit[0].properties;
        showPanel({
          kicker: "Climate projection · " + slrScenario,
          title: cp.name,
          html: climateHtml(cp, slrScenario)
        });
        setStatus(cp.name + " — " + slrScenario + " projection");
        return;
      }
    }

    if (state.erosion) {
      var erHit = map.queryRenderedFeatures(point, { layers: ["erosion-nodes-dot"] });
      if (erHit.length) {
        var ep = erHit[0].properties;
        showPanel({
          kicker: "River observation",
          title: ep.name,
          html: erosionHtml(ep)
        });
        setStatus(ep.name + " — measured observation");
        return;
      }
    }

    if (state.regions) {
      var rgHit = map.queryRenderedFeatures(point, { layers: ["regions-dot"] });
      if (rgHit.length) {
        var rp = rgHit[0].properties;
        showPanel({
          kicker: "Geographical region",
          title: rp.name,
          html: regionHtml(rp)
        });
        setStatus(rp.name);
        return;
      }
    }

    if (state.districts) {
      var dHit = map.queryRenderedFeatures(point, { layers: ["districts-fill"] });
      if (dHit.length) {
        showPanel({
          kicker: "Present-day district",
          title: dHit[0].properties.name,
          html: districtHtml(dHit[0].properties.name)
        });
        setStatus(dHit[0].properties.name + " district");
        return;
      }
    }

    if (mode === "vision") {
      clearSelectedUnit();
      showPanel({
        kicker: "Proposed territorial vision",
        title: "The 21-unit proposal",
        html: visionPanelHtml(null)
      });
      setStatus("Proposal view · 21 named units");
    } else {
      showPanel(PANEL_TODAY);
      setStatus("Present-day Bangladesh");
    }
  });

  /* ── first paint & resize ───────────────────────────── */
  if ("IntersectionObserver" in window) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          map.resize();
          observer.disconnect();
        }
      });
    }, { rootMargin: "200px" });
    observer.observe(stage);
  }

  window.addEventListener("resize", function () { if (map) map.resize(); });
})();
