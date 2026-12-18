import { useRef } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box, Card, Chip, IconButton, Stack, Typography } from '@mui/material';
import FavoriteRoundedIcon from '@mui/icons-material/FavoriteRounded';
import FavoriteBorderRoundedIcon from '@mui/icons-material/FavoriteBorderRounded';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import { useAuth } from '../../context/AuthContext';
import { discountPercent, imgUrl } from '../../utils/format';
import { PriceTag, Stars } from '../../components/ui';
import { PRODUCT_CONDITION } from '../../constants/enums';
import { CONDITION_LABEL } from '../../constants/labels';

export default function ProductCard({ product, width }) {
  const { user, toggleWishlist } = useAuth();
  const wished = user?.wishlist?.includes(String(product._id));
  const pct = discountPercent(product.price, product.discountPrice);
  const soldOut = product.stock === 0;

  return (
    <Card
      sx={{
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        width,
        flexShrink: width ? 0 : undefined,
        transition: 'box-shadow .25s, transform .25s, border-color .25s',
        '&:hover': { boxShadow: (t) => t.customShadows.lg, transform: 'translateY(-3px)', borderColor: 'transparent' },
        '&:hover img': { transform: 'scale(1.06)' },
      }}
    >
      <Box
        component={RouterLink}
        to={`/product/${product.slug}`}
        sx={{ position: 'relative', display: 'block', aspectRatio: '1 / 1', overflow: 'hidden', bgcolor: '#F1F4F9' }}
      >
        <Box
          component="img"
          src={imgUrl(product.images?.[0])}
          alt={product.title}
          loading="lazy"
          sx={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transition: 'transform .5s ease',
            opacity: soldOut ? 0.55 : 1,
          }}
        />
        <Stack spacing={0.5} sx={{ position: 'absolute', top: 10, left: 10, alignItems: 'flex-start' }}>
          {pct > 0 && <Chip size="small" label={`-${pct}%`} sx={{ bgcolor: 'error.main', color: '#fff' }} />}
          {product.condition && product.condition !== PRODUCT_CONDITION.NEW && (
            <Chip
              size="small"
              label={CONDITION_LABEL[product.condition]}
              sx={{ bgcolor: 'rgba(15,23,42,.78)', color: '#fff', textTransform: 'capitalize' }}
            />
          )}
        </Stack>
        {soldOut && (
          <Box
            sx={{
              position: 'absolute',
              inset: 'auto 0 0 0',
              py: 0.75,
              textAlign: 'center',
              bgcolor: 'rgba(15,23,42,.75)',
              color: '#fff',
              fontSize: 12,
              fontWeight: 700,
            }}
          >
            Out of stock
          </Box>
        )}
      </Box>
      <IconButton
        onClick={() => toggleWishlist(product._id)}
        aria-label={wished ? 'Remove from wishlist' : 'Save to wishlist'}
        size="small"
        sx={{
          position: 'absolute',
          top: 8,
          right: 8,
          bgcolor: 'rgba(255,255,255,.95)',
          boxShadow: (t) => t.customShadows.sm,
          borderRadius: '50%',
          '&:hover': { bgcolor: '#fff', transform: 'scale(1.08)' },
        }}
      >
        {wished ? (
          <FavoriteRoundedIcon fontSize="small" color="error" />
        ) : (
          <FavoriteBorderRoundedIcon fontSize="small" />
        )}
      </IconButton>

      <Stack spacing={0.75} sx={{ p: 1.75, flex: 1 }}>
        <Typography
          component={RouterLink}
          to={`/product/${product.slug}`}
          variant="body2"
          sx={{
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
            minHeight: 40,
            lineHeight: 1.45,
            color: 'text.primary',
            '&:hover': { color: 'primary.main' },
          }}
        >
          {product.title}
        </Typography>
        <PriceTag price={product.price} discountPrice={product.discountPrice} />
        <Box sx={{ minHeight: 20 }}>
          {product.rating?.count > 0 ? (
            <Stars value={product.rating.average} count={product.rating.count} />
          ) : (
            <Typography variant="caption" color="text.secondary">
              New listing
            </Typography>
          )}
        </Box>
        <Stack
          direction="row"
          spacing={0.5}
          sx={{ mt: 'auto !important', pt: 0.5, alignItems: 'center', color: 'text.secondary' }}
        >
          <PlaceOutlinedIcon sx={{ fontSize: 15 }} />
          <Typography variant="caption" noWrap>
            {product.location || 'Pakistan'}
          </Typography>
          {product.soldCount > 0 && (
            <Typography variant="caption" sx={{ ml: 'auto !important' }} noWrap>
              {product.soldCount} sold
            </Typography>
          )}
        </Stack>
      </Stack>
    </Card>
  );
}

export function ProductGrid({ products }) {
  return (
    <Box
      sx={{
        display: 'grid',
        gap: { xs: 1.5, sm: 2 },
        gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(3, 1fr)', md: 'repeat(4, 1fr)', lg: 'repeat(5, 1fr)' },
      }}
    >
      {products.map((p) => (
        <ProductCard key={p._id} product={p} />
      ))}
    </Box>
  );
}

/** Horizontal carousel with arrow buttons on desktop and swipe on mobile. */
export function ProductRow({ products }) {
  const ref = useRef(null);
  const scroll = (dir) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.85, behavior: 'smooth' });
  const arrow = (dir) => ({
    display: { xs: 'none', md: 'flex' },
    position: 'absolute',
    top: '38%',
    zIndex: 2,
    [dir < 0 ? 'left' : 'right']: -18,
    bgcolor: '#fff',
    borderRadius: '50%',
    boxShadow: (t) => t.customShadows.md,
    '&:hover': { bgcolor: '#fff', color: 'primary.main' },
  });
  return (
    <Box sx={{ position: 'relative' }}>
      <IconButton onClick={() => scroll(-1)} sx={arrow(-1)} aria-label="Scroll left">
        <ChevronLeftRoundedIcon />
      </IconButton>
      <Box
        ref={ref}
        className="no-scrollbar"
        sx={{
          display: 'flex',
          gap: 2,
          overflowX: 'auto',
          scrollSnapType: 'x mandatory',
          pb: 1,
          mx: { xs: -2, sm: 0 },
          px: { xs: 2, sm: 0 },
          '& > *': { scrollSnapAlign: 'start' },
        }}
      >
        {products.map((p) => (
          <ProductCard key={p._id} product={p} width={{ xs: 170, sm: 210 }} />
        ))}
      </Box>
      <IconButton onClick={() => scroll(1)} sx={arrow(1)} aria-label="Scroll right">
        <ChevronRightRoundedIcon />
      </IconButton>
    </Box>
  );
}
