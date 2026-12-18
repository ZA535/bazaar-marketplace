import { useState } from 'react';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Box, Button, IconButton, InputAdornment, Link, Stack, Tab, Tabs, TextField, Typography } from '@mui/material';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import api, { errMsg } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import AuthCard, { DevOtpHint, otpInputSx } from './AuthCard';

export default function Login() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/';
  const [mode, setMode] = useState('password');
  const [form, setForm] = useState({ identifier: '', password: '', phone: '', code: '' });
  const [show, setShow] = useState(false);
  const [otpSent, setOtpSent] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const done = (session) => {
    signIn(session);
    toast.success(`Welcome back, ${session.user.name.split(' ')[0]}!`);
    navigate(from, { replace: true });
  };

  const loginPassword = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post('/auth/login', { identifier: form.identifier, password: form.password });
      done(data);
    } catch (err) {
      const d = err.response?.data;
      if (d?.needsVerification) {
        toast(d.message, { icon: '📱' });
        navigate('/verify', { state: { phone: d.phone, devOtp: d.devOtp, from } });
      } else toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const requestOtp = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post('/auth/login-otp/request', { phone: form.phone });
      setOtpSent(data);
      toast.success(data.message);
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const verifyOtp = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post('/auth/login-otp/verify', { phone: otpSent.phone, code: form.code });
      done(data);
    } catch (err) {
      toast.error(errMsg(err));
      setBusy(false);
    }
  };

  return (
    <AuthCard
      title="Welcome back"
      subtitle="Sign in to buy, sell and track your orders."
      footer={
        <>
          New here?{' '}
          <Link component={RouterLink} to="/register">
            Create a free account
          </Link>
        </>
      }
    >
      <Tabs
        value={mode}
        onChange={(_, v) => setMode(v)}
        variant="fullWidth"
        sx={{
          mb: 3,
          bgcolor: '#F4F6FA',
          borderRadius: 3,
          p: 0.5,
          minHeight: 0,
          '& .MuiTabs-indicator': {
            height: '100%',
            borderRadius: 2.5,
            bgcolor: '#fff',
            boxShadow: (t) => t.customShadows.sm,
            zIndex: 0,
          },
          '& .MuiTab-root': { zIndex: 1, minHeight: 40 },
        }}
      >
        <Tab value="password" label="Password" />
        <Tab value="otp" label="Phone OTP" />
      </Tabs>

      {mode === 'password' ? (
        <Stack component="form" onSubmit={loginPassword} spacing={2.5}>
          <TextField
            label="Email or phone"
            required
            autoComplete="username"
            value={form.identifier}
            onChange={set('identifier')}
            placeholder="you@example.com or 03001234567"
          />
          <Box>
            <TextField
              label="Password"
              type={show ? 'text' : 'password'}
              required
              fullWidth
              autoComplete="current-password"
              value={form.password}
              onChange={set('password')}
              slotProps={{
                input: {
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        onClick={() => setShow((s) => !s)}
                        edge="end"
                        aria-label={show ? 'Hide password' : 'Show password'}
                      >
                        {show ? <VisibilityOffOutlinedIcon /> : <VisibilityOutlinedIcon />}
                      </IconButton>
                    </InputAdornment>
                  ),
                },
              }}
            />
            <Box sx={{ textAlign: 'right', mt: 1 }}>
              <Link component={RouterLink} to="/forgot-password" variant="body2">
                Forgot password?
              </Link>
            </Box>
          </Box>
          <Button type="submit" variant="contained" size="large" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in'}
          </Button>
        </Stack>
      ) : !otpSent ? (
        <Stack component="form" onSubmit={requestOtp} spacing={2.5}>
          <TextField
            label="Mobile number"
            required
            placeholder="03001234567"
            value={form.phone}
            onChange={set('phone')}
            slotProps={{ htmlInput: { inputMode: 'tel' } }}
          />
          <Button type="submit" variant="contained" size="large" disabled={busy}>
            Send login code
          </Button>
        </Stack>
      ) : (
        <Stack component="form" onSubmit={verifyOtp} spacing={2.5}>
          <DevOtpHint code={otpSent.devOtp} />
          <Typography color="text.secondary">
            Enter the 6-digit code sent to <b>{otpSent.phone}</b>.
          </Typography>
          <TextField
            required
            autoFocus
            value={form.code}
            onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.replace(/\D/g, '') }))}
            sx={otpInputSx}
            slotProps={{ htmlInput: { inputMode: 'numeric', maxLength: 6, pattern: '\\d{6}', 'aria-label': 'Code' } }}
          />
          <Button type="submit" variant="contained" size="large" disabled={busy || form.code.length !== 6}>
            Verify & sign in
          </Button>
          <Button onClick={() => setOtpSent(null)}>Use a different number</Button>
        </Stack>
      )}
    </AuthCard>
  );
}
