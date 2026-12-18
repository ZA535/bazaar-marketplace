import { Link as RouterLink, Outlet } from 'react-router-dom';
import { Box, ButtonBase, Chip, Container, Divider, Stack, Typography } from '@mui/material';
import KeyboardArrowUpRoundedIcon from '@mui/icons-material/KeyboardArrowUpRounded';
import Header, { MobileBottomNav } from './Header';
import Logo from '../components/Logo';
import { APP_NAME } from '../utils/format';

const COLUMNS = [
  {
    title: 'Shop',
    links: [
      ['All products', '/search'],
      ['New arrivals', '/search?sort=newest'],
      ['Best sellers', '/search?sort=best_selling'],
      ['Top rated', '/search?sort=rating'],
    ],
  },
  {
    title: 'Sell',
    links: [
      ['Start selling free', '/register?as=seller'],
      ['Seller Centre', '/seller'],
      ['Seller guide', '/help#selling'],
    ],
  },
  {
    title: 'Help',
    links: [
      ['How it works', '/help'],
      ['Payments', '/help#payments'],
      ['Buying safely', '/help#safety'],
      ['Track your order', '/orders'],
    ],
  },
];

function Footer() {
  return (
    <Box component="footer" sx={{ mt: 8, mb: { xs: 8, md: 0 } }}>
      <ButtonBase
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        sx={{
          width: '100%',
          py: 1.75,
          bgcolor: 'primary.800',
          color: '#fff',
          fontSize: 13.5,
          fontWeight: 600,
          gap: 0.5,
        }}
      >
        <KeyboardArrowUpRoundedIcon fontSize="small" /> Back to top
      </ButtonBase>
      <Box sx={{ bgcolor: 'navy.main', color: 'rgba(255,255,255,.75)' }}>
        <Container maxWidth="xl" sx={{ py: { xs: 5, md: 7 } }}>
          <Box sx={{ display: 'grid', gap: 5, gridTemplateColumns: { xs: '1fr 1fr', md: '1.6fr repeat(3, 1fr)' } }}>
            <Box sx={{ gridColumn: { xs: '1 / -1', md: 'auto' } }}>
              <Logo light />
              <Typography sx={{ mt: 2, maxWidth: 340, fontSize: 14, lineHeight: 1.7 }}>
                Pakistan&apos;s open marketplace. Sellers list for free, buyers pay the seller directly with Cash on
                Delivery, JazzCash, EasyPaisa or bank transfer.
              </Typography>
              <Stack direction="row" sx={{ mt: 2.5, flexWrap: 'wrap', gap: 1 }}>
                {['Cash on Delivery', 'JazzCash', 'EasyPaisa', 'Bank Transfer'].map((m) => (
                  <Chip
                    key={m}
                    label={m}
                    size="small"
                    sx={{ bgcolor: 'rgba(255,255,255,.08)', color: '#fff', border: '1px solid rgba(255,255,255,.14)' }}
                  />
                ))}
              </Stack>
            </Box>
            {COLUMNS.map((col) => (
              <Box key={col.title}>
                <Typography sx={{ color: '#fff', fontWeight: 700, mb: 2 }}>{col.title}</Typography>
                <Stack spacing={1.25}>
                  {col.links.map(([label, to]) => (
                    <Box key={label} component={RouterLink} to={to} sx={{ fontSize: 14, '&:hover': { color: '#fff' } }}>
                      {label}
                    </Box>
                  ))}
                </Stack>
              </Box>
            ))}
          </Box>
          <Divider sx={{ borderColor: 'rgba(255,255,255,.12)', my: 4 }} />
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1}
            sx={{ justifyContent: 'space-between', fontSize: 13 }}
          >
            <span>
              © {new Date().getFullYear()} {APP_NAME}. All rights reserved.
            </span>
            <span>Made in Pakistan 🇵🇰 · Phase 1: free for every seller</span>
          </Stack>
        </Container>
      </Box>
    </Box>
  );
}

export default function Layout() {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Header />
      <Box component="main" sx={{ flex: 1 }}>
        <Outlet />
      </Box>
      <Footer />
      <MobileBottomNav />
    </Box>
  );
}
