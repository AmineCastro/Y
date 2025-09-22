
import React, { useState, useEffect } from 'react';

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    children: React.ReactNode;
}

const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children }) => {
    const [isShowing, setIsShowing] = useState(false);

    useEffect(() => {
        // FIX: Use ReturnType<typeof setTimeout> for environment-agnostic timeout ID typing. This resolves the error "Namespace 'global.NodeJS' has no exported member 'Timeout'".
        let timeoutId: ReturnType<typeof setTimeout>;
        if (isOpen) {
            setIsShowing(true);
        } else {
            // Let the exit animation play before unmounting
            timeoutId = setTimeout(() => setIsShowing(false), 300);
        }
        return () => clearTimeout(timeoutId);
    }, [isOpen]);
    
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            // Delay restoring scroll to match animation
            const timeoutId = setTimeout(() => {
                document.body.style.overflow = 'auto';
            }, 300);
            return () => clearTimeout(timeoutId);
        }
        return () => {
             document.body.style.overflow = 'auto';
        };
    }, [isOpen]);

    if (!isShowing && !isOpen) return null;

    return (
        <div
            className={`fixed inset-0 bg-black z-50 flex justify-center items-center transition-opacity duration-300 ease-in-out ${isOpen ? 'bg-opacity-50' : 'bg-opacity-0'}`}
            onClick={onClose}
            aria-modal="true"
            role="dialog"
        >
            <div
                className={`bg-white rounded-lg shadow-xl w-full max-w-2xl m-4 transition-all duration-300 ease-in-out transform ${isOpen ? 'opacity-100 scale-100' : 'opacity-0 scale-95'}`}
                onClick={e => e.stopPropagation()}
            >
                <div className="flex justify-between items-center p-4 border-b">
                    <h3 className="text-lg font-semibold text-slate-800">{title}</h3>
                    <button
                        onClick={onClose}
                        className="text-slate-400 hover:text-slate-600 p-1 rounded-full hover:bg-slate-100 transition-colors"
                        aria-label="Close modal"
                    >
                        {/* FIX: Removed duplicate viewBox attribute from SVG element. */}
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                    </button>
                </div>
                <div className="p-6 max-h-[80vh] overflow-y-auto">
                    {children}
                </div>
            </div>
        </div>
    );
};

export default Modal;
