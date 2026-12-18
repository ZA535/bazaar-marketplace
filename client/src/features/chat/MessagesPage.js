import { useEffect, useRef, useState } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Avatar,
  Badge,
  Box,
  Button,
  Card,
  CircularProgress,
  Container,
  IconButton,
  InputBase,
  List,
  ListItemButton,
  Stack,
  Typography,
} from '@mui/material';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import SendRoundedIcon from '@mui/icons-material/SendRounded';
import ForumOutlinedIcon from '@mui/icons-material/ForumOutlined';
import api, { errMsg } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { Empty, PageLoader } from '../../components/ui';
import { formatPrice, imgUrl, timeAgo } from '../../utils/format';
import { ROLES, SOCKET_EVENT } from '../../constants/enums';

const otherParty = (c) =>
  c.myRole === ROLES.BUYER
    ? { name: c.shop?.name, avatar: c.shop?.logo, sub: 'Seller' }
    : { name: c.buyer?.name, avatar: c.buyer?.avatar, sub: `Buyer · ${c.shop?.name}` };

const PartyAvatar = ({ src, name, size = 44 }) => (
  <Avatar
    src={src || undefined}
    sx={{ width: size, height: size, bgcolor: 'primary.50', color: 'primary.main', fontWeight: 700 }}
  >
    {(name || '?')[0].toUpperCase()}
  </Avatar>
);

