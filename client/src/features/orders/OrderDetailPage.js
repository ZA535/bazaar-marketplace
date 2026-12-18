import { useState } from 'react';
import { Link as RouterLink, Navigate, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Box, Button, Card, Chip, Container, Stack, TextField, Typography } from '@mui/material';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import ChatBubbleOutlineRoundedIcon from '@mui/icons-material/ChatBubbleOutlineRounded';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined';
import RateReviewOutlinedIcon from '@mui/icons-material/RateReviewOutlined';
import api, { errMsg } from '../../api/client';
import { useFetch } from '../../hooks/useFetch';
import OrderTimeline from './OrderTimeline';
import PaymentDetails from './PaymentDetails';
import { AddressCard, OrderItems, PaymentSummary, SideCard, TrackingCard, useOrderLive } from './OrderParts';
import { ErrorBox, Modal, PageLoader, StarPicker, StatusChip } from '../../components/ui';
import { formatDateTime, formatPrice } from '../../utils/format';
import { ORDER_STATUS_META } from '../../constants/labels';
import { ORDER_STATUS, PAYMENT_METHOD, PAYMENT_STATUS, ROLES } from '../../constants/enums';

function ReviewForm({ order, item, onDone }) {
  const [rating, setRating] = useState(5);
  const [sellerRating, setSellerRating] = useState(5);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post('/reviews', {
        orderId: order._id,
        productId: item.product,
        rating,
        sellerRating,
        comment,
      });
      toast.success(data.message);
      onDone();
    } catch (err) {
      toast.error(errMsg(err));
      setBusy(false);
    }
  };
  return (
    <Stack component="form" onSubmit={submit} spacing={2.5} sx={{ pt: 1 }}>
      <Typography color="text.secondary">{item.title}</Typography>
      <StarPicker label="How was the product?" value={rating} onChange={setRating} />
      <StarPicker label={`How was ${order.shop.name}?`} value={sellerRating} onChange={setSellerRating} />
      <TextField
        label="Your review (optional)"
        multiline
        minRows={3}
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Quality, packaging, delivery…"
        slotProps={{ htmlInput: { maxLength: 1000 } }}
      />
      <Button type="submit" variant="contained" size="large" disabled={busy}>
        Submit review
      </Button>
    </Stack>
  );
}

export default function OrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useFetch(`/orders/${id}`);
  const [reviewItem, setReviewItem] = useState(null);
  const [tx, setTx] = useState('');
  const [busy, setBusy] = useState(false);
  useOrderLive(id, reload);

  if (loading) return <PageLoader />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  const { order, viewAs, reviewedProductIds } = data;
  if (viewAs === ROLES.SELLER) return <Navigate to={`/seller/orders/${id}`} replace />;
  const isBuyer = viewAs === ROLES.BUYER;
  const canPay =
    isBuyer &&
    order.paymentMethod !== PAYMENT_METHOD.COD &&
    order.status !== ORDER_STATUS.CANCELLED &&
    order.payment.status !== PAYMENT_STATUS.PAID;

  const act = async (fn, confirmText) => {
    if (confirmText && !window.confirm(confirmText)) return false;
    setBusy(true);
    try {
      const { data: res } = await fn();
      toast.success(res.message);
      await reload(true);
      return true;
    } catch (err) {
      toast.error(errMsg(err));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const chat = async () => {
    try {
      const { data: res } = await api.post('/chat/conversations', { shopId: order.shop._id });
      navigate(`/messages/${res.conversation._id}`);
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Button
        component={RouterLink}
        to={isBuyer ? '/orders' : '/admin/orders'}
        startIcon={<ArrowBackRoundedIcon />}
        sx={{ mb: 2 }}
      >
        Back to orders
      </Button>
      <Stack direction="row" sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 1.5, mb: 3 }}>
        <Typography variant="h4">Order #{order.orderNumber}</Typography>
        <StatusChip map={ORDER_STATUS_META} value={order.status} size="medium" />
        <Typography color="text.secondary">Placed {formatDateTime(order.createdAt)}</Typography>
      </Stack>

      <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', md: '1fr 340px' }, alignItems: 'start' }}>
        <Stack spacing={3}>
          <Card sx={{ p: { xs: 2, md: 3.5 } }}>
            <OrderTimeline order={order} />
          </Card>
          <OrderItems order={order}>
            {(item) =>
              isBuyer &&
              order.status === ORDER_STATUS.DELIVERED &&
              item.product &&
              (reviewedProductIds.includes(String(item.product)) ? (
                <Chip size="small" label="✓ Reviewed" sx={{ mt: 1, bgcolor: 'success.light', color: 'success.dark' }} />
              ) : (
                <Button
                  size="small"
                  variant="contained"
                  color="secondary"
                  startIcon={<RateReviewOutlinedIcon />}
                  onClick={() => setReviewItem(item)}
                  sx={{ mt: 1 }}
                >
                  Write a review
                </Button>
              ))
            }
          </OrderItems>
        </Stack>

        <Stack spacing={2.5}>
          <SideCard title={order.shop.name} icon={<StorefrontOutlinedIcon color="primary" fontSize="small" />}>
            <Stack spacing={1.25}>
              {isBuyer && order.status === ORDER_STATUS.SHIPPED && (
                <Button
                  variant="contained"
                  size="large"
                  disabled={busy}
                  onClick={() =>
                    act(() => api.patch(`/orders/${id}/received`), 'Confirm you have received this order?')
                  }
                >
                  I received my order
                </Button>
              )}
              {isBuyer && (
                <Button variant="outlined" startIcon={<ChatBubbleOutlineRoundedIcon />} onClick={chat}>
                  Message seller
                </Button>
              )}
              {isBuyer && order.status === ORDER_STATUS.PLACED && (
                <Button
                  color="error"
                  disabled={busy}
                  onClick={() => act(() => api.patch(`/orders/${id}/cancel`), 'Cancel this order?')}
                >
                  Cancel order
                </Button>
              )}
              {!isBuyer && (
                <Typography variant="body2" color="text.secondary">
                  Viewing as admin (read only).
                </Typography>
              )}
            </Stack>
          </SideCard>

          <SideCard title="Payment" icon={<PaymentsOutlinedIcon color="primary" fontSize="small" />}>
            <PaymentSummary order={order} />
            {canPay && (
              <Stack
                component="form"
                spacing={1.5}
                sx={{ mt: 2 }}
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (await act(() => api.patch(`/orders/${id}/payment`, { transactionId: tx }))) setTx('');
                }}
              >
                <PaymentDetails
                  method={order.paymentMethod}
                  accounts={order.shop.paymentAccounts}
                  amount={formatPrice(order.total)}
                />
                <TextField
                  size="small"
                  label="Transaction ID / reference"
                  value={tx}
                  onChange={(e) => setTx(e.target.value)}
                  required
                  slotProps={{ htmlInput: { minLength: 4 } }}
                />
                <Button type="submit" variant="contained" disabled={busy}>
                  {order.payment.status === PAYMENT_STATUS.SUBMITTED ? 'Update transaction ID' : 'I have paid'}
                </Button>
              </Stack>
            )}
          </SideCard>
          <TrackingCard order={order} />
          <AddressCard order={order} />
        </Stack>
      </Box>

      <Modal open={Boolean(reviewItem)} onClose={() => setReviewItem(null)} title="Write a review">
        {reviewItem && (
          <ReviewForm
            order={order}
            item={reviewItem}
            onDone={() => {
              setReviewItem(null);
              reload(true);
            }}
          />
        )}
      </Modal>
    </Container>
  );
}
