// pages/ParentLogin.jsx
import { useApp } from "../context/AppContext";
import PinPad from "../components/PinPad";

function ParentLogin() {
    const { setScreen } = useApp();
    return (
        <div className="login-screen">
            <div className="topbar green">
                <button className="back-btn" onClick={() => setScreen("splash")}>← Back</button>
                <span>Parent login</span>
            </div>
            <div className="login-body">
                <div className="login-avatar green-avatar">MK</div>
                <div className="login-name">Meena Kumar</div>
                <div className="login-sub">+91 98765 00001</div>
                <div className="login-label">Enter PIN</div>
                <PinPad onComplete={() => setScreen("parentHome")} accentColor="#3B6D11" />
            </div>
        </div>
    );
}

export default ParentLogin;
