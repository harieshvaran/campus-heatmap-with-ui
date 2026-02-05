import React, { useEffect, useRef, useMemo, useState } from "react";
import simpleheat from "simpleheat";
import BLOCK_ANCHORS from "../data/blocks";
import REPORTS from "../data/reports";

const IMAGE_WIDTH = 1000;
const IMAGE_HEIGHT = 600;

function CampusHeatmapDemo() {
  const canvasRef = useRef(null);
  const [heatmapLoaded, setHeatmapLoaded] = useState(false);
  const [hoveredBlock, setHoveredBlock] = useState(null);

  // Calculate statistics
  const stats = useMemo(() => {
    const blockCounts = REPORTS.reduce((acc, report) => {
      acc[report.block] = (acc[report.block] || 0) + 1;
      return acc;
    }, {});

    const sortedBlocks = Object.entries(blockCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 3);

    return {
      totalReports: REPORTS.length,
      totalBlocks: Object.keys(blockCounts).length,
      topBlocks: sortedBlocks,
      blockCounts,
    };
  }, []);

  useEffect(() => {
    if (!canvasRef.current) return;

    // Small delay for smooth animation
    const timer = setTimeout(() => {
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
      setHeatmapLoaded(true);
    }, 300);

    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="page-wrapper">
      <header className="header">
        <div className="header-icon">🗺️</div>
        <h1 className="page-title">Campus Issue Density Heatmap</h1>
        <p className="page-subtitle">Visual representation of issue reports across campus blocks</p>
        <div className="header-divider"></div>
      </header>

      <div className="stats-grid">
        <div className="stat-card stat-card-1" style={{ animationDelay: '0.1s' }}>
          <div className="stat-icon-wrapper">
            <div className="stat-icon">📊</div>
            <div className="stat-icon-glow"></div>
          </div>
          <div className="stat-content">
            <div className="stat-value">{stats.totalReports}</div>
            <div className="stat-label">Total Reports</div>
            <div className="stat-trend">All time</div>
          </div>
        </div>
        <div className="stat-card stat-card-2" style={{ animationDelay: '0.2s' }}>
          <div className="stat-icon-wrapper">
            <div className="stat-icon">🏢</div>
            <div className="stat-icon-glow"></div>
          </div>
          <div className="stat-content">
            <div className="stat-value">{stats.totalBlocks}</div>
            <div className="stat-label">Affected Blocks</div>
            <div className="stat-trend">Active locations</div>
          </div>
        </div>
        <div className="stat-card stat-card-3 highlight" style={{ animationDelay: '0.3s' }}>
          <div className="stat-icon-wrapper">
            <div className="stat-icon">🔥</div>
            <div className="stat-icon-glow pulse"></div>
          </div>
          <div className="stat-content">
            <div className="stat-value">{stats.topBlocks[0]?.[1] || 0}</div>
            <div className="stat-label">Most Issues</div>
            <div className="stat-trend">{stats.topBlocks[0]?.[0] || 'N/A'}</div>
          </div>
        </div>
      </div>

      <div className="content-row">
        <div className="heatmap-container">
          <div className="heatmap-header">
            <h3 className="heatmap-title">
              <span className="heatmap-title-icon">📍</span>
              Campus Map Overview
            </h3>
            <div className="heatmap-info">
              {heatmapLoaded ? (
                <span className="status-indicator active">
                  <span className="status-dot"></span>
                  Live Data
                </span>
              ) : (
                <span className="status-indicator">
                  <span className="status-dot loading"></span>
                  Loading...
                </span>
              )}
            </div>
          </div>
          <div className={`heatmap-frame ${heatmapLoaded ? 'loaded' : ''}`}>
            <div className="heatmap-image-wrapper">
              <img
                src="/campus.png"
                alt="Campus satellite"
                width={IMAGE_WIDTH}
                height={IMAGE_HEIGHT}
                draggable={false}
                className={heatmapLoaded ? 'loaded' : ''}
              />
              <canvas
                ref={canvasRef}
                className={`heatmap-overlay ${heatmapLoaded ? 'loaded' : ''}`}
                width={IMAGE_WIDTH}
                height={IMAGE_HEIGHT}
              />
            </div>

            {BLOCK_ANCHORS.map((b) => {
              const reportCount = stats.blockCounts[b.name] || 0;
              const isHovered = hoveredBlock === b.name;
              return (
                <div
                  key={b.name}
                  className={`block-label ${reportCount > 0 ? 'has-reports' : ''} ${isHovered ? 'hovered' : ''}`}
                  style={{
                    left: b.x - 30,
                    top: b.y - 20,
                  }}
                  onMouseEnter={() => setHoveredBlock(b.name)}
                  onMouseLeave={() => setHoveredBlock(null)}
                >
                  <span className="block-label-text">{b.name}</span>
                  {reportCount > 0 && (
                    <span className="report-badge pulse-badge">{reportCount}</span>
                  )}
                  {isHovered && reportCount > 0 && (
                    <div className="block-tooltip">
                      <div className="tooltip-title">{b.name}</div>
                      <div className="tooltip-count">{reportCount} issue{reportCount !== 1 ? 's' : ''} reported</div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="legend-side">
          <div className="legend-card legend-card-1" style={{ animationDelay: '0.4s' }}>
            <div className="legend-header">
              <h3 className="legend-title">
                <span className="legend-icon">🌡️</span>
                Heat Intensity
              </h3>
            </div>
            <div className="legend-content">
              <div className="legend-label max-label">
                <span>High</span>
                <span className="legend-indicator high"></span>
              </div>
              <div className="legend-bar-wrapper">
                <div className="legend-bar"></div>
                <div className="legend-bar-glow"></div>
              </div>
              <div className="legend-label low-label">
                <span>Low</span>
                <span className="legend-indicator low"></span>
              </div>
            </div>
            <div className="legend-description">
              <span className="description-icon">💡</span>
              Red areas indicate higher issue density
            </div>
          </div>

          {stats.topBlocks.length > 0 && (
            <div className="legend-card legend-card-2" style={{ animationDelay: '0.5s' }}>
              <div className="legend-header">
                <h3 className="legend-title">
                  <span className="legend-icon">🏆</span>
                  Top Affected Blocks
                </h3>
              </div>
              <div className="top-blocks-list">
                {stats.topBlocks.map(([block, count], index) => {
                  const isHovered = hoveredBlock === block;
                  return (
                    <div 
                      key={block} 
                      className={`top-block-item ${isHovered ? 'highlighted' : ''}`}
                      onMouseEnter={() => setHoveredBlock(block)}
                      onMouseLeave={() => setHoveredBlock(null)}
                      style={{ animationDelay: `${0.6 + index * 0.1}s` }}
                    >
                      <span className={`rank-badge rank-${index + 1}`}>
                        {index === 0 ? '🥇' : index === 1 ? '🥈' : '🥉'}
                      </span>
                      <span className="block-name">{block}</span>
                      <span className="block-count">{count}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default CampusHeatmapDemo;
