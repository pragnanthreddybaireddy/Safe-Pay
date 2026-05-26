// App.jsx — SafePay Root Component
import { useState, useEffect } from "react";
import SplashScreen from "./pages/SplashScreen";
import StudentLogin from "./pages/StudentLogin";
import ParentLogin from "./pages/ParentLogin";
import StudentHome from "./pages/StudentHome";
import ParentHome from "./pages/ParentHome";
import { AppContext } from "./context/AppContext";

const API = ""; // Vite proxy forwards /api/* → port 4000

const GPS_LOCATIONS = [
    "CBIT College, Hyderabad",
    "Kothapet, Hyderabad",
    "Dilsukhnagar, Hyderabad",
    "LB Nagar, Hyderabad",
    "Uppal, Hyderabad",
];

function formatTime(dateStr) {
    if (!dateStr) return "Recently";
    const d = new Date(dateStr);
    const now = new Date();
    const diffDays = Math.floor((now - d) / 86400000);
    if (diffDays === 0) return "Today " + d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
    if (diffDays === 1) return "Yesterday";
    return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function App() {
    const [screen, setScreen] = useState("splash");
    const [balance, setBalance] = useState(3200);
    const [spent, setSpent] = useState(1800);
    const [limits, setLimits] = useState({ monthly: 5000, daily: 1000, perTxn: 500 });
    const [transactions, setTransactions] = useState([]);
    const [notifications, setNotifications] = useState([]);
    const [loaded, setLoaded] = useState(false);

    // Load real data from backend on startup
    useEffect(() => {
        fetch(`${API}/api/all`)
            .then(r => r.json())
            .then(data => {
                // Set balance from wallet
                if (data.wallets && data.wallets[0]) {
                    setBalance(data.wallets[0].balance);
                }

                // Calculate spent this month from transactions
                const now = new Date();
                const thisMonth = data.transactions?.filter(t => {
                    const d = new Date(t.created_at);
                    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
                }) || [];
                const monthSpent = thisMonth.reduce((s, t) => s + t.amount, 0);
                setSpent(monthSpent);

                // Set spending limits
                if (data.spending_limits && data.spending_limits[0]) {
                    const sl = data.spending_limits[0];
                    setLimits({
                        monthly: sl.monthly_limit,
                        daily: sl.daily_limit,
                        perTxn: sl.per_txn_limit,
                    });
                }

                // Map transactions to UI format
                if (data.transactions) {
                    const gpsMap = {};
                    (data.gps_locations || []).forEach(g => { gpsMap[g.location_id] = g.location_name || GPS_LOCATIONS[0]; });

                    const txns = [...data.transactions].reverse().map(t => ({
                        id: t.txn_id,
                        name: t.merchant_name,
                        upi: t.merchant_upi,
                        note: t.note,
                        amount: t.amount,
                        time: formatTime(t.created_at),
                        location: gpsMap[t.location_id] || GPS_LOCATIONS[Math.floor(Math.random() * GPS_LOCATIONS.length)],
                    }));
                    setTransactions(txns);
                }

                // Map parent notifications
                if (data.parent_notifications) {
                    const txnMap = {};
                    (data.transactions || []).forEach(t => { txnMap[t.txn_id] = t; });
                    const gpsMap = {};
                    (data.gps_locations || []).forEach(g => { gpsMap[g.location_id] = g.location_name || GPS_LOCATIONS[0]; });

                    const notifs = [...data.parent_notifications].reverse().map(n => {
                        const txn = txnMap[n.txn_id];
                        return {
                            id: n.notification_id,
                            message: n.message,
                            location: txn ? (gpsMap[txn.location_id] || GPS_LOCATIONS[0]) : GPS_LOCATIONS[0],
                            amount: txn ? txn.amount : 0,
                            merchant: txn ? txn.merchant_name : "",
                            time: txn ? formatTime(txn.created_at) : "Recently",
                            read: !!n.is_read,
                        };
                    });
                    setNotifications(notifs);
                }

                setLoaded(true);
            })
            .catch(() => {
                // API offline — use defaults
                setTransactions([
                    { id: 1, name: "College Canteen", upi: "canteen@upi", note: "Lunch", amount: 180, time: "Today 1:10 PM", location: "CBIT College, Hyderabad" },
                    { id: 2, name: "Auto Driver", upi: "auto@upi", note: "Auto fare", amount: 80, time: "Today 9:05 AM", location: "Kothapet, Hyderabad" },
                    { id: 3, name: "Campus Books", upi: "stationery@upi", note: "Notebooks", amount: 320, time: "Yesterday", location: "Dilsukhnagar, Hyderabad" },
                ]);
                setLoaded(true);
            });
    }, []);

    const addTransaction = (txn) => {
        setTransactions(prev => [txn, ...prev]);
        setBalance(prev => prev - txn.amount);
        setSpent(prev => prev + txn.amount);
        setNotifications(prev => [{
            id: Date.now(),
            message: `Arjun paid ₹${txn.amount} to ${txn.name} (${txn.note}) at ${txn.location}`,
            location: txn.location,
            amount: txn.amount,
            merchant: txn.name,
            time: txn.time,
            read: false,
        }, ...prev]);

        // Save to backend DB
        fetch(`${API}/api/transaction`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                studentId: 1,
                merchantUpi: txn.upi,
                merchantName: txn.name,
                amount: txn.amount,
                note: txn.note,
                locationId: 1,
            }),
        }).catch(() => { /* API offline — UI still works */ });
    };

    const setLimitsAndSync = (newLimits) => {
        setLimits(newLimits);
        fetch(`${API}/api/limits`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                monthly: newLimits.monthly,
                daily: newLimits.daily,
                perTxn: newLimits.perTxn,
            }),
        }).catch(() => { /* API offline */ });
    };

    return (
        <AppContext.Provider value={{
            screen, setScreen,
            balance, spent, limits,
            setLimits: setLimitsAndSync,
            transactions, notifications,
            addTransaction,
            loaded,
        }}>
            {screen === "splash" && <SplashScreen />}
            {screen === "studentLogin" && <StudentLogin />}
            {screen === "parentLogin" && <ParentLogin />}
            {screen === "studentHome" && <StudentHome />}
            {screen === "parentHome" && <ParentHome />}
        </AppContext.Provider>
    );
}

export default App;
