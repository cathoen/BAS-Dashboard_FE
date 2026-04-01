// salesLayers.js
// Exposes:
//  - createSuperclusterIndex(salesGeojson, options)
//  - buildClusterLayersFromIndex(index, zoom, maplibreMap)
//  - (kept) buildHeatmapLayer for future use (not used by default)

import { HeatmapLayer } from "@deck.gl/aggregation-layers";
import { ScatterplotLayer, TextLayer } from "@deck.gl/layers";
import Supercluster from "supercluster";

/**
 * buildHeatmapLayer
 * - Kept for extendability, but not used by default per your request.
 */
export function buildHeatmapLayer(salesGeojson) {
   if (!salesGeojson) {
      return new HeatmapLayer({
         id: "sales-heatmap",
         data: [],
         getPosition: (d) => d.geometry.coordinates,
      });
   }

   return new HeatmapLayer({
      id: "sales-heatmap",
      data: salesGeojson.features,
      getPosition: (d) => d.geometry.coordinates,
      getWeight: (d) => (d.properties && d.properties.amount ? d.properties.amount : 1),
      radiusPixels: 40,
      intensity: 2,
      threshold: 0.03,
   });
}

/**
 * createSuperclusterIndex
 * - Build and return a Supercluster index for a given FeatureCollection of points.
 * - Keep the index around and reuse it for cluster queries which is much faster than rebuilding on every render.
 */
export function createSuperclusterIndex(salesGeojson, options = { radius: 60, maxZoom: 20 }) {
   if (!salesGeojson || !salesGeojson.features || !salesGeojson.features.length) return null;

   const index = new Supercluster({
      radius: options.radius ?? 60,
      maxZoom: options.maxZoom ?? 20,
      // you can add map/reduce here to aggregate custom metadata
   });

   index.load(
      salesGeojson.features.map((f) => ({
         type: "Feature",
         geometry: f.geometry,
         properties: f.properties || {},
      }))
   );

   return index;
}

/**
 * buildClusterLayersFromIndex
 * - Given an existing Supercluster index, returns optimized Deck.gl layers:
 *   - scatterplot cluster circles (pixel-based radii)
 *   - text labels (counts)
 *   - single-point scatterplot (tiny dots)
 *
 * - maplibreMap is used to compute current viewport bbox (so clusters are for visible area) and to flyTo on cluster click.
 */
export function buildClusterLayersFromIndex(index, zoom = 5, maplibreMap = null) {
   if (!index) return [];

   // decide cluster zoom (supercluster expects integer zoom)
   const z = Math.max(0, Math.floor(zoom));

   // compute bbox for current viewport if map is provided, else world
   let bbox = [-180, -85, 180, 85];
   if (maplibreMap && typeof maplibreMap.getBounds === "function") {
      const b = maplibreMap.getBounds();
      bbox = [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()];
   }

   const clusters = index.getClusters(bbox, z);

   const clusterFeatures = clusters.filter((c) => c.properties && c.properties.cluster);
   const pointFeatures = clusters.filter((c) => !(c.properties && c.properties.cluster));

   function formatCount(n) {
      if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, "") + "k";
      return String(n);
   }

   function pixelRadiusForCount(count) {
      const r = 8 + Math.log2(count + 1) * 6;
      return Math.min(40, Math.max(8, Math.round(r)));
   }

   // cluster circles (pixel units so they remain visually reasonable)
   const clusterLayer = new ScatterplotLayer({
      id: "clusters-layer",
      data: clusterFeatures,
      getPosition: (d) => d.geometry.coordinates,
      radiusUnits: "pixels",
      getRadius: (d) => {
         const count = d.properties && d.properties.point_count ? d.properties.point_count : 1;
         return pixelRadiusForCount(count);
      },
      pickable: true,
      getFillColor: (d) => {
         const count = d.properties && d.properties.point_count ? d.properties.point_count : 1;
         if (count > 100) return [200, 45, 45, 220];
         if (count > 20) return [255, 120, 45, 200];
         return [0, 122, 255, 200];
      },
      onClick: ({ object }) => {
         if (!object || !index || !maplibreMap) return;
         const clusterId = object.properties && object.properties.cluster_id;
         if (clusterId == null) return;
         try {
            const expansionZoom = index.getClusterExpansionZoom(clusterId);
            const [lng, lat] = object.geometry.coordinates;
            maplibreMap.flyTo({
               center: [lng, lat],
               zoom: Math.min(expansionZoom + 1, 20),
               speed: 0.8,
               curve: 1,
            });
         } catch (err) {
            const [lng, lat] = object.geometry.coordinates;
            const currentZoom = Math.round(maplibreMap.getZoom());
            maplibreMap.flyTo({
               center: [lng, lat],
               zoom: Math.min(currentZoom + 2, 20),
               speed: 0.8,
               curve: 1,
            });
         }
      },
   });

   // label layer for counts
   const clusterTextLayer = new TextLayer({
      id: "clusters-text",
      data: clusterFeatures,
      pickable: false,
      getPosition: (d) => d.geometry.coordinates,
      getText: (d) => {
         const count = d.properties && d.properties.point_count ? d.properties.point_count : 0;
         return formatCount(count);
      },
      getSize: (d) => {
         const count = d.properties && d.properties.point_count ? d.properties.point_count : 0;
         return Math.min(18, Math.max(12, 10 + Math.log2(count + 1) * 2));
      },
      sizeUnits: "pixels",
      getColor: [255, 255, 255],
      getTextAnchor: "middle",
      getAlignmentBaseline: "center",
   });

   // single point layer (tiny dots)
   const pointsLayer = new ScatterplotLayer({
      id: "points-layer",
      data: pointFeatures,
      getPosition: (d) => d.geometry.coordinates,
      radiusUnits: "pixels",
      getRadius: 3,
      pickable: true,
      getFillColor: [0, 200, 100, 220],
      onClick: ({ object }) => {
         if (!object) return;
         // Intentionally minimal: users don't need full address by default.
         console.log("Clicked sale point:", object.properties);
      },
   });

   // Order: clusters (circles) -> labels -> points
   return [clusterLayer, clusterTextLayer, pointsLayer];
}