function Thread({ id, onActivity }) {
  const { user } = useAuth();
  const { socket, refreshUnread } = useSocket();
  const [conv, setConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const bottom = useRef(null);

  useEffect(() => {
    let alive = true;
    setConv(null);
    api
      .get(`/chat/conversations/${id}/messages`)
      .then(({ data }) => {
        if (!alive) return;
        setConv({
          ...data.conversation,
          myRole: String(data.conversation.buyer._id) === String(user._id) ? ROLES.BUYER : ROLES.SELLER,
        });
        setMessages(data.messages);
        refreshUnread();
        onActivity();
      })
      .catch((err) => toast.error(errMsg(err)));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    if (!socket) return undefined;
    const onMsg = ({ conversationId, message }) => {
      if (conversationId !== id) return;
      setMessages((list) => (list.some((m) => m._id === message._id) ? list : [...list, message]));
      if (String(message.sender) !== String(user._id)) api.post(`/chat/conversations/${id}/read`).catch(() => {});
    };
    socket.on(SOCKET_EVENT.MESSAGE_NEW, onMsg);
    return () => {
      socket.off(SOCKET_EVENT.MESSAGE_NEW, onMsg);
    };
  }, [socket, id, user._id]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const send = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setSending(true);
    try {
      const { data } = await api.post(`/chat/conversations/${id}/messages`, { text });
      setMessages((list) => (list.some((m) => m._id === data.message._id) ? list : [...list, data.message]));
      setText('');
      onActivity();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setSending(false);
    }
  };

  if (!conv)
    return (
      <Box sx={{ flex: 1, display: 'grid', placeItems: 'center' }}>
        <CircularProgress />
      </Box>
    );
  const other = otherParty(conv);

  return (
    <Stack sx={{ flex: 1, minWidth: 0, minHeight: 0 }}>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', p: 2, borderBottom: 1, borderColor: 'divider' }}>
        <IconButton component={RouterLink} to="/messages" sx={{ display: { md: 'none' } }} aria-label="Back">
          <ArrowBackRoundedIcon />
        </IconButton>
        <PartyAvatar src={other.avatar} name={other.name} />
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography sx={{ fontWeight: 700 }} noWrap>
            {other.name}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {other.sub}
          </Typography>
        </Box>
        {conv.myRole === ROLES.BUYER && (
          <Button component={RouterLink} to={`/shop/${conv.shop.slug}`} size="small" variant="outlined">
            Visit shop
          </Button>
        )}
      </Stack>

      {conv.product && (
        <Stack
          component={RouterLink}
          to={`/product/${conv.product.slug}`}
          direction="row"
          spacing={1.5}
          sx={{
            alignItems: 'center',
            px: 2,
            py: 1.25,
            bgcolor: '#F8FAFC',
            borderBottom: 1,
            borderColor: 'divider',
            '&:hover': { bgcolor: 'primary.50' },
          }}
        >
          <Box
            component="img"
            src={imgUrl(conv.product.images?.[0])}
            alt=""
            sx={{ width: 40, height: 40, borderRadius: 1.5, objectFit: 'cover' }}
          />
          <Typography variant="body2" sx={{ flex: 1 }} noWrap>
            {conv.product.title}
          </Typography>
          <Typography variant="body2" sx={{ fontWeight: 700 }}>
            {formatPrice(conv.product.effectivePrice)}
          </Typography>
        </Stack>
      )}

      <Box sx={{ flex: 1, overflowY: 'auto', p: 2.5, bgcolor: '#FAFBFD' }}>
        {messages.length === 0 && (
          <Typography color="text.secondary" sx={{ textAlign: 'center', py: 8 }}>
            Say hello 👋 Ask about size, colour, stock or delivery.
          </Typography>
        )}
        <Stack spacing={1}>
          {messages.map((m) => {
            const mine = String(m.sender) === String(user._id);
            return (
              <Box key={m._id} sx={{ display: 'flex', justifyContent: mine ? 'flex-end' : 'flex-start' }}>
                <Box
                  sx={{
                    maxWidth: '75%',
                    px: 2,
                    py: 1.25,
                    borderRadius: 4,
                    boxShadow: mine ? 'none' : (t) => t.customShadows.sm,
                    bgcolor: mine ? 'primary.main' : '#fff',
                    color: mine ? '#fff' : 'text.primary',
                    borderBottomRightRadius: mine ? 6 : 16,
                    borderBottomLeftRadius: mine ? 16 : 6,
                  }}
                >
                  <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                    {m.text}
                  </Typography>
                  <Typography sx={{ fontSize: 10.5, mt: 0.25, textAlign: 'right', opacity: 0.7 }}>
                    {timeAgo(m.createdAt)}
                  </Typography>
                </Box>
              </Box>
            );
          })}
        </Stack>
        <div ref={bottom} />
      </Box>

      <Stack
        component="form"
        onSubmit={send}
        direction="row"
        spacing={1}
        sx={{ p: 1.5, borderTop: 1, borderColor: 'divider' }}
      >
        <InputBase
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type a message…"
          sx={{ flex: 1, px: 2, borderRadius: 3, bgcolor: '#F4F6FA', fontSize: 15 }}
          slotProps={{ input: { maxLength: 2000 } }}
        />
        <IconButton
          type="submit"
          disabled={sending || !text.trim()}
          aria-label="Send"
          sx={{
            bgcolor: 'primary.main',
            color: '#fff',
            width: 46,
            height: 46,
            '&:hover': { bgcolor: 'primary.dark' },
            '&.Mui-disabled': { bgcolor: 'action.disabledBackground' },
          }}
        >
          <SendRoundedIcon fontSize="small" />
        </IconButton>
      </Stack>
    </Stack>
  );
}

export default function Messages() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { socket } = useSocket();
  const [conversations, setConversations] = useState(null);

  const load = () =>
    api
      .get('/chat/conversations')
      .then(({ data }) => setConversations(data.conversations))
      .catch((err) => toast.error(errMsg(err)));

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (!socket) return undefined;
    socket.on(SOCKET_EVENT.MESSAGE_NEW, load);
    return () => {
      socket.off(SOCKET_EVENT.MESSAGE_NEW, load);
    };
  }, [socket]);

  if (!conversations) return <PageLoader />;

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <Typography variant="h4" sx={{ mb: 3 }}>
        Messages
      </Typography>
      {conversations.length === 0 && !id ? (
        <Empty
          icon="💬"
          title="No conversations yet"
          text="Open any product and tap “Chat with seller” to ask a question."
          action={
            <Button variant="contained" onClick={() => navigate('/')}>
              Browse products
            </Button>
          }
        />
      ) : (
        <Card sx={{ display: 'flex', height: { xs: 'calc(100vh - 220px)', md: '72vh' }, minHeight: 480 }}>
          <Box
            sx={{
              width: { xs: '100%', md: 340 },
              flexShrink: 0,
              borderRight: 1,
              borderColor: 'divider',
              overflowY: 'auto',
              display: { xs: id ? 'none' : 'block', md: 'block' },
            }}
          >
            <List disablePadding>
              {conversations.map((c) => {
                const other = otherParty(c);
                const unread = c.unreadCount > 0 && c._id !== id;
                return (
                  <ListItemButton
                    key={c._id}
                    component={RouterLink}
                    to={`/messages/${c._id}`}
                    selected={c._id === id}
                    sx={{
                      gap: 1.5,
                      py: 1.5,
                      borderRadius: 0,
                      borderBottom: 1,
                      borderColor: 'divider',
                      '&.Mui-selected': { bgcolor: 'primary.50' },
                    }}
                  >
                    <Badge color="error" variant="dot" invisible={!unread} overlap="circular">
                      <PartyAvatar src={other.avatar} name={other.name} />
                    </Badge>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Stack direction="row" sx={{ justifyContent: 'space-between', gap: 1 }}>
                        <Typography sx={{ fontWeight: 700, fontSize: 14.5 }} noWrap>
                          {other.name}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ flexShrink: 0 }}>
                          {timeAgo(c.lastMessage?.at || c.updatedAt)}
                        </Typography>
                      </Stack>
                      <Typography
                        variant="body2"
                        color={unread ? 'text.primary' : 'text.secondary'}
                        sx={{ fontWeight: unread ? 700 : 400 }}
                        noWrap
                      >
                        {c.lastMessage?.text || other.sub}
                      </Typography>
                    </Box>
                  </ListItemButton>
                );
              })}
            </List>
          </Box>
          {id ? (
            <Thread key={id} id={id} onActivity={load} />
          ) : (
            <Stack
              sx={{
                flex: 1,
                display: { xs: 'none', md: 'flex' },
                alignItems: 'center',
                justifyContent: 'center',
                color: 'text.secondary',
                gap: 1,
              }}
            >
              <ForumOutlinedIcon sx={{ fontSize: 56, opacity: 0.4 }} />
              <Typography>Select a conversation</Typography>
            </Stack>
          )}
        </Card>
      )}
    </Container>
  );
}
