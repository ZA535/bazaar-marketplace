import { Link as RouterLink } from 'react-router-dom';
import { Box, Typography } from '@mui/material';
import { APP_NAME } from '../utils/format';

export function LogoMark({ size = 36 }) {
  return (
    <Box component="svg" viewBox="0 0 64 64" sx={{ width: size, height: size, flexShrink: 0 }} aria-hidden>
      <defs>
        <linearGradient id="logo-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2A5BE0" />
          <stop offset="1" stopColor="#152F82" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#logo-g)" />
      <path d="M17 25h30l-3.2 23.5a3 3 0 0 1-3 2.5H23.2a3 3 0 0 1-3-2.5z" fill="#fff" />
      <path d="M25 25v-3.5a7 7 0 0 1 14 0V25" stroke="#FFB020" strokeWidth="4.5" fill="none" strokeLinecap="round" />
    </Box>
  );
}

export default function Logo({ light = false, to = '/', size = 36 }) {
  return (
    <Box
      component={RouterLink}
      to={to}
      aria-label={`${APP_NAME} home`}
      sx={{ display: 'inline-flex', alignItems: 'center', gap: 1.1, flexShrink: 0 }}
    >
      <LogoMark size={size} />
      <Typography
        component="span"
        sx={{
          fontWeight: 800,
          fontSize: size * 0.68,
          letterSpacing: '-0.04em',
          color: light ? '#fff' : 'text.primary',
        }}
      >
        {APP_NAME}
      </Typography>
    </Box>
  );
}
