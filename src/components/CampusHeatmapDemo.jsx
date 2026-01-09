import React, { useEffect, useRef } from "react";
import simpleheat from "simpleheat";
import BLOCK_ANCHORS from "../data/blocks";
import REPORTS from "../data/reports";

const IMAGE_WIDTH = 1000;
const IMAGE_HEIGHT = 600;

function CampusHeatmapDemo() {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!canvasRef.current) return;

    const heat = simpleheat(canvasRef.current);

    // Build dataset from reports
    const points = REPORTS.map((report) => {
      const anchor = BLOCK_ANCHORS.find((b) => b.name === report.block);
      return anchor ? [anchor.x, anchor.y, 1] : null;
    }).filter(Boolean);

    // Aggregate values at same coordinates
    const aggregated = new Map();
    points.forEach(([x, y, v]) => {
      const key = `${x},${y}`;
      aggregated.set(key, (aggregated.get(key) || 0) + v);
    });

    const data = Array.from(aggregated.entries()).map(([key, value]) => {
      const [xStr, yStr] = key.split(",");
      return [parseInt(xStr, 10), parseInt(yStr, 10), value];
    });

    heat.data(data);
    heat.radius(40, 25); // radius and blur
    heat.max(data.reduce((m, d) => Math.max(m, d[2]), 1));
    heat.draw();
  }, []);

  return (
    <div>
      <div className="title">Campus Issue Density (Demo)</div>

      <div className="frame">
        {/* Base image */}
        <img
          src="/campus.png"   /* or /campus.jpg depending on your file */
          alt="Campus satellite"
          width={IMAGE_WIDTH}
          height={IMAGE_HEIGHT}
          draggable={false}
        />

        {/* Heatmap overlay */}
        <canvas
          ref={canvasRef}
          className="heatmap-overlay"
          width={IMAGE_WIDTH}
          height={IMAGE_HEIGHT}
        />

        {/* Block labels */}
        {BLOCK_ANCHORS.map((b) => (
          <div
            key={b.name}
            className="block-label"
            style={{
              left: b.x - 30,
              top: b.y - 20,
            }}
          >
            {b.name}
          </div>
        ))}
      </div>

      <div className="legend">
        Darker regions indicate higher concentration of reported issues.
      </div>
    </div>
  );
}

export default CampusHeatmapDemo;
