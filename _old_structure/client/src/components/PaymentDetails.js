import toast from 'react-hot-toast';
import { Box, ButtonBase, Stack, Typography } from '@mui/material';
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded';

function Row({ label, value }) {
  if (!value) return null;
  return (
    <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', gap: 2, py: 0.5 }}>
      <Typography variant="body2" color="text.secondary">{label}</Typography>
      <ButtonBase
        onClick={() => navigator.clipboard?.writeText(value).then(() => toast.success('Copied'))}
        sx={{ gap: 0.75, borderRadius: 1.5, px: 0.75, fontFamily: 'ui-monospace, monospace', fontWeight: 700, fontSize: 14, '&:hover': { color: 'primary.main' } }}
      >
        {value} <ContentCopyRoundedIcon sx={{ fontSize: 15 }} />
      </ButtonBase>
    </Stack>
  );
}

/** Seller's account where the buyer should send money (JazzCash / EasyPaisa / bank). */
export default function PaymentDetails({ method, accounts, amount }) {
  if (!accounts || method === 'cod') return null;
  const acc = accounts[method];
  if (!acc) return null;
  return (
    <Box sx={{ p: 2, borderRadius: 3, bgcolor: 'primary.50', border: '1px solid', borderColor: 'primary.100' }}>
      {amount && (
        <Typography variant="body2" sx={{ mb: 1 }}>
          Send <b>{amount}</b> to the seller&apos;s account below, then add the transaction ID.
        </Typography>
      )}
      {method === 'bank' && <Row label="Bank" value={acc.bankName} />}
      <Row label="Account title" value={acc.accountTitle} />
      <Row label={method === 'bank' ? 'Account no.' : 'Mobile account'} value={acc.accountNumber} />
      {method === 'bank' && <Row label="IBAN" value={acc.iban} />}
    </Box>
  );
}
