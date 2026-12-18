import { Link as RouterLink } from 'react-router-dom';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  LinearProgress,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import HourglassEmptyRoundedIcon from '@mui/icons-material/HourglassEmptyRounded';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import { useAuth } from '../../context/AuthContext';
import { useFetch } from '../../hooks/useFetch';
import { ErrorBox, PageHeader, PageLoader, StatCard, StatusChip } from '../../components/ui';
import { formatDate, formatPrice, imgUrl } from '../../utils/format';
import { ORDER_STATUS_META } from '../../constants/labels';

export function ListingMeter({ used, limit }) {
  const pct = Math.min(100, Math.round((used / limit) * 100));
  const full = used >= limit;
  return (
    <Card sx={{ p: 2.5 }}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
        <Typography sx={{ fontWeight: 700 }}>Free listings used</Typography>
        <Typography sx={{ fontWeight: 800, fontSize: 18, color: full ? 'error.main' : 'text.primary' }}>
          {used} / {limit}
        </Typography>
      </Stack>
      <LinearProgress
        variant="determinate"
        value={pct}
        color={full ? 'error' : pct > 75 ? 'warning' : 'success'}
        sx={{ height: 10, borderRadius: 5, my: 1.5, bgcolor: 'action.hover' }}
      />
      <Typography
        variant="caption"
        color={full ? 'error.main' : 'text.secondary'}
        sx={{ fontWeight: full ? 600 : 400 }}
      >
        {full
          ? 'Upgrade to list more - Coming Soon. Pause or delete a product to free a slot.'
          : 'Active and pending products count. Paused products don’t.'}
      </Typography>
    </Card>
  );
}

export default function SellerDashboard() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useFetch('/seller/stats');
  if (loading) return <PageLoader />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  const { products, orders, listing, earnings, recentOrders, lowStock } = data;
  const newOrders = orders.placed || 0;

  return (
    <Box>
      <PageHeader
        title={`Hello, ${user.name.split(' ')[0]} 👋`}
        subtitle={`Here's what's happening at ${user.shop.name} today.`}
        actions={
          <Button component={RouterLink} to="/seller/products/new" variant="contained" startIcon={<AddRoundedIcon />}>
            Add product
          </Button>
        }
      />

      {newOrders > 0 && (
        <Alert
          severity="warning"
          sx={{ mb: 3, alignItems: 'center' }}
          action={
            <Button
              component={RouterLink}
              to="/seller/orders?status=placed"
              color="inherit"
              size="small"
              variant="outlined"
            >
              Review
            </Button>
          }
        >
          <b>
            {newOrders} new order{newOrders > 1 ? 's' : ''}
          </b>{' '}
          waiting for you to accept.
        </Alert>
      )}

      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr 1fr', lg: 'repeat(4, 1fr)' }, mb: 3 }}>
        <StatCard
          label="Earnings"
          value={formatPrice(earnings.earned)}
          sub="From delivered orders"
          icon={<AccountBalanceWalletOutlinedIcon />}
          tone="success"
          to="/seller/earnings"
        />
        <StatCard
          label="In progress"
          value={formatPrice(earnings.pending)}
          sub="Placed, accepted & shipped"
          icon={<HourglassEmptyRoundedIcon />}
          tone="warning"
        />
        <StatCard
          label="Active products"
          value={products.active || 0}
          sub={`${products.pending || 0} pending · ${products.paused || 0} paused`}
          icon={<Inventory2OutlinedIcon />}
          tone="primary"
          to="/seller/products"
        />
        <StatCard
          label="Delivered"
          value={orders.delivered || 0}
          sub={`${orders.shipped || 0} shipped · ${orders.cancelled || 0} cancelled`}
          icon={<LocalShippingOutlinedIcon />}
          tone="info"
          to="/seller/orders"
        />
      </Box>

      <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', lg: '1fr 340px' }, alignItems: 'start' }}>
        <Card>
          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', p: 2.5 }}>
            <Typography variant="h6">Recent orders</Typography>
            <Button component={RouterLink} to="/seller/orders" size="small">
              View all
            </Button>
          </Stack>
          {recentOrders.length === 0 ? (
            <Typography color="text.secondary" sx={{ p: 4, textAlign: 'center' }}>
              No orders yet. Share your shop link to get your first sale!
            </Typography>
          ) : (
            <Box sx={{ overflowX: 'auto' }}>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Order</TableCell>
                    <TableCell>Buyer</TableCell>
                    <TableCell>Total</TableCell>
                    <TableCell>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {recentOrders.map((o) => (
                    <TableRow key={o._id} hover>
                      <TableCell>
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
                      <TableCell>{o.buyer?.name}</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>{formatPrice(o.total)}</TableCell>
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

        <Stack spacing={3}>
          <ListingMeter used={listing.used} limit={listing.limit} />
          <Card sx={{ p: 2.5 }}>
            <Typography variant="h6" sx={{ mb: 2 }}>
              Low stock
            </Typography>
            {lowStock.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                All active products have enough stock. 👍
              </Typography>
            ) : (
              <Stack spacing={1.5}>
                {lowStock.map((p) => (
                  <Stack key={p._id} direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                    <Avatar variant="rounded" src={imgUrl(p.images[0])} sx={{ width: 44, height: 44 }} />
                    <Typography
                      component={RouterLink}
                      to={`/seller/products/${p._id}/edit`}
                      variant="body2"
                      sx={{ flex: 1, fontWeight: 600, '&:hover': { color: 'primary.main' } }}
                      noWrap
                    >
                      {p.title}
                    </Typography>
                    <Typography sx={{ fontWeight: 800, color: p.stock === 0 ? 'error.main' : 'warning.main' }}>
                      {p.stock}
                    </Typography>
                  </Stack>
                ))}
              </Stack>
            )}
          </Card>
        </Stack>
      </Box>
    </Box>
  );
}
