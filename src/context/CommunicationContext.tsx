import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { Notification, Message } from '../types';

interface CommunicationContextType {
  notifications: Notification[];
  messages: Message[];
  unreadNotificationCount: number;
  unreadMessageCount: number;
  isNotificationPanelOpen: boolean;
  isMessagesModalOpen: boolean;
  selectedMessageId: string | null;
  activeFilter: 'all' | 'unread' | 'high';
  setIsNotificationPanelOpen: (open: boolean) => void;
  setIsMessagesModalOpen: (open: boolean) => void;
  setSelectedMessageId: (id: string | null) => void;
  setActiveFilter: (filter: 'all' | 'unread' | 'high') => void;

  // Notification actions
  markNotificationRead: (id: string) => void;
  markNotificationUnread: (id: string) => void;
  markAllNotificationsRead: () => void;
  clearReadNotifications: () => void;
  addNotification: (notification: Omit<Notification, 'id' | 'createdAt' | 'read'>) => void;

  // Message actions
  markMessageRead: (id: string) => void;
  markMessageUnread: (id: string) => void;
  markAllMessagesRead: () => void;
  sendMessage: (msg: Omit<Message, 'id' | 'createdAt' | 'read'>) => void;
  deleteMessage: (id: string) => void;

  // Integrated cross-navigation
  openMessageFromNotification: (notificationId: string, messageId: string) => void;
}

const CommunicationContext = createContext<CommunicationContextType | undefined>(undefined);
const LOCAL_DEMO_MODE =
  import.meta.env.DEV && import.meta.env.VITE_AUTH_MODE !== 'api';

const readLocalDemoValue = <T,>(key: string): T | null => {
  if (!LOCAL_DEMO_MODE) return null;
  try {
    const saved = localStorage.getItem(key);
    return saved === null ? null : (JSON.parse(saved) as T);
  } catch (error) {
    console.error(`Unable to read local development data for ${key}.`, error);
    return null;
  }
};

