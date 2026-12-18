import { useEffect } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Alert, Box, Card, Divider, Stack, Typography } from '@mui/material';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import { useSocket } from '../../context/SocketContext';
import { formatPrice, imgUrl } from '../../utils/format';
import { PAYMENT_LABEL, PAYMENT_STATUS_META } from '../../constants/labels';
import { StatusChip } from '../../components/ui';
import { SOCKET_EVENT } from '../../constants/enums';

/** Re-runs `reload` whenever this order changes on the server. */
export function useOrderLive(orderId, reload) {
  const { socket } = useSocket();
  useEffect(() => {
    if (!socket || !orderId) return undefined;
    const onUpdate = (e) => {
      if (e.orderId === orderId) reload(true);
    };
    socket.on(SOCKET_EVENT.ORDER_UPDATED, onUpdate);
    return () => {
      socket.off(SOCKET_EVENT.ORDER_UPDATED, onUpdate);
    };
  }, [socket, orderId, reload]);
}

export function SideCard({ title, icon, children, action }) {
  return (
    <Card sx={{ p: 2.5 }}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1.5 }}>
        {icon}
        <Typography variant="subtitle1" sx={{ fontWeight: 700, flex: 1 }}>
          {title}
        </Typography>
        {action}
      </Stack>
      {children}
    </Card>
  );
}

const Row = ({ label, children, bold }) => (
  <Stack direction="row" sx={{ justifyContent: 'space-between', py: 0.4 }}>
    <Typography variant="body2" color={bold ? 'text.primary' : 'text.secondary'} sx={{ fontWeight: bold ? 700 : 400 }}>
      {label}
    </Typography>
    <Typography variant="body2" component="div" sx={{ fontWeight: bold ? 800 : 500, fontSize: bold ? 16 : undefined }}>
      {children}
    </Typography>
  </Stack>
);

export function OrderItems({ order, children }) {
  return (
    <Card>
      {order.items.map((i, idx) => (
        <Box key={i._id}>
          {idx > 0 && <Divider />}
          <Stack direction="row" spacing={2} sx={{ p: 2.5 }}>
            <Box
              component={RouterLink}
              to={`/product/${i.slug}`}
              sx={{
                width: 72,
                height: 72,
                borderRadius: 2.5,
                overflow: 'hidden',
                flexShrink: 0,
                border: 1,
                borderColor: 'divider',
              }}
            >
              <Box
                component="img"
                src={imgUrl(i.image)}
                alt=""
                sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            </Box>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography
                component={RouterLink}
                to={`/product/${i.slug}`}
                sx={{ fontWeight: 600, '&:hover': { color: 'primary.main' } }}
              >
                {i.title}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {formatPrice(i.price)} × {i.quantity}
                {i.selectedOptions.map((o) => ` · ${o.name}: ${o.value}`)}
              </Typography>
              {children?.(i)}
            </Box>
            <Typography sx={{ fontWeight: 700 }}>{formatPrice(i.subtotal)}</Typography>
          </Stack>
        </Box>
      ))}
      <Box sx={{ bgcolor: '#F8FAFC', borderTop: 1, borderColor: 'divider', px: 2.5, py: 2 }}>
        <Row label="Items">{formatPrice(order.itemsTotal)}</Row>
        <Row label="Delivery">{order.shippingFee ? formatPrice(order.shippingFee) : 'Free'}</Row>
        <Divider sx={{ my: 1 }} />
        <Row label="Total" bold>
          {formatPrice(order.total)}
        </Row>
      </Box>
    </Card>
  );
}

export function AddressCard({ order }) {
  const a = order.shippingAddress;
  return (
    <SideCard title="Delivery address" icon={<PlaceOutlinedIcon color="primary" fontSize="small" />}>
      <Typography sx={{ fontWeight: 600 }}>{a.fullName}</Typography>
      <Typography variant="body2" color="text.secondary">
        {a.phone}
      </Typography>
      <Typography variant="body2" color="text.secondary">
        {a.address}, {a.city}
      </Typography>
      {order.buyerNote && (
        <Alert severity="info" icon={false} sx={{ mt: 1.5, py: 0 }}>
          Note: {order.buyerNote}
        </Alert>
      )}
    </SideCard>
  );
}

export function TrackingCard({ order }) {
  if (!order.tracking?.trackingNumber) return null;
  return (
    <SideCard title="Shipment" icon={<LocalShippingOutlinedIcon color="primary" fontSize="small" />}>
      <Typography variant="body2" color="text.secondary">
        {order.tracking.courier || 'Courier'}
      </Typography>
      <Typography sx={{ fontFamily: 'ui-monospace, monospace', fontWeight: 700, fontSize: 18, letterSpacing: '.04em' }}>
        {order.tracking.trackingNumber}
      </Typography>
    </SideCard>
  );
}

export function PaymentSummary({ order }) {
  return (
    <Box>
      <Row label="Method">{PAYMENT_LABEL[order.paymentMethod]}</Row>
      <Row label="Status">
        <StatusChip map={PAYMENT_STATUS_META} value={order.payment.status} />
      </Row>
      {order.payment.transactionId && (
        <Row label="Transaction ID">
          <span style={{ fontFamily: 'ui-monospace, monospace' }}>{order.payment.transactionId}</span>
        </Row>
      )}
      {order.payment.note && (
        <Alert severity="warning" sx={{ mt: 1 }}>
          {order.payment.note}
        </Alert>
      )}
    </Box>
  );
}
