import { useState } from 'react';
import { Link as RouterLink, useSearchParams } from 'react-router-dom';
import {
  Box,
  Card,
  InputAdornment,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import { useFetch } from '../../hooks/useFetch';
import { Empty, ErrorBox, FilterTabs, PageHeader, PageLoader, Pager, StatusChip } from '../../components/ui';
import { formatDate, formatPrice } from '../../utils/format';
import { ORDER_STATUS_META, PAYMENT_LABEL, PAYMENT_STATUS_META } from '../../constants/labels';
import { ORDER_STATUS } from '../../constants/enums';

export default function SellerOrders() {
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || '';
  const page = Number(params.get('page')) || 1;
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const { data, loading, error, reload } = useFetch(
    `/seller/orders?status=${status}&page=${page}&q=${encodeURIComponent(search)}`
  );

  if (loading && !data) return <PageLoader />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  const { orders, counts } = data;
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const tabs = [
    { value: '', label: 'All', count: total },
    ...Object.entries(ORDER_STATUS_META).map(([value, s]) => ({
      value,
      label: value === ORDER_STATUS.PLACED ? 'New' : s.label,
      count: counts[value] || 0,
    })),
  ];

  return (
    <Box>
      <PageHeader title="My orders" subtitle="Accept, ship and deliver orders. Buyers are notified at every step." />
      <Card>
        <Stack direction={{ xs: 'column', md: 'row' }} sx={{ alignItems: { md: 'center' }, gap: 2, px: 2, pt: 1 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <FilterTabs tabs={tabs} value={status} onChange={(v) => setParams(v ? { status: v } : {})} />
          </Box>
          <Box
            component="form"
            onSubmit={(e) => {
              e.preventDefault();
              setSearch(q);
            }}
            sx={{ pb: { xs: 1, md: 0 } }}
          >
            <TextField
              size="small"
              placeholder="Order number"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchRoundedIcon fontSize="small" />
                    </InputAdornment>
                  ),
                },
              }}
            />
          </Box>
        </Stack>
        {orders.length === 0 ? (
          <Box sx={{ p: 3 }}>
            <Empty icon="🧾" title="No orders here" text="New orders appear here and you get a notification." />
          </Box>
        ) : (
          <Box sx={{ overflowX: 'auto' }}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Order</TableCell>
                  <TableCell>Buyer</TableCell>
                  <TableCell>Items</TableCell>
                  <TableCell>Total</TableCell>
                  <TableCell>Payment</TableCell>
                  <TableCell>Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {orders.map((o) => (
                  <TableRow
                    key={o._id}
                    hover
                    sx={{ bgcolor: o.status === ORDER_STATUS.PLACED ? 'rgba(255,176,32,.06)' : undefined }}
                  >
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>
                      <Typography
                        component={RouterLink}
                        to={`/seller/orders/${o._id}`}
                        sx={{ fontWeight: 700, color: 'primary.main' }}
                      >
                        #{o.orderNumber}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" component="div">
                        {formatDate(o.createdAt)}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {o.shippingAddress.fullName}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {o.shippingAddress.city}
                      </Typography>
                    </TableCell>
                    <TableCell sx={{ maxWidth: 260 }}>
                      <Typography variant="body2" noWrap>
                        {o.items.map((i) => `${i.quantity}× ${i.title}`).join(', ')}
                      </Typography>
                    </TableCell>
                    <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{formatPrice(o.total)}</TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>
                      <Typography variant="caption" component="div" sx={{ mb: 0.5 }}>
                        {PAYMENT_LABEL[o.paymentMethod]}
                      </Typography>
                      <StatusChip map={PAYMENT_STATUS_META} value={o.payment.status} />
                    </TableCell>
                    <TableCell>
                      <StatusChip map={ORDER_STATUS_META} value={o.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Box>
        )}
      </Card>
      <Pager
        page={data.page}
        pages={data.pages}
        onChange={(p) =>
          setParams((prev) => {
            const next = new URLSearchParams(prev);
            next.set('page', String(p));
            return next;
          })
        }
      />
    </Box>
  );
}
