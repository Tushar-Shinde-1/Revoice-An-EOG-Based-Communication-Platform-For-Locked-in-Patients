import React, { useState, useEffect, useCallback } from 'react';
import {
  BarChart3,
  X,
  RefreshCw,
  AlertTriangle,
  ShieldCheck,
  Activity,
  Eye,
  MessageSquare,
  Sparkles,
  Database
} from 'lucide-react';
import { apiService } from '../services/apiService';
import type { AnalyticsSummaryData } from '../services/apiService';
import { socketService } from '../services/socketService';
import { useLanguage } from '../i18n/LanguageContext';

interface AnalyticsDashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  saccadeStats: { left: number; right: number; blinks: number };
}

const CATEGORY_COLORS: Record<string, string> = {
  food: '#f97316',
  water: '#06b6d4',
  toilet: '#8b5cf6',
  clothing: '#3b82f6',
  comfort: '#10b981',
  pain: '#ef4444',
  family: '#ec4899',
  sos: '#dc2626',
  keyboard: '#14b8a6',
  custom: '#a855f7'
};

export const AnalyticsDashboardModal: React.FC<AnalyticsDashboardModalProps> = ({
  isOpen,
  onClose,
  saccadeStats
}) => {
  const { dict, format } = useLanguage();
  const [windowHours, setWindowHours] = useState<number>(24);
  const [data, setData] = useState<AnalyticsSummaryData | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [seeding, setSeeding] = useState<boolean>(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [hoveredHourIdx, setHoveredHourIdx] = useState<number | null>(null);
  const [hoveredBlinkIdx, setHoveredBlinkIdx] = useState<number | null>(null);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    const summary = await apiService.getAnalyticsSummary(windowHours);
    if (summary) {
      setData(summary);
    }
    setLoading(false);
  }, [windowHours]);

  useEffect(() => {
    if (isOpen) {
      loadAnalytics();
    }
  }, [isOpen, loadAnalytics]);

  // Auto-refresh when new patient requests or telemetry arrive over WebSocket
  useEffect(() => {
    if (!isOpen) return;
    const unsubReq = socketService.onNewRequest(() => {
      loadAnalytics();
    });
    const unsubHealth = socketService.onHealthTelemetry(() => {
      loadAnalytics();
    });
    return () => {
      unsubReq();
      unsubHealth();
    };
  }, [isOpen, loadAnalytics]);

  const handleSeedDemo = async () => {
    setSeeding(true);
    const ok = await apiService.seedAnalyticsDemo();
    setSeeding(false);
    if (ok) {
      setToastMsg(dict.analytics.seededToast);
      setTimeout(() => setToastMsg(null), 3500);
      await loadAnalytics();
    }
  };

  if (!isOpen) return null;

  const overview = data?.overview;
  const detection = data?.abnormalityDetection;
  const hourly = data?.dailyActivity.hourlyBuckets || [];
  const categories = data?.dailyActivity.categories || [];
  const blinkTimeline = data?.eyeActivity.blinkTimeline || [];
  const gestureCounts = data?.eyeActivity.gestureCounts || {
    LOOK_LEFT: 0,
    LOOK_RIGHT: 0,
    DOUBLE_BLINK: 0,
    TRIPLE_BLINK: 0
  };

  // Combine persisted DB gesture counts with current live session if DB has zero events
  const totalDbGestures =
    gestureCounts.LOOK_LEFT +
    gestureCounts.LOOK_RIGHT +
    gestureCounts.DOUBLE_BLINK +
    gestureCounts.TRIPLE_BLINK;
  const effectiveLeft = totalDbGestures > 0 ? gestureCounts.LOOK_LEFT : saccadeStats.left;
  const effectiveRight = totalDbGestures > 0 ? gestureCounts.LOOK_RIGHT : saccadeStats.right;
  const effectiveDouble = gestureCounts.DOUBLE_BLINK;
  const effectiveTriple = gestureCounts.TRIPLE_BLINK;
  const totalSaccades = effectiveLeft + effectiveRight;
  const leftRatio = totalSaccades > 0 ? Math.round((effectiveLeft / totalSaccades) * 100) : 50;
  const rightRatio = totalSaccades > 0 ? 100 - leftRatio : 50;

  const maxHourReq = Math.max(1, ...hourly.map((h) => h.total));
  const maxHourEye = Math.max(1, ...hourly.map((h) => h.eyeGestures));
  const maxCategoryCount = Math.max(1, ...categories.map((c) => c.count));
  const maxGestureCount = Math.max(
    1,
    effectiveLeft,
    effectiveRight,
    effectiveDouble,
    effectiveTriple
  );

  const healthScore = detection?.healthScore ?? 100;
  const healthStatus = detection?.status ?? 'normal';
  const anomalies = detection?.anomalies || [];

  const statusLabel =
    healthStatus === 'critical'
      ? dict.analytics.statusCritical
      : healthStatus === 'warning'
        ? dict.analytics.statusWarning
        : dict.analytics.statusNormal;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
      <div className="w-full max-w-6xl max-h-[92vh] rounded-3xl bg-slate-900 border-2 border-slate-700 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center border border-cyan-500/30">
              <BarChart3 size={22} />
            </div>
            <div>
              <h3 className="text-xl font-bold text-white">{dict.analytics.title}</h3>
              <p className="text-xs text-slate-400">{dict.analytics.subtitle}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Time window switch */}
            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-900 border border-slate-700">
              {[
                { h: 24, label: dict.analytics.window24h },
                { h: 168, label: dict.analytics.window7d }
              ].map((w) => (
                <button
                  key={w.h}
                  onClick={() => setWindowHours(w.h)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                    windowHours === w.h
                      ? 'bg-cyan-500 text-slate-950 font-bold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {w.label}
                </button>
              ))}
            </div>

            <button
              onClick={handleSeedDemo}
              disabled={seeding}
              className="px-3 py-1.5 rounded-xl bg-purple-950/60 hover:bg-purple-900/70 border border-purple-500/40 text-purple-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all"
            >
              <Database size={14} />
              {seeding ? dict.analytics.seedingBtn : dict.analytics.seedDemoBtn}
            </button>

            <button
              onClick={loadAnalytics}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-cyan-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
              {dict.analytics.refreshBtn}
            </button>

            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-all cursor-pointer"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Toast */}
        {toastMsg && (
          <div className="mx-6 mt-3 py-2 px-4 rounded-xl bg-emerald-500/20 border border-emerald-400 text-emerald-300 text-xs font-semibold flex items-center gap-2">
            <Sparkles size={15} /> {toastMsg}
          </div>
        )}

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Behaviour Health Score */}
            <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 flex flex-col gap-1.5">
              <span className="text-xs text-slate-400 flex items-center gap-1.5">
                <ShieldCheck
                  size={14}
                  className={
                    healthStatus === 'critical'
                      ? 'text-rose-400'
                      : healthStatus === 'warning'
                        ? 'text-amber-400'
                        : 'text-emerald-400'
                  }
                />
                {dict.analytics.healthScoreTitle}
              </span>
              <div className="flex items-baseline gap-2">
                <span
                  className={`text-2xl font-black font-mono ${
                    healthStatus === 'critical'
                      ? 'text-rose-400'
                      : healthStatus === 'warning'
                        ? 'text-amber-300'
                        : 'text-emerald-400'
                  }`}
                >
                  {healthScore}/100
                </span>
              </div>
              <span className="text-[11px] font-semibold text-slate-300">{statusLabel}</span>
            </div>

            {/* Daily Requests */}
            <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 flex flex-col gap-1.5">
              <span className="text-xs text-slate-400 flex items-center gap-1.5">
                <MessageSquare size={14} className="text-cyan-400" />
                {dict.analytics.totalRequestsTitle}
              </span>
              <span className="text-2xl font-black font-mono text-white">
                {overview?.totalRequests ?? 0}
              </span>
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <span className="text-rose-300 font-semibold">
                  {format(dict.analytics.urgentSub, { count: overview?.urgentRequests ?? 0 })}
                </span>
                {overview?.avgResponseSec !== null && overview?.avgResponseSec !== undefined && (
                  <span className="text-slate-400">
                    • {format(dict.analytics.avgResponseLabel, { sec: overview.avgResponseSec })}
                  </span>
                )}
              </div>
            </div>

            {/* Eye Activity Rate */}
            <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 flex flex-col gap-1.5">
              <span className="text-xs text-slate-400 flex items-center gap-1.5">
                <Eye size={14} className="text-purple-400" />
                {dict.analytics.eyeActivityTitle}
              </span>
              <span className="text-2xl font-black font-mono text-cyan-300">
                {overview?.avgBlinkRate ?? 15} bpm
              </span>
              <span className="text-[11px] text-slate-400">
                {format(dict.analytics.gesturesSub, {
                  count: overview?.totalEyeGestures ?? totalSaccades
                })}
              </span>
            </div>

            {/* Abnormality Alerts */}
            <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 flex flex-col gap-1.5">
              <span className="text-xs text-slate-400 flex items-center gap-1.5">
                <AlertTriangle
                  size={14}
                  className={anomalies.length > 0 ? 'text-amber-400' : 'text-emerald-400'}
                />
                {dict.analytics.anomaliesTitle}
              </span>
              <span
                className={`text-2xl font-black font-mono ${
                  anomalies.some((a) => a.severity === 'critical')
                    ? 'text-rose-400'
                    : anomalies.length > 0
                      ? 'text-amber-300'
                      : 'text-emerald-400'
                }`}
              >
                {anomalies.length}
              </span>
              <span className="text-[11px] text-slate-400">
                {anomalies.length === 0
                  ? dict.analytics.anomaliesNone
                  : format(dict.analytics.anomaliesDetected, { count: anomalies.length })}
              </span>
            </div>
          </div>

          {/* ROW 1: DAILY ACTIVITY PATTERN + CATEGORY BREAKDOWN */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Graph 1: Hourly Daily Activity Pattern (SVG) */}
            <div className="p-5 rounded-2xl bg-slate-950/70 border border-slate-800 flex flex-col gap-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h4 className="text-base font-bold text-white">
                    {dict.analytics.dailyPatternTitle}
                  </h4>
                  <p className="text-xs text-slate-400">{dict.analytics.dailyPatternDesc}</p>
                </div>
                {overview?.peakHourLabel && (
                  <span className="px-2.5 py-1 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 text-[11px] font-semibold">
                    {format(dict.analytics.peakHourLabel, { hour: overview.peakHourLabel })}
                  </span>
                )}
              </div>

              {/* Legend */}
              <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-300">
                <span className="flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: '#06b6d4' }}
                  ></span>
                  {dict.analytics.legendNormal}
                </span>
                <span className="flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: '#f43f5e' }}
                  ></span>
                  {dict.analytics.legendUrgent}
                </span>
                <span className="flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: '#a855f7' }}
                  ></span>
                  {dict.analytics.legendGestures}
                </span>
              </div>

              {/* SVG Hourly Bar + Gesture Line Chart */}
              <div className="relative">
                {(() => {
                  const W = 560;
                  const H = 200;
                  const padL = 28;
                  const padR = 12;
                  const padT = 14;
                  const padB = 26;
                  const chartW = W - padL - padR;
                  const chartH = H - padT - padB;
                  const slotW = hourly.length > 0 ? chartW / hourly.length : chartW;
                  const barW = Math.max(8, slotW * 0.56);

                  const eyePoints = hourly.map((b, i) => {
                    const x = padL + i * slotW + slotW / 2;
                    const y = padT + chartH - (b.eyeGestures / maxHourEye) * (chartH * 0.88);
                    return `${x.toFixed(1)},${y.toFixed(1)}`;
                  });

                  return (
                    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto block">
                      {/* Gridlines */}
                      {[0, 0.25, 0.5, 0.75, 1].map((t, idx) => {
                        const y = padT + chartH * (1 - t);
                        return (
                          <g key={idx}>
                            <line
                              x1={padL}
                              y1={y}
                              x2={W - padR}
                              y2={y}
                              stroke="#1e293b"
                              strokeDasharray={t === 0 ? undefined : '3 3'}
                            />
                            <text
                              x={padL - 5}
                              y={y + 3}
                              textAnchor="end"
                              fill="#64748b"
                              fontSize="9"
                              fontFamily="monospace"
                            >
                              {Math.round(maxHourReq * t)}
                            </text>
                          </g>
                        );
                      })}

                      {/* Stacked Normal + Urgent Bars */}
                      {hourly.map((b, i) => {
                        const x = padL + i * slotW + (slotW - barW) / 2;
                        const normH = (b.normal / maxHourReq) * chartH;
                        const urgH = (b.urgent / maxHourReq) * chartH;
                        const urgY = padT + chartH - urgH;
                        const normY = urgY - normH;
                        const isHovered = hoveredHourIdx === i;

                        return (
                          <g
                            key={b.label + i}
                            onMouseEnter={() => setHoveredHourIdx(i)}
                            onMouseLeave={() => setHoveredHourIdx(null)}
                            style={{ cursor: 'pointer' }}
                          >
                            <rect
                              x={padL + i * slotW}
                              y={padT}
                              width={slotW}
                              height={chartH}
                              fill={isHovered ? 'rgba(34, 211, 238, 0.08)' : 'transparent'}
                            />
                            {normH > 0 && (
                              <rect
                                x={x}
                                y={normY}
                                width={barW}
                                height={normH}
                                rx="2"
                                fill="#06b6d4"
                                opacity={isHovered ? 1 : 0.85}
                              />
                            )}
                            {urgH > 0 && (
                              <rect
                                x={x}
                                y={urgY}
                                width={barW}
                                height={urgH}
                                rx="2"
                                fill="#f43f5e"
                                opacity={isHovered ? 1 : 0.9}
                              />
                            )}
                            {i % 4 === 0 && (
                              <text
                                x={padL + i * slotW + slotW / 2}
                                y={H - 8}
                                textAnchor="middle"
                                fill="#94a3b8"
                                fontSize="9"
                                fontFamily="monospace"
                              >
                                {b.label.slice(0, 2)}h
                              </text>
                            )}
                          </g>
                        );
                      })}

                      {/* Eye Gesture Overlay Polyline */}
                      {eyePoints.length > 1 && (
                        <polyline
                          fill="none"
                          stroke="#c084fc"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          points={eyePoints.join(' ')}
                        />
                      )}
                    </svg>
                  );
                })()}

                {/* Hover Readout */}
                <div className="mt-1 min-h-[20px] text-[11px] font-mono text-slate-300 flex items-center justify-between px-1">
                  {hoveredHourIdx !== null && hourly[hoveredHourIdx] ? (
                    <span>
                      <strong className="text-cyan-300">{hourly[hoveredHourIdx].label}</strong> •{' '}
                      {dict.analytics.legendNormal}: {hourly[hoveredHourIdx].normal} •{' '}
                      {dict.analytics.legendUrgent}: {hourly[hoveredHourIdx].urgent} •{' '}
                      {dict.analytics.legendGestures}: {hourly[hoveredHourIdx].eyeGestures}
                    </span>
                  ) : (
                    <span className="text-slate-500">00:00 – 23:00</span>
                  )}
                </div>
              </div>
            </div>

            {/* Graph 2: Communication Category Breakdown */}
            <div className="p-5 rounded-2xl bg-slate-950/70 border border-slate-800 flex flex-col gap-3">
              <div>
                <h4 className="text-base font-bold text-white">
                  {dict.analytics.categoryBreakdownTitle}
                </h4>
                <p className="text-xs text-slate-400">{dict.analytics.categoryBreakdownDesc}</p>
              </div>

              {categories.length === 0 ? (
                <div className="flex-1 flex items-center justify-center py-10 text-sm text-slate-500">
                  {dict.analytics.noCategoryData}
                </div>
              ) : (
                <div className="space-y-3 flex-1 overflow-y-auto pr-1">
                  {categories.map((cat) => {
                    const pct = Math.round((cat.count / maxCategoryCount) * 100);
                    const totalReq = Math.max(1, overview?.totalRequests || 1);
                    const sharePct = Math.round((cat.count / totalReq) * 100);
                    const color = CATEGORY_COLORS[cat.category] || '#06b6d4';
                    const catName =
                      dict.analytics.categoryNames[cat.category] || cat.category;

                    return (
                      <div key={cat.category} className="space-y-1">
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span className="text-slate-200 flex items-center gap-2">
                            <span
                              className="w-2.5 h-2.5 rounded-full"
                              style={{ backgroundColor: color }}
                            ></span>
                            {catName}
                          </span>
                          <span className="font-mono text-slate-300">
                            {cat.count} ({sharePct}%)
                          </span>
                        </div>
                        <div className="w-full h-2.5 rounded-full bg-slate-900 overflow-hidden border border-slate-800">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${Math.max(6, pct)}%`,
                              backgroundColor: color
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* ROW 2: EYE ACTIVITY PATTERN & GAZE SYMMETRY */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Graph 3: Eye Blink Rate & Anomaly Band Line Chart (SVG) */}
            <div className="p-5 rounded-2xl bg-slate-950/70 border border-slate-800 flex flex-col gap-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h4 className="text-base font-bold text-white">
                    {dict.analytics.eyePatternTitle}
                  </h4>
                  <p className="text-xs text-slate-400">{dict.analytics.eyePatternDesc}</p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[11px] font-semibold">
                  {dict.analytics.normalBlinkBand}
                </span>
              </div>

              {blinkTimeline.length === 0 ? (
                <div className="flex-1 flex items-center justify-center py-10 text-sm text-slate-500">
                  {dict.analytics.noBlinkData}
                </div>
              ) : (
                <div>
                  {(() => {
                    const W = 560;
                    const H = 195;
                    const padL = 32;
                    const padR = 14;
                    const padT = 14;
                    const padB = 26;
                    const chartW = W - padL - padR;
                    const chartH = H - padT - padB;
                    const maxBpm = Math.max(36, ...blinkTimeline.map((p) => p.blinkRate + 4));

                    const yFor = (bpm: number) => padT + chartH - (bpm / maxBpm) * chartH;
                    const xFor = (idx: number) =>
                      blinkTimeline.length === 1
                        ? padL + chartW / 2
                        : padL + (idx / (blinkTimeline.length - 1)) * chartW;

                    const normalTopY = yFor(24);
                    const normalBotY = yFor(10);

                    const pathD = blinkTimeline
                      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yFor(p.blinkRate).toFixed(1)}`)
                      .join(' ');

                    return (
                      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto block">
                        {/* Normal Blink Band (10-24 bpm) */}
                        <rect
                          x={padL}
                          y={normalTopY}
                          width={chartW}
                          height={Math.max(0, normalBotY - normalTopY)}
                          fill="rgba(16, 185, 129, 0.12)"
                        />
                        <line
                          x1={padL}
                          y1={normalTopY}
                          x2={W - padR}
                          y2={normalTopY}
                          stroke="rgba(16, 185, 129, 0.4)"
                          strokeDasharray="4 4"
                        />
                        <line
                          x1={padL}
                          y1={normalBotY}
                          x2={W - padR}
                          y2={normalBotY}
                          stroke="rgba(16, 185, 129, 0.4)"
                          strokeDasharray="4 4"
                        />

                        {/* Y Axis Labels */}
                        {[0, 10, 24, maxBpm].map((val, idx) => (
                          <text
                            key={idx}
                            x={padL - 5}
                            y={yFor(val) + 3}
                            textAnchor="end"
                            fill="#64748b"
                            fontSize="9"
                            fontFamily="monospace"
                          >
                            {val}
                          </text>
                        ))}

                        {/* Polyline */}
                        <path
                          d={pathD}
                          fill="none"
                          stroke="#22d3ee"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />

                        {/* Data Points (highlighted if abnormal <8 or >28 bpm) */}
                        {blinkTimeline.map((p, i) => {
                          const cx = xFor(i);
                          const cy = yFor(p.blinkRate);
                          const isAbnormal = p.blinkRate < 8 || p.blinkRate > 28;
                          const isHovered = hoveredBlinkIdx === i;
                          return (
                            <g
                              key={i}
                              onMouseEnter={() => setHoveredBlinkIdx(i)}
                              onMouseLeave={() => setHoveredBlinkIdx(null)}
                              style={{ cursor: 'pointer' }}
                            >
                              <circle
                                cx={cx}
                                cy={cy}
                                r={isHovered ? 6 : isAbnormal ? 5 : 3.5}
                                fill={isAbnormal ? '#f43f5e' : '#22d3ee'}
                                stroke="#070913"
                                strokeWidth="1.5"
                              />
                              {(i === 0 ||
                                i === blinkTimeline.length - 1 ||
                                i === Math.floor(blinkTimeline.length / 2)) && (
                                <text
                                  x={cx}
                                  y={H - 8}
                                  textAnchor="middle"
                                  fill="#94a3b8"
                                  fontSize="9"
                                  fontFamily="monospace"
                                >
                                  {p.time}
                                </text>
                              )}
                            </g>
                          );
                        })}
                      </svg>
                    );
                  })()}

                  <div className="mt-1 min-h-[20px] text-[11px] font-mono text-slate-300 px-1">
                    {hoveredBlinkIdx !== null && blinkTimeline[hoveredBlinkIdx] ? (
                      <span>
                        <strong className="text-cyan-300">
                          {blinkTimeline[hoveredBlinkIdx].time}
                        </strong>{' '}
                        • {blinkTimeline[hoveredBlinkIdx].blinkRate} bpm • Signal:{' '}
                        {blinkTimeline[hoveredBlinkIdx].signalQuality} • Battery:{' '}
                        {blinkTimeline[hoveredBlinkIdx].battery}%
                      </span>
                    ) : (
                      <span className="text-slate-500">
                        {blinkTimeline[blinkTimeline.length - 1]?.time} —{' '}
                        {blinkTimeline[blinkTimeline.length - 1]?.blinkRate} bpm
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Graph 4: Eye Gesture Distribution & Gaze Symmetry */}
            <div className="p-5 rounded-2xl bg-slate-950/70 border border-slate-800 flex flex-col gap-4">
              <div>
                <h4 className="text-base font-bold text-white">
                  {dict.analytics.gestureSymmetryTitle}
                </h4>
                <p className="text-xs text-slate-400">{dict.analytics.gestureSymmetryDesc}</p>
              </div>

              {/* 4 Gesture Bars */}
              <div className="space-y-3">
                {[
                  {
                    label: dict.app.gestures.LOOK_LEFT,
                    count: effectiveLeft,
                    color: '#06b6d4'
                  },
                  {
                    label: dict.app.gestures.LOOK_RIGHT,
                    count: effectiveRight,
                    color: '#a855f7'
                  },
                  {
                    label: dict.app.gestures.DOUBLE_BLINK,
                    count: effectiveDouble,
                    color: '#f59e0b'
                  },
                  {
                    label: dict.app.gestures.TRIPLE_BLINK,
                    count: effectiveTriple,
                    color: '#10b981'
                  }
                ].map((g) => (
                  <div key={g.label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-slate-200">{g.label}</span>
                      <span className="font-mono text-slate-300">{g.count}</span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-slate-900 overflow-hidden border border-slate-800">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${g.count > 0 ? Math.max(6, Math.round((g.count / maxGestureCount) * 100)) : 0}%`,
                          backgroundColor: g.color
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Left vs Right Gaze Symmetry Balance Meter */}
              <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2 mt-auto">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
                  <span>
                    {format(dict.analytics.leftRightBalance, {
                      left: leftRatio,
                      right: rightRatio
                    })}
                  </span>
                </div>
                <div className="w-full h-3 rounded-full bg-purple-500/40 overflow-hidden flex border border-slate-700">
                  <div
                    className="h-full transition-all duration-300"
                    style={{ width: `${leftRatio}%`, backgroundColor: '#06b6d4' }}
                  />
                  <div
                    className="h-full transition-all duration-300"
                    style={{ width: `${rightRatio}%`, backgroundColor: '#a855f7' }}
                  />
                </div>
                <div className="text-[11px] font-mono text-slate-400">
                  {format(dict.analytics.sessionLiveLabel, {
                    left: saccadeStats.left,
                    right: saccadeStats.right,
                    blinks: saccadeStats.blinks
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* ROW 3: ABNORMALITY DETECTION & CLINICAL ALERTS */}
          <div className="p-5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-4">
            <div className="flex items-center gap-2.5">
              <Activity
                size={20}
                className={anomalies.length > 0 ? 'text-amber-400' : 'text-emerald-400'}
              />
              <div>
                <h4 className="text-base font-bold text-white">
                  {dict.analytics.abnormalitySectionTitle}
                </h4>
                <p className="text-xs text-slate-400">{dict.analytics.abnormalitySectionDesc}</p>
              </div>
            </div>

            {anomalies.length === 0 ? (
              <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/40 flex items-center gap-3">
                <ShieldCheck size={24} className="text-emerald-400 shrink-0" />
                <div>
                  <div className="font-bold text-emerald-300 text-sm">
                    {dict.analytics.allHealthyTitle}
                  </div>
                  <div className="text-xs text-slate-300">{dict.analytics.allHealthyDesc}</div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {anomalies.map((anomaly) => {
                  const copy = dict.analytics.anomalyDetails[anomaly.id];
                  const isCrit = anomaly.severity === 'critical';
                  const isWarn = anomaly.severity === 'warning';
                  const badgeText = isCrit
                    ? dict.analytics.severityCritical
                    : isWarn
                      ? dict.analytics.severityWarning
                      : dict.analytics.severityInfo;

                  return (
                    <div
                      key={anomaly.id}
                      className={`p-4 rounded-xl border flex flex-col gap-1.5 ${
                        isCrit
                          ? 'bg-red-950/50 border-red-500/70'
                          : isWarn
                            ? 'bg-amber-950/40 border-amber-500/50'
                            : 'bg-sky-950/40 border-sky-500/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                            isCrit
                              ? 'bg-red-600 text-white'
                              : isWarn
                                ? 'bg-amber-400 text-slate-950'
                                : 'bg-cyan-400 text-slate-950'
                          }`}
                        >
                          {badgeText}
                        </span>
                        <span className="text-[11px] font-mono text-slate-300">
                          {anomaly.metric}
                        </span>
                      </div>
                      <div className="font-bold text-white text-sm">{copy?.title}</div>
                      <p className="text-xs text-slate-300">{copy?.advice}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between text-xs text-slate-500">
          <span>{dict.analytics.footerNote}</span>
          <span>
            {data?.generatedAt ? new Date(data.generatedAt).toLocaleTimeString() : ''}
          </span>
        </div>
      </div>
    </div>
  );
};
