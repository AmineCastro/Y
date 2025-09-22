import React, { useState, useEffect, useRef } from 'react';
import { Notification } from '../types';
import BellIcon from './icons/BellIcon';

interface NotificationsProps {
    notifications: Notification[];
    onMarkAsRead: (id: string) => void;
    onMarkAllAsRead: () => void;
    onNotificationClick: (notification: Notification) => void;
}

const Notifications: React.FC<NotificationsProps> = ({ notifications, onMarkAsRead, onMarkAllAsRead, onNotificationClick }) => {
    const [isOpen, setIsOpen] = useState(false);
    const unreadCount = notifications.filter(n => !n.isRead).length;
    const containerRef = useRef<HTMLDivElement>(null);

    const handleNotificationClick = (notification: Notification) => {
        onNotificationClick(notification);
        setIsOpen(false);
    };
    
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [containerRef]);

    const timeSince = (dateString: string) => {
        const seconds = Math.floor((new Date().getTime() - new Date(dateString).getTime()) / 1000);
        let interval = seconds / 31536000;
        if (interval > 1) return `il y a ${Math.floor(interval)} a`;
        interval = seconds / 2592000;
        if (interval > 1) return `il y a ${Math.floor(interval)} mois`;
        interval = seconds / 86400;
        if (interval > 1) return `il y a ${Math.floor(interval)} j`;
        interval = seconds / 3600;
        if (interval > 1) return `il y a ${Math.floor(interval)} h`;
        interval = seconds / 60;
        if (interval > 1) return `il y a ${Math.floor(interval)} min`;
        return `il y a ${Math.floor(seconds)} s`;
    };

    return (
        <div className="relative" ref={containerRef}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="relative p-2 rounded-full text-slate-500 hover:bg-slate-200 hover:text-slate-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 transition-colors"
                aria-label="View notifications"
                aria-expanded={isOpen}
            >
                <BellIcon className="h-6 w-6" />
                {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 flex h-3 w-3">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                    </span>
                )}
            </button>

            <div 
                className={`origin-top-right absolute right-0 mt-2 w-80 md:w-96 rounded-lg shadow-2xl bg-white ring-1 ring-black ring-opacity-5 z-50 transition-all duration-200 ease-out transform ${isOpen ? 'opacity-100 scale-100' : 'opacity-0 scale-95 pointer-events-none'}`}
                role="menu"
                aria-orientation="vertical"
                aria-labelledby="menu-button"
            >
                <div className="flex justify-between items-center px-4 py-3 border-b">
                    <h3 className="text-md font-semibold text-slate-800">Notifications</h3>
                    {unreadCount > 0 && (
                        <button onClick={onMarkAllAsRead} className="text-xs font-medium text-emerald-600 hover:underline">
                            Marquer tout comme lu
                        </button>
                    )}
                </div>
                <div className="max-h-96 overflow-y-auto">
                    {notifications.length > 0 ? (
                        notifications.map(notification => (
                            <div
                                key={notification.id}
                                onClick={() => handleNotificationClick(notification)}
                                className={`flex items-start px-4 py-3 space-x-3 cursor-pointer hover:bg-slate-50 ${!notification.isRead ? 'bg-emerald-50' : ''}`}
                            >
                                {!notification.isRead && (
                                    <div className="w-2 h-2 rounded-full bg-emerald-500 mt-1.5 flex-shrink-0"></div>
                                )}
                                <div className={`flex-1 ${notification.isRead ? 'pl-5' : ''}`}>
                                    <p className="text-sm text-slate-700">{notification.message}</p>
                                    <p className="text-xs text-slate-400 mt-1">{timeSince(notification.timestamp)}</p>
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="text-center py-8 text-sm text-slate-500">
                            Vous n'avez aucune notification.
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Notifications;