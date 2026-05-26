// context/AppContext.js
import { createContext, useContext } from "react";

const AppContext = createContext(null);

function useApp() {
    const ctx = useContext(AppContext);
    if (!ctx) throw new Error("useApp must be used inside AppContext.Provider");
    return ctx;
}

export { AppContext, useApp };