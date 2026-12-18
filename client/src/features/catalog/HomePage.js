import { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Avatar,
  Box,
  Button,
  ButtonBase,
  Card,
  Container,
  IconButton,
  Skeleton,
  Stack,
  Typography,
} from '@mui/material';
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import VerifiedRoundedIcon from '@mui/icons-material/VerifiedRounded';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import { useFetch } from '../../hooks/useFetch';
import { useAuth } from '../../context/AuthContext';
import { ProductRow } from './ProductCard';
import { ErrorBox, SectionHeader, Stars } from '../../components/ui';
import { imgUrl } from '../../utils/format';

function HeroSlider({ banners }) {
  const [i, setI] = useState(0);
  const n = banners.length;
  useEffect(() => {
    if (n < 2) return undefined;
    const t = setInterval(() => setI((x) => (x + 1) % n), 6000);
    return () => clearInterval(t);
  }, [n]);
  if (!n) return null;

  const arrow = (side) => ({
    position: 'absolute',
    top: '50%',
    [side]: 16,
    transform: 'translateY(-50%)',
    display: { xs: 'none', md: 'flex' },
    bgcolor: 'rgba(255,255,255,.92)',
    borderRadius: '50%',
    boxShadow: (t) => t.customShadows.md,
    '&:hover': { bgcolor: '#fff' },
  });

  return (
    <Box
      sx={{
        position: 'relative',
        borderRadius: { xs: 4, md: 5 },
        overflow: 'hidden',
        boxShadow: (t) => t.customShadows.md,
      }}
    >
      <Box
        sx={{
          display: 'flex',
          transition: 'transform .8s cubic-bezier(.2,.8,.2,1)',
          transform: `translateX(-${i * 100}%)`,
        }}
      >
        {banners.map((b) => (
          <Box
            key={b._id}
            sx={{
              position: 'relative',
              flex: '0 0 100%',
              minHeight: { xs: 220, sm: 300, md: 380 },
              display: 'flex',
              alignItems: 'center',
              bgcolor: b.bgColor,
            }}
          >
            <Box
              component="img"
              src={imgUrl(b.image)}
              alt=""
              sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
            />
            {b.title && (
              <Box
                sx={{
                  position: 'absolute',
                  inset: 0,
                  background: 'linear-gradient(90deg, rgba(8,15,40,.62) 0%, rgba(8,15,40,.25) 45%, transparent 70%)',
                }}
              />
            )}
            <Box
              sx={{
                position: 'relative',
                py: { xs: 3, sm: 5, md: 8 },
                px: { xs: 3, sm: 5, md: 11 },
                maxWidth: 680,
                color: '#fff',
              }}
            >
              {b.title && (
                <Typography
                  sx={{
                    fontWeight: 800,
                    letterSpacing: '-0.03em',
                    lineHeight: 1.08,
                    fontSize: { xs: 26, sm: 36, md: 48 },
                  }}
                >
                  {b.title}
                </Typography>
              )}
              {b.subtitle && (
                <Typography sx={{ mt: 1.5, opacity: 0.92, fontSize: { xs: 14, md: 18 }, maxWidth: 480 }}>
                  {b.subtitle}
                </Typography>
              )}
              {b.link && (
                <Button
                  component={RouterLink}
                  to={b.link}
                  variant="contained"
                  color="secondary"
                  size="large"
                  endIcon={<ArrowForwardRoundedIcon />}
                  sx={{ mt: 3 }}
                >
                  {b.buttonText || 'Shop now'}
                </Button>
              )}
            </Box>
          </Box>
        ))}
      </Box>
      {n > 1 && (
        <>
          <IconButton onClick={() => setI((i - 1 + n) % n)} sx={arrow('left')} aria-label="Previous banner">
            <ChevronLeftRoundedIcon />
          </IconButton>
          <IconButton onClick={() => setI((i + 1) % n)} sx={arrow('right')} aria-label="Next banner">
            <ChevronRightRoundedIcon />
          </IconButton>
          <Stack
            direction="row"
            spacing={0.75}
            sx={{ position: 'absolute', bottom: 16, left: '50%', transform: 'translateX(-50%)' }}
          >
            {banners.map((b, j) => (
              <ButtonBase
                key={b._id}
                onClick={() => setI(j)}
                aria-label={`Banner ${j + 1}`}
                sx={{
                  height: 8,
                  borderRadius: 4,
                  width: j === i ? 28 : 8,
                  bgcolor: j === i ? '#fff' : 'rgba(255,255,255,.5)',
                  transition: 'all .3s',
                }}
              />
            ))}
          </Stack>
        </>
      )}
    </Box>
  );
}

