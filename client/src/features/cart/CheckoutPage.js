import { useEffect, useMemo, useState } from 'react';
import { Link as RouterLink, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Alert,
  Autocomplete,
  Avatar,
  Box,
  Button,
  ButtonBase,
  Card,
  Chip,
  Container,
  Divider,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import RadioButtonUncheckedRoundedIcon from '@mui/icons-material/RadioButtonUncheckedRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import api, { errMsg } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useCached, useFetch } from '../../hooks/useFetch';
import { ErrorBox, PageLoader } from '../../components/ui';
import PaymentDetails from '../orders/PaymentDetails';
import { SummaryRow, groupByShop } from './CartPage';
import { formatPrice, imgUrl } from '../../utils/format';
import { PK_CITIES } from '../../constants/labels';
import { PAYMENT_METHOD } from '../../constants/enums';

const METHOD_ICON = { cod: '💵', jazzcash: '📱', easypaisa: '📲', bank: '🏦', card: '💳' };

function StepTitle({ n, icon, title }) {
  return (
    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', mb: 2.5 }}>
      <Avatar sx={{ width: 30, height: 30, fontSize: 14, fontWeight: 800, bgcolor: 'primary.main' }}>{n}</Avatar>
      {icon}
      <Typography variant="h6">{title}</Typography>
    </Stack>
  );
}

export default function Checkout() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const only = params.get('only');
  const { user, patchUser } = useAuth();
  const meta = useCached('/meta');
  const { data, loading, error, reload } = useFetch('/cart');
  const [address, setAddress] = useState(() => ({
    fullName: user.savedAddress?.fullName || user.name,
    phone: user.savedAddress?.phone || user.phone,
    address: user.savedAddress?.address || '',
    city: user.savedAddress?.city || '',
  }));
  const [payments, setPayments] = useState({});
  const [note, setNote] = useState('');
  const [placing, setPlacing] = useState(false);

  const items = useMemo(() => {
    const all = data?.items || [];
    if (!only) return all;
    const matches = all.filter((i) => i.product._id === only); // "Buy it now": newest line of that product
    return matches.length ? [matches[matches.length - 1]] : all;
  }, [data, only]);
  const groups = useMemo(() => groupByShop(items), [items]);

  useEffect(() => {
    setPayments((prev) => {
      const next = { ...prev };
      groups.forEach((g) => {
        if (!next[g.shop._id])
          next[g.shop._id] = {
            method: g.shop.paymentMethods.includes(PAYMENT_METHOD.COD) ? PAYMENT_METHOD.COD : g.shop.paymentMethods[0],
            transactionId: '',
          };
      });
      return next;
    });
  }, [groups]);

  if (loading) return <PageLoader />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!items.length) return <Navigate to="/cart" replace />;

  const issues = items.filter((i) => i.issue);
  const grand = groups.reduce((s, g) => s + g.total, 0);
  const methods = meta?.paymentMethods || [];
  const setField = (k) => (e) => setAddress((a) => ({ ...a, [k]: e.target.value }));
  const setPay = (shopId, patch) => setPayments((p) => ({ ...p, [shopId]: { ...p[shopId], ...patch } }));

  const place = async (e) => {
    e.preventDefault();
    setPlacing(true);
    try {
      const { data: res } = await api.post('/orders/checkout', {
        shippingAddress: address,
        payments,
        itemIds: items.map((i) => i._id),
        note,
      });
      patchUser({ cartCount: res.cartCount, savedAddress: address });
      toast.success(res.message);
      navigate(`/orders?placed=${res.orders.map((o) => o.orderNumber).join(',')}`, { replace: true });
    } catch (err) {
      toast.error(errMsg(err));
      setPlacing(false);
    }
  };

  return (
    <Container maxWidth="xl" component="form" onSubmit={place} sx={{ py: 4 }}>
      <Typography variant="h4" sx={{ mb: 3 }}>
        Checkout
      </Typography>
      <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', lg: '1fr 400px' }, alignItems: 'start' }}>
        <Stack spacing={3}>
          <Card sx={{ p: { xs: 2.5, md: 3.5 } }}>
            <StepTitle n={1} icon={<PlaceOutlinedIcon color="primary" />} title="Delivery address" />
            <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
              <TextField label="Full name" required value={address.fullName} onChange={setField('fullName')} />
              <TextField
                label="Phone number"
                required
                placeholder="03001234567"
                value={address.phone}
                onChange={setField('phone')}
                slotProps={{ htmlInput: { inputMode: 'tel' } }}
              />
              <TextField
                label="Address"
                required
                multiline
                minRows={2}
                placeholder="House #, street, area / sector"
                value={address.address}
                onChange={setField('address')}
                sx={{ gridColumn: { sm: '1 / -1' } }}
                slotProps={{ htmlInput: { minLength: 8 } }}
              />
              <Autocomplete
                freeSolo
                options={PK_CITIES}
                inputValue={address.city}
                onInputChange={(_, v) => setAddress((a) => ({ ...a, city: v }))}
                renderInput={(p) => <TextField {...p} label="City" required />}
              />
              <TextField
                label="Note for seller (optional)"
                placeholder="e.g. call before delivery"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                slotProps={{ htmlInput: { maxLength: 500 } }}
              />
            </Box>
          </Card>

          <Card sx={{ p: { xs: 2.5, md: 3.5 } }}>
            <StepTitle n={2} title="Review items & choose payment" />
            <Stack spacing={2.5}>
              {groups.map((g) => {
                const pay = payments[g.shop._id] || {};
                return (
                  <Box key={g.shop._id} sx={{ border: 1, borderColor: 'divider', borderRadius: 4, overflow: 'hidden' }}>
                    <Stack
                      direction="row"
                      spacing={1}
                      sx={{
                        alignItems: 'center',
                        px: 2.5,
                        py: 1.5,
                        bgcolor: '#F8FAFC',
                        borderBottom: 1,
                        borderColor: 'divider',
                      }}
                    >
                      <StorefrontOutlinedIcon fontSize="small" color="primary" />
                      <Typography sx={{ fontWeight: 700, flex: 1 }}>{g.shop.name}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        Order total <b>{formatPrice(g.total)}</b>
                      </Typography>
                    </Stack>
                    <Stack divider={<Divider />} sx={{ px: 2.5 }}>
                      {g.items.map((i) => (
                        <Stack key={i._id} direction="row" spacing={1.5} sx={{ py: 1.5, alignItems: 'center' }}>
                          <Box
                            component="img"
                            src={imgUrl(i.product.images[0])}
                            alt=""
                            sx={{
                              width: 52,
                              height: 52,
                              borderRadius: 2,
                              objectFit: 'cover',
                              border: 1,
                              borderColor: 'divider',
                            }}
                          />
                          <Box sx={{ flex: 1, minWidth: 0 }}>
                            <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
                              {i.product.title}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              Qty {i.quantity}
                              {i.selectedOptions.map((o) => ` · ${o.name}: ${o.value}`)}
                            </Typography>
                            {i.issue && (
                              <Typography variant="caption" color="error" sx={{ display: 'block', fontWeight: 600 }}>
                                {i.issue}
                              </Typography>
                            )}
                          </Box>
                          <Typography sx={{ fontWeight: 700 }}>
                            {formatPrice(i.product.effectivePrice * i.quantity)}
                          </Typography>
                        </Stack>
                      ))}
                    </Stack>
                    <Box sx={{ p: 2.5, borderTop: 1, borderColor: 'divider' }}>
                      <Typography variant="subtitle2" sx={{ mb: 1.5 }}>
                        How will you pay {g.shop.name}?
                      </Typography>
                      <Box sx={{ display: 'grid', gap: 1.25, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
                        {methods.map((m) => {
                          const accepted = m.enabled && g.shop.paymentMethods.includes(m.id);
                          const on = pay.method === m.id;
                          return (
                            <ButtonBase
                              key={m.id}
                              disabled={!accepted}
                              onClick={() => setPay(g.shop._id, { method: m.id })}
                              sx={{
                                justifyContent: 'flex-start',
                                gap: 1.5,
                                p: 1.75,
                                borderRadius: 3,
                                textAlign: 'left',
                                border: '1.5px solid',
                                borderColor: on ? 'primary.main' : 'divider',
                                bgcolor: on ? 'primary.50' : '#fff',
                                opacity: accepted ? 1 : 0.5,
                                transition: '.15s',
                              }}
                            >
                              {on ? (
                                <CheckCircleRoundedIcon color="primary" />
                              ) : (
                                <RadioButtonUncheckedRoundedIcon sx={{ color: 'divider' }} />
                              )}
                              <Box sx={{ fontSize: 22 }}>{METHOD_ICON[m.id]}</Box>
                              <Typography sx={{ fontWeight: 600, flex: 1, fontSize: 14.5 }}>{m.label}</Typography>
                              {!m.enabled ? (
                                <Chip size="small" label={m.note} />
                              ) : !accepted ? (
                                <Typography variant="caption" color="text.secondary">
                                  Not offered
                                </Typography>
                              ) : m.id === PAYMENT_METHOD.COD ? (
                                <Chip
                                  size="small"
                                  label="Popular"
                                  sx={{ bgcolor: 'success.light', color: 'success.dark' }}
                                />
                              ) : null}
                            </ButtonBase>
                          );
                        })}
                      </Box>
                      {pay.method && pay.method !== PAYMENT_METHOD.COD && (
                        <Stack spacing={2} sx={{ mt: 2 }}>
                          <PaymentDetails
                            method={pay.method}
                            accounts={g.shop.paymentAccounts}
                            amount={formatPrice(g.total)}
                          />
                          <TextField
                            label="Transaction ID (optional now)"
                            placeholder="e.g. 012345678901"
                            value={pay.transactionId || ''}
                            onChange={(e) => setPay(g.shop._id, { transactionId: e.target.value })}
                            helperText="You can also add it later from My Orders. The seller confirms the payment."
                          />
                        </Stack>
                      )}
                      {pay.method === PAYMENT_METHOD.COD && (
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
                          Pay <b>{formatPrice(g.total)}</b> in cash to the rider when your order arrives.
                        </Typography>
                      )}
                    </Box>
                  </Box>
                );
              })}
            </Stack>
          </Card>
        </Stack>

        <Card sx={{ p: 3, position: { lg: 'sticky' }, top: 150, boxShadow: (t) => t.customShadows.md, border: 0 }}>
          <Typography variant="h6" sx={{ mb: 2 }}>
            Order summary
          </Typography>
          {groups.map((g) => (
            <Box key={g.shop._id} sx={{ mb: 1.5 }}>
              <Typography sx={{ fontWeight: 700, fontSize: 14 }}>{g.shop.name}</Typography>
              <SummaryRow label="Items" value={formatPrice(g.subtotal)} />
              <SummaryRow label="Delivery" value={g.shipping ? formatPrice(g.shipping) : 'Free'} />
            </Box>
          ))}
          <Divider sx={{ my: 1.5 }} />
          <SummaryRow label="Total" value={formatPrice(grand)} bold />
          {issues.length > 0 && (
            <Alert severity="error" sx={{ mt: 2 }}>
              Some items need attention.{' '}
              <Box component={RouterLink} to="/cart" sx={{ fontWeight: 700, textDecoration: 'underline' }}>
                Update cart
              </Box>
            </Alert>
          )}
          <Button
            type="submit"
            fullWidth
            size="large"
            variant="contained"
            startIcon={<LockOutlinedIcon />}
            disabled={placing || issues.length > 0}
            sx={{ mt: 2.5 }}
          >
            {placing ? 'Placing order…' : groups.length > 1 ? `Place ${groups.length} orders` : 'Place order'}
          </Button>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', textAlign: 'center', mt: 1.5 }}>
            You pay the seller directly. We never hold your money.
          </Typography>
        </Card>
      </Box>
    </Container>
  );
}
