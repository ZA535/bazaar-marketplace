import { Link as RouterLink } from 'react-router-dom';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import PeopleOutlineRoundedIcon from '@mui/icons-material/PeopleOutlineRounded';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import { useFetch } from '../../hooks/useFetch';
import { ErrorBox, PageHeader, PageLoader, StatCard, StatusChip } from '../../components/ui';
import { formatDate, formatPrice, imgUrl } from '../../utils/format';
import { ORDER_STATUS_META } from '../../constants/labels';

const sum = (o) => Object.values(o || {}).reduce((a, b) => a + b, 0);

export default function AdminDashboard() {
  const { data, loading, error, reload } = useFetch('/admin/stats');
  if (loading) return <PageLoader />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  const { users, products, orders, shops, deliveredValue, recentOrders, pendingProducts, pendingCategories } = data;

  return (
    <Box>
      <PageHeader title="Overview" subtitle="Everything happening on the marketplace." />
      {products.pending > 0 && (
        <Alert
          severity="warning"
          sx={{ mb: 3, alignItems: 'center' }}
          action={
            <Button
              component={RouterLink}
              to="/admin/products?status=pending"
              color="inherit"
              variant="outlined"
              size="small"
            >
              Review now
            </Button>
          }
        >
          <b>
            {products.pending} product{products.pending > 1 ? 's' : ''}
          </b>{' '}
          waiting for approval.
        </Alert>
      )}
      {pendingCategories > 0 && (
        <Alert
          severity="info"
          sx={{ mb: 3, alignItems: 'center' }}
          action={
            <Button
              component={RouterLink}
              to="/admin/categories?tab=requests"
              color="inherit"
              variant="outlined"
              size="small"
            >
              Review
            </Button>
          }
        >
          <b>
            {pendingCategories} new categor{pendingCategories > 1 ? 'ies' : 'y'}
          </b>{' '}
          requested by sellers.
        </Alert>
      )}

      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr 1fr', lg: 'repeat(4, 1fr)' }, mb: 3 }}>
        <StatCard
          label="Users"
          value={sum(users)}
          sub={`${users.buyer || 0} buyers · ${users.seller || 0} sellers`}
          icon={<PeopleOutlineRoundedIcon />}
          tone="primary"
          to="/admin/users"
        />
        <StatCard
          label="Shops"
          value={sum(shops)}
          sub={`${shops.suspended || 0} suspended`}
          icon={<StorefrontOutlinedIcon />}
          tone="info"
          to="/admin/shops"
        />
        <StatCard
          label="Live products"
          value={products.active || 0}
          sub={`${sum(products)} total · ${products.pending || 0} pending`}
          icon={<Inventory2OutlinedIcon />}
          tone="success"
          to="/admin/products"
        />
        <StatCard
          label="Orders"
          value={sum(orders)}
          sub={`Delivered value ${formatPrice(deliveredValue)}`}
          icon={<ReceiptLongOutlinedIcon />}
          tone="warning"
          to="/admin/orders"
        />
      </Box>

      <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', lg: '1fr 380px' }, alignItems: 'start' }}>
        <Card>
          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', p: 2.5 }}>
            <Typography variant="h6">Latest orders</Typography>
            <Button component={RouterLink} to="/admin/orders" size="small">
              All orders
            </Button>
          </Stack>
          <Box sx={{ overflowX: 'auto' }}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Order</TableCell>
                  <TableCell>Buyer</TableCell>
                  <TableCell>Shop</TableCell>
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
                        to={`/orders/${o._id}`}
                        sx={{ fontWeight: 700, color: 'primary.main' }}
                      >
                        #{o.orderNumber}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" component="div">
                        {formatDate(o.createdAt)}
                      </Typography>
                    </TableCell>
                    <TableCell>{o.buyer?.name}</TableCell>
                    <TableCell>{o.shop?.name}</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>{formatPrice(o.total)}</TableCell>
                    <TableCell>
                      <StatusChip map={ORDER_STATUS_META} value={o.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Box>
        </Card>

        <Card sx={{ p: 2.5 }}>
          <Typography variant="h6" sx={{ mb: 2 }}>
            Oldest pending products
          </Typography>
          {pendingProducts.length === 0 ? (
            <Typography color="text.secondary">Approval queue is empty 🎉</Typography>
          ) : (
            <Stack spacing={1.75}>
              {pendingProducts.map((p) => (
                <Stack key={p._id} direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                  <Avatar variant="rounded" src={imgUrl(p.images[0])} sx={{ width: 46, height: 46, borderRadius: 2 }} />
                  <Box sx={{ minWidth: 0 }}>
                    <Typography sx={{ fontWeight: 600, fontSize: 14 }} noWrap>
                      {p.title}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {p.shop?.name} · {formatPrice(p.price)}
                    </Typography>
                  </Box>
                </Stack>
              ))}
            </Stack>
          )}
          <Button
            component={RouterLink}
            to="/admin/products?status=pending"
            variant="contained"
            fullWidth
            sx={{ mt: 2.5 }}
          >
            Open approval queue
          </Button>
        </Card>
      </Box>
    </Box>
  );
}
