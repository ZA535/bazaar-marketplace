import { useState } from 'react';
import { Link as RouterLink, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Box, Button, ButtonBase, Link, Stack, TextField, Typography } from '@mui/material';
import ShoppingBagOutlinedIcon from '@mui/icons-material/ShoppingBagOutlined';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import api, { errMsg } from '../../api/client';
import AuthCard from './AuthCard';
import { ROLES } from '../../constants/enums';
import { PASSWORD_RULE } from '../../constants/labels';

function Choice({ active, icon, title, text, onClick }) {
  return (
    <ButtonBase
      onClick={onClick}
      sx={{
        flex: 1,
        flexDirection: 'column',
        alignItems: 'flex-start',
        textAlign: 'left',
        gap: 0.5,
        p: 2,
        borderRadius: 3,
        border: '2px solid',
        borderColor: active ? 'primary.main' : 'divider',
        bgcolor: active ? 'primary.50' : '#fff',
        transition: '.15s',
      }}
    >
      <Box sx={{ color: active ? 'primary.main' : 'text.secondary' }}>{icon}</Box>
      <Typography sx={{ fontWeight: 700, fontSize: 14.5 }}>{title}</Typography>
      <Typography variant="caption" color="text.secondary">
        {text}
      </Typography>
    </ButtonBase>
  );
}

export default function Register() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [intent, setIntent] = useState(params.get('as') === ROLES.SELLER ? ROLES.SELLER : ROLES.BUYER);
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post('/auth/register', form);
      toast.success(data.message);
      navigate('/verify', { state: { phone: data.phone, devOtp: data.devOtp, intent } });
    } catch (err) {
      toast.error(errMsg(err));
      setBusy(false);
    }
  };

  return (
    <AuthCard
      title="Create your account"
      subtitle="It's free. We'll send a code to verify your mobile."
      footer={
        <>
          Already have an account?{' '}
          <Link component={RouterLink} to="/login">
            Sign in
          </Link>
        </>
      }
    >
      <Stack component="form" onSubmit={submit} spacing={2.25}>
        <Stack direction="row" spacing={1.5}>
          <Choice
            active={intent === ROLES.BUYER}
            onClick={() => setIntent(ROLES.BUYER)}
            icon={<ShoppingBagOutlinedIcon />}
            title="I want to buy"
            text="Shop from sellers across Pakistan"
          />
          <Choice
            active={intent === ROLES.SELLER}
            onClick={() => setIntent(ROLES.SELLER)}
            icon={<StorefrontOutlinedIcon />}
            title="I want to sell"
            text="Free shop, 0% commission"
          />
        </Stack>
        <TextField label="Full name" required autoComplete="name" value={form.name} onChange={set('name')} />
        <TextField
          label="Email"
          type="email"
          required
          autoComplete="email"
          value={form.email}
          onChange={set('email')}
        />
        <TextField
          label="Mobile number"
          required
          autoComplete="tel"
          placeholder="03001234567"
          value={form.phone}
          onChange={set('phone')}
          slotProps={{ htmlInput: { inputMode: 'tel' } }}
        />
        <TextField
          label="Password"
          type="password"
          required
          autoComplete="new-password"
          helperText={PASSWORD_RULE.hint}
          value={form.password}
          onChange={set('password')}
          slotProps={{ htmlInput: PASSWORD_RULE.htmlInput }}
        />
        <Button type="submit" variant="contained" size="large" disabled={busy}>
          {busy ? 'Creating account…' : 'Continue'}
        </Button>
        <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'center' }}>
          By continuing you agree to our terms and privacy policy.
        </Typography>
      </Stack>
    </AuthCard>
  );
}
