import { useState, useEffect, createContext, useContext, useCallback } from 'react';

const ToastContext = createContext();

export function useToast() {
    return useContext(ToastContext);
}

export function ToastProvider({ children }) {
    const [toasts, setToasts] = useState([]);

    const addToast = useCallback((message, type = 'info', duration = 4000) => {
        const id = Date.now() + Math.random();
        setToasts(prev => [...prev, { id, message, type, duration }]);
    }, []);

    const removeToast = (id) => {
        setToasts(prev => prev.filter(t => t.id !== id));
    };

    const toast = {
        success: (msg, dur) => addToast(msg, 'success', dur),
        error: (msg, dur) => addToast(msg, 'error', dur),
        info: (msg, dur) => addToast(msg, 'info', dur),
        warning: (msg, dur) => addToast(msg, 'warning', dur),
    };

    return (
        <ToastContext.Provider value={toast}>
            {children}
            <div className="fixed top-5 right-5 z-[9999] flex flex-col gap-3 pointer-events-none" style={{ maxWidth: '420px' }}>
                {toasts.map(t => (
                    <Toast key={t.id} {...t} onClose={() => removeToast(t.id)} />
                ))}
            </div>
        </ToastContext.Provider>
    );
}

function Toast({ id, message, type, duration, onClose }) {
    const [visible, setVisible] = useState(false);
    const [exiting, setExiting] = useState(false);

    useEffect(() => {
        setTimeout(() => setVisible(true), 10);
        const timer = setTimeout(() => {
            setExiting(true);
            setTimeout(onClose, 300);
        }, duration);
        return () => clearTimeout(timer);
    }, [duration, onClose]);

    const styles = {
        success: { bg: 'bg-gradient-to-r from-green-500 to-emerald-600', icon: '✅' },
        error: { bg: 'bg-gradient-to-r from-red-500 to-rose-600', icon: '❌' },
        info: { bg: 'bg-gradient-to-r from-blue-500 to-indigo-600', icon: 'ℹ️' },
        warning: { bg: 'bg-gradient-to-r from-orange-500 to-amber-600', icon: '⚠️' },
    };
    const s = styles[type] || styles.info;

    return (
        <div
            className={`${s.bg} text-white px-5 py-4 rounded-2xl shadow-2xl pointer-events-auto
                flex items-start gap-3 transition-all duration-300 cursor-pointer
                ${visible && !exiting ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0'}`}
            onClick={() => { setExiting(true); setTimeout(onClose, 300); }}
        >
            <span className="text-xl flex-shrink-0 mt-0.5">{s.icon}</span>
            <p className="text-sm font-medium leading-relaxed">{message}</p>
        </div>
    );
}

export default ToastProvider;
