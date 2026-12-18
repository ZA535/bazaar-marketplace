import { Alert, Box, Card, Container, Stack, Typography } from '@mui/material';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import { APP_NAME } from '../../utils/format';

const POINTS = [
  'Cash on Delivery on thousands of products',
  'Chat directly with sellers before you buy',
  'Track every order from Placed to Delivered',
  'Open your own shop free — 0% commission',
];

/** Split layout: brand panel on the left, form on the right. */
export default function AuthCard({ title, subtitle, children, footer }) {
  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 6 } }}>
      <Card
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
          overflow: 'hidden',
          borderRadius: 6,
          boxShadow: (t) => t.customShadows.lg,
          border: 0,
        }}
      >
        <Box
          sx={{
            display: { xs: 'none', md: 'flex' },
            flexDirection: 'column',
            justifyContent: 'space-between',
            p: 6,
            color: '#fff',
            background:
              'radial-gradient(circle at 90% 10%, rgba(255,176,32,.4), transparent 35%), linear-gradient(150deg,#0B1B3F 0%,#152F82 55%,#2A5BE0 100%)',
          }}
        >
          <Box>
            <Typography variant="overline" sx={{ opacity: 0.75 }}>
              {APP_NAME}
            </Typography>
            <Typography sx={{ fontWeight: 800, fontSize: 34, lineHeight: 1.15, letterSpacing: '-0.03em', mt: 1 }}>
              Pakistan&apos;s marketplace for everyone.
            </Typography>
          </Box>
          <Stack spacing={2}>
            {POINTS.map((p) => (
              <Stack key={p} direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                <CheckCircleRoundedIcon sx={{ color: 'secondary.main' }} />
                <Typography sx={{ opacity: 0.92 }}>{p}</Typography>
              </Stack>
            ))}
          </Stack>
          <Typography variant="caption" sx={{ opacity: 0.6 }}>
            Trusted by buyers and sellers across Pakistan 🇵🇰
          </Typography>
        </Box>
        <Box sx={{ p: { xs: 3, sm: 5, md: 6 }, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <Box sx={{ maxWidth: 420, width: '100%', mx: 'auto' }}>
            <Typography variant="h4">{title}</Typography>
            {subtitle && (
              <Typography color="text.secondary" sx={{ mt: 0.75 }}>
                {subtitle}
              </Typography>
            )}
            <Box sx={{ mt: 4 }}>{children}</Box>
            {footer && (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 4, textAlign: 'center' }}>
                {footer}
              </Typography>
            )}
          </Box>
        </Box>
      </Card>
    </Container>
  );
}

export function DevOtpHint({ code }) {
  if (!code) return null;
  return (
    <Alert severity="warning" variant="outlined" sx={{ mb: 2.5, borderStyle: 'dashed' }}>
      <b>Development mode:</b> SMS isn&apos;t connected yet, so your code is{' '}
      <Box
        component="span"
        sx={{ fontFamily: 'ui-monospace, monospace', fontWeight: 800, fontSize: 17, letterSpacing: '.1em' }}
      >
        {code}
      </Box>
    </Alert>
  );
}

export const otpInputSx = {
  '& input': {
    textAlign: 'center',
    fontSize: 26,
    fontWeight: 800,
    letterSpacing: '0.5em',
    fontFamily: 'ui-monospace, monospace',
    py: 1.75,
  },
};
