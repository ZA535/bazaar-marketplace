import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import toast from 'react-hot-toast';
import api, { TOKEN_KEY } from '../api/client';
import { useAuth } from './AuthContext';
import { SOCKET_EVENT } from '../constants/enums';

const SocketContext = createContext({ socket: null, unread: 0, refreshUnread: () => {} });

export function SocketProvider({ children }) {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [unread, setUnread] = useState(0);

  const refreshUnread = () =>
    api
      .get('/chat/unread-count')
      .then(({ data }) => setUnread(data.count))
      .catch(() => {});

  useEffect(() => {
    if (!user) {
      setUnread(0);
      return undefined;
    }
    const s = io({ auth: { token: localStorage.getItem(TOKEN_KEY) }, transports: ['websocket', 'polling'] });
    setSocket(s);
    refreshUnread();

    s.on(SOCKET_EVENT.MESSAGE_NEW, ({ message }) => {
      if (String(message.sender) === String(user._id)) return;
      // The Messages page marks open threads read and refreshes the count itself.
      if (!window.location.pathname.startsWith('/messages')) {
        setUnread((n) => n + 1);
        toast('New message received', { icon: '💬' });
      }
    });
    s.on(SOCKET_EVENT.ORDER_NEW, ({ orderNumber }) => toast.success(`New order #${orderNumber}`));
    return () => {
      s.disconnect();
      setSocket(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?._id]);

  return <SocketContext.Provider value={{ socket, unread, refreshUnread }}>{children}</SocketContext.Provider>;
}

export const useSocket = () => useContext(SocketContext);
