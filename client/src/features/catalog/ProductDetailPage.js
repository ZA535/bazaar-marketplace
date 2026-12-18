import { useEffect, useState } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Alert,
  Avatar,
  Box,
  Breadcrumbs,
  Button,
  ButtonBase,
  Card,
  Chip,
  Container,
  Divider,
  IconButton,
  Skeleton,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import RemoveRoundedIcon from '@mui/icons-material/RemoveRounded';
import FavoriteRoundedIcon from '@mui/icons-material/FavoriteRounded';
import FavoriteBorderRoundedIcon from '@mui/icons-material/FavoriteBorderRounded';
import ChatBubbleOutlineRoundedIcon from '@mui/icons-material/ChatBubbleOutlineRounded';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import VerifiedRoundedIcon from '@mui/icons-material/VerifiedRounded';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import ShoppingCartOutlinedIcon from '@mui/icons-material/ShoppingCartOutlined';
import BoltRoundedIcon from '@mui/icons-material/BoltRounded';
import api, { errMsg } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useFetch } from '../../hooks/useFetch';
import { ProductRow } from './ProductCard';
import { ErrorBox, PriceTag, SectionHeader, Stars, StatusChip } from '../../components/ui';
import { formatDate, formatPrice, imgUrl } from '../../utils/format';
import { PAYMENT_LABEL, PRODUCT_STATUS_META } from '../../constants/labels';
import { PRODUCT_STATUS } from '../../constants/enums';

function Gallery({ images, title }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    setI(0);
  }, [images]);
  return (
    <Stack direction={{ xs: 'column-reverse', sm: 'row' }} spacing={1.5}>
      <Stack direction={{ xs: 'row', sm: 'column' }} spacing={1.25} className="no-scrollbar" sx={{ overflow: 'auto' }}>
        {images.map((src, j) => (
          <ButtonBase
            key={src}
            onMouseEnter={() => setI(j)}
            onClick={() => setI(j)}
            sx={{
              width: 72,
              height: 72,
              flexShrink: 0,
              borderRadius: 2.5,
              overflow: 'hidden',
              border: 2,
              borderColor: j === i ? 'primary.main' : 'transparent',
              opacity: j === i ? 1 : 0.75,
            }}
          >
            <Box component="img" src={imgUrl(src)} alt="" sx={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </ButtonBase>
        ))}
      </Stack>
      <Card sx={{ flex: 1, aspectRatio: '1 / 1', borderRadius: 5, bgcolor: '#fff' }}>
        <Box
          component="img"
          src={imgUrl(images[i])}
          alt={title}
          sx={{ width: '100%', height: '100%', objectFit: 'contain' }}
        />
      </Card>
    </Stack>
  );
}

function Reviews({ reviews, rating }) {
  return (
    <Card sx={{ p: { xs: 2.5, md: 4 } }}>
      <Typography variant="h5" sx={{ mb: 2 }}>
        Ratings & reviews
      </Typography>
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={4}>
        <Box sx={{ minWidth: 200 }}>
          {rating.count > 0 ? (
            <>
              <Typography sx={{ fontSize: 52, fontWeight: 800, lineHeight: 1 }}>{rating.average.toFixed(1)}</Typography>
              <Stars value={rating.average} size="medium" />
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                {rating.count} verified purchase{rating.count === 1 ? '' : 's'}
              </Typography>
            </>
          ) : (
            <Typography color="text.secondary">
              No reviews yet. Only buyers who received this product can review it.
            </Typography>
          )}
        </Box>
        <Stack divider={<Divider flexItem />} spacing={2} sx={{ flex: 1 }}>
          {reviews.map((r) => (
            <Stack key={r._id} direction="row" spacing={1.5}>
              <Avatar sx={{ bgcolor: 'primary.50', color: 'primary.main', fontWeight: 700 }}>
                {(r.buyer?.name || 'B')[0]}
              </Avatar>
              <Box>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <Typography sx={{ fontWeight: 700, fontSize: 14 }}>{r.buyer?.name || 'Buyer'}</Typography>
                  <Chip
                    size="small"
                    label="Verified purchase"
                    sx={{ height: 20, fontSize: 10.5, bgcolor: 'success.light', color: 'success.dark' }}
                  />
                </Stack>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center', my: 0.5 }}>
                  <Stars value={r.rating} />
                  <Typography variant="caption" color="text.secondary">
                    {formatDate(r.createdAt)}
                  </Typography>
                </Stack>
                {r.comment && <Typography variant="body2">{r.comment}</Typography>}
              </Box>
            </Stack>
          ))}
        </Stack>
      </Stack>
    </Card>
  );
}

