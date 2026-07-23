"use client";

import { useState, useEffect, useRef } from "react";
import {
    AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from "recharts";
import {
    Droplets, Scale, Thermometer, TrendingDown, Activity,
    AlertTriangle, Clock, WifiOff, RefreshCw,
    TrendingUp,
} from "lucide-react";

const CAPACITY_L = 210.0;
const TARE_KG = 18.8;
const OIL_DENSITY = 0.875;

type Status = "normal" | "low" | "critical";

interface Reading {
    level: number;
    volume: number;
    weight: number;
    temp: number;
    flowRate: number;
    status: Status;
    ts: Date;
}

interface HistPt { time: string; level: number }

let _lvl = 100.0;
let _simTick = 0;

function Barrel({
    level,
    volume,
    status,
    flowRate,
}: {
    level: number;
    volume: number;
    status: Status;
    flowRate: number;
}) {
    const cx = 150;
    const top = 100;
    const bottom = 410;
    const height = bottom - top;

    const [animatedLevel, setAnimatedLevel] = useState(level);
    const [phase, setPhase] = useState(0);

    const requestRef = useRef<number | null>(null);
    const previousTimeRef = useRef<number | null>(null);

    useEffect(() => {
        let active = true;
        const updateInterpolation = () => {
            if (!active) return;
            setAnimatedLevel((prev) => {
                const diff = level - prev;
                if (Math.abs(diff) < 0.01) return level;
                return prev + diff * 0.08;
            });
            requestRef.current = requestAnimationFrame(updateInterpolation);
        };
        requestRef.current = requestAnimationFrame(updateInterpolation);
        return () => {
            active = false;
            if (requestRef.current) cancelAnimationFrame(requestRef.current);
        };
    }, [level]);

    useEffect(() => {
        const animateFluidSurface = (time: number) => {
            if (previousTimeRef.current !== null) {
                const deltaTime = time - previousTimeRef.current;
                const fluidVelocity = flowRate !== 0 ? 0.007 : 0.0025;
                setPhase((prev) => (prev + fluidVelocity * deltaTime) % (Math.PI * 2));
            }
            previousTimeRef.current = time;
            requestRef.current = requestAnimationFrame(animateFluidSurface);
        };

        requestRef.current = requestAnimationFrame(animateFluidSurface);
        return () => {
            if (requestRef.current) cancelAnimationFrame(requestRef.current);
        };
    }, [flowRate]);

    const fillY = top + height * (1 - animatedLevel / 100);
    const oilColor = {
        normal: "#b7791f",
        low: "#d69e2e",
        critical: "#e53e3e"
    }[status];

    const marks = [0, 52.5, 105, 157.5, 210];
    const tankMode = flowRate > 0 ? "filling" : flowRate < 0 ? "draining" : "idle";

    const waveAmplitude = flowRate !== 0 ? 4.0 : 1.2;
    const wave1 = fillY + Math.sin(phase) * waveAmplitude;
    const wave2 = fillY + Math.sin(phase + Math.PI * 0.6) * -waveAmplitude;
    const wave3 = fillY + Math.sin(phase + Math.PI * 1.3) * waveAmplitude;

    const realFluidPath = `
    M 60 ${fillY}
    C 105 ${wave1}, 105 ${wave2}, 150 ${fillY}
    C 195 ${wave3}, 195 ${wave1}, 240 ${fillY}
    L 240 ${bottom}
    L 60 ${bottom}
    Z
  `;

    return (
        <svg
            viewBox="0 0 320 450"
            className={`w-full max-w-[440px] mx-auto transition-all duration-1000 ${status === "critical" ? "animate-pulse" : ""
                }`}
        >
            <defs>
                <filter id="liquidTurbulence" x="-20%" y="-20%" width="140%" height="140%">
                    <feTurbulence type="fractalNoise" baseFrequency="0.05 0.9" numOctaves="2" result="noise">
                        <animate attributeName="baseFrequency" values="0.05 0.9;0.05 0.1;0.05 0.9" dur="0.3s" repeatCount="indefinite" />
                    </feTurbulence>
                    <feDisplacementMap in="SourceGraphic" in2="noise" scale="5" xChannelSelector="R" yChannelSelector="G" />
                </filter>

                <linearGradient id="steel" x1="0" x2="1">
                    <stop offset="0%" stopColor="#cbd5e1" />
                    <stop offset="20%" stopColor="#e2e8f0" />
                    <stop offset="50%" stopColor="#f1f5f9" />
                    <stop offset="80%" stopColor="#e2e8f0" />
                    <stop offset="100%" stopColor="#cbd5e1" />
                </linearGradient>

                <linearGradient id="oilGradient" x1="0" x2="1">
                    <stop offset="0%" stopColor="#422006" />
                    <stop offset="50%" stopColor={oilColor} />
                    <stop offset="100%" stopColor="#2d1604" />
                </linearGradient>

                <linearGradient id="glass" y1="0" y2="1">
                    <stop offset="0%" stopColor="white" stopOpacity="0.4" />
                    <stop offset="50%" stopColor="white" stopOpacity="0.1" />
                    <stop offset="100%" stopColor="white" stopOpacity="0.4" />
                </linearGradient>

                <pattern id="inletFlowPattern" x="0" y="0" width="20" height="20" patternUnits="userSpaceOnUse">
                    <rect width="20" height="20" fill="#422006" />
                    <circle cx="5" cy="10" r="3.5" fill={oilColor} />
                    <circle cx="15" cy="10" r="2" fill="#f6c453" opacity="0.8" />
                    {tankMode === "filling" && (
                        <animate attributeName="y" from="0" to="20" dur="0.4s" repeatCount="indefinite" />
                    )}
                </pattern>

                <pattern id="outletHorizontalPattern" x="0" y="0" width="20" height="20" patternUnits="userSpaceOnUse">
                    <rect width="20" height="20" fill="#422006" />
                    <circle cx="10" cy="5" r="3.5" fill={oilColor} />
                    <circle cx="10" cy="15" r="2" fill="#f6c453" opacity="0.8" />
                    {tankMode === "draining" && (
                        <animate attributeName="x" from="20" to="0" dur="0.4s" repeatCount="indefinite" />
                    )}
                </pattern>

                <pattern id="outletVerticalPattern" x="0" y="0" width="20" height="20" patternUnits="userSpaceOnUse">
                    <rect width="20" height="20" fill="#422006" />
                    <circle cx="5" cy="10" r="3.5" fill={oilColor} />
                    <circle cx="15" cy="10" r="2" fill="#f6c453" opacity="0.8" />
                    {tankMode === "draining" && (
                        <animate attributeName="y" from="0" to="20" dur="0.4s" repeatCount="indefinite" />
                    )}
                </pattern>

                <clipPath id="oilClip">
                    <rect x="60" y={top} width="180" height={height} rx="20" />
                </clipPath>
            </defs>

            {/* Ground shadow */}
            <ellipse cx={cx} cy="430" rx="95" ry="10" fill="#e2e8f0" />

            {/* PIPE 1: Left Top Inlet Pipe Assembly */}
            <g>
                <rect x="93" y="20" width="14" height="82" fill="#64748b" />
                <rect x="95" y="20" width="10" height="82" fill={tankMode === "filling" ? "url(#inletFlowPattern)" : "#e2e8f0"} />
                <rect x="88" y="92" width="24" height="8" rx="2" fill="#475569" />
            </g>

            {/* PIPE 2: Right Top Outlet Pipe Assembly */}
            <g>
                <rect x="193" y="40" width="14" height="62" fill="#64748b" />
                <rect x="195" y="40" width="10" height="62" fill={tankMode === "draining" ? "url(#outletVerticalPattern)" : "#e2e8f0"} />

                {/* Horizontal overhead pipe run extension */}
                <rect x="193" y="26" width="60" height="14" fill="#64748b" />
                <rect x="193" y="28" width="60" height="10" fill={tankMode === "draining" ? "url(#outletHorizontalPattern)" : "#e2e8f0"} />

                <rect x="188" y="92" width="24" height="8" rx="2" fill="#475569" />
            </g>

            {/* Re-rendered structural shell to handle layout depth ordering */}
            <rect
                x="50"
                y={top}
                width="200"
                height={height}
                rx="35"
                fill="url(#steel)"
                stroke="#94a3b8"
                strokeWidth="4"
            />

            {/* Barrel Rings */}
            {[160, 250, 340].map(y => (
                <rect
                    key={y}
                    x="46"
                    y={y}
                    width="208"
                    height="12"
                    rx="3"
                    fill="#cbd5e1"
                />
            ))}

            {/* OIL INSIDE GLASS (Rendered Layer via Clipping) */}
            <g clipPath="url(#oilClip)">
                <rect x="60" y={fillY} width="180" height={bottom - fillY} fill="url(#oilGradient)" />
                <path d={realFluidPath} fill="#f6c453" opacity="0.3" />
                <path d={realFluidPath} fill="url(#oilGradient)" />
            </g>

            {/* Inflow Continuous Stream Running inside glass frame with Turbulence Mapping */}
            {tankMode === "filling" && (
                <g filter="url(#liquidTurbulence)" clipPath="url(#oilClip)">
                    <path
                        d={`M 96 ${top} Q 97 ${(top + fillY) / 2}, 95 ${fillY} L 105 ${fillY} Q 103 ${(top + fillY) / 2}, 104 ${top} Z`}
                        fill="url(#oilGradient)"
                    />
                    <path
                        d={`M 98 ${top} Q 99 ${(top + fillY) / 2}, 98 ${fillY} L 102 ${fillY} Q 101 ${(top + fillY) / 2}, 102 ${top} Z`}
                        fill="#f6c453"
                        opacity="0.8"
                    />
                </g>
            )}

            {/* Glass Observation Window Overlay */}
            <rect
                x="60"
                y={top}
                width="180"
                height={height}
                rx="20"
                fill="url(#glass)"
                stroke="#94a3b8"
                strokeOpacity="0.5"
                strokeWidth="1.5"
            />

            {/* Reflection Highlights */}
            <rect x="68" y={top + 10} width="12" height={height - 20} rx="6" fill="white" opacity="0.3" />

            {/* LITER EXTERIOR MEASUREMENT SCALE */}
            {marks.map(l => {
                const y = bottom - (l / CAPACITY_L) * height;
                return (
                    <g key={l}>
                        <line x1="255" y1={y} x2="266" y2={y} stroke="#64748b" strokeWidth="2" />
                        <text x="272" y={y + 4} fill="#475569" fontSize="11" fontWeight="600" className="font-mono">
                            {l}L
                        </text>
                    </g>
                );
            })}

            {/* Central Integrated Telemetry Readout Core */}
            <rect
                x="85"
                y={top + height / 2 - 41}
                width="130"
                height="82"
                rx="10"
                fill="white"
                stroke="#cbd5e1"
                strokeWidth="1.5"
            />

            <text x="150" y={top + height / 2 - 19} textAnchor="middle" fill="#64748b" fontSize="9" fontWeight="600" style={{ letterSpacing: "0.1em" }}>
                CURRENT LEVEL
            </text>

            <text x="150" y={top + height / 2 + 5} textAnchor="middle" fill={oilColor} fontSize="20" fontWeight="bold">
                {volume.toFixed(1)} L
            </text>

            <text x="150" y={top + height / 2 + 23} textAnchor="middle" fill="#0f172a" fontSize="12" fontWeight="500">
                {level.toFixed(1)} %
            </text>

            <text
                x="150"
                y={top + height / 2 + 35}
                textAnchor="middle"
                fontSize="9"
                fill={tankMode === "filling" ? "#16a34a" : tankMode === "draining" ? "#ea580c" : "#64748b"}
                fontWeight="bold"
            >
                {tankMode === "filling" ? "REFILLING" : tankMode === "draining" ? "DISPENSING" : "STANDBY"}
            </text>
        </svg>
    );
}

function MetricCard({ icon, label, value, unit, sub, accent }: { icon: React.ReactNode, label: string, value: string, unit: string, sub: string, accent: string }) {
    return (
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between shadow-sm">
            <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">{label}</span>
                <div style={{ color: accent }}>{icon}</div>
            </div>
            <div>
                <div className="flex items-baseline gap-1">
                    <span className="text-2xl font-bold text-slate-900">{value}</span>
                    <span className="text-xs text-slate-500 font-medium">{unit}</span>
                </div>
                <p className="text-[11px] text-slate-500 font-mono mt-0.5">{sub}</p>
            </div>
        </div>
    );
}

function SensorVal({ label, value }: { label: string, value: string }) {
    return (
        <div>
            <div className="text-[9px] font-bold text-slate-400 tracking-wider uppercase">{label}</div>
            <div className="text-xs font-semibold text-slate-700 font-mono mt-0.5">{value}</div>
        </div>
    );
}

interface OilMeasurementProps {
    tankMode: "idle" | "filling" | "dispensing";
    volumeLiters: number;
    connected?: boolean;
}


export default function OilMeasurementPage({ tankMode, volumeLiters, connected = true }: OilMeasurementProps) {
    const CAPACITY_L_DASHBOARD = 210.0;
    const level = (volumeLiters / CAPACITY_L_DASHBOARD) * 100;
    const s: Status = level < 15 ? "critical" : level < 35 ? "low" : "normal";

    const volume = volumeLiters;
    const weight = volume * OIL_DENSITY + TARE_KG;

    const flowRate = tankMode === "filling" ? 3.2 : tankMode === "dispensing" ? -2.5 : 0;

    const reading: Reading = {
        level,
        volume,
        weight,
        temp: 22.1 + Math.sin(Date.now() / 15000) * 1.5,
        flowRate,
        status: s,
        ts: new Date(),
    };

    const [history, setHistory] = useState<HistPt[]>(() =>
        Array.from({ length: 22 }, (_, i) => ({
            time: new Date(Date.now() - (21 - i) * 2500).toLocaleTimeString("en-US", {
                hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit",
            }),
            level: level,
        }))
    );

    useEffect(() => {
        const id = setInterval(() => {
            setHistory(prev => {
                const next = [...prev, {
                    time: new Date().toLocaleTimeString("en-US", {
                        hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit",
                    }),
                    level: level,
                }];
                return next.slice(-35);
            });
        }, 2500);
        return () => clearInterval(id);
    }, [level]);


    const statusMeta = {
        normal: { label: "OPERATIONAL", textCls: "text-emerald-600", borderCls: "border-emerald-200 bg-emerald-50", barCol: "#10b981" },
        low: { label: "LOW LEVEL", textCls: "text-amber-600", borderCls: "border-amber-200 bg-amber-50", barCol: "#f59e0b" },
        critical: { label: "CRITICAL", textCls: "text-red-600", borderCls: "border-red-200 bg-red-50", barCol: "#ef4444" },
    }[s];

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900 px-5 py-5">
            <header className="border-b border-slate-200 pb-4 mb-5">
                <div className="max-w-7xl mx-auto flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="flex items-center gap-2">
                            <Droplets className="w-4 h-4 text-orange-500" />
                            <span className="text-base font-bold tracking-wider uppercase text-slate-900">
                                OilTrack <span className="text-orange-500">Pro</span>
                            </span>
                        </div>
                        <div className="h-4 w-px bg-slate-300" />
                        <span className="text-[11px] text-slate-500 font-mono tracking-wide">
                            LC-001 · Barrel-A · 55 gal drum
                        </span>
                    </div>

                    <div className="flex items-center gap-5">
                        {connected ? (
                            <div className="flex items-center gap-2">
                                <span className="relative flex h-2 w-2">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-70" />
                                    <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                                </span>
                                <span className="text-[11px] text-emerald-600 font-bold font-mono tracking-widest">LIVE</span>
                            </div>
                        ) : (
                            <div className="flex items-center gap-1.5">
                                <WifiOff className="w-3.5 h-3.5 text-red-500" />
                                <span className="text-[11px] text-red-500 font-mono font-bold">OFFLINE</span>
                            </div>
                        )}
                        <span className="text-[11px] text-slate-500 font-mono">
                            {reading.ts.toLocaleTimeString("en-US", { hour12: true })}
                        </span>
                    </div>
                </div>
            </header>

            <main className="max-w-7xl mx-auto space-y-5">
                {s !== "normal" && (
                    <div className={`flex items-center gap-3 px-4 py-2.5 rounded-lg border text-sm ${statusMeta.borderCls}`}>
                        <AlertTriangle className={`w-4 h-4 shrink-0 ${statusMeta.textCls}`} />
                        <span className={`font-semibold tracking-wider ${statusMeta.textCls}`}>
                            {s === "critical"
                                ? `CRITICAL LEVEL: ${reading.level.toFixed(1)}% remaining — immediate refill required`
                                : `WARNING: Oil level low at ${reading.level.toFixed(1)}% — schedule refill soon`}
                        </span>
                    </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.5fr] gap-5">
                    <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col gap-5 shadow-sm">
                        <div className="flex justify-between items-center">
                            <div>
                                <h2 className="text-slate-900 text-lg font-bold tracking-wider">
                                    BARREL CONTROL
                                </h2>
                                <p className="text-slate-500 text-xs">
                                    {CAPACITY_L} Liter Oil Storage System
                                </p>
                            </div>

                            <div className={`px-3 py-1 rounded-full text-xs font-bold ${s === "normal" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : s === "low" ? "bg-amber-50 text-amber-700 border border-amber-200" : "bg-red-50 text-red-700 border border-red-200 animate-pulse"}`}>
                                {s === "normal" ? "HEALTHY" : s === "low" ? "LOW OIL" : "CRITICAL"}
                            </div>
                        </div>

                        <div className="flex justify-center">
                            <Barrel
                                level={reading.level}
                                volume={reading.volume}
                                status={s}
                                flowRate={reading.flowRate}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="bg-slate-50 rounded-xl border border-slate-200 p-3">
                                <p className="text-slate-500 text-xs font-bold">REMAINING</p>
                                <h3 className="text-2xl font-bold text-slate-900">
                                    {reading.volume.toFixed(1)} L
                                </h3>
                            </div>

                            <div className="bg-slate-50 rounded-xl border border-slate-200 p-3">
                                <p className="text-slate-500 text-xs font-bold">CAPACITY USED</p>
                                <h3 className="text-2xl font-bold text-slate-900">
                                    {(100 - reading.level).toFixed(1)}%
                                </h3>
                            </div>
                        </div>

                        <div>
                            <div className="flex justify-between text-xs text-slate-600 mb-2 font-medium">
                                <span>TANK FILL</span>
                                <span>{reading.level.toFixed(1)}%</span>
                            </div>

                            <div className="h-4 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                                <div className="h-full rounded-full transition-all duration-1000"
                                    style={{
                                        width: `${reading.level}%`,
                                        background: s === "critical" ? "#ef4444" : s === "low" ? "#f59e0b" : "#10b981",
                                    }}
                                />
                            </div>

                            <div className="flex justify-between mt-1 text-[11px] text-slate-400 font-medium">
                                <span>EMPTY</span>
                                <span>210 L MAX</span>
                            </div>
                        </div>

                        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                            <div className="text-slate-500 text-xs font-bold mb-2">CONSUMPTION STATUS</div>
                            <div className="grid grid-cols-3 gap-3">
                                <div>
                                    <div className="text-slate-400 text-[10px] font-bold">FLOW RATE</div>
                                    <div className={reading.flowRate > 0 ? "text-emerald-600 font-bold text-sm" : reading.flowRate < 0 ? "text-orange-600 font-bold text-sm" : "text-slate-600 font-bold text-sm"}>
                                        {reading.flowRate !== 0 ? `${reading.flowRate.toFixed(2)} L/m` : "0.00 L/m"}
                                    </div>
                                </div>

                                <div>
                                    <div className="text-slate-400 text-[10px] font-bold">REMAINING</div>
                                    <div className="text-slate-700 font-bold text-sm">
                                        {reading.flowRate < 0
                                            ? `${(reading.volume / Math.abs(reading.flowRate) / 60).toFixed(1)} hr`
                                            : reading.flowRate > 0 ? "Refilling" : "Stable"
                                        }
                                    </div>
                                </div>

                                <div>
                                    <div className="text-slate-400 text-[10px] font-bold">CYCLE PHASE</div>
                                    <div className="text-slate-700 font-bold text-xs uppercase font-mono mt-0.5">
                                        {(_simTick % 60) < 20 ? "Standby" : (_simTick % 60) < 40 ? "Dispense" : "Refill"}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-col gap-4">
                        <div className="grid grid-cols-2 gap-4">
                            <MetricCard
                                icon={<Droplets className="w-5 h-5" />}
                                label="VOLUME"
                                value={reading.volume.toFixed(1)}
                                unit="Liters"
                                sub={`${(reading.volume * 0.264172).toFixed(2)} US gallons`}
                                accent="#ea580c"
                            />
                            <MetricCard
                                icon={<Scale className="w-5 h-5" />}
                                label="GROSS WEIGHT"
                                value={reading.weight.toFixed(2)}
                                unit="kg"
                                sub={`Net oil: ${(reading.weight - TARE_KG).toFixed(2)} kg`}
                                accent="#2563eb"
                            />
                            <MetricCard
                                icon={<Thermometer className="w-5 h-5" />}
                                label="TEMPERATURE"
                                value={reading.temp.toFixed(1)}
                                unit="°C"
                                sub={`${(reading.temp * 9 / 5 + 32).toFixed(1)} °F`}
                                accent="#7c3aed"
                            />
                            <MetricCard
                                icon={Math.sign(reading.flowRate) == 1 ? <TrendingUp className="w-5 h-5" /> : <TrendingDown className="w-5 h-5" />}
                                label="FLOW RATE"
                                value={reading.flowRate.toFixed(2)}
                                unit="L/min"
                                sub={`${(reading.flowRate * 60).toFixed(1)} L/hr`}
                                accent="#059669"
                            />

                            <div className="col-span-2 bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
                                <div className="flex items-center justify-between mb-3">
                                    <span className="text-[10px] font-bold tracking-wider text-slate-500">
                                        RAW SENSOR TELEMETRY
                                    </span>
                                    <div className="flex items-center gap-1.5">
                                        <RefreshCw className="w-3 h-3 text-slate-400 animate-spin" style={{ animationDuration: "3s" }} />
                                        <span className="text-[10px] text-slate-400 font-mono">100 Hz ADC</span>
                                    </div>
                                </div>
                                <div className="grid grid-cols-4 gap-4">
                                    <SensorVal label="LOAD CELL" value={`${reading.weight.toFixed(4)} kg`} />
                                    <SensorVal label="TARE MASS" value={`${TARE_KG.toFixed(4)} kg`} />
                                    <SensorVal label="DENSITY" value={`${OIL_DENSITY.toFixed(3)} kg/L`} />
                                    <SensorVal label="SAMPLE #" value={String(_simTick).padStart(7, "0")} />
                                </div>
                            </div>

                            <div className="col-span-2 bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
                                <div className="flex items-center justify-between mb-3">
                                    <span className="text-[10px] font-bold tracking-wider text-slate-500">
                                        DEPLETION FORECAST
                                    </span>
                                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                                </div>
                                <div className="grid grid-cols-3 gap-4">
                                    <SensorVal label="REMAINING" value={`${reading.volume.toFixed(1)} L`} />
                                    <SensorVal
                                        label="TIME TO EMPTY"
                                        value={reading.flowRate < 0 ? `${(reading.volume / Math.abs(reading.flowRate) / 60).toFixed(1)} hrs` : "—"}
                                    />
                                    <SensorVal label="CONSUMED" value={`${(100 - reading.level).toFixed(1)}%`} />
                                </div>
                            </div>
                        </div>

                        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
                            <div className="flex items-center justify-between mb-4">
                                <div>
                                    <span className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">
                                        Level History
                                    </span>
                                    <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                                        {history.length} samples · 2.5 s interval · rolling window
                                    </p>
                                </div>
                                <Activity className="w-4 h-4 text-slate-400" />
                            </div>
                            <ResponsiveContainer width="100%" height={130}>
                                <AreaChart data={history} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
                                    <defs>
                                        <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#ea580c" stopOpacity="0.2" />
                                            <stop offset="95%" stopColor="#ea580c" stopOpacity="0" />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                                    <XAxis
                                        dataKey="time"
                                        tick={{ fontSize: 9, fill: "#64748b", fontFamily: "monospace" }}
                                        interval="preserveStartEnd"
                                        tickLine={false}
                                        axisLine={{ stroke: "#e2e8f0" }}
                                    />
                                    <YAxis
                                        domain={[0, 100]}
                                        tick={{ fontSize: 9, fill: "#64748b", fontFamily: "monospace" }}
                                        tickLine={false}
                                        axisLine={false}
                                        tickFormatter={v => `${v.toFixed(0)}%`}
                                    />
                                    <Tooltip
                                        contentStyle={{
                                            backgroundColor: "white",
                                            border: "1px solid #e2e8f0",
                                            borderRadius: "8px",
                                            fontSize: "12px",
                                            fontFamily: "monospace"
                                        }}
                                    />
                                    <Area type="monotone" dataKey="level" stroke="#ea580c" strokeWidth={2} fillOpacity={1} fill="url(#areaGrad)" />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}