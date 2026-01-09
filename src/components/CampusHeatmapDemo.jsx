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

    const points = REPORTS.map((report) => {
      const anchor = BLOCK_ANCHORS.find((b) => b.name === report.block);
      return anchor ? [anchor.x, anchor.y, 1] : null;
    }).filter(Boolean);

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
    heat.radius(40, 25);
    heat.max(data.reduce((m, d) => Math.max(m, d[2]), 1));
    heat.draw();
  }, []);

  return (
    <div className="page-wrapper">
      <h1 className="page-title">Campus Issue Density </h1>

      <div className="content-row">
        <div className="heatmap-frame">
          <img
            src="/campus.png"
            alt="Campus satellite"
            width={IMAGE_WIDTH}
            height={IMAGE_HEIGHT}
            draggable={false}
          />

          <canvas
            ref={canvasRef}
            className="heatmap-overlay"
            width={IMAGE_WIDTH}
            height={IMAGE_HEIGHT}
          />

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

        <div className="legend-side">
          <div className="legend-label max-label">Max Priority</div>
          <div className="legend-bar"></div>
          <div className="legend-label low-label">Low Priority</div>
        </div>
      </div>
    </div>
  );
}

export default CampusHeatmapDemo;