function TrustRow({ icon, title, text }) {
  return (
    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'flex-start' }}>
      <Box sx={{ color: 'primary.main', mt: 0.25 }}>{icon}</Box>
      <Box>
        <Typography sx={{ fontWeight: 600, fontSize: 14 }}>{title}</Typography>
        <Typography variant="body2" color="text.secondary">
          {text}
        </Typography>
      </Box>
    </Stack>
  );
}

export default function ProductDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user, addToCart, toggleWishlist, requireLogin } = useAuth();
  const { data, loading, error, reload } = useFetch(`/products/${slug}`);
  const [selected, setSelected] = useState({});
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setSelected({});
    setQty(1);
  }, [slug]);

  if (loading) {
    return (
      <Container maxWidth="xl" sx={{ py: 4 }}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={4}>
          <Skeleton variant="rounded" sx={{ flex: 1, aspectRatio: '1/1', height: 'auto', borderRadius: 5 }} />
          <Box sx={{ flex: 1 }}>
            <Skeleton height={48} />
            <Skeleton width="40%" height={60} />
            <Skeleton variant="rounded" height={200} sx={{ mt: 2 }} />
          </Box>
        </Stack>
      </Container>
    );
  }
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  const { product, related, reviews } = data;
  const { shop } = product;
  const isOwner = user && String(user._id) === String(product.seller);
  const wished = user?.wishlist?.includes(String(product._id));
  const inStock = product.stock > 0;
  const buyable = product.status === PRODUCT_STATUS.ACTIVE && inStock && !isOwner;
  const selectedOptions = (product.options || []).map((o) => ({ name: o.name, value: selected[o.name] }));
  const missing = selectedOptions.find((o) => !o.value);

  const add = async (buyNow) => {
    if (missing) return toast.error(`Please select ${missing.name}`);
    setBusy(true);
    const ok = await addToCart(product._id, qty, selectedOptions);
    setBusy(false);
    if (ok && buyNow) navigate(`/checkout?only=${product._id}`);
  };

  const chat = async () => {
    if (!requireLogin()) return;
    try {
      const { data: res } = await api.post('/chat/conversations', { shopId: shop._id, productId: product._id });
      navigate(`/messages/${res.conversation._id}`);
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      <Breadcrumbs sx={{ mb: 2.5, fontSize: 13 }}>
        <Box component={RouterLink} to="/" sx={{ '&:hover': { color: 'primary.main' } }}>
          Home
        </Box>
        <Box
          component={RouterLink}
          to={`/search?category=${product.category?.slug}`}
          sx={{ '&:hover': { color: 'primary.main' } }}
        >
          {product.category?.name}
        </Box>
        <Typography sx={{ fontSize: 13, maxWidth: 260 }} noWrap color="text.primary">
          {product.title}
        </Typography>
      </Breadcrumbs>

      {product.status !== PRODUCT_STATUS.ACTIVE && (
        <Alert severity="warning" sx={{ mb: 3 }}>
          Only you can see this page. Status: <StatusChip map={PRODUCT_STATUS_META} value={product.status} />
          {product.rejectionReason && ` — ${product.rejectionReason}`}
        </Alert>
      )}

      <Box
        sx={{
          display: 'grid',
          gap: { xs: 3, md: 5 },
          gridTemplateColumns: { xs: '1fr', md: '1.1fr 1fr', lg: '1.2fr 1fr 340px' },
          alignItems: 'start',
        }}
      >
        <Gallery images={product.images} title={product.title} />

        {/* Info + buy box */}
        <Stack spacing={2.5}>
          <Box>
            <Typography variant="h4" component="h1" sx={{ lineHeight: 1.25 }}>
              {product.title}
            </Typography>
            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', mt: 1.25, flexWrap: 'wrap', rowGap: 1 }}>
              {product.rating.count > 0 ? (
                <Stars value={product.rating.average} count={product.rating.count} showValue />
              ) : (
                <Typography variant="body2" color="text.secondary">
                  No reviews yet
                </Typography>
              )}
              {product.soldCount > 0 && (
                <Typography variant="body2" color="text.secondary">
                  · {product.soldCount} sold
                </Typography>
              )}
              <Chip
                size="small"
                label={product.condition}
                sx={{ textTransform: 'capitalize', bgcolor: 'action.selected' }}
              />
            </Stack>
          </Box>

          <Box sx={{ p: 2.5, borderRadius: 4, bgcolor: '#F8FAFC', border: 1, borderColor: 'divider' }}>
            <PriceTag price={product.price} discountPrice={product.discountPrice} size="lg" />
            <Typography
              variant="body2"
              sx={{
                mt: 0.5,
                fontWeight: 600,
                color: inStock ? (product.stock <= 5 ? 'warning.main' : 'success.main') : 'error.main',
              }}
            >
              {inStock ? (product.stock <= 5 ? `Hurry, only ${product.stock} left!` : 'In stock') : 'Out of stock'}
            </Typography>
          </Box>

          {product.options?.map((opt) => (
            <Box key={opt.name}>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>
                {opt.name}:{' '}
                <Box component="span" sx={{ color: 'text.secondary', fontWeight: 500 }}>
                  {selected[opt.name] || 'Select'}
                </Box>
              </Typography>
              <ToggleButtonGroup
                exclusive
                value={selected[opt.name] || null}
                onChange={(_, v) => v && setSelected((s) => ({ ...s, [opt.name]: v }))}
                sx={{
                  flexWrap: 'wrap',
                  gap: 1,
                  '& .MuiToggleButtonGroup-grouped': {
                    border: '1.5px solid !important',
                    borderColor: 'divider !important',
                    borderRadius: '10px !important',
                    m: 0,
                  },
                }}
              >
                {opt.values.map((v) => (
                  <ToggleButton
                    key={v}
                    value={v}
                    sx={{
                      textTransform: 'none',
                      px: 2,
                      py: 0.75,
                      fontWeight: 600,
                      '&.Mui-selected': {
                        borderColor: 'primary.main !important',
                        bgcolor: 'primary.50',
                        color: 'primary.main',
                      },
                    }}
                  >
                    {v}
                  </ToggleButton>
                ))}
              </ToggleButtonGroup>
            </Box>
          ))}

          {isOwner ? (
            <Button component={RouterLink} to={`/seller/products/${product._id}/edit`} variant="contained" size="large">
              Edit this product
            </Button>
          ) : (
            <>
              <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                <Typography variant="subtitle2">Quantity</Typography>
                <Stack
                  direction="row"
                  sx={{ alignItems: 'center', border: 1, borderColor: 'divider', borderRadius: 3 }}
                >
                  <IconButton
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    disabled={qty <= 1}
                    aria-label="Decrease"
                  >
                    <RemoveRoundedIcon fontSize="small" />
                  </IconButton>
                  <Typography sx={{ width: 36, textAlign: 'center', fontWeight: 700 }}>{qty}</Typography>
                  <IconButton
                    onClick={() => setQty((q) => Math.min(product.stock, q + 1))}
                    disabled={qty >= product.stock}
                    aria-label="Increase"
                  >
                    <AddRoundedIcon fontSize="small" />
                  </IconButton>
                </Stack>
              </Stack>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                <Button
                  fullWidth
                  size="large"
                  variant="contained"
                  color="secondary"
                  startIcon={<BoltRoundedIcon />}
                  disabled={!buyable || busy}
                  onClick={() => add(true)}
                >
                  Buy it now
                </Button>
                <Button
                  fullWidth
                  size="large"
                  variant="contained"
                  startIcon={<ShoppingCartOutlinedIcon />}
                  disabled={!buyable || busy}
                  onClick={() => add(false)}
                >
                  Add to cart
                </Button>
              </Stack>
              <Stack direction="row" spacing={1.5}>
                <Button
                  fullWidth
                  variant="outlined"
                  onClick={() => toggleWishlist(product._id)}
                  startIcon={wished ? <FavoriteRoundedIcon color="error" /> : <FavoriteBorderRoundedIcon />}
                >
                  {wished ? 'Saved' : 'Wishlist'}
                </Button>
                <Button fullWidth variant="outlined" onClick={chat} startIcon={<ChatBubbleOutlineRoundedIcon />}>
                  Chat with seller
                </Button>
              </Stack>
            </>
          )}
        </Stack>

        {/* Seller + delivery panel */}
        <Stack spacing={2} sx={{ gridColumn: { md: '1 / -1', lg: 'auto' } }}>
          <Card sx={{ p: 2.5 }}>
            <Typography variant="overline" color="text.secondary">
              Sold by
            </Typography>
            <Stack
              component={RouterLink}
              to={`/shop/${shop.slug}`}
              direction="row"
              spacing={1.5}
              sx={{ alignItems: 'center', mt: 1, '&:hover .shop-name': { color: 'primary.main' } }}
            >
              <Avatar src={imgUrl(shop.logo)} sx={{ width: 52, height: 52, border: 1, borderColor: 'divider' }} />
              <Box sx={{ minWidth: 0 }}>
                <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                  <Typography className="shop-name" sx={{ fontWeight: 700 }} noWrap>
                    {shop.name}
                  </Typography>
                  {shop.isVerified && <VerifiedRoundedIcon color="primary" sx={{ fontSize: 18 }} />}
                </Stack>
                {shop.rating.count > 0 ? (
                  <Stars value={shop.rating.average} count={shop.rating.count} />
                ) : (
                  <Typography variant="caption" color="text.secondary">
                    New seller
                  </Typography>
                )}
              </Box>
            </Stack>
            <Stack
              direction="row"
              divider={<Divider orientation="vertical" flexItem />}
              sx={{ mt: 2, textAlign: 'center', bgcolor: '#F8FAFC', borderRadius: 3, py: 1.25 }}
            >
              <Box sx={{ flex: 1 }}>
                <Typography sx={{ fontWeight: 800 }}>{shop.totalSales}</Typography>
                <Typography variant="caption" color="text.secondary">
                  Sales
                </Typography>
              </Box>
              <Box sx={{ flex: 1 }}>
                <Typography sx={{ fontWeight: 800 }}>
                  {shop.rating.count ? `${Math.round((shop.rating.average / 5) * 100)}%` : '—'}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Positive
                </Typography>
              </Box>
              <Box sx={{ flex: 1 }}>
                <Typography sx={{ fontWeight: 800 }}>{new Date(shop.createdAt).getFullYear()}</Typography>
                <Typography variant="caption" color="text.secondary">
                  Since
                </Typography>
              </Box>
            </Stack>
            <Button component={RouterLink} to={`/shop/${shop.slug}`} fullWidth variant="outlined" sx={{ mt: 2 }}>
              Visit shop
            </Button>
          </Card>
          <Card sx={{ p: 2.5 }}>
            <Stack spacing={2}>
              <TrustRow
                icon={<PlaceOutlinedIcon />}
                title={`Ships from ${shop.city}`}
                text="Delivered by courier across Pakistan"
              />
              <TrustRow
                icon={<LocalShippingOutlinedIcon />}
                title={shop.shippingFee ? `Delivery ${formatPrice(shop.shippingFee)}` : 'Free delivery'}
                text="Track it from Placed to Delivered"
              />
              <TrustRow
                icon={<PaymentsOutlinedIcon />}
                title="Pay the seller directly"
                text={shop.paymentMethods.map((m) => PAYMENT_LABEL[m]).join(' · ')}
              />
              <TrustRow
                icon={<VerifiedUserOutlinedIcon />}
                title="Verified reviews"
                text="Only buyers who received it can review"
              />
            </Stack>
          </Card>
        </Stack>
      </Box>

      <Card sx={{ p: { xs: 2.5, md: 4 }, mt: 5 }}>
        <Typography variant="h5" sx={{ mb: 2 }}>
          About this item
        </Typography>
        <Typography sx={{ whiteSpace: 'pre-line', lineHeight: 1.8, color: 'text.primary' }}>
          {product.description || 'No description provided.'}
        </Typography>
      </Card>

      <Box sx={{ mt: 3 }}>
        <Reviews reviews={reviews} rating={product.rating} />
      </Box>

      {related.length > 0 && (
        <Box sx={{ mt: 6 }}>
          <SectionHeader title="You may also like" to={`/search?category=${product.category?.slug}`} />
          <ProductRow products={related} />
        </Box>
      )}
    </Container>
  );
}
