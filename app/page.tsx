"use client";

import React, { useState, useEffect } from "react";
import { MachineState } from "@/app/api/machine/types";
import OilMeasurementPage from "@/components/OilMeasurementPage";

export default function MachineDashboard() {
  const [state, setState] = useState<MachineState>({
    currentUser: null,
    isAuthorized: false,
    tankMode: "idle",
    volumeLiters: 105,
    maxCapacity: 210,
  });

  const [pinInput, setPinInput] = useState("");
  const [error, setError] = useState("");
  const [apiConnected, setApiConnected] = useState(false);

  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const res = await fetch("/api/machine/status");
        if (res.ok) {
          const data: MachineState = await res.json();
          setState(data);
          setApiConnected(true);
        } else {
          setApiConnected(false);
        }
      } catch (err) {
        console.error("Backend telemetry unreachable:", err);
        setApiConnected(false);
      }
    };

    fetchStatus();
    const interval = setInterval(fetchStatus, 400);
    return () => clearInterval(interval);
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    try {
      const res = await fetch("/api/auth/rfid", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "login", password: pinInput }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Login failed");
      } else {
        setState(data.state);
        setPinInput("");
      }
    } catch (err) {
      setError("Network error during authentication");
    }
  };

  const handleLogout = async () => {
    setError("");
    try {
      const res = await fetch("/api/auth/rfid", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "logout" }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Logout failed");
      } else {
        setState(data.state);
      }
    } catch (err) {
      setError("Network error during logout");
    }
  };

  const sendMachineCommand = async (command: "start_filling" | "start_dispensing" | "stop") => {
    setError("");
    try {
      const res = await fetch("/api/machine/control", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ command }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Command rejected");
      } else {
        setState(data.state);
      }
    } catch (err) {
      setError("Network error sending machine command");
    }
  };

  return (
    /* Outer layout shield covering the entire screen to completely hide template black bars */
    <div style={{
      width: "100vw",
      minHeight: "100vh",
      backgroundColor: "#f8fafc",
      margin: 0,
      padding: 0
    }}>
      {/* Internal Content Dashboard Panel Column */}
      <div style={{
        padding: "24px",
        width: "100%",
        maxWidth: "1400px",
        margin: "0 auto",
        fontFamily: "sans-serif",
        color: "#0f172a",
        backgroundColor: "#f8fafc"
      }}>
        <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
          <h2 style={{ fontSize: "20px", fontWeight: "bold", color: "#0f172a", margin: 0 }}>Industrial Flow Control Panel</h2>
          <span style={{
            padding: "4px 8px",
            borderRadius: "4px",
            fontSize: "12px",
            fontWeight: "bold",
            color: "#ffffff",
            backgroundColor: apiConnected ? "#059669" : "#dc2626"
          }}>
            {apiConnected ? "Telemetry Active" : "API Offline"}
          </span>
        </header>

        {error && (
          <div style={{ backgroundColor: "#fee2e2", color: "#991b1b", padding: "12px", borderRadius: "6px", border: "1px solid #fca5a5", marginBottom: "16px" }}>
            <strong>Error:</strong> {error}
          </div>
        )}

        <div style={{ marginBottom: "24px", backgroundColor: "#ffffff", padding: "16px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
          <p style={{ margin: "4px 0" }}><strong>Tank Level:</strong> {state.volumeLiters} / {state.maxCapacity} Liters</p>
          <p style={{ margin: "4px 0" }}><strong>Current Mode:</strong> <span style={{ fontWeight: "bold", color: state.tankMode === "filling" ? "#16a34a" : state.tankMode === "dispensing" ? "#ea580c" : "#64748b" }}>{state.tankMode.toUpperCase()}</span></p>
          <p style={{ margin: "4px 0" }}><strong>Operator:</strong> {state.isAuthorized ? `${state.currentUser?.name} (${state.currentUser?.role})` : "Unauthorized (Locked)"}</p>
        </div>

        <div style={{ marginBottom: "32px", minHeight: "80px" }}>
          {!state.isAuthorized ? (
            <form onSubmit={handleLogin} style={{ display: "flex", gap: "12px", alignItems: "center" }}>
              <input
                type="password"
                placeholder="Enter Hardware Access Pin"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                style={{ padding: "10px", borderRadius: "4px", border: "1px solid #cbd5e1", backgroundColor: "#ffffff", color: "#0f172a", width: "260px" }}
              />
              <button type="submit" style={{ padding: "10px 20px", backgroundColor: "#2563eb", color: "#fff", border: "none", borderRadius: "4px", cursor: "pointer", fontWeight: "600" }}>
                Authenticate Station
              </button>
            </form>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div style={{ display: "flex", gap: "12px" }}>
                <button
                  onClick={() => sendMachineCommand("start_filling")}
                  disabled={state.tankMode === "filling"}
                  style={{ padding: "12px 20px", backgroundColor: state.tankMode === "filling" ? "#94a3b8" : "#10b981", color: "#fff", border: "none", borderRadius: "4px", cursor: "pointer", fontWeight: "600" }}
                >
                  Intake Valve (Fill)
                </button>
                <button
                  onClick={() => sendMachineCommand("start_dispensing")}
                  disabled={state.tankMode === "dispensing"}
                  style={{ padding: "12px 20px", backgroundColor: state.tankMode === "dispensing" ? "#94a3b8" : "#f59e0b", color: "#fff", border: "none", borderRadius: "4px", cursor: "pointer", fontWeight: "600" }}
                >
                  Output Valve (Dispense)
                </button>
                <button
                  onClick={() => sendMachineCommand("stop")}
                  disabled={state.tankMode === "idle"}
                  style={{ padding: "12px 20px", backgroundColor: "#ef4444", color: "#fff", border: "none", borderRadius: "4px", cursor: "pointer", fontWeight: "600" }}
                >
                  Halt Operations
                </button>
              </div>

              <button
                onClick={handleLogout}
                style={{ padding: "8px 16px", backgroundColor: "#64748b", color: "#fff", border: "none", borderRadius: "4px", cursor: "pointer", width: "fit-content", fontSize: "13px" }}
              >
                Clear Session
              </button>
            </div>
          )}
        </div>

        <hr style={{ borderColor: "#e2e8f0", marginBottom: "24px" }} />

        <div style={{ backgroundColor: "#ffffff", padding: "20px", borderRadius: "8px", border: "1px solid #e2e8f0", display: "flex", justifyContent: "center" }}>
          <OilMeasurementPage tankMode={state.tankMode} volumeLiters={state.volumeLiters} connected={apiConnected} />
        </div>
      </div>
    </div>
  );
}