// server.js — SafePay Live API Server
const http = require("http");
const path = require("path");
const fs = require("fs");
const Database = require("better-sqlite3");

const DB_PATH = path.join(__dirname, "database", "safepay.db");
const PORT = 4000;

function getDb() {
    return new Database(DB_PATH);
}

function json(res, data, status = 200) {
    res.writeHead(status, {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
    });
    res.end(JSON.stringify(data));
}

const server = http.createServer((req, res) => {
    // Handle CORS preflight
    if (req.method === "OPTIONS") {
        res.writeHead(204, {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
            "Access-Control-Allow-Headers": "Content-Type",
        });
        return res.end();
    }

    const url = req.url;

    // ── GET /api/all ── return all tables
    if (req.method === "GET" && url === "/api/all") {
        try {
            const db = getDb();
            const tables = ["families","users","wallets","spending_limits","merchants","gps_locations","transactions","parent_notifications","limit_increase_requests"];
            const result = {};
            for (const t of tables) {
                result[t] = db.prepare(`SELECT * FROM ${t}`).all();
            }
            db.close();
            return json(res, result);
        } catch (e) {
            return json(res, { error: e.message }, 500);
        }
    }

    // ── GET /api/table/:name ── return single table
    if (req.method === "GET" && url.startsWith("/api/table/")) {
        const table = url.replace("/api/table/", "");
        try {
            const db = getDb();
            const rows = db.prepare(`SELECT * FROM ${table}`).all();
            db.close();
            return json(res, rows);
        } catch (e) {
            return json(res, { error: e.message }, 500);
        }
    }

    // ── POST /api/transaction ── add new transaction from frontend
    if (req.method === "POST" && url === "/api/transaction") {
        let body = "";
        req.on("data", chunk => body += chunk);
        req.on("end", () => {
            try {
                const { studentId, merchantUpi, merchantName, amount, note, locationId } = JSON.parse(body);
                const db = getDb();

                // Insert transaction
                const txnResult = db.prepare(`
                    INSERT INTO transactions (student_id, merchant_upi, merchant_name, amount, note, status, location_id, scanned_qr)
                    VALUES (?, ?, ?, ?, ?, 'success', ?, 0)
                `).run(studentId || 1, merchantUpi, merchantName, amount, note, locationId || 1);

                const txnId = txnResult.lastInsertRowid;

                // Deduct from wallet
                db.prepare(`UPDATE wallets SET balance = balance - ? WHERE user_id = ?`).run(amount, studentId || 1);

                // Add parent notification
                db.prepare(`
                    INSERT INTO parent_notifications (parent_id, txn_id, message)
                    VALUES (2, ?, ?)
                `).run(txnId, `Arjun paid ₹${amount} to ${merchantName} (${note})`);

                // Get updated balance
                const wallet = db.prepare(`SELECT balance FROM wallets WHERE user_id = ?`).get(studentId || 1);
                db.close();

                return json(res, { success: true, txnId, newBalance: wallet.balance });
            } catch (e) {
                return json(res, { error: e.message }, 500);
            }
        });
        return;
    }

    // ── POST /api/limits ── update spending limits
    if (req.method === "POST" && url === "/api/limits") {
        let body = "";
        req.on("data", chunk => body += chunk);
        req.on("end", () => {
            try {
                const { monthly, daily, perTxn } = JSON.parse(body);
                const db = getDb();
                db.prepare(`UPDATE spending_limits SET monthly_limit=?, daily_limit=?, per_txn_limit=? WHERE student_id=1`).run(monthly, daily, perTxn);
                db.close();
                return json(res, { success: true });
            } catch (e) {
                return json(res, { error: e.message }, 500);
            }
        });
        return;
    }

    // ── Serve HTML Viewer on root — data pre-embedded, no client fetch needed ──
    if (req.method === "GET" && (url === "/" || url.startsWith("/?") || url === "/sql")) {
        try {
            const db = getDb();
            const tables = ["families","users","wallets","spending_limits","merchants","gps_locations","transactions","parent_notifications","limit_increase_requests"];
            const data = {};
            for (const t of tables) {
                data[t] = db.prepare(`SELECT * FROM ${t}`).all();
            }
            db.close();

            const wallet = (data.wallets || [])[0];
            const balance = wallet ? Math.round(wallet.balance) : 0;
            const txnCount = (data.transactions || []).length;
            const notifCount = (data.parent_notifications || []).length;
            const merchantCount = (data.merchants || []).length;
            const unread = (data.parent_notifications || []).filter(n => !n.is_read).length;
            const tableCount = tables.length;

            const TABLE_ICONS = {
                families:"👨‍👩‍👦", users:"👤", wallets:"👛", spending_limits:"📊",
                merchants:"🏪", gps_locations:"📍", transactions:"💳",
                parent_notifications:"🔔", limit_increase_requests:"📝"
            };

            function badge(val, col) {
                if (val === null || val === undefined) return `<span style="color:#484f58;font-style:italic">NULL</span>`;
                const v = String(val);
                if (v === "student") return `<span style="background:#1f6feb33;color:#58a6ff;padding:2px 9px;border-radius:8px;font-size:.7rem;font-weight:600">student</span>`;
                if (v === "parent") return `<span style="background:#7c3aed33;color:#a78bfa;padding:2px 9px;border-radius:8px;font-size:.7rem;font-weight:600">parent</span>`;
                if (v === "success") return `<span style="background:#23863a33;color:#3fb950;padding:2px 9px;border-radius:8px;font-size:.7rem;font-weight:600">✓ success</span>`;
                if (v === "pending") return `<span style="background:#d9730d33;color:#f0883e;padding:2px 9px;border-radius:8px;font-size:.7rem;font-weight:600">pending</span>`;
                if (v === "failed") return `<span style="background:#da3a3a33;color:#f85149;padding:2px 9px;border-radius:8px;font-size:.7rem;font-weight:600">failed</span>`;
                if (col === "is_read") return val ? `<span style="background:#23863a22;color:#3fb950;padding:2px 8px;border-radius:7px;font-size:.7rem">Read</span>` : `<span style="background:#da3a3a22;color:#f85149;padding:2px 8px;border-radius:7px;font-size:.7rem">Unread</span>`;
                if (col === "scanned_qr") return val ? `<span style="background:#0288d122;color:#38bdf8;padding:2px 8px;border-radius:7px;font-size:.7rem">Yes ✓</span>` : `<span style="background:#6e768122;color:#8b949e;padding:2px 8px;border-radius:7px;font-size:.7rem">No</span>`;
                if (col === "amount" || col === "balance" || col.includes("limit") || col === "requested_amt") return `<span style="color:#3fb950;font-weight:600">₹${parseFloat(v).toFixed(2)}</span>`;
                return String(val).replace(/</g,"&lt;").replace(/>/g,"&gt;");
            }

            function renderTable(name, rows) {
                if (!rows || rows.length === 0) return `<div style="padding:36px;text-align:center;color:#484f58">📭 No rows yet</div>`;
                const cols = Object.keys(rows[0]);
                let h = `<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:.81rem"><thead><tr>`;
                cols.forEach(c => { h += `<th style="background:#0d1117;padding:9px 14px;text-align:left;font-size:.68rem;text-transform:uppercase;letter-spacing:.8px;color:#8b949e;border-bottom:1px solid #30363d;white-space:nowrap;font-family:monospace">${c}</th>`; });
                h += `</tr></thead><tbody>`;
                rows.forEach(row => {
                    h += `<tr onmouseover="this.style.background='#1c2128'" onmouseout="this.style.background=''">`;
                    cols.forEach(c => { h += `<td style="padding:9px 14px;border-bottom:1px solid #21262d;font-family:monospace;font-size:.79rem;white-space:nowrap">${badge(row[c], c)}</td>`; });
                    h += `</tr>`;
                });
                h += `</tbody></table></div>`;
                return h;
            }

            let tabsHtml = "", panelsHtml = "";
            tables.forEach((name, i) => {
                const rows = data[name] || [];
                const icon = TABLE_ICONS[name] || "📄";
                const active = i === 0 ? " active" : "";
                tabsHtml += `<div class="tab${active}" onclick="switchTab('${name}',this)">${icon} ${name} <span style="background:#1f6feb33;color:#58a6ff;padding:1px 7px;border-radius:10px;font-size:.65rem">${rows.length}</span></div>`;
                panelsHtml += `<div class="panel${active}" id="panel-${name}">
                    <div style="background:#0d1117;padding:12px 18px;border-bottom:1px solid #30363d;font-weight:700;color:#f0f6fc">${icon} ${name}</div>
                    ${renderTable(name, rows)}
                </div>`;
            });

            const html = `<!DOCTYPE html><html lang="en"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>SafePay — SQL Viewer</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:'Inter',sans-serif;background:#0d1117;color:#c9d1d9;min-height:100vh}
header{background:linear-gradient(135deg,#0f4c81,#1565c0,#0288d1);padding:16px 28px;display:flex;align-items:center;gap:12px;box-shadow:0 4px 24px rgba(0,0,0,.5)}
header h1{font-size:1.3rem;font-weight:700;color:#fff}
.badge{background:rgba(255,255,255,.18);color:#fff;padding:3px 12px;border-radius:20px;font-size:.74rem;font-weight:600}
.live-dot{width:10px;height:10px;border-radius:50%;background:#22c55e;animation:pulse 1.5s infinite;margin-left:auto}
@keyframes pulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.6;transform:scale(1.2)}}
.container{max-width:1300px;margin:0 auto;padding:24px}
.stats{display:flex;gap:12px;margin-bottom:24px;flex-wrap:wrap}
.stat{background:#161b22;border:1px solid #30363d;border-radius:10px;padding:14px 22px;display:flex;flex-direction:column;align-items:center;gap:3px;min-width:100px}
.stat-num{font-size:1.6rem;font-weight:700;color:#58a6ff}
.stat-label{font-size:.68rem;color:#8b949e;text-transform:uppercase;letter-spacing:1px}
.tabs{display:flex;gap:5px;flex-wrap:wrap;border-bottom:1px solid #30363d;margin-bottom:0}
.tab{padding:9px 16px;border-radius:8px 8px 0 0;cursor:pointer;font-size:.8rem;font-weight:600;border:1px solid transparent;border-bottom:none;color:#8b949e;transition:all .15s;margin-bottom:-1px}
.tab:hover{color:#c9d1d9;background:#161b22}
.tab.active{background:#161b22;color:#58a6ff;border-color:#30363d;border-bottom-color:#161b22}
.panel{display:none;background:#161b22;border:1px solid #30363d;border-top:none;border-radius:0 0 8px 8px;overflow:hidden}
.panel.active{display:block}
</style></head><body>
<header>
  <span style="font-size:1.4rem">🔒</span>
  <h1>SafePay — Live SQL Output</h1>
  <span class="badge">safepay.db</span>
  <span class="badge">SQLite</span>
  <div class="live-dot"></div>
  <span style="font-size:.74rem;color:rgba(255,255,255,.85)">Live · ${new Date().toLocaleTimeString("en-IN")}</span>
  <button onclick="location.reload()" style="background:rgba(255,255,255,.15);border:none;color:#fff;padding:7px 16px;border-radius:20px;cursor:pointer;font-size:.78rem;font-weight:600;margin-left:8px">⟳ Refresh</button>
</header>
<div class="container">
  <div class="stats">
    <div class="stat"><span class="stat-num">${tableCount}</span><span class="stat-label">Tables</span></div>
    <div class="stat"><span class="stat-num">₹${balance}</span><span class="stat-label">Balance</span></div>
    <div class="stat"><span class="stat-num">${txnCount}</span><span class="stat-label">Transactions</span></div>
    <div class="stat"><span class="stat-num">${notifCount}</span><span class="stat-label">Alerts</span></div>
    <div class="stat"><span class="stat-num">${merchantCount}</span><span class="stat-label">Merchants</span></div>
    <div class="stat"><span class="stat-num">${unread}</span><span class="stat-label">Unread</span></div>
  </div>
  <div class="tabs">${tabsHtml}</div>
  <div>${panelsHtml}</div>
</div>
<script>
function switchTab(name, el) {
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
  el.classList.add('active');
  document.getElementById('panel-' + name).classList.add('active');
}
</script>
</body></html>`;

            res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
            res.end(html);
            return;
        } catch (e) {
            res.writeHead(500, { "Content-Type": "text/plain" });
            res.end("Error generating viewer: " + e.message);
        }
    }

    // ── Default ──
    json(res, { message: "SafePay API running", endpoints: ["/api/all", "/api/table/:name", "/api/transaction", "/api/limits"] });
});

server.listen(PORT, "0.0.0.0", () => {
    console.log(`\n🔒 SafePay API Server running at http://localhost:${PORT}`);
    console.log(`   GET  http://localhost:${PORT}/api/all`);
    console.log(`   GET  http://localhost:${PORT}/api/table/transactions`);
    console.log(`   POST http://localhost:${PORT}/api/transaction\n`);
});
