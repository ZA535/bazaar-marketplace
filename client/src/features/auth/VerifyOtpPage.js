import { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Box, Button, Link, Stack, TextField, Typography } from '@mui/material';
import api, { errMsg } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import AuthCard, { DevOtpHint, otpInputSx } from './AuthCard';
import { OTP_PURPOSE, ROLES } from '../../constants/enums';

export default function VerifyOtp() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const { signIn } = useAuth();
  const [code, setCode] = useState('');
  const [devOtp, setDevOtp] = useState(state?.devOtp);
  const [wait, setWait] = useState(60);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (wait <= 0) return undefined;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  if (!state?.phone) return <Navigate to="/register" replace />;
  const { phone, intent, from } = state;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post('/auth/verify-otp', { phone, code });
      signIn(data);
      toast.success('Phone verified. Welcome!');
      navigate(intent === ROLES.SELLER && !data.user.shop ? '/seller/onboarding' : from || '/', { replace: true });
    } catch (err) {
      toast.error(errMsg(err));
      setBusy(false);
    }
  };

  const resend = async () => {
    try {
      const { data } = await api.post('/auth/resend-otp', { phone, purpose: OTP_PURPOSE.VERIFY });
      setDevOtp(data.devOtp);
      setWait(60);
      toast.success(data.message);
    } catch (err) {
      toast.error(errMsg(err));
      if (err.response?.data?.retryAfter) setWait(err.response.data.retryAfter);
    }
  };

  return (
    <AuthCard title="Verify your phone" subtitle={`Enter the 6-digit code we sent to ${phone}.`}>
      <DevOtpHint code={devOtp} />
      <Stack component="form" onSubmit={submit} spacing={2.5}>
        <TextField
          required
          autoFocus
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
          sx={otpInputSx}
          slotProps={{
            htmlInput: {
              inputMode: 'numeric',
              autoComplete: 'one-time-code',
              maxLength: 6,
              'aria-label': 'Verification code',
            },
          }}
        />
        <Button type="submit" variant="contained" size="large" disabled={busy || code.length !== 6}>
          Verify
        </Button>
      </Stack>
      <Box sx={{ mt: 3, textAlign: 'center' }}>
        <Typography variant="body2" color="text.secondary" component="span">
          Didn&apos;t get it?{' '}
        </Typography>
        {wait > 0 ? (
          <Typography variant="body2" component="span" sx={{ fontWeight: 600 }}>
            Resend in {wait}s
          </Typography>
        ) : (
          <Link component="button" variant="body2" onClick={resend}>
            Resend code
          </Link>
        )}
      </Box>
    </AuthCard>
  );
}
