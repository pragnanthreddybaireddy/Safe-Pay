// pages/StudentLogin.jsx
import { useApp } from "../context/AppContext";
import PinPad from "../components/PinPad";

function StudentLogin() {
    const { setScreen } = useApp();
    return (
        <div className="login-screen">
            <div className="topbar blue">
                <button className="back-btn" onClick={() => setScreen("splash")}>← Back</button>
                <span>Student login</span>
            </div>
            <div className="login-body">
                <div className="login-avatar blue-avatar">AK</div>
                <div className="login-name">Arjun Kumar</div>
                <div className="login-sub">arjun.kumar@safepay</div>
                <div className="login-label">Enter UPI PIN</div>
                <PinPad onComplete={() => setScreen("studentHome")} accentColor="#185FA5" />
            </div>
        </div>
    );
}

export default StudentLogin;