const PERKS = [
  {
    icon: PaymentsOutlinedIcon,
    title: 'Cash on Delivery',
    text: 'Pay when your order arrives',
    tone: '#0E9F6E',
    bg: '#E7F8F0',
  },
  {
    icon: VerifiedUserOutlinedIcon,
    title: 'Reviewed listings',
    text: 'Every product is checked',
    tone: '#1D47C8',
    bg: '#EEF3FF',
  },
  {
    icon: LocalShippingOutlinedIcon,
    title: 'Track every order',
    text: 'Placed › Shipped › Delivered',
    tone: '#D97706',
    bg: '#FEF4E6',
  },
  {
    icon: StorefrontOutlinedIcon,
    title: 'Sell for free',
    text: 'No fees, 0% commission',
    tone: '#E02D4F',
    bg: '#FDECEF',
  },
];

function Perks() {
  return (
    <Box
      className="no-scrollbar"
      sx={{
        display: 'grid',
        gap: 2,
        overflowX: 'auto',
        gridTemplateColumns: { xs: 'repeat(4, minmax(230px, 1fr))', lg: 'repeat(4, 1fr)' },
        mx: { xs: -2, sm: 0 },
        px: { xs: 2, sm: 0 },
      }}
    >
      {PERKS.map(({ icon: Icon, title, text, tone, bg }) => (
        <Card key={title} sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 1.75 }}>
          <Box
            sx={{
              width: 46,
              height: 46,
              borderRadius: 3,
              display: 'grid',
              placeItems: 'center',
              bgcolor: bg,
              color: tone,
              flexShrink: 0,
            }}
          >
            <Icon />
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ fontWeight: 700, fontSize: 14.5 }}>{title}</Typography>
            <Typography variant="caption" color="text.secondary" component="div">
              {text}
            </Typography>
          </Box>
        </Card>
      ))}
    </Box>
  );
}

function Categories({ categories }) {
  return (
    <Box
      sx={{
        display: 'grid',
        gap: { xs: 1.5, md: 2 },
        gridTemplateColumns: { xs: 'repeat(4, 1fr)', sm: 'repeat(5, 1fr)', lg: 'repeat(10, 1fr)' },
      }}
    >
      {categories.map((c) => (
        <ButtonBase
          key={c._id}
          component={RouterLink}
          to={`/search?category=${c.slug}`}
          sx={{
            flexDirection: 'column',
            gap: 1,
            p: 1,
            borderRadius: 3,
            '&:hover .cat-icon': {
              transform: 'translateY(-4px)',
              boxShadow: (t) => t.customShadows.md,
              borderColor: 'primary.200',
            },
          }}
        >
          <Box
            className="cat-icon"
            sx={{
              width: { xs: 64, md: 84 },
              height: { xs: 64, md: 84 },
              borderRadius: '50%',
              display: 'grid',
              placeItems: 'center',
              fontSize: { xs: 30, md: 40 },
              bgcolor: '#fff',
              border: 1,
              borderColor: 'divider',
              transition: 'all .25s',
              overflow: 'hidden',
            }}
          >
            {c.image ? (
              <Box component="img" src={c.image} alt="" sx={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              c.icon
            )}
          </Box>
          <Typography sx={{ fontSize: { xs: 12, md: 13.5 }, fontWeight: 600, textAlign: 'center' }}>
            {c.name}
          </Typography>
        </ButtonBase>
      ))}
    </Box>
  );
}

function ShopCard({ shop }) {
  return (
    <Card
      component={RouterLink}
      to={`/shop/${shop.slug}`}
      sx={{
        width: 280,
        flexShrink: 0,
        overflow: 'hidden',
        transition: '.25s',
        '&:hover': { boxShadow: (t) => t.customShadows.lg, borderColor: 'transparent', transform: 'translateY(-3px)' },
      }}
    >
      <Box
        sx={{
          height: 72,
          background: shop.banner ? `center/cover url(${shop.banner})` : 'linear-gradient(120deg,#152F82,#4F7AF0)',
        }}
      />
      <Box sx={{ px: 2, pb: 2 }}>
        <Avatar
          src={imgUrl(shop.logo)}
          sx={{ width: 60, height: 60, mt: -3.5, border: '3px solid #fff', boxShadow: (t) => t.customShadows.sm }}
        />
        <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', mt: 1 }}>
          <Typography sx={{ fontWeight: 700 }} noWrap>
            {shop.name}
          </Typography>
          {shop.isVerified && <VerifiedRoundedIcon color="primary" sx={{ fontSize: 18 }} />}
        </Stack>
        {shop.rating?.count > 0 ? (
          <Stars value={shop.rating.average} count={shop.rating.count} />
        ) : (
          <Typography variant="caption" color="text.secondary">
            New seller
          </Typography>
        )}
        <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', color: 'text.secondary', mt: 0.5 }}>
          <PlaceOutlinedIcon sx={{ fontSize: 15 }} />
          <Typography variant="caption">
            {shop.city} · {shop.totalSales} sales
          </Typography>
        </Stack>
      </Box>
    </Card>
  );
}

function SellBanner() {
  const { user } = useAuth();
  const to = user?.shop ? '/seller/products/new' : user ? '/seller/onboarding' : '/register?as=seller';
  return (
    <Box
      sx={{
        position: 'relative',
        overflow: 'hidden',
        borderRadius: 5,
        p: { xs: 4, md: 7 },
        color: '#fff',
        background:
          'radial-gradient(circle at 85% 20%, rgba(255,176,32,.35), transparent 35%), linear-gradient(120deg, #0B1B3F 0%, #152F82 55%, #2A5BE0 100%)',
      }}
    >
      <Box
        sx={{
          position: 'absolute',
          right: { xs: -60, md: 40 },
          bottom: -40,
          fontSize: { xs: 160, md: 220 },
          opacity: 0.16,
          lineHeight: 1,
        }}
      >
        🏪
      </Box>
      <Box sx={{ position: 'relative', maxWidth: 620 }}>
        <Box
          sx={{
            display: 'inline-block',
            px: 1.5,
            py: 0.5,
            borderRadius: 2,
            bgcolor: 'secondary.main',
            color: 'secondary.contrastText',
            fontWeight: 800,
            fontSize: 12,
            letterSpacing: '.06em',
          }}
        >
          PHASE 1 · 100% FREE
        </Box>
        <Typography
          sx={{ mt: 2, fontWeight: 800, fontSize: { xs: 26, md: 38 }, lineHeight: 1.12, letterSpacing: '-0.03em' }}
        >
          Open your shop today. Keep every rupee you earn.
        </Typography>
        <Typography sx={{ mt: 1.5, opacity: 0.85, fontSize: { md: 17 } }}>
          No listing fee and no commission. List up to 20 products, receive orders, and get paid directly by buyers.
        </Typography>
        <Stack direction="row" spacing={1.5} sx={{ mt: 3.5 }}>
          <Button
            component={RouterLink}
            to={to}
            variant="contained"
            color="secondary"
            size="large"
            endIcon={<ArrowForwardRoundedIcon />}
          >
            {user?.shop ? 'Add a product' : 'Start selling'}
          </Button>
          <Button component={RouterLink} to="/help#selling" size="large" sx={{ color: '#fff' }}>
            How it works
          </Button>
        </Stack>
      </Box>
    </Box>
  );
}

function HomeSkeleton() {
  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      <Skeleton variant="rounded" height={340} sx={{ borderRadius: 5 }} />
      <Stack direction="row" spacing={2} sx={{ mt: 4 }}>
        {Array.from({ length: 6 }).map((_, i) => (
          <Box key={i} sx={{ width: 210, flexShrink: 0 }}>
            <Skeleton variant="rounded" height={210} sx={{ borderRadius: 4 }} />
            <Skeleton sx={{ mt: 1 }} />
            <Skeleton width="60%" />
          </Box>
        ))}
      </Stack>
    </Container>
  );
}

