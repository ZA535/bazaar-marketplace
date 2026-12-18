import { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Alert, Box, Button, Card, Container, Divider, IconButton, Stack, Typography } from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import RemoveRoundedIcon from '@mui/icons-material/RemoveRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import api, { errMsg } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useFetch } from '../../hooks/useFetch';
import { Empty, ErrorBox, PageLoader } from '../../components/ui';
import { formatPrice, imgUrl } from '../../utils/format';

/** Groups cart items by shop. Shared with the checkout page. */
export function groupByShop(items) {
  const groups = new Map();
  for (const item of items) {
    const shop = item.product.shop;
    if (!groups.has(shop._id)) groups.set(shop._id, { shop, items: [] });
    groups.get(shop._id).items.push(item);
  }
  return [...groups.values()].map((g) => {
    const subtotal = g.items.reduce((s, i) => s + i.product.effectivePrice * i.quantity, 0);
    const shipping = g.shop.shippingFee || 0;
    return { ...g, subtotal, shipping, total: subtotal + shipping };
  });
}

export function SummaryRow({ label, value, bold }) {
  return (
    <Stack direction="row" sx={{ justifyContent: 'space-between', py: 0.5 }}>
      <Typography
        color={bold ? 'text.primary' : 'text.secondary'}
        sx={{ fontWeight: bold ? 700 : 400, fontSize: bold ? 17 : 14.5 }}
      >
        {label}
      </Typography>
      <Typography sx={{ fontWeight: bold ? 800 : 600, fontSize: bold ? 20 : 14.5 }}>{value}</Typography>
    </Stack>
  );
}