export const CommunicationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [demoDataReady, setDemoDataReady] = useState(!LOCAL_DEMO_MODE);
  const [notifications, setNotifications] = useState<Notification[]>(
    () => readLocalDemoValue<Notification[]>('plu_pprms_notifications') ?? []
  );
  const [messages, setMessages] = useState<Message[]>(
    () => readLocalDemoValue<Message[]>('plu_pprms_messages') ?? []
  );

  const [isNotificationPanelOpen, setIsNotificationPanelOpen] = useState(false);
  const [isMessagesModalOpen, setIsMessagesModalOpen] = useState(false);
  const [selectedMessageId, setSelectedMessageId] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<'all' | 'unread' | 'high'>('all');

  useEffect(() => {
    if (!LOCAL_DEMO_MODE) return;
    let active = true;
    void import('../data/mockInitialData')
      .then((data) => {
        if (!active) return;
        if (readLocalDemoValue<Notification[]>('plu_pprms_notifications') === null) {
          setNotifications(data.INITIAL_NOTIFICATIONS);
        }
        if (readLocalDemoValue<Message[]>('plu_pprms_messages') === null) {
          setMessages(data.INITIAL_MESSAGES);
        }
      })
      .catch((error: unknown) => {
        console.error('Unable to load local communication fixtures.', error);
      })
      .finally(() => {
        if (active) setDemoDataReady(true);
      });

    return () => {
      active = false;
    };
  }, []);

  // Sync to localStorage
  useEffect(() => {
    if (!LOCAL_DEMO_MODE || !demoDataReady) return;
    localStorage.setItem('plu_pprms_notifications', JSON.stringify(notifications));
  }, [notifications, demoDataReady]);

  useEffect(() => {
    if (!LOCAL_DEMO_MODE || !demoDataReady) return;
    localStorage.setItem('plu_pprms_messages', JSON.stringify(messages));
  }, [messages, demoDataReady]);

  // Purely derived unread counts (Item 46 of consolidated scope)
  const unreadNotificationCount = useMemo(() => {
    return notifications.filter((n) => !n.read).length;
  }, [notifications]);

  const unreadMessageCount = useMemo(() => {
    return messages.filter((m) => !m.read).length;
  }, [messages]);

  // BroadcastChannel for cross-tab or component event synchronization
  useEffect(() => {
    if (!LOCAL_DEMO_MODE) return;
    let channel: BroadcastChannel | null = null;
    try {
      channel = new BroadcastChannel('plu_communication_sync');
      channel.onmessage = (event) => {
        if (event.data?.type === 'SYNC_STATE') {
          if (event.data.notifications) setNotifications(event.data.notifications);
          if (event.data.messages) setMessages(event.data.messages);
        }
      };
    } catch {
      // BroadcastChannel not available
    }

    return () => {
      if (channel) channel.close();
    };
  }, []);

  // Notifications Actions
  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  }, []);

  const markNotificationUnread = useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: false } : n))
    );
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const clearReadNotifications = useCallback(() => {
    setNotifications((prev) => prev.filter((n) => !n.read));
  }, []);

  const addNotification = useCallback((item: Omit<Notification, 'id' | 'createdAt' | 'read'>) => {
    const newNotif: Notification = {
      ...item,
      id: `NOTIF-${Date.now().toString().slice(-4)}`,
      createdAt: 'Just now',
      read: false,
    };
    setNotifications((prev) => [newNotif, ...prev]);
  }, []);

  // Messages Actions
  const markMessageRead = useCallback((id: string) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === id ? { ...m, read: true } : m))
    );
  }, []);

  const markMessageUnread = useCallback((id: string) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === id ? { ...m, read: false } : m))
    );
  }, []);

  const markAllMessagesRead = useCallback(() => {
    setMessages((prev) => prev.map((m) => ({ ...m, read: true })));
  }, []);

  const sendMessage = useCallback((msg: Omit<Message, 'id' | 'createdAt' | 'read'>) => {
    const newMsg: Message = {
      ...msg,
      id: `MSG-${Date.now().toString().slice(-4)}`,
      createdAt: 'Just now',
      read: false,
    };
    setMessages((prev) => [newMsg, ...prev]);
  }, []);

  const deleteMessage = useCallback((id: string) => {
    setMessages((prev) => prev.filter((m) => m.id !== id));
    if (selectedMessageId === id) {
      setSelectedMessageId(null);
    }
  }, [selectedMessageId]);

  // Item 48: Message notification navigation:
  // "Mark notification read -> Close notification panel -> Open Messages Center -> Locate relatedMessageId -> Open corresponding message
  // But: Marking the notification read must not automatically mark the message read."
  const openMessageFromNotification = useCallback((notificationId: string, messageId: string) => {
    // 1. Mark notification read
    markNotificationRead(notificationId);
    // 2. Close notification panel
    setIsNotificationPanelOpen(false);
    // 3. Open Messages modal
    setIsMessagesModalOpen(true);
    // 4. Select the corresponding message
    setSelectedMessageId(messageId);
    // Note: message read status is NOT automatically set to true here! User controls message state.
  }, [markNotificationRead]);

  return (
    <CommunicationContext.Provider
      value={{
        notifications,
        messages,
        unreadNotificationCount,
        unreadMessageCount,
        isNotificationPanelOpen,
        isMessagesModalOpen,
        selectedMessageId,
        activeFilter,
        setIsNotificationPanelOpen,
        setIsMessagesModalOpen,
        setSelectedMessageId,
        setActiveFilter,
        markNotificationRead,
        markNotificationUnread,
        markAllNotificationsRead,
        clearReadNotifications,
        addNotification,
        markMessageRead,
        markMessageUnread,
        markAllMessagesRead,
        sendMessage,
        deleteMessage,
        openMessageFromNotification,
      }}
    >
      {children}
    </CommunicationContext.Provider>
  );
};

export const useCommunication = () => {
  const context = useContext(CommunicationContext);
  if (!context) {
    throw new Error('useCommunication must be used within a CommunicationProvider');
  }
  return context;
};
