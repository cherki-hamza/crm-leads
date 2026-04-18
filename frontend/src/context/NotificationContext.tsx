"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { io, Socket } from "socket.io-client";
import { api, getToken } from "@/lib/api";
import { useAuth } from "./AuthContext";
import Swal from "sweetalert2";

interface Notification {
  id: string;
  title: string;
  message: string;
  type: string;
  readStatus: boolean;
  leadId?: string;
  createdAt: string;
}

interface NotificationContextType {
  notifications: Notification[];
  unreadCount: number;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  refreshNotifications: () => void;
}

const NotificationContext = createContext<NotificationContextType>({
  notifications: [],
  unreadCount: 0,
  markAsRead: () => {},
  markAllAsRead: () => {},
  refreshNotifications: () => {},
});

export const NotificationProvider = ({ children }: { children: React.ReactNode }) => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [socket, setSocket] = useState<Socket | null>(null);
  const { user } = useAuth();

  const fetchNotifications = useCallback(async () => {
    try {
      const [notifRes, countRes] = await Promise.all([
        api.get("/notifications?limit=30"),
        api.get("/notifications/unread-count"),
      ]);
      setNotifications(notifRes.data);
      setUnreadCount(countRes.data);
    } catch {
      // Silently fail
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    fetchNotifications();
  }, [user, fetchNotifications]);

  useEffect(() => {
    if (!user) return;
    const token = getToken();
    if (!token) return;

    const socketUrl = process.env.NEXT_PUBLIC_WS_URL || "http://localhost:4000";
    const newSocket = io(`${socketUrl}/notifications`, {
      auth: { token },
      transports: ["websocket"],
    });

    newSocket.on("connect", () => {
      console.log("🔌 Connected to notifications");
    });

    newSocket.on("newNotification", (notification: Notification) => {
      setNotifications((prev) => [notification, ...prev]);
      setUnreadCount((prev) => prev + 1);
      
      Swal.fire({
        title: notification.title,
        text: notification.message,
        icon: 'info',
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 5000,
        timerProgressBar: true,
        didOpen: (toastEl) => {
          toastEl.addEventListener('mouseenter', Swal.stopTimer);
          toastEl.addEventListener('mouseleave', Swal.resumeTimer);
          toastEl.addEventListener('click', () => {
            Swal.close();
          });
        }
      });
    });

    newSocket.on("disconnect", () => {
      console.log("🔌 Disconnected from notifications");
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, [user]);

  const markAsRead = async (id: string) => {
    const notif = notifications.find(n => n.id === id);
    if (notif?.type === "ASSIGNMENT") return;

    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, readStatus: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch {
      // Silently fail
    }
  };

  const markAllAsRead = async () => {
    try {
      await api.patch("/notifications/read-all");
      setNotifications((prev) => {
        const next = prev.map((n) => (n.type === "ASSIGNMENT" ? n : { ...n, readStatus: true }));
        setUnreadCount(next.filter(n => !n.readStatus).length);
        return next;
      });
    } catch {
      // Silently fail
    }
  };

  return (
    <NotificationContext.Provider
      value={{ notifications, unreadCount, markAsRead, markAllAsRead, refreshNotifications: fetchNotifications }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => useContext(NotificationContext);
