import { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Button, Link, Stack, TextField } from '@mui/material';
import api, { errMsg } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import AuthCard, { DevOtpHint } from './AuthCard';
import { PASSWORD_RULE } from '../../constants/labels';

export default function ForgotPassword() {
  const navigate = useNavigate();
  const { signIn } = useAuth();
  const [phone, setPhone] = useState('');
  const [sent, setSent] = useState(null);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const request = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { phone });
      setSent(data);
      toast.success(data.message);
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const reset = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post('/auth/reset-password', { phone: sent.phone, code, password });
      signIn(data);
      toast.success('Password changed. You are signed in.');
      navigate('/', { replace: true });
    } catch (err) {
      toast.error(errMsg(err));
      setBusy(false);
    }
  };

  return (
    <AuthCard
      title="Reset password"
      subtitle="We'll send a code to your registered mobile number."
      footer={
        <Link component={RouterLink} to="/login">
          Back to sign in
        </Link>
      }
    >
      {!sent ? (
        <Stack component="form" onSubmit={request} spacing={2.5}>
          <TextField
            label="Mobile number"
            required
            placeholder="03001234567"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            slotProps={{ htmlInput: { inputMode: 'tel' } }}
          />
          <Button type="submit" variant="contained" size="large" disabled={busy}>
            Send code
          </Button>
        </Stack>
      ) : (
        <Stack component="form" onSubmit={reset} spacing={2.5}>
          <DevOtpHint code={sent.devOtp} />
          <TextField
            label="6-digit code"
            required
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            slotProps={{ htmlInput: { inputMode: 'numeric', maxLength: 6 } }}
          />
          <TextField
            label="New password"
            type="password"
            required
            autoComplete="new-password"
            helperText={PASSWORD_RULE.hint}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            slotProps={{ htmlInput: PASSWORD_RULE.htmlInput }}
          />
          <Button type="submit" variant="contained" size="large" disabled={busy}>
            Set new password
          </Button>
        </Stack>
      )}
    </AuthCard>
  );
}
