import { useEffect, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import { MapboxOverlay } from "@deck.gl/mapbox";
import { GeoJsonLayer } from "@deck.gl/layers";
import "maplibre-gl/dist/maplibre-gl.css";
import "../styles/CartoMap.css";
import Legend from "./Geo/Legend";
import { getColor } from "../utils/colorScale.js";
import darkMatter from "../assets/basemap/dark-matter-plain.json";
import { REGIONS } from "../data/regions";
import { fetchSales } from "../utils/fetchSales";
import { fetchSalesNumbers } from "../utils/fetchSalesNumbers";
import {
   createSuperclusterIndex,
   buildClusterLayersFromIndex /* heatmap kept in salesLayers */,
} from "../utils/salesLayers";
import * as turf from "@turf/turf";
import TimeRangeFilter from "../components/TimeRangeFilter";

export default function CartoMap() {
   const BASE_URL = import.meta.env.VITE_BASE_URL;
   const mapRef = useRef(null);
   const deckOverlayRef = useRef(null);
   const countryLayerRef = useRef(null);

   const salesCacheRef = useRef({});
   const indexRef = useRef(null);

   const activeViewRef = useRef("choropleth");
   const currentSalesRef = useRef(null);
   const currentCountryRef = useRef(null);

   const [activeView, setActiveViewState] = useState("choropleth");
   const [currentCountry, setCurrentCountryState] = useState(null);
   const [currentSales, setCurrentSalesState] = useState(null);
   const [initialZoom] = useState(1.7);
   const [loading, setLoading] = useState(true);
   const [countryData, setCountryDataState] = useState({});

   const countryDataRef = useRef({});
   const minValRef = useRef(0);
   const maxValRef = useRef(1);
   const colorVersionRef = useRef(0);

   const COUNTRY_VIEW_OVERRIDES = {
      // Countries with distant territories or that need custom zoom levels
      // Format: { center: [lng, lat], zoom:  number }
      RUS: { center: [100.0, 60.0], zoom: 3 },       // Russia
      USA: { center: [-98.5, 39.5], zoom: 4 },       // USA
      CAN: { center: [-106.0, 56.0], zoom: 3 },      // Canada
      NOR: { center: [10.0, 62.0], zoom: 4 },        // Norway
      FRA: { center: [2.5, 46.5], zoom: 5 },         // France
      NLD: { center: [5.5, 52.5], zoom: 7 },         // Netherlands
      DNK: { center: [10.0, 56.0], zoom: 6 },        // Denmark
      ESP: { center: [-3.5, 40.0], zoom: 5 },        // Spain
      NZL: { center: [172.0, -41.0], zoom: 5 },      // New Zealand
      CHL: { center: [-71.0, -35.0], zoom: 4 },      // Chile
      ECU: { center: [-78.5, -1.5], zoom: 6 },       // Ecuador
      AUS: { center: [134.0, -25.0], zoom: 4 },      // Australia
      BRA: { center: [-53.0, -14.0], zoom: 4 },      // Brazil
      CHN: { center: [104.0, 35.0], zoom: 4 },       // China
      IND: { center: [78.0, 22.0], zoom: 4 },        // India
      DEU: { center: [10.5, 51.0], zoom: 6 },        // Germany
      ITA: { center: [12.5, 42.5], zoom: 5 },        // Italy
   };

   // Default zoom levels for first click and re-click
   const DEFAULT_COUNTRY_ZOOM = 5;
   const DEFAULT_COUNTRY_RECLICK_ZOOM = 6;

   // Track UUIDs we've already counted / created placeholders for so we don't double-increment
   const seenAddressUuidsRef = useRef(new Set());

   const [timeRange, setTimeRange] = useState({
      startDate: null,
      endDate: null,
   });

   function formatDate(date) {
      if (!date) return null;
      if (!(date instanceof Date) || isNaN(date.getTime())) return null;

      // Convert to local ISO without timezone
      const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
      return local.toISOString().slice(0, 19); // "YYYY-MM-DDTHH:mm:ss"
   }
   function makeCacheKey(iso, startStr, endStr) {
      return `${iso}::${startStr ?? ""}::${endStr ?? ""}`;
   }

   // small helper to set overlay layers
   function setOverlayLayers(layers = []) {
      const deckOverlay = deckOverlayRef.current;
      if (!deckOverlay) return;
      const validLayers = layers.filter(Boolean);
      deckOverlay.setProps({ layers: validLayers });
   }

   // update countryDataRef + legend + trigger deck.gl accessor re-eval via cloning/replacing layer
   function applyCountryData(newData) {
      countryDataRef.current = newData || {};
      const vals = Object.values(countryDataRef.current);
      minValRef.current = vals.length > 0 ? Math.min(...vals) : 0;
      maxValRef.current = vals.length > 0 ? Math.max(...vals) : 1;
      setCountryDataState(countryDataRef.current);

      colorVersionRef.current = (colorVersionRef.current || 0) + 1;

      const deckOverlay = deckOverlayRef.current;
      const map = mapRef.current;
      if (!deckOverlay || !countryLayerRef.current) return;

      let newCountryLayer;
      if (typeof countryLayerRef.current.clone === "function") {
         newCountryLayer = countryLayerRef.current.clone({
            updateTriggers: { getFillColor: colorVersionRef.current },
         });
      } else {
         const old = countryLayerRef.current.props || {};
         newCountryLayer = new GeoJsonLayer({
            id: old.id || "country-layer",
            data: old.data,
            stroked: old.stroked ?? true,
            filled: old.filled ?? true,
            lineWidthMinPixels: old.lineWidthMinPixels ?? 1,
            getFillColor:
               old.getFillColor ||
               ((d) => {
                  const iso =
                     d.properties && d.properties.iso_a3
                        ? d.properties.iso_a3
                        : d.id;
                  const value = countryDataRef.current[iso];
                  return value
                     ? getColor(value, minValRef.current, maxValRef.current)
                     : [0, 0, 0, 0];
               }),
            updateTriggers: { getFillColor: colorVersionRef.current },
            pickable: old.pickable ?? true,
            onClick: old.onClick,
            beforeId: old.beforeId,
         });
      }

      countryLayerRef.current = newCountryLayer;

      const zoom = map ? map.getZoom() : initialZoom;
      if (activeViewRef.current === "clusters" && indexRef.current) {
         const clusterLayers = buildClusterLayersFromIndex(
            indexRef.current,
            zoom,
            map
         );
         setOverlayLayers([newCountryLayer, ...clusterLayers]);
      } else {
         setOverlayLayers([newCountryLayer]);
      }
   }

   // helper: create a small placeholder point at country centroid + jitter
   function createPlaceholderFeature(countryFeature, payload) {
      let coords = [0, 0];
      try {
         const c = turf.centroid(countryFeature);
         coords = c.geometry.coordinates;
      } catch (e) {
         coords = [0, 0];
      }
      const jitter = 0.00012;
      const jitterLng = (Math.random() - 0.5) * jitter;
      const jitterLat = (Math.random() - 0.5) * jitter;
      return {
         type: "Feature",
         geometry: {
            type: "Point",
            coordinates: [coords[0] + jitterLng, coords[1] + jitterLat],
         },
         properties: {
            address: payload.street || payload.address || "",
            company: payload.customerCompanyName || "",
            amount: payload.amount ?? 1,
            salesOfferUuid: payload.salesOfferUuid || null,
            __raw: payload,
            __pending: true,
            __uuid: payload.uuid || payload.id || null,
         },
      };
   }

   // rebuild index immediately (fast path, used when appending/replacing a single feature)
   function rebuildIndexAndOverlayImmediately(keyToUse) {
      const fc = salesCacheRef.current[keyToUse];
      if (!fc || !fc.features) {
         if (countryLayerRef.current)
            setOverlayLayers([countryLayerRef.current]);
         return;
      }
      indexRef.current = createSuperclusterIndex(fc, {
         radius: 80,
         maxZoom: 20,
      });
      const map = mapRef.current;
      const zoom = map ? map.getZoom() : initialZoom;
      if (zoom <= initialZoom + 0.2) {
         setOverlayLayers([countryLayerRef.current]);
      } else {
         const clusterLayers = buildClusterLayersFromIndex(
            indexRef.current,
            zoom,
            map
         );
         setOverlayLayers([countryLayerRef.current, ...clusterLayers]);
      }
      setCurrentSales(fc);
   }

   function getCountryAtPoint(countriesGeoJSON, coord) {
      if (!countriesGeoJSON || !countriesGeoJSON.features) return null;
      const pt = turf.point(coord);

      for (const feature of countriesGeoJSON.features) {
         try {
            if (turf.booleanPointInPolygon(pt, feature)) {
               return feature; // Found the country polygon
            }
         } catch (err) {
            console.warn("Invalid polygon skipped:", err);
         }
      }

      return null;
   }

   // Fetch sales numbers (choropleth) on mount and when timeRange changes
   useEffect(() => {
      async function loadSalesNumbers() {
         setLoading(true);
         try {
            const params = {};
            if (timeRange.startDate)
               params.startDate = formatDate(timeRange.startDate);
            if (timeRange.endDate)
               params.endDate = formatDate(timeRange.endDate);
            const data = await fetchSalesNumbers(params);
            applyCountryData(data);
         } catch (error) {
            console.error("Failed to load sales numbers:", error);
            applyCountryData({});
         } finally {
            setLoading(false);
         }
      }
      loadSalesNumbers();
   }, [timeRange]);

   const dataValues = Object.values(countryData);
   const minVal = dataValues.length > 0 ? Math.min(...dataValues) : 0;
   const maxVal = dataValues.length > 0 ? Math.max(...dataValues) : 1;

   function setActiveView(view) {
      activeViewRef.current = view;
      setActiveViewState(view);
   }
   function setCurrentSales(fc) {
      currentSalesRef.current = fc;
      setCurrentSalesState(fc);
   }
   function setCurrentCountry(country) {
      currentCountryRef.current = country;
      setCurrentCountryState(country);
   }

   // initialize map & overlay
   useEffect(() => {
      if (loading) return;

      const map = new maplibregl.Map({
         container: "map",
         style: darkMatter,
         interactive: true,
         center: [0, 0],
         zoom: initialZoom,
      });

      mapRef.current = map;

      map.on("load", async () => {
         const countriesUrl =
            "https://raw.githubusercontent.com/johan/world.geo.json/master/countries.geo.json";
         const response = await fetch(countriesUrl);
         const countriesData = await response.json();

         // Pre-compute bounding boxes and centroids for faster lookups
         const countryMetadata = new Map();
         countriesData.features.forEach((feature) => {
            const iso = feature.properties?.iso_a3 || feature.id;
            try {
               const bbox = turf.bbox(feature);
               const override = COUNTRY_VIEW_OVERRIDES[iso];

               // Use override if available, otherwise calculate from bbox
               const center = override?.center || [(bbox[0] + bbox[2]) / 2, (bbox[1] + bbox[3]) / 2];
               const zoom = override?.zoom || DEFAULT_COUNTRY_ZOOM;
               const reclickZoom = override?.zoom ? override.zoom + 1 : DEFAULT_COUNTRY_RECLICK_ZOOM;

               countryMetadata.set(iso, { bbox, center, zoom, reclickZoom, feature });
            } catch (err) {
               console.warn(`Failed to compute metadata for ${iso}: `, err);
            }
         });

         // ...  getCountryAtPointFast function stays the same ...

         // Optimized point-in-polygon with bbox pre-filter
         function getCountryAtPointFast(coord) {
            const pt = turf.point(coord);
            for (const feature of countriesData.features) {
               const iso = feature.properties?.iso_a3 || feature.id;
               const meta = countryMetadata.get(iso);

               if (meta) {
                  const [minX, minY, maxX, maxY] = meta.bbox;
                  if (coord[0] < minX || coord[0] > maxX || coord[1] < minY || coord[1] > maxY) {
                     continue;
                  }
               }

               try {
                  if (turf.booleanPointInPolygon(pt, feature)) {
                     return feature;
                  }
               } catch (err) {
                  // Skip invalid polygons
               }
            }
            return null;
         }

         const firstLabelLayerId = map
            .getStyle()
            .layers.find((l) => l.type === "symbol")?.id;

         // Map click handler - ONLY handles ocean/empty space clicks
         map.on("click", (e) => {
            const coordinate = [e.lngLat.lng, e.lngLat.lat];
            const countryFeature = getCountryAtPointFast(coordinate);

            if (!countryFeature) {
               const closestRegion = findClosestRegion(coordinate);
               if (closestRegion) {
                  map.flyTo({
                     center: closestRegion.center,
                     zoom: closestRegion.zoom,
                     speed: 0.9,
                     curve: 1,
                  });
               }
            }
         });

         const countryLayer = new GeoJsonLayer({
            id: "country-layer",
            data: countriesData,
            stroked: true,
            filled: true,
            lineWidthMinPixels: 1,
            getFillColor: (d) => {
               const iso = d.properties?.iso_a3 || d.id;
               const value = countryDataRef.current[iso];
               return value
                  ? getColor(value, minValRef.current, maxValRef.current)
                  : [0, 0, 0, 0];
            },
            updateTriggers: { getFillColor: colorVersionRef.current },
            pickable: true,

            onClick: async ({ object, coordinate }) => {
               const iso = object.properties?.iso_a3 || object.id;
               const meta = countryMetadata.get(iso);

               if (currentCountryRef.current?.iso === iso) {
                  // Already selected - zoom in more using reclickZoom
                  if (meta) {
                     map.flyTo({
                        center: meta.center,
                        zoom: meta.reclickZoom,
                        speed: 0.9,
                        curve: 1,
                     });
                  }
                  return;
               }

               // Select new country and zoom to it using the country's zoom level
               setCurrentCountry({ iso, feature: object });

               if (meta) {
                  map.flyTo({
                     center: meta.center,
                     zoom: meta.zoom,
                     speed: 0.9,
                     curve: 1,
                  });
               } else {
                  map.flyTo({
                     center: coordinate,
                     zoom: DEFAULT_COUNTRY_ZOOM,
                     speed: 0.9,
                     curve: 1,
                  });
               }

               // Fetch sales data (same logic as before)
               const startStr = timeRange.startDate
                  ? formatDate(timeRange.startDate)
                  : null;
               const endStr = timeRange.endDate
                  ? formatDate(timeRange.endDate)
                  : null;
               const key = makeCacheKey(iso, startStr, endStr);

               if (salesCacheRef.current[key]) {
                  const cached = salesCacheRef.current[key];
                  setCurrentSales(cached);
                  indexRef.current = createSuperclusterIndex(cached, {
                     radius: 80,
                     maxZoom: 20,
                  });
               } else {
                  const params = {};
                  if (startStr) params.startDate = startStr;
                  if (endStr) params.endDate = endStr;
                  const generated = await fetchSales(object, params);
                  salesCacheRef.current[key] = generated;
                  setCurrentSales(generated);
                  indexRef.current = createSuperclusterIndex(generated, {
                     radius: 80,
                     maxZoom: 20,
                  });
               }

               setActiveView("clusters");
               const zoom = map.getZoom();
               const clusterLayers = buildClusterLayersFromIndex(
                  indexRef.current,
                  zoom,
                  map
               );
               setOverlayLayers([
                  countryLayerRef.current || countryLayer,
                  ...clusterLayers,
               ]);
            },
            beforeId: firstLabelLayerId,
         });

         countryLayerRef.current = countryLayer;

         const deckOverlay = new MapboxOverlay({
            interleaved: true,
            layers: [countryLayer],
         });
         deckOverlayRef.current = deckOverlay;
         map.addControl(deckOverlay);

         let moveTimer = null;
         const MOVE_DEBOUNCE_MS = 80;
         const HIDE_THRESHOLD = initialZoom + 0.2;

         function updateClustersForCurrentView() {
            const deckOverlay = deckOverlayRef.current;
            if (!deckOverlay || !countryLayerRef.current) return;

            const zoom = map.getZoom();

            if (zoom <= HIDE_THRESHOLD) {
               setActiveView("choropleth");
               setOverlayLayers([countryLayerRef.current]);
               return;
            }
            if (!indexRef.current || !currentSalesRef.current) {
               setOverlayLayers([countryLayerRef.current]);
               return;
            }
            if (activeViewRef.current === "clusters") {
               const clusterLayers = buildClusterLayersFromIndex(
                  indexRef.current,
                  zoom,
                  map
               );
               setOverlayLayers([countryLayerRef.current, ...clusterLayers]);
            } else {
               setOverlayLayers([countryLayerRef.current]);
            }
         }

         map.on("move", () => {
            if (moveTimer) clearTimeout(moveTimer);
            moveTimer = setTimeout(() => {
               updateClustersForCurrentView();
               moveTimer = null;
            }, MOVE_DEBOUNCE_MS);
         });

         map.on("moveend", () => {
            if (moveTimer) {
               clearTimeout(moveTimer);
               moveTimer = null;
            }
            updateClustersForCurrentView();
         });
      });

      return () => {
         try {
            map.remove();
         } catch (e) { }
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
   }, [loading]);

   function handleToggleView(view) {
      const map = mapRef.current;
      const deck = deckOverlayRef.current;
      const countryLayer = countryLayerRef.current;
      if (!map || !deck || !countryLayer) return;
      if (map.getZoom() <= initialZoom + 0.2) {
         setActiveView("choropleth");
         deck.setProps({ layers: [countryLayer] });
         return;
      }
      setActiveView(view);
      if (view === "clusters") {
         if (!indexRef.current) {
            deck.setProps({ layers: [countryLayer] });
            return;
         }
         const clusterLayers = buildClusterLayersFromIndex(
            indexRef.current,
            map.getZoom(),
            map
         );
         deck.setProps({ layers: [countryLayer, ...clusterLayers] });
      } else {
         deck.setProps({ layers: [countryLayer] });
      }
   }

   async function handleTimeRangeApply({
      startDate,
      endDate,
      backToDashboard,
   } = {}) {
      if (backToDashboard) {
         setTimeRange({ startDate: null, endDate: null });
         salesCacheRef.current = {};
         indexRef.current = null;
         setCurrentCountry(null);
         setCurrentSales(null);
         seenAddressUuidsRef.current.clear();
         return;
      }

      setTimeRange({ startDate, endDate });
      salesCacheRef.current = {};
      indexRef.current = null;
      setCurrentSales(null);
      seenAddressUuidsRef.current.clear();

      if (
         currentCountryRef.current &&
         currentCountryRef.current.iso &&
         mapRef.current
      ) {
         const iso = currentCountryRef.current.iso;
         const startStr = startDate ? formatDate(startDate) : null;
         const endStr = endDate ? formatDate(endDate) : null;
         const key = makeCacheKey(iso, startStr, endStr);

         const params = {};
         if (startStr) params.startDate = startStr;
         if (endStr) params.endDate = endStr;

         const fc = await fetchSales(currentCountryRef.current.feature, params);
         salesCacheRef.current[key] = fc;
         setCurrentSales(fc);
         indexRef.current = createSuperclusterIndex(fc, {
            radius: 80,
            maxZoom: 20,
         });

         const map = mapRef.current;
         const deck = deckOverlayRef.current;
         const countryLayer = countryLayerRef.current;
         if (!map || !deck || !countryLayer) return;

         const zoom = map.getZoom();
         if (zoom <= initialZoom + 0.2) {
            deck.setProps({ layers: [countryLayer] });
            return;
         }
         const clusterLayers = buildClusterLayersFromIndex(
            indexRef.current,
            zoom,
            map
         );
         deck.setProps({ layers: [countryLayer, ...clusterLayers] });
      }
   }

   function findClosestRegion(coord) {
      let closest = null;
      let minDistance = Infinity;

      REGIONS.forEach((region) => {
         const distance = turf.distance(
            turf.point(coord),
            turf.point(region.center),
            { units: "kilometers" }
         );
         if (distance < minDistance) {
            minDistance = distance;
            closest = region;
         }
      });

      return closest;
   }


   // SSE subscription
   useEffect(() => {
      const mapReady = mapRef.current;
      if (!mapReady) return;

      const base = `${BASE_URL}/api/addresses/stream`;
      const es = new EventSource(base, { withCredentials: true });

      let pending = false;
      let timer = null;
      const DEBOUNCE_MS = 100;

      function getCurrentCacheKey() {
         const current = currentCountryRef.current;
         if (!current || !current.iso) return null;
         const startStr = timeRange.startDate
            ? formatDate(timeRange.startDate)
            : null;
         const endStr = timeRange.endDate
            ? formatDate(timeRange.endDate)
            : null;
         return makeCacheKey(current.iso, startStr, endStr);
      }

      function scheduleIndexRebuildAndRender() {
         if (pending) return;
         pending = true;
         if (timer) clearTimeout(timer);
         timer = setTimeout(() => {
            try {
               const key = getCurrentCacheKey();
               const fc = key ? salesCacheRef.current[key] : null;
               if (fc && fc.features && fc.features.length) {
                  indexRef.current = createSuperclusterIndex(fc, {
                     radius: 80,
                     maxZoom: 20,
                  });
                  const map = mapRef.current;
                  if (!map) return;
                  const zoom = map.getZoom();
                  if (zoom <= initialZoom + 0.2) {
                     setOverlayLayers([countryLayerRef.current]);
                  } else {
                     const clusterLayers = buildClusterLayersFromIndex(
                        indexRef.current,
                        zoom,
                        map
                     );
                     setOverlayLayers([
                        countryLayerRef.current,
                        ...clusterLayers,
                     ]);
                  }
                  setCurrentSales(fc);
               } else {
                  if (countryLayerRef.current)
                     setOverlayLayers([countryLayerRef.current]);
               }
            } catch (err) {
               console.error("scheduleIndexRebuildAndRender failed", err);
            } finally {
               pending = false;
               timer = null;
            }
         }, DEBOUNCE_MS);
      }

      const handleSalesOffer = (ev) => {
         if (!ev || !ev.data) return;
         let payload;
         try {
            payload = JSON.parse(ev.data);
         } catch (err) {
            console.warn("Ignoring non-json sales-offer event");
            return;
         }

         const uniqueId = payload.salesOfferUuid || payload.uuid || null;

         // choropleth increment only once per unique id
         if (
            payload.countryCode &&
            uniqueId &&
            !seenAddressUuidsRef.current.has(uniqueId)
         ) {
            const incoming = payload.countryCode.toUpperCase();
            const keys = Object.keys(countryDataRef.current);
            let matchedKey = keys.find((k) => k.toUpperCase() === incoming);
            if (!matchedKey) {
               matchedKey = keys.find(
                  (k) =>
                     k.toUpperCase().startsWith(incoming) ||
                     incoming.startsWith(k.toUpperCase().slice(0, 2))
               );
            }
            if (matchedKey) {
               const next = { ...countryDataRef.current };
               next[matchedKey] = (next[matchedKey] || 0) + 1;
               applyCountryData(next);
               seenAddressUuidsRef.current.add(uniqueId);
            }
         } else if (payload.countryCode && !uniqueId) {
            const incoming = payload.countryCode.toUpperCase();
            const keys = Object.keys(countryDataRef.current);
            const matchedKey = keys.find(
               (k) =>
                  k.toUpperCase() === incoming ||
                  k.toUpperCase().startsWith(incoming)
            );
            if (matchedKey) {
               const next = { ...countryDataRef.current };
               next[matchedKey] = (next[matchedKey] || 0) + 1;
               applyCountryData(next);
            }
         }

         // create feature for selected country when coordinates are present
         const current = currentCountryRef.current;
         if (current && current.iso && payload.countryCode) {
            const selectedIso = current.iso.toUpperCase();
            const incoming = payload.countryCode.toUpperCase();
            const matches =
               selectedIso === incoming ||
               selectedIso.startsWith(incoming) ||
               incoming.startsWith(selectedIso.slice(0, 2));

            if (
               matches &&
               payload.latitude != null &&
               payload.longitude != null
            ) {
               const key = getCurrentCacheKey();
               const feature = {
                  type: "Feature",
                  geometry: {
                     type: "Point",
                     coordinates: [
                        Number(payload.longitude),
                        Number(payload.latitude),
                     ],
                  },
                  properties: {
                     address: payload.address || "",
                     company: payload.customerCompanyName || "",
                     amount: payload.amount ?? 1,
                     salesOfferUuid: payload.salesOfferUuid || null,
                     __raw: payload,
                     __uuid: uniqueId,
                  },
               };

               const keyToUse = key || makeCacheKey(current.iso, null, null);
               const fc = salesCacheRef.current[keyToUse] || {
                  type: "FeatureCollection",
                  features: [],
               };
               fc.features = fc.features.concat(feature);
               salesCacheRef.current[keyToUse] = fc;
               setCurrentSales(fc);
               rebuildIndexAndOverlayImmediately(keyToUse);
            }
         }
      };

      const handleAddress = (ev) => {
         if (!ev || !ev.data) return;
         let payload;
         try {
            payload = JSON.parse(ev.data);
         } catch (err) {
            return;
         }

         const uuid = payload.uuid || null;
         const incomingCountry = payload.countryCode
            ? payload.countryCode.toUpperCase()
            : null;

         // Always increment choropleth once per address uuid (if provided)
         if (
            incomingCountry &&
            uuid &&
            !seenAddressUuidsRef.current.has(uuid)
         ) {
            const keys = Object.keys(countryDataRef.current);
            const matchedKey = keys.find(
               (k) =>
                  k.toUpperCase() === incomingCountry ||
                  k.toUpperCase().startsWith(incomingCountry)
            );
            if (matchedKey) {
               const next = { ...countryDataRef.current };
               next[matchedKey] = (next[matchedKey] || 0) + 1;
               applyCountryData(next);
               seenAddressUuidsRef.current.add(uuid);
            }
         } else if (incomingCountry && !uuid) {
            const keys = Object.keys(countryDataRef.current);
            const matchedKey = keys.find(
               (k) =>
                  k.toUpperCase() === incomingCountry ||
                  k.toUpperCase().startsWith(incomingCountry)
            );
            if (matchedKey) {
               const next = { ...countryDataRef.current };
               next[matchedKey] = (next[matchedKey] || 0) + 1;
               applyCountryData(next);
            }
         }

         // For selected country: add placeholder on PENDING/IN_PROGRESS, replace on SUCCESS
         const current = currentCountryRef.current;
         if (!current || !current.iso || !incomingCountry) return;

         const selectedIso = current.iso.toUpperCase();
         const incoming = incomingCountry;
         const matches =
            selectedIso === incoming ||
            selectedIso.startsWith(incoming) ||
            incoming.startsWith(selectedIso.slice(0, 2));
         if (!matches) return;

         const key = getCurrentCacheKey();
         const keyToUse = key || makeCacheKey(current.iso, null, null);
         const fc = salesCacheRef.current[keyToUse] || {
            type: "FeatureCollection",
            features: [],
         };

         // SUCCESS -> real coords available: replace placeholder by uuid or append
         if (
            payload.geocodeStatus === "SUCCESS" &&
            payload.latitude != null &&
            payload.longitude != null
         ) {
            const uuidLocal = uuid;
            let replaced = false;
            if (uuidLocal) {
               for (let i = 0; i < fc.features.length; i++) {
                  const f = fc.features[i];
                  const id =
                     f.properties &&
                     (f.properties.__uuid ||
                        (f.properties.__raw && f.properties.__raw.uuid));
                  if (id === uuidLocal) {
                     fc.features[i] = {
                        type: "Feature",
                        geometry: {
                           type: "Point",
                           coordinates: [
                              Number(payload.longitude),
                              Number(payload.latitude),
                           ],
                        },
                        properties: {
                           address: payload.street || "",
                           company: "",
                           amount: 1,
                           salesOfferUuid: null,
                           __raw: payload,
                           __uuid: uuidLocal,
                        },
                     };
                     replaced = true;
                     break;
                  }
               }
            }
            if (!replaced) {
               const feature = {
                  type: "Feature",
                  geometry: {
                     type: "Point",
                     coordinates: [
                        Number(payload.longitude),
                        Number(payload.latitude),
                     ],
                  },
                  properties: {
                     address: payload.street || "",
                     company: "",
                     amount: 1,
                     salesOfferUuid: null,
                     __raw: payload,
                     __uuid: uuid,
                  },
               };
               fc.features = fc.features.concat(feature);
            }
            salesCacheRef.current[keyToUse] = fc;
            setCurrentSales(fc);
            rebuildIndexAndOverlayImmediately(keyToUse);
            return;
         }

         // Non-success (PENDING / IN_PROGRESS): add placeholder if not present
         const existsByUuid =
            uuid &&
            fc.features.some((f) => {
               const id =
                  f.properties &&
                  (f.properties.__uuid ||
                     (f.properties.__raw && f.properties.__raw.uuid));
               return id === uuid;
            });

         if (!existsByUuid) {
            const placeholder = createPlaceholderFeature(
               current.feature,
               payload
            );
            fc.features = fc.features.concat(placeholder);
            salesCacheRef.current[keyToUse] = fc;
            setCurrentSales(fc);
            rebuildIndexAndOverlayImmediately(keyToUse);
         }
      };

      const connected = () => { };
      const handleError = (err) => {
         console.warn("SSE error:", err);
      };

      es.addEventListener("sales-offer", handleSalesOffer);
      es.addEventListener("address", handleAddress);
      es.addEventListener("connected", connected);
      es.onerror = handleError;
      es.onopen = () => { };

      return () => {
         try {
            es.removeEventListener("sales-offer", handleSalesOffer);
            es.removeEventListener("address", handleAddress);
            es.removeEventListener("connected", connected);
            es.close();
         } catch (e) { }
         if (timer) clearTimeout(timer);
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
   }, [mapRef.current, timeRange.startDate, timeRange.endDate]);

   const currentStartStr = timeRange.startDate
      ? formatDate(timeRange.startDate)
      : null;
   const currentEndStr = timeRange.endDate
      ? formatDate(timeRange.endDate)
      : null;
   const currentCacheKey = currentCountry
      ? makeCacheKey(currentCountry.iso, currentStartStr, currentEndStr)
      : null;

   const salesCount =
      currentCountry &&
         currentCacheKey &&
         salesCacheRef.current[currentCacheKey]
         ? salesCacheRef.current[currentCacheKey].features.length
         : 0;

   return (
      <>
         <div
            id="map"
            style={{
               position: "absolute",
               top: 0,
               left: 0,
               width: "100%",
               height: "100%",
            }}
         />
         <div style={{ position: "absolute", zIndex: 2, right: 12, top: 12 }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
               <TimeRangeFilter onApply={handleTimeRangeApply} />
               <div style={{ display: "flex", gap: 8 }}>
                  <button onClick={() => handleToggleView("choropleth")}>
                     Choropleth
                  </button>
                  <button onClick={() => handleToggleView("clusters")}>
                     Clusters
                  </button>
               </div>
               <div
                  style={{
                     marginTop: 8,
                     background: "rgba(0,0,0,0.6)",
                     padding: 8,
                     borderRadius: 6,
                     color: "#fff",
                  }}
               >
                  <div>
                     Selected country:{" "}
                     {currentCountry ? currentCountry.iso : "—"}
                  </div>
                  <div>Sales: {salesCount}</div>
               </div>
            </div>
         </div>
         <Legend minVal={minVal} maxVal={maxVal} loading={loading} />
      </>
   );
}
