import { generateLegendStops } from "../../utils/colorScale.js";

export default function Legend({ minVal, maxVal, loading }) {
   const legendStops = generateLegendStops(minVal, maxVal, 5);

   return (
      <div
         style={{
            position: "absolute",
            bottom: "20px",
            left: "20px",
            backgroundColor: "rgba(0, 0, 0, 0.6)",
            color: "white",
            padding: "15px",
            borderRadius: "6px",
            width: "220px",
            zIndex: 10,
         }}
      >
         <h4 style={{ marginTop: 0 }}>Legend</h4>
         {loading && <p>Loading data...</p>}
         {!loading &&
            legendStops.map((stop, idx) => (
               <div
                  key={idx}
                  style={{
                     display: "flex",
                     alignItems: "center",
                     marginBottom: "4px",
                  }}
               >
                  <div
                     style={{
                        width: "20px",
                        height: "20px",
                        backgroundColor: stop.color,
                        marginRight: "8px",
                        border: "1px solid #fff",
                     }}
                  />
                  <span>{stop.value.toFixed(0)}</span>
               </div>
            ))}
      </div>
   );
}
