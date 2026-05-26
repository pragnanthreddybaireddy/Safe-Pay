// pages/StudentHome.jsx
import { useState } from "react";
import { useApp } from "../context/AppContext";
import PinPad from "../components/PinPad";
import QRScanner from "../components/QRScanner";

const LOCATIONS = [
    "CBIT College, Hyderabad", "Kothapet, Hyderabad",
    "Dilsukhnagar, Hyderabad", "LB Nagar, Hyderabad", "Uppal, Hyderabad",
];

function StudentHome() {
    const { setScreen, balance, spent, limits, transactions, addTransaction } = useApp();
    const [tab, setTab] = useState("home");  // home | history | profile
    const [subScreen, setSubScreen] = useState(null); // pay | qr | pin | success
    const [payForm, setPayForm] = useState({ to: "", amount: "", note: "" });
    const [pending, setPending] = useState(null);
    const [lastTxn, setLastTxn] = useState(null);
    const [qrScanned, setQrScanned] = useState(false);

    const pct = Math.min(Math.round((spent / limits.monthly) * 100), 100);

    const openPay = (note, upi, amount) => {
        setPayForm({ to: upi, amount: String(amount), note });
        setQrScanned(false);
        setSubScreen("pay");
    };

    const handleQRScanned = (merchant) => {
        setPayForm({ to: merchant.upi, amount: String(merchant.amount), note: merchant.name });
        setQrScanned(true);
        setSubScreen("pay");
    };

    const goPIN = () => {
        const amt = parseFloat(payForm.amount);
        if (!payForm.to || !amt || amt < 1) return alert("Please fill all fields");
        if (amt > balance) return alert("Insufficient balance!");
        if (amt > limits.perTxn) return alert(`Per-transaction limit is ₹${limits.perTxn}`);
        setPending({ ...payForm, amount: amt });
        setSubScreen("pin");
    };

    const doPayment = () => {
        const loc = LOCATIONS[Math.floor(Math.random() * LOCATIONS.length)];
        const now = new Date();
        const time = "Today " + now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
        const txn = {
            id: Date.now(),
            name: pending.to.split("@")[0].replace(/\./g, " "),
            upi: pending.to,
            note: pending.note,
            amount: pending.amount,
            time,
            location: loc,
        };
        addTransaction(txn);
        setLastTxn(txn);
        setSubScreen("success");
    };

    // ── Sub-screens ──────────────────────────────────────────
    if (subScreen === "qr") {
        return <QRScanner onScanned={handleQRScanned} onClose={() => setSubScreen(null)} />;
    }

    if (subScreen === "pay") return (
        <div className="student-screen">
            <div className="topbar blue">
                <button className="back-btn" onClick={() => setSubScreen(null)}>← Back</button>
                <span>Send money</span>
            </div>
            <div className="pay-body">
                {qrScanned && (
                    <div className="qr-badge">
                        <span className="qr-icon">▣</span>
                        <div>
                            <div className="qr-badge-title">QR scanned</div>
                            <div className="qr-badge-sub">{payForm.to}</div>
                        </div>
                    </div>
                )}
                <label>Paying to (UPI ID)</label>
                <input value={payForm.to} onChange={e => setPayForm(f => ({ ...f, to: e.target.value }))} placeholder="e.g. friend@upi" />
                <label>Amount (₹)</label>
                <input value={payForm.amount} onChange={e => setPayForm(f => ({ ...f, amount: e.target.value }))} placeholder="Enter amount" type="number" />
                <label>Note</label>
                <input value={payForm.note} onChange={e => setPayForm(f => ({ ...f, note: e.target.value }))} placeholder="What's it for?" />
                <div className="gps-notice">
                    <strong>GPS alert to parent</strong>
                    <span>Your location + payment details sent to Mom automatically.</span>
                </div>
                <button className="btn-primary full" onClick={goPIN}>Continue to PIN</button>
            </div>
        </div>
    );

    if (subScreen === "pin") return (
        <div className="student-screen">
            <div className="topbar blue">
                <button className="back-btn" onClick={() => setSubScreen("pay")}>← Back</button>
                <span>Enter UPI PIN</span>
            </div>
            <div className="pin-screen">
                <div className="lock-icon">🔒</div>
                <div className="pin-title">Paying ₹{pending?.amount} · {pending?.note || pending?.to}</div>
                <div className="pin-sub">Enter your 4-digit UPI PIN</div>
                <PinPad onComplete={doPayment} accentColor="#185FA5" />
            </div>
        </div>
    );

    if (subScreen === "success") return (
        <div className="student-screen">
            <div className="success-screen">
                <div className="success-check">✓</div>
                <h2>Payment sent!</h2>
                <div className="success-amt">₹{lastTxn?.amount}</div>
                <div className="success-to">Sent to {lastTxn?.upi}</div>
                <div className="parent-notif-preview">
                    <div className="pnp-title">Parent notified with GPS</div>
                    <div className="pnp-body">
                        Mom got: "Arjun paid ₹{lastTxn?.amount} at {lastTxn?.name} — {lastTxn?.location}"
                    </div>
                </div>
                <button className="btn-primary full" onClick={() => { setSubScreen(null); setTab("home"); }}>Done</button>
            </div>
        </div>
    );

    // ── Main tabs ─────────────────────────────────────────────
    return (
        <div className="student-screen">
            <div className="topbar blue">
                <div>
                    <div className="topbar-sub">Good morning</div>
                    <div className="topbar-name">Arjun Kumar</div>
                </div>
            </div>

            <div className="student-body">
                {tab === "home" && (
                    <>
                        <div className="balance-card">
                            <div className="bal-label">Available balance</div>
                            <div className="bal-amount">₹{balance.toLocaleString("en-IN")}</div>
                            <div className="bal-upi">arjun.kumar@safepay</div>
                        </div>
                        <div className="limit-section">
                            <div className="limit-bar"><div className="limit-fill" style={{ width: pct + "%" }} /></div>
                            <div className="limit-text">Monthly: ₹{spent.toLocaleString("en-IN")} of ₹{limits.monthly.toLocaleString("en-IN")} used</div>
                        </div>
                        <div className="section-title">Pay</div>
                        <div className="quick-grid">
                            {[["🍱", "Canteen", "Canteen", "canteen@upi", 80],
                            ["🛺", "Auto", "Auto fare", "auto@upi", 60],
                            ["📚", "Books", "Books", "stationery@upi", 120],
                            ["↗", "Send", "Send money", "friend@upi", 0]
                            ].map(([icon, label, note, upi, amt]) => (
                                <div key={label} className="quick-btn" onClick={() => openPay(note, upi, amt)}>
                                    <span className="quick-icon">{icon}</span>{label}
                                </div>
                            ))}
                        </div>
                        <div className="section-title">Recent</div>
                        {transactions.slice(0, 3).map(t => (
                            <div key={t.id} className="txn-row">
                                <div className="txn-left">
                                    <div className="txn-avatar">{t.name.slice(0, 2).toUpperCase()}</div>
                                    <div>
                                        <div className="txn-name">{t.name}</div>
                                        <div className="txn-note">{t.note} · {t.time}</div>
                                    </div>
                                </div>
                                <div className="txn-amt">-₹{t.amount}</div>
                            </div>
                        ))}
                    </>
                )}

                {tab === "history" && (
                    <>
                        <div className="section-title">All transactions</div>
                        {transactions.map(t => (
                            <div key={t.id} className="txn-row">
                                <div className="txn-left">
                                    <div className="txn-avatar">{t.name.slice(0, 2).toUpperCase()}</div>
                                    <div>
                                        <div className="txn-name">{t.name}</div>
                                        <div className="txn-note">{t.note} · {t.time}</div>
                                        <div className="txn-loc">📍 {t.location}</div>
                                    </div>
                                </div>
                                <div className="txn-amt">-₹{t.amount}</div>
                            </div>
                        ))}
                    </>
                )}

                {tab === "profile" && (
                    <>
                        <div className="profile-card">
                            <div className="profile-title">Account details</div>
                            <div className="profile-row"><span>UPI</span><span>arjun.kumar@safepay</span></div>
                            <div className="profile-row"><span>Phone</span><span>+91 98765 43210</span></div>
                            <div className="profile-row"><span>College</span><span>CBIT, Hyderabad</span></div>
                            <div className="profile-row"><span>Monthly limit</span><span>₹{limits.monthly.toLocaleString("en-IN")}</span></div>
                        </div>
                        <div className="gps-notice">
                            <strong>GPS monitoring active</strong>
                            <span>Every payment sends your live GPS + transaction details to your parent instantly.</span>
                        </div>
                        <button className="btn-outline full" onClick={() => setScreen("splash")}>Logout</button>
                    </>
                )}
            </div>

            <div className="navbar">
                <div className={`nav-item ${tab === "home" ? "active" : ""}`} onClick={() => setTab("home")}>Home</div>
                <div className="nav-item nav-qr" onClick={() => setSubScreen("qr")}>
                    <div className="qr-nav-btn">▣</div>
                    Scan QR
                </div>
                <div className={`nav-item ${tab === "history" ? "active" : ""}`} onClick={() => setTab("history")}>History</div>
                <div className={`nav-item ${tab === "profile" ? "active" : ""}`} onClick={() => setTab("profile")}>Profile</div>
            </div>
        </div>
    );
}

export default StudentHome;
