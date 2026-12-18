import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Box, Card, Container, Stack, Typography } from '@mui/material';
import PercentRoundedIcon from '@mui/icons-material/PercentRounded';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import api, { errMsg } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import ShopForm, { emptyShop } from './ShopForm';

const PERKS = [
  [PercentRoundedIcon, '0% commission', 'Keep 100% of every sale'],
  [Inventory2OutlinedIcon, '20 free listings', 'Active products at a time'],
  [AccountBalanceWalletOutlinedIcon, 'Paid directly', 'COD, JazzCash, EasyPaisa, bank'],
];

export default function Onboarding() {
  const { user, patchUser } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  if (user.shop) return <Navigate to="/seller" replace />;

  const create = async (shop) => {
    setBusy(true);
    try {
      const { data } = await api.post('/shops', shop);
      patchUser(data.user);
      toast.success(data.message);
      navigate('/seller/products/new', { replace: true });
    } catch (err) {
      toast.error(errMsg(err));
      setBusy(false);
    }
  };

  return (
    <Box>
      <Box
        sx={{
          py: { xs: 5, md: 7 },
          color: '#fff',
          background:
            'radial-gradient(circle at 85% 20%, rgba(255,176,32,.35), transparent 35%), linear-gradient(120deg,#0B1B3F,#2A5BE0)',
        }}
      >
        <Container maxWidth="md">
          <Typography variant="overline" sx={{ opacity: 0.8 }}>
            Seller onboarding
          </Typography>
          <Typography sx={{ fontWeight: 800, fontSize: { xs: 30, md: 40 }, letterSpacing: '-0.03em' }}>
            Open your shop
          </Typography>
          <Typography sx={{ opacity: 0.85, mt: 0.5 }}>
            Takes about 2 minutes. You can change everything later.
          </Typography>
        </Container>
      </Box>
      <Container maxWidth="md" sx={{ mt: -4, pb: 6 }}>
        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' }, mb: 3 }}>
          {PERKS.map(([Icon, t, s]) => (
            <Card key={t} sx={{ p: 2, boxShadow: (th) => th.customShadows.md, border: 0 }}>
              <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                <Box
                  sx={{
                    width: 40,
                    height: 40,
                    borderRadius: 2.5,
                    display: 'grid',
                    placeItems: 'center',
                    bgcolor: 'primary.50',
                    color: 'primary.main',
                  }}
                >
                  <Icon />
                </Box>
                <Box>
                  <Typography sx={{ fontWeight: 700, fontSize: 14.5 }}>{t}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {s}
                  </Typography>
                </Box>
              </Stack>
            </Card>
          ))}
        </Box>
        <ShopForm
          initial={emptyShop(user)}
          onSubmit={create}
          submitLabel={busy ? 'Creating…' : 'Create my shop'}
          busy={busy}
        />
      </Container>
    </Box>
  );
}
