// pages/ParentHome.jsx
import { useState } from "react";
import { useApp } from "../context/AppContext";

function ParentHome() {
    const { setScreen, balance, spent, limits, setLimits, notifications, transactions } = useApp();
    const [tab, setTab] = useState("home");
    const [saved, setSaved] = useState(false);
    const [formLimits, setFormLimits] = useState({ ...limits });

    const saveLimits = () => {
        setLimits(formLimits);
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
    };

    const lastLoc = notifications.length > 0 ? notifications[0].location : "CBIT College, Hyderabad";

    return (
        <div className="parent-screen">
            <div className="topbar green">
                <div className="topbar-sub">Parent dashboard</div>
                <div className="topbar-name">Meena Kumar</div>
            </div>

            <div className="parent-body">

                {tab === "home" && (
                    <>
                        <div className="student-status-card">
                            <div className="student-info">
                                <div className="student-avatar">AK</div>
                                <div>
                                    <div className="student-name">Arjun Kumar</div>
                                    <div className="student-loc">Last seen: {lastLoc}</div>
                                </div>
                                <span className="badge-active">Active</span>
                            </div>
                            <div className="stats-grid">
                                <div className="stat-box">
                                    <div className="stat-label">Balance</div>
                                    <div className="stat-val">₹{balance.toLocaleString("en-IN")}</div>
                                </div>
                                <div className="stat-box">
                                    <div className="stat-label">Spent this month</div>
                                    <div className="stat-val">₹{spent.toLocaleString("en-IN")}</div>
                                </div>
                            </div>
                        </div>

                        <div className="section-title">Recent alerts</div>
                        {notifications.length === 0
                            ? <div className="empty-state">No alerts yet.</div>
                            : notifications.slice(0, 5).map(n => (
                                <div key={n.id} className="alert-row">
                                    <div>
                                        <div className="alert-title">Arjun paid ₹{n.amount} · {n.merchant}</div>
                                        <div className="alert-time">{n.time}</div>
                                        <div className="loc-pill">📍 {n.location}</div>
                                    </div>
                                    <span className="badge-seen">Seen</span>
                                </div>
                            ))
                        }
                    </>
                )}

                {tab === "map" && (
                    <>
                        <div className="section-title">Live GPS — Arjun</div>
                        <div className="map-container">
                            <GPSMap notifications={notifications} />
                        </div>
                        <div className="section-title" style={{ marginTop: "12px" }}>Location history</div>
                        {notifications.length === 0
                            ? <div className="empty-state">Make a payment to see location trail.</div>
                            : notifications.slice(0, 5).map((n, i) => (
                                <div key={i} className="loc-history-row">📍 {n.location} · {n.time}</div>
                            ))
                        }
                    </>
                )}

                {tab === "settings" && (
                    <>
                        <div className="settings-card">
                            <label>Monthly limit (₹)</label>
                            <input type="number" value={formLimits.monthly}
                                onChange={e => setFormLimits(f => ({ ...f, monthly: +e.target.value }))} />
                            <label>Daily limit (₹)</label>
                            <input type="number" value={formLimits.daily}
                                onChange={e => setFormLimits(f => ({ ...f, daily: +e.target.value }))} />
                            <label>Per-transaction cap (₹)</label>
                            <input type="number" value={formLimits.perTxn}
                                onChange={e => setFormLimits(f => ({ ...f, perTxn: +e.target.value }))} />
                            <button className="btn-green full" onClick={saveLimits}>Save limits</button>
                            {saved && <div className="save-msg">Limits saved and synced!</div>}
                        </div>
                        <button className="btn-outline full" onClick={() => setScreen("splash")}>Logout</button>
                    </>
                )}
            </div>

            <div className="navbar green-nav">
                <div className={`nav-item ${tab === "home" ? "active" : ""}`} onClick={() => setTab("home")}>Home</div>
                <div className={`nav-item ${tab === "map" ? "active" : ""}`} onClick={() => setTab("map")}>GPS map</div>
                <div className={`nav-item ${tab === "settings" ? "active" : ""}`} onClick={() => setTab("settings")}>Settings</div>
            </div>
        </div>
    );
}

// SVG GPS Map component
function GPSMap({ notifications }) {
    const locs = [
        { name: "CBIT College", x: 138, y: 120 },
        { name: "Kothapet", x: 68, y: 68 },
        { name: "Dilsukhnagar", x: 220, y: 88 },
        { name: "LB Nagar", x: 248, y: 185 },
        { name: "Uppal", x: 42, y: 188 },
    ];

    // map notification locations to SVG points
    const points = notifications.slice(0, 5).map(n => {
        const match = locs.find(l => n.location.includes(l.name)) || locs[0];
        return match;
    });

    const current = points.length > 0 ? points[0] : locs[0];

    return (
        <svg width="100%" height="240" viewBox="0 0 276 240" xmlns="http://www.w3.org/2000/svg">
            <rect width="276" height="240" fill="#dde8dd" />
            <rect x="0" y="108" width="276" height="10" fill="#c8d4b8" opacity="0.6" />
            <rect x="0" y="140" width="276" height="8" fill="#c8d4b8" opacity="0.5" />
            <rect x="50" y="0" width="9" height="240" fill="#c8d4b8" opacity="0.6" />
            <rect x="105" y="0" width="7" height="240" fill="#c8d4b8" opacity="0.5" />
            <rect x="170" y="0" width="9" height="240" fill="#c8d4b8" opacity="0.6" />
            <rect x="230" y="0" width="7" height="240" fill="#c8d4b8" opacity="0.5" />
            <text x="138" y="90" fontSize="8" fill="#7a9a7a" textAnchor="middle">Hyderabad</text>

            {/* trail lines */}
            {points.slice(1).map((p, i) => (
                <line key={i} x1={points[i].x} y1={points[i].y} x2={p.x} y2={p.y}
                    stroke="#378ADD" strokeWidth="1.5" strokeDasharray="3,3" opacity="0.6" />
            ))}
            {/* old location dots */}
            {points.slice(1).map((p, i) => (
                <circle key={i} cx={p.x} cy={p.y} r="4" fill="#B5D4F4" stroke="#185FA5" strokeWidth="1" />
            ))}

            {/* current location */}
            <circle cx={current.x} cy={current.y} r="13" fill="#185FA5" opacity="0.18" />
            <circle cx={current.x} cy={current.y} r="7" fill="#185FA5" />
            <circle cx={current.x} cy={current.y} r="2.5" fill="white" />

            {/* label */}
            <rect x={Math.min(Math.max(current.x - 50, 4), 172)} y={current.y > 160 ? current.y - 44 : current.y + 14}
                width="96" height="28" rx="5" fill="white" opacity="0.93" />
            <text x={Math.min(Math.max(current.x - 50, 4) + 48, 220)} fontSize="8" fontWeight="bold"
                y={current.y > 160 ? current.y - 31 : current.y + 26} fill="#0C447C" textAnchor="middle">
                {current.name}
            </text>
            <text x={Math.min(Math.max(current.x - 50, 4) + 48, 220)} fontSize="7"
                y={current.y > 160 ? current.y - 20 : current.y + 37} fill="#185FA5" textAnchor="middle">
                {points.length > 0 ? "Live" : "Last known"}
            </text>
        </svg>
    );
}

export default ParentHome;
