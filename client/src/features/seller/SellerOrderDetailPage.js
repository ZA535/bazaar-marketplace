import { useState } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Box, Button, Card, MenuItem, Stack, TextField, Typography } from '@mui/material';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import CheckCircleOutlineRoundedIcon from '@mui/icons-material/CheckCircleOutlineRounded';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import ChatBubbleOutlineRoundedIcon from '@mui/icons-material/ChatBubbleOutlineRounded';
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined';
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined';
import PersonOutlineRoundedIcon from '@mui/icons-material/PersonOutlineRounded';
import api, { errMsg } from '../../api/client';
import { useCached, useFetch } from '../../hooks/useFetch';
import OrderTimeline from '../orders/OrderTimeline';
import { AddressCard, OrderItems, PaymentSummary, SideCard, TrackingCard, useOrderLive } from '../orders/OrderParts';
import { ErrorBox, Modal, PageLoader, StatusChip } from '../../components/ui';
import { formatDateTime } from '../../utils/format';
import { ORDER_STATUS_META } from '../../constants/labels';
import { ORDER_ACTION, ORDER_STATUS, PAYMENT_METHOD, PAYMENT_STATUS } from '../../constants/enums';

const CANCEL_REASONS = [
  'Item is out of stock',
  'Unable to deliver to this city',
  'Buyer did not confirm by phone',
  'Pricing error',
  'Other',
];