export default function Home() {
  const { data, loading, error, reload } = useFetch('/home');
  if (loading) return <HomeSkeleton />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  const { banners, categories, featured, newArrivals, bestSelling, topShops } = data;

  return (
    <Container maxWidth="xl" sx={{ py: { xs: 2, md: 3 } }}>
      <Stack spacing={{ xs: 5, md: 7 }}>
        <Stack spacing={2.5}>
          <HeroSlider banners={banners} />
          <Perks />
        </Stack>

        {categories.length > 0 && (
          <Box component="section">
            <SectionHeader
              title="Shop by category"
              subtitle="Find exactly what you need"
              to="/search"
              linkText="All products"
            />
            <Categories categories={categories} />
          </Box>
        )}

        {featured.length > 0 && (
          <Box component="section">
            <SectionHeader title="Featured products" subtitle="Hand-picked by our team" to="/search?sort=rating" />
            <ProductRow products={featured} />
          </Box>
        )}

        {newArrivals.length > 0 && (
          <Box component="section">
            <SectionHeader
              title="New arrivals"
              subtitle="Fresh listings from sellers near you"
              to="/search?sort=newest"
            />
            <ProductRow products={newArrivals} />
          </Box>
        )}

        <SellBanner />

        {bestSelling.length > 0 && (
          <Box component="section">
            <SectionHeader
              title="Best selling"
              subtitle="What Pakistan is buying right now"
              to="/search?sort=best_selling"
            />
            <ProductRow products={bestSelling} />
          </Box>
        )}

        {topShops.length > 0 && (
          <Box component="section">
            <SectionHeader title="Top sellers" subtitle="Highly rated shops with great service" />
            <Box className="no-scrollbar" sx={{ display: 'flex', gap: 2, overflowX: 'auto', pb: 1 }}>
              {topShops.map((s) => (
                <ShopCard key={s._id} shop={s} />
              ))}
            </Box>
          </Box>
        )}
      </Stack>
    </Container>
  );
}
