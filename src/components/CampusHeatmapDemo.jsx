import React, { useEffect, useRef, useMemo, useState } from "react";
import simpleheat from "simpleheat";
import BLOCK_ANCHORS from "../data/blocks";
import REPORTS from "../data/reports";
import BlockDetailsModal from "./BlockDetailsModal";
import FilterPanel from "./FilterPanel";
import TrendsChart from "./TrendsChart";
import ExportButton from "./ExportButton";
import { ISSUE_TYPES, SEVERITY_LEVELS, STATUS_OPTIONS } from "../data/reports";

const IMAGE_WIDTH = 1000;
const IMAGE_HEIGHT = 600;

function CampusHeatmapDemo() {
  const canvasRef = useRef(null);
  const [heatmapLoaded, setHeatmapLoaded] = useState(false);
  const [hoveredBlock, setHoveredBlock] = useState(null);
  const [selectedBlock, setSelectedBlock] = useState(null);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [showTrends, setShowTrends] = useState(true);
  
  const [filters, setFilters] = useState({
    search: '',
    types: [],
    severities: [],
    statuses: [],
    dateFrom: '',
    dateTo: '',
    showZeroReports: false,
  });

  // Apply filters to reports
  const filteredReports = useMemo(() => {
    return REPORTS.filter(report => {
      // Search filter
      if (filters.search && !report.block.toLowerCase().includes(filters.search.toLowerCase())) {
        return false;
      }
      
      // Type filter
      if (filters.types.length > 0 && !filters.types.includes(report.type)) {
        return false;
      }
      
      // Severity filter
      if (filters.severities.length > 0 && !filters.severities.includes(report.severity)) {
        return false;
      }
      
      // Status filter
      if (filters.statuses.length > 0 && !filters.statuses.includes(report.status)) {
        return false;
      }
      
      // Date filters
      if (filters.dateFrom && report.date < filters.dateFrom) {
        return false;
      }
      if (filters.dateTo && report.date > filters.dateTo) {
        return false;
      }
      
      return true;
    });
  }, [filters]);

  // Calculate statistics based on filtered reports
  const stats = useMemo(() => {
    const blockCounts = filteredReports.reduce((acc, report) => {
      acc[report.block] = (acc[report.block] || 0) + 1;
      return acc;
    }, {});

    const sortedBlocks = Object.entries(blockCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 3);

    const typeDistribution = filteredReports.reduce((acc, report) => {
      acc[report.type] = (acc[report.type] || 0) + 1;
      return acc;
    }, {});

    const severityDistribution = filteredReports.reduce((acc, report) => {
      acc[report.severity] = (acc[report.severity] || 0) + 1;
      return acc;
    }, {});

    const statusDistribution = filteredReports.reduce((acc, report) => {
      acc[report.status] = (acc[report.status] || 0) + 1;
      return acc;
    }, {});

    return {
      totalReports: filteredReports.length,
      totalBlocks: Object.keys(blockCounts).length,
      topBlocks: sortedBlocks,
      blockCounts,
      typeDistribution,
      severityDistribution,
      statusDistribution,
      openReports: filteredReports.filter(r => r.status === 'Open' || r.status === 'In Progress').length,
      criticalReports: filteredReports.filter(r => r.severity === 'Critical').length,
    };
  }, [filteredReports]);

  // Filter visible blocks
  const visibleBlocks = useMemo(() => {
    return BLOCK_ANCHORS.filter(block => {
      if (!filters.showZeroReports) {
        const count = stats.blockCounts[block.name] || 0;
        if (count === 0) return false;
      }
      if (filters.search && !block.name.toLowerCase().includes(filters.search.toLowerCase())) {
        return false;
      }
      return true;
    });
  }, [filters, stats.blockCounts]);

  // Update heatmap when filtered reports change
  useEffect(() => {
    if (!canvasRef.current) return;

    const heat = simpleheat(canvasRef.current);
    const ctx = canvasRef.current.getContext('2d');
    ctx.clearRect(0, 0, IMAGE_WIDTH, IMAGE_HEIGHT);

    const points = filteredReports.map((report) => {
      const anchor = BLOCK_ANCHORS.find((b) => b.name === report.block);
      // Weight by severity
      const weight = report.severity === 'Critical' ? 2 : report.severity === 'High' ? 1.5 : report.severity === 'Medium' ? 1 : 0.5;
      return anchor ? [anchor.x, anchor.y, weight] : null;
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

    if (data.length > 0) {
      heat.data(data);
      heat.radius(40, 25);
      heat.max(data.reduce((m, d) => Math.max(m, d[2]), 1));
      heat.draw();
    }
    
    setHeatmapLoaded(true);
  }, [filteredReports]);

  // Dark mode effect
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', isDarkMode ? 'dark' : 'light');
  }, [isDarkMode]);

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const handleResetFilters = () => {
    setFilters({
      search: '',
      types: [],
      severities: [],
      statuses: [],
      dateFrom: '',
      dateTo: '',
      showZeroReports: false,
    });
  };

  const handleBlockClick = (block) => {
    setSelectedBlock(block);
  };

  return (
    <div className={`page-wrapper ${isDarkMode ? 'dark-mode' : ''}`}>
      <header className="header">
        <div className="header-top">
          <div className="header-left">
            <div className="header-icon">🗺️</div>
            <div>
              <h1 className="page-title">Campus Issue Density Heatmap</h1>
              <p className="page-subtitle">Visual representation of issue reports across campus blocks</p>
            </div>
          </div>
          <div className="header-actions">
            <button 
              className="theme-toggle"
              onClick={() => setIsDarkMode(!isDarkMode)}
              title={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {isDarkMode ? '☀️' : '🌙'}
            </button>
            <ExportButton reports={filteredReports} />
          </div>
        </div>
        <div className="header-divider"></div>
      </header>

      <div className="controls-bar">
        <button 
          className={`control-button ${showFilters ? 'active' : ''}`}
          onClick={() => setShowFilters(!showFilters)}
        >
          <span>🔍</span> {showFilters ? 'Hide' : 'Show'} Filters
        </button>
        <button 
          className={`control-button ${showTrends ? 'active' : ''}`}
          onClick={() => setShowTrends(!showTrends)}
        >
          <span>📈</span> {showTrends ? 'Hide' : 'Show'} Trends
        </button>
        {Object.values(filters).some(v => 
          Array.isArray(v) ? v.length > 0 : v !== '' && v !== false
        ) && (
          <span className="filter-indicator">
            Filters Active ({Object.values(filters).filter(v => 
              Array.isArray(v) ? v.length > 0 : v !== '' && v !== false
            ).length})
          </span>
        )}
      </div>

      {showFilters && (
        <div className="filter-panel-container">
          <FilterPanel 
            filters={filters} 
            onFilterChange={handleFilterChange}
            onReset={handleResetFilters}
          />
        </div>
      )}

      <div className="stats-grid">
        <div className="stat-card stat-card-1" style={{ animationDelay: '0.1s' }}>
          <div className="stat-icon-wrapper">
            <div className="stat-icon">📊</div>
            <div className="stat-icon-glow"></div>
          </div>
          <div className="stat-content">
            <div className="stat-value">{stats.totalReports}</div>
            <div className="stat-label">Total Reports</div>
            <div className="stat-trend">{filteredReports.length === REPORTS.length ? 'All time' : 'Filtered'}</div>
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
        <div className="stat-card stat-card-4" style={{ animationDelay: '0.4s' }}>
          <div className="stat-icon-wrapper">
            <div className="stat-icon">⚠️</div>
            <div className="stat-icon-glow"></div>
          </div>
          <div className="stat-content">
            <div className="stat-value">{stats.criticalReports}</div>
            <div className="stat-label">Critical Issues</div>
            <div className="stat-trend">Requires attention</div>
          </div>
        </div>
        <div className="stat-card stat-card-5" style={{ animationDelay: '0.5s' }}>
          <div className="stat-icon-wrapper">
            <div className="stat-icon">📋</div>
            <div className="stat-icon-glow"></div>
          </div>
          <div className="stat-content">
            <div className="stat-value">{stats.openReports}</div>
            <div className="stat-label">Open Reports</div>
            <div className="stat-trend">Pending resolution</div>
          </div>
        </div>
      </div>

      {showTrends && (
        <div className="trends-section">
          <TrendsChart reports={filteredReports} />
        </div>
      )}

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
                  {filteredReports.length} Reports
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

            {visibleBlocks.map((b) => {
              const reportCount = stats.blockCounts[b.name] || 0;
              const isHovered = hoveredBlock === b.name;
              const blockReports = filteredReports.filter(r => r.block === b.name);
              const hasCritical = blockReports.some(r => r.severity === 'Critical');
              
              return (
                <div
                  key={b.name}
                  className={`block-label ${reportCount > 0 ? 'has-reports' : ''} ${isHovered ? 'hovered' : ''} ${hasCritical ? 'has-critical' : ''}`}
                  style={{
                    left: b.x - 30,
                    top: b.y - 20,
                  }}
                  onMouseEnter={() => setHoveredBlock(b.name)}
                  onMouseLeave={() => setHoveredBlock(null)}
                  onClick={() => handleBlockClick(b)}
                >
                  <span className="block-label-text">{b.name}</span>
                  {reportCount > 0 && (
                    <span className={`report-badge ${hasCritical ? 'critical' : ''} pulse-badge`}>
                      {reportCount}
                    </span>
                  )}
                  {isHovered && reportCount > 0 && (
                    <div className="block-tooltip">
                      <div className="tooltip-title">{b.name}</div>
                      <div className="tooltip-count">{reportCount} issue{reportCount !== 1 ? 's' : ''} reported</div>
                      {hasCritical && <div className="tooltip-critical">⚠️ Critical issues present</div>}
                      <div className="tooltip-hint">Click for details</div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="legend-side">
          <div className="legend-card legend-card-1" style={{ animationDelay: '0.6s' }}>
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
            <div className="legend-card legend-card-2" style={{ animationDelay: '0.7s' }}>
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
                      onClick={() => handleBlockClick(BLOCK_ANCHORS.find(b => b.name === block))}
                      style={{ animationDelay: `${0.8 + index * 0.1}s`, cursor: 'pointer' }}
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

          <div className="legend-card legend-card-3" style={{ animationDelay: '0.9s' }}>
            <div className="legend-header">
              <h3 className="legend-title">
                <span className="legend-icon">📊</span>
                Issue Types
              </h3>
            </div>
            <div className="type-distribution">
              {Object.entries(stats.typeDistribution)
                .sort(([, a], [, b]) => b - a)
                .slice(0, 5)
                .map(([type, count]) => (
                  <div key={type} className="type-item">
                    <span className="type-name">{type}</span>
                    <div className="type-bar-container">
                      <div 
                        className="type-bar"
                        style={{ width: `${(count / stats.totalReports) * 100}%` }}
                      />
                    </div>
                    <span className="type-count">{count}</span>
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>

      {selectedBlock && (
        <BlockDetailsModal
          block={selectedBlock}
          reports={filteredReports}
          isOpen={!!selectedBlock}
          onClose={() => setSelectedBlock(null)}
        />
      )}
    </div>
  );
}

export default CampusHeatmapDemo;