export default function Cart() {
  const navigate = useNavigate();
  const { patchUser } = useAuth();
  const { data, loading, error, reload, setData } = useFetch('/cart');
  const [busyId, setBusyId] = useState(null);

  if (loading) return <PageLoader />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  const { items } = data;

  const setQty = async (item, quantity) => {
    setBusyId(item._id);
    try {
      const { data: res } = await api.patch(`/cart/${item._id}`, { quantity });
      patchUser({ cartCount: res.cartCount });
      await reload(true);
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (item) => {
    setBusyId(item._id);
    try {
      const { data: res } = await api.delete(`/cart/${item._id}`);
      patchUser({ cartCount: res.cartCount });
      setData((d) => ({ ...d, items: d.items.filter((i) => i._id !== item._id) }));
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusyId(null);
    }
  };

  if (!items.length) {
    return (
      <Container maxWidth="md" sx={{ py: 6 }}>
        <Empty
          icon="🛒"
          title="Your cart is empty"
          text="Find something you love and it will show up here."
          action={
            <Button component={RouterLink} to="/" variant="contained" size="large">
              Start shopping
            </Button>
          }
        />
      </Container>
    );
  }

  const groups = groupByShop(items);
  const hasIssues = items.some((i) => i.issue);
  const grand = groups.reduce((s, g) => s + g.total, 0);
  const count = items.reduce((s, i) => s + i.quantity, 0);

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <Typography variant="h4" sx={{ mb: 3 }}>
        Shopping cart{' '}
        <Box component="span" sx={{ color: 'text.secondary', fontWeight: 600 }}>
          ({count})
        </Box>
      </Typography>
      <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', lg: '1fr 380px' }, alignItems: 'start' }}>
        <Stack spacing={2.5}>
          {groups.map((g) => (
            <Card key={g.shop._id}>
              <Stack
                direction="row"
                spacing={1}
                sx={{
                  alignItems: 'center',
                  px: 2.5,
                  py: 1.75,
                  bgcolor: '#F8FAFC',
                  borderBottom: 1,
                  borderColor: 'divider',
                }}
              >
                <StorefrontOutlinedIcon fontSize="small" color="primary" />
                <Typography
                  component={RouterLink}
                  to={`/shop/${g.shop.slug}`}
                  sx={{ fontWeight: 700, '&:hover': { color: 'primary.main' } }}
                >
                  {g.shop.name}
                </Typography>
                <Box sx={{ flex: 1 }} />
                <Typography
                  variant="body2"
                  color={g.shipping ? 'text.secondary' : 'success.main'}
                  sx={{ fontWeight: 600 }}
                >
                  {g.shipping ? `Delivery ${formatPrice(g.shipping)}` : 'Free delivery'}
                </Typography>
              </Stack>
              {g.items.map((item, idx) => {
                const p = item.product;
                const busy = busyId === item._id;
                return (
                  <Box key={item._id} sx={{ opacity: busy ? 0.5 : 1 }}>
                    {idx > 0 && <Divider />}
                    <Stack direction="row" spacing={2} sx={{ p: 2.5 }}>
                      <Box
                        component={RouterLink}
                        to={`/product/${p.slug}`}
                        sx={{
                          width: { xs: 84, sm: 110 },
                          height: { xs: 84, sm: 110 },
                          flexShrink: 0,
                          borderRadius: 3,
                          overflow: 'hidden',
                          border: 1,
                          borderColor: 'divider',
                        }}
                      >
                        <Box
                          component="img"
                          src={imgUrl(p.images[0])}
                          alt=""
                          sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      </Box>
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography
                          component={RouterLink}
                          to={`/product/${p.slug}`}
                          sx={{
                            fontWeight: 600,
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                            '&:hover': { color: 'primary.main' },
                          }}
                        >
                          {p.title}
                        </Typography>
                        {item.selectedOptions.length > 0 && (
                          <Typography variant="body2" color="text.secondary">
                            {item.selectedOptions.map((o) => `${o.name}: ${o.value}`).join(' · ')}
                          </Typography>
                        )}
                        {item.issue && (
                          <Typography variant="body2" color="error" sx={{ fontWeight: 600, mt: 0.5 }}>
                            {item.issue}
                          </Typography>
                        )}
                        <Stack direction="row" spacing={2} sx={{ alignItems: 'center', mt: 1.5 }}>
                          <Stack
                            direction="row"
                            sx={{ alignItems: 'center', border: 1, borderColor: 'divider', borderRadius: 2.5 }}
                          >
                            <IconButton
                              size="small"
                              disabled={item.quantity <= 1 || Boolean(busyId)}
                              onClick={() => setQty(item, item.quantity - 1)}
                              aria-label="Decrease"
                            >
                              <RemoveRoundedIcon fontSize="small" />
                            </IconButton>
                            <Typography sx={{ width: 30, textAlign: 'center', fontWeight: 700 }}>
                              {item.quantity}
                            </Typography>
                            <IconButton
                              size="small"
                              disabled={item.quantity >= p.stock || Boolean(busyId)}
                              onClick={() => setQty(item, item.quantity + 1)}
                              aria-label="Increase"
                            >
                              <AddRoundedIcon fontSize="small" />
                            </IconButton>
                          </Stack>
                          <Button
                            size="small"
                            color="inherit"
                            startIcon={<DeleteOutlineRoundedIcon />}
                            onClick={() => remove(item)}
                            disabled={Boolean(busyId)}
                            sx={{ color: 'text.secondary', '&:hover': { color: 'error.main' } }}
                          >
                            Remove
                          </Button>
                        </Stack>
                      </Box>
                      <Box sx={{ textAlign: 'right' }}>
                        <Typography sx={{ fontWeight: 800, fontSize: 17 }}>
                          {formatPrice(p.effectivePrice * item.quantity)}
                        </Typography>
                        {item.quantity > 1 && (
                          <Typography variant="caption" color="text.secondary">
                            {formatPrice(p.effectivePrice)} each
                          </Typography>
                        )}
                      </Box>
                    </Stack>
                  </Box>
                );
              })}
            </Card>
          ))}
        </Stack>

        <Card sx={{ p: 3, position: { lg: 'sticky' }, top: 150, boxShadow: (t) => t.customShadows.md, border: 0 }}>
          <Typography variant="h6" sx={{ mb: 2 }}>
            Order summary
          </Typography>
          {groups.map((g) => (
            <SummaryRow key={g.shop._id} label={g.shop.name} value={formatPrice(g.total)} />
          ))}
          <Divider sx={{ my: 1.5 }} />
          <SummaryRow label="Total" value={formatPrice(grand)} bold />
          {groups.length > 1 && (
            <Alert severity="info" sx={{ mt: 2 }}>
              Items from {groups.length} sellers arrive as {groups.length} separate orders.
            </Alert>
          )}
          {hasIssues && (
            <Alert severity="error" sx={{ mt: 2 }}>
              Fix or remove the highlighted items to continue.
            </Alert>
          )}
          <Button
            fullWidth
            size="large"
            variant="contained"
            startIcon={<LockOutlinedIcon />}
            disabled={hasIssues}
            onClick={() => navigate('/checkout')}
            sx={{ mt: 2.5 }}
          >
            Proceed to checkout
          </Button>
          <Button fullWidth component={RouterLink} to="/" sx={{ mt: 1 }}>
            Continue shopping
          </Button>
        </Card>
      </Box>
    </Container>
  );
}
