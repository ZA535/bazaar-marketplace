import { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Alert, Autocomplete, Box, Button, Card, Container, Stack, TextField, Typography } from '@mui/material';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import api, { errMsg } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { UserAvatar } from '../../layouts/Header';
import { formatDate } from '../../utils/format';
import { PASSWORD_RULE, PK_CITIES } from '../../constants/labels';

export default function Account() {
  const { user, patchUser, signIn } = useAuth();
  const [name, setName] = useState(user.name);
  const [addr, setAddr] = useState({
    fullName: user.savedAddress?.fullName || user.name,
    phone: user.savedAddress?.phone || user.phone,
    address: user.savedAddress?.address || '',
    city: user.savedAddress?.city || '',
  });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [busy, setBusy] = useState('');

  const saveProfile = async (e) => {
    e.preventDefault();
    setBusy('profile');
    try {
      const { data } = await api.put('/auth/me', { name, savedAddress: addr });
      patchUser(data.user);
      toast.success(data.message);
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy('');
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    setBusy('pw');
    try {
      const { data } = await api.put('/auth/change-password', pw);
      signIn(data); // the API sends a fresh token; other devices are signed out
      toast.success(data.message);
      setPw({ currentPassword: '', newPassword: '' });
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy('');
    }
  };

  const field = (k) => ({ value: addr[k], onChange: (e) => setAddr((a) => ({ ...a, [k]: e.target.value })) });

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Stack direction="row" spacing={2} sx={{ alignItems: 'center', mb: 3 }}>
        <UserAvatar user={user} size={64} />
        <Box>
          <Typography variant="h4">{user.name}</Typography>
          <Typography color="text.secondary">Member since {formatDate(user.createdAt)}</Typography>
        </Box>
      </Stack>

      {!user.shop && (
        <Alert
          icon={<StorefrontOutlinedIcon />}
          severity="info"
          action={
            <Button component={RouterLink} to="/seller/onboarding" variant="contained" size="small">
              Start selling
            </Button>
          }
          sx={{ mb: 3, alignItems: 'center' }}
        >
          <b>Have something to sell?</b> Open a free shop in 2 minutes. No fees, no commission.
        </Alert>
      )}

      <Stack spacing={3}>
        <Card component="form" onSubmit={saveProfile} sx={{ p: { xs: 2.5, md: 3.5 } }}>
          <Typography variant="h6" sx={{ mb: 2.5 }}>
            Profile
          </Typography>
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
            <TextField label="Name" required value={name} onChange={(e) => setName(e.target.value)} />
            <TextField label="Email" value={user.email} disabled />
            <TextField label="Verified phone" value={user.phone} disabled />
          </Box>
          <Typography variant="subtitle1" sx={{ mt: 3.5, mb: 2 }}>
            Default delivery address
          </Typography>
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
            <TextField label="Full name" {...field('fullName')} />
            <TextField label="Phone" {...field('phone')} />
            <TextField label="Address" {...field('address')} sx={{ gridColumn: { sm: '1 / -1' } }} />
            <Autocomplete
              freeSolo
              options={PK_CITIES}
              inputValue={addr.city}
              onInputChange={(_, v) => setAddr((a) => ({ ...a, city: v }))}
              renderInput={(p) => <TextField {...p} label="City" />}
            />
          </Box>
          <Button type="submit" variant="contained" sx={{ mt: 3 }} disabled={busy === 'profile'}>
            Save changes
          </Button>
        </Card>

        <Card component="form" onSubmit={changePassword} sx={{ p: { xs: 2.5, md: 3.5 } }}>
          <Typography variant="h6" sx={{ mb: 2.5 }}>
            Change password
          </Typography>
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
            <TextField
              type="password"
              label="Current password"
              autoComplete="current-password"
              required
              value={pw.currentPassword}
              onChange={(e) => setPw((p) => ({ ...p, currentPassword: e.target.value }))}
            />
            <TextField
              type="password"
              label="New password"
              autoComplete="new-password"
              required
              helperText={PASSWORD_RULE.hint}
              slotProps={{ htmlInput: PASSWORD_RULE.htmlInput }}
              value={pw.newPassword}
              onChange={(e) => setPw((p) => ({ ...p, newPassword: e.target.value }))}
              slotProps={{ htmlInput: { minLength: 6 } }}
            />
          </Box>
          <Button type="submit" variant="outlined" sx={{ mt: 3 }} disabled={busy === 'pw'}>
            Update password
          </Button>
        </Card>
      </Stack>
    </Container>
  );
}
