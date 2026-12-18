import { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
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
import { ErrorBox, FilterTabs, PageHeader, PageLoader, Pager, StatusChip } from '../../components/ui';
import { formatDate, formatPrice } from '../../utils/format';
import { ORDER_STATUS_META, PAYMENT_LABEL, PAYMENT_STATUS_META } from '../../constants/labels';

export default function AdminOrders() {
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useFetch(
    `/admin/orders?status=${status}&page=${page}&q=${encodeURIComponent(search)}`
  );

  if (loading && !data) return <PageLoader />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;

  return (
    <Box>
      <PageHeader title="All orders" subtitle="Every order across all shops." />
      <Card>
        <Stack direction={{ xs: 'column', md: 'row' }} sx={{ alignItems: { md: 'center' }, gap: 2, px: 2, pt: 1 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <FilterTabs
              tabs={[
                { value: '', label: 'All' },
                ...Object.entries(ORDER_STATUS_META).map(([value, s]) => ({ value, label: s.label })),
              ]}
              value={status}
              onChange={(v) => {
                setStatus(v);
                setPage(1);
              }}
            />
          </Box>
          <Box
            component="form"
            onSubmit={(e) => {
              e.preventDefault();
              setSearch(q);
              setPage(1);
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
        <Box sx={{ overflowX: 'auto' }}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Order</TableCell>
                <TableCell>Buyer</TableCell>
                <TableCell>Shop</TableCell>
                <TableCell>Total</TableCell>
                <TableCell>Payment</TableCell>
                <TableCell>Status</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {data.orders.map((o) => (
                <TableRow key={o._id} hover>
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>
                    <Typography
                      component={RouterLink}
                      to={`/orders/${o._id}`}
                      sx={{ fontWeight: 700, color: 'primary.main' }}
                    >
                      #{o.orderNumber}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" component="div">
                      {formatDate(o.createdAt)}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">{o.buyer?.name}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {o.shippingAddress.city}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    {o.shop ? (
                      <Typography
                        component={RouterLink}
                        to={`/shop/${o.shop.slug}`}
                        variant="body2"
                        sx={{ fontWeight: 600, color: 'primary.main' }}
                      >
                        {o.shop.name}
                      </Typography>
                    ) : (
                      '—'
                    )}
                  </TableCell>
                  <TableCell sx={{ whiteSpace: 'nowrap', fontWeight: 700 }}>{formatPrice(o.total)}</TableCell>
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
          {data.orders.length === 0 && (
            <Typography color="text.secondary" sx={{ p: 4, textAlign: 'center' }}>
              No orders found.
            </Typography>
          )}
        </Box>
      </Card>
      <Pager page={data.page} pages={data.pages} onChange={setPage} />
    </Box>
  );
}