export default function SellerOrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const couriers = useCached('/meta')?.couriers || [];
  const { data, loading, error, reload } = useFetch(`/orders/${id}`);
  const [busy, setBusy] = useState(false);
  const [modal, setModal] = useState(null); // 'ship' | 'cancel' | 'reject'
  const [ship, setShip] = useState({ courier: 'TCS', trackingNumber: '' });
  const [reason, setReason] = useState('');
  useOrderLive(id, reload);

  if (loading) return <PageLoader />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  const { order } = data;
  const nonCod = order.paymentMethod !== PAYMENT_METHOD.COD;

  const act = async (path, body, confirmText) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true);
    try {
      const { data: res } = await api.patch(`/seller/orders/${id}/${path}`, body);
      toast.success(res.message);
      setModal(null);
      setReason('');
      await reload(true);
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const chat = async () => {
    try {
      const { data: res } = await api.post('/chat/conversations', { buyerId: order.buyer._id });
      navigate(`/messages/${res.conversation._id}`);
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  // What the seller should do next.
  const next =
    order.status === ORDER_STATUS.PLACED
      ? {
          text: 'New order — accept it to let the buyer know you are preparing it.',
          btn: (
            <Button
              variant="contained"
              startIcon={<CheckCircleOutlineRoundedIcon />}
              disabled={busy}
              onClick={() => act('accept')}
            >
              Accept order
            </Button>
          ),
        }
      : order.status === ORDER_STATUS.ACCEPTED
        ? {
            text: 'Pack the order, hand it to the courier and add the tracking number.',
            btn: (
              <Button
                variant="contained"
                startIcon={<LocalShippingOutlinedIcon />}
                disabled={busy}
                onClick={() => setModal('ship')}
              >
                Mark as shipped
              </Button>
            ),
          }
        : order.status === ORDER_STATUS.SHIPPED
          ? {
              text: 'On its way. Mark it delivered once the buyer receives it.',
              btn: (
                <Button
                  variant="contained"
                  color="success"
                  startIcon={<HomeOutlinedIcon />}
                  disabled={busy}
                  onClick={() => act('deliver', {}, 'Confirm the buyer has received this order?')}
                >
                  Mark as delivered
                </Button>
              ),
            }
          : null;

  return (
    <Box sx={{ maxWidth: 1200, mx: 'auto' }}>
      <Button component={RouterLink} to="/seller/orders" startIcon={<ArrowBackRoundedIcon />} sx={{ mb: 2 }}>
        All orders
      </Button>
      <Stack direction="row" sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 1.5, mb: 3 }}>
        <Typography variant="h4">Order #{order.orderNumber}</Typography>
        <StatusChip map={ORDER_STATUS_META} value={order.status} size="medium" />
        <Typography color="text.secondary">{formatDateTime(order.createdAt)}</Typography>
      </Stack>

      {next && (
        <Card
          sx={{
            p: 2.5,
            mb: 3,
            display: 'flex',
            alignItems: { sm: 'center' },
            flexDirection: { xs: 'column', sm: 'row' },
            gap: 2,
            bgcolor: 'primary.50',
            borderColor: 'primary.100',
          }}
        >
          <Box sx={{ flex: 1 }}>
            <Typography variant="overline" color="primary">
              Next step
            </Typography>
            <Typography sx={{ fontWeight: 600 }}>{next.text}</Typography>
          </Box>
          <Stack direction="row" spacing={1}>
            {[ORDER_STATUS.PLACED, ORDER_STATUS.ACCEPTED].includes(order.status) && (
              <Button
                color="error"
                startIcon={<CancelOutlinedIcon />}
                disabled={busy}
                onClick={() => setModal('cancel')}
              >
                Cancel
              </Button>
            )}
            {order.status === ORDER_STATUS.PLACED && (
              <Button
                variant="outlined"
                startIcon={<LocalShippingOutlinedIcon />}
                disabled={busy}
                onClick={() => setModal('ship')}
              >
                Ship now
              </Button>
            )}
            {next.btn}
          </Stack>
        </Card>
      )}

      <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', md: '1fr 340px' }, alignItems: 'start' }}>
        <Stack spacing={3}>
          <Card sx={{ p: { xs: 2, md: 3.5 } }}>
            <OrderTimeline order={order} />
          </Card>
          <OrderItems order={order} />
        </Stack>
        <Stack spacing={2.5}>
          <SideCard title="Payment" icon={<PaymentsOutlinedIcon color="primary" fontSize="small" />}>
            <PaymentSummary order={order} />
            {nonCod && order.status !== ORDER_STATUS.CANCELLED && order.payment.status !== PAYMENT_STATUS.PAID && (
              <Stack spacing={1.25} sx={{ mt: 2, pt: 2, borderTop: 1, borderColor: 'divider' }}>
                <Typography variant="body2" color="text.secondary">
                  {order.payment.status === PAYMENT_STATUS.SUBMITTED
                    ? 'Check your account for this transaction, then confirm.'
                    : 'Waiting for the buyer to pay and share the transaction ID.'}
                </Typography>
                <Button
                  variant="contained"
                  color="success"
                  disabled={busy}
                  onClick={() =>
                    act(
                      'payment',
                      { action: ORDER_ACTION.CONFIRM },
                      'Confirm you received this payment in your account?'
                    )
                  }
                >
                  Payment received
                </Button>
                {order.payment.status === PAYMENT_STATUS.SUBMITTED && (
                  <Button disabled={busy} onClick={() => setModal('reject')}>
                    Can&apos;t find this payment
                  </Button>
                )}
              </Stack>
            )}
            {!nonCod && order.payment.status !== PAYMENT_STATUS.PAID && (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
                Collect cash on delivery. It is marked paid when delivered.
              </Typography>
            )}
          </SideCard>
          <SideCard title="Buyer" icon={<PersonOutlineRoundedIcon color="primary" fontSize="small" />}>
            <Typography sx={{ fontWeight: 600 }}>{order.buyer.name}</Typography>
            <Stack direction="row" spacing={1} sx={{ mt: 1.5 }}>
              <Button
                size="small"
                variant="outlined"
                startIcon={<PhoneOutlinedIcon />}
                href={`tel:${order.shippingAddress.phone}`}
              >
                Call
              </Button>
              <Button size="small" variant="outlined" startIcon={<ChatBubbleOutlineRoundedIcon />} onClick={chat}>
                Message
              </Button>
            </Stack>
          </SideCard>
          <TrackingCard order={order} />
          <AddressCard order={order} />
        </Stack>
      </Box>

      <Modal open={modal === 'ship'} onClose={() => setModal(null)} title="Ship this order">
        <Stack
          component="form"
          spacing={2.5}
          sx={{ pt: 1 }}
          onSubmit={(e) => {
            e.preventDefault();
            act('ship', ship);
          }}
        >
          <TextField
            select
            label="Courier"
            value={ship.courier}
            onChange={(e) => setShip((s) => ({ ...s, courier: e.target.value }))}
          >
            {couriers.map((c) => (
              <MenuItem key={c} value={c}>
                {c}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            label="Tracking number"
            required
            value={ship.trackingNumber}
            onChange={(e) => setShip((s) => ({ ...s, trackingNumber: e.target.value }))}
            placeholder="Consignment / CN number"
            helperText="The buyer sees this on their order page."
          />
          <Button type="submit" variant="contained" size="large" disabled={busy}>
            Confirm shipment
          </Button>
        </Stack>
      </Modal>

      <Modal open={modal === 'cancel'} onClose={() => setModal(null)} title="Cancel order">
        <Stack
          component="form"
          spacing={2.5}
          sx={{ pt: 1 }}
          onSubmit={(e) => {
            e.preventDefault();
            act('cancel', { reason });
          }}
        >
          <Typography color="text.secondary">The buyer will see your reason. Stock will be restored.</Typography>
          <TextField select label="Reason" required value={reason} onChange={(e) => setReason(e.target.value)}>
            {CANCEL_REASONS.map((r) => (
              <MenuItem key={r} value={r}>
                {r}
              </MenuItem>
            ))}
          </TextField>
          <Button type="submit" variant="contained" color="error" size="large" disabled={busy}>
            Cancel order
          </Button>
        </Stack>
      </Modal>

      <Modal open={modal === 'reject'} onClose={() => setModal(null)} title="Payment not found">
        <Stack
          component="form"
          spacing={2.5}
          sx={{ pt: 1 }}
          onSubmit={(e) => {
            e.preventDefault();
            act('payment', { action: ORDER_ACTION.REJECT, note: reason });
          }}
        >
          <TextField
            label="Message for the buyer (optional)"
            multiline
            minRows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <Button type="submit" variant="contained" size="large" disabled={busy}>
            Ask buyer to check and resubmit
          </Button>
        </Stack>
      </Modal>
    </Box>
  );
}
