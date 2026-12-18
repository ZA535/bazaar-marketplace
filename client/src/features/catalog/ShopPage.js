import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  Container,
  Divider,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import VerifiedRoundedIcon from '@mui/icons-material/VerifiedRounded';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import ChatBubbleOutlineRoundedIcon from '@mui/icons-material/ChatBubbleOutlineRounded';
import api, { errMsg } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useFetch } from '../../hooks/useFetch';
import { ProductGrid } from './ProductCard';
import { Empty, ErrorBox, PageLoader, Pager, Stars } from '../../components/ui';
import { formatDate, imgUrl } from '../../utils/format';
import { SHOP_STATUS } from '../../constants/enums';

function Stat({ value, label }) {
  return (
    <Box sx={{ flex: 1, textAlign: 'center', py: 1 }}>
      <Typography sx={{ fontWeight: 800, fontSize: 20 }}>{value}</Typography>
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
    </Box>
  );
}

export default function ShopPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user, requireLogin } = useAuth();
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState('newest');
  const { data, loading, error, reload } = useFetch(`/shops/${slug}`);
  const shopId = data?.shop?._id;
  const products = useFetch(shopId ? `/products?shop=${shopId}&page=${page}&sort=${sort}&limit=20` : null);

  if (loading) return <PageLoader />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  const { shop, productCount, reviews } = data;
  const isOwner = user && String(user._id) === String(shop.owner._id);

  const chat = async () => {
    if (!requireLogin()) return;
    try {
      const { data: res } = await api.post('/chat/conversations', { shopId: shop._id });
      navigate(`/messages/${res.conversation._id}`);
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  return (
    <Box>
      <Box
        sx={{
          height: { xs: 150, md: 240 },
          background: shop.banner
            ? `center/cover no-repeat url(${shop.banner})`
            : 'radial-gradient(circle at 80% 30%, rgba(255,176,32,.35), transparent 40%), linear-gradient(120deg,#0B1B3F,#2A5BE0)',
        }}
      />
      <Container maxWidth="xl">
        <Card
          sx={{
            mt: { xs: -6, md: -8 },
            p: { xs: 2.5, md: 3.5 },
            position: 'relative',
            boxShadow: (t) => t.customShadows.md,
            border: 0,
          }}
        >
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={3} sx={{ alignItems: { md: 'center' } }}>
            <Avatar
              src={imgUrl(shop.logo)}
              sx={{
                width: { xs: 84, md: 112 },
                height: { xs: 84, md: 112 },
                border: '4px solid #fff',
                boxShadow: (t) => t.customShadows.md,
                mt: { xs: -7, md: -10 },
              }}
            />
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <Typography variant="h4">{shop.name}</Typography>
                {shop.isVerified && <VerifiedRoundedIcon color="primary" />}
              </Stack>
              <Stack
                direction="row"
                spacing={2}
                sx={{ mt: 1, flexWrap: 'wrap', rowGap: 1, alignItems: 'center', color: 'text.secondary' }}
              >
                {shop.rating.count > 0 ? (
                  <Stars value={shop.rating.average} count={shop.rating.count} showValue />
                ) : (
                  <Typography variant="body2">New seller</Typography>
                )}
                <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                  <PlaceOutlinedIcon fontSize="small" />
                  <Typography variant="body2">{shop.city}</Typography>
                </Stack>
                <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                  <CalendarMonthOutlinedIcon fontSize="small" />
                  <Typography variant="body2">Since {formatDate(shop.createdAt)}</Typography>
                </Stack>
              </Stack>
              {shop.description && (
                <Typography sx={{ mt: 1.5, maxWidth: 760 }} color="text.secondary">
                  {shop.description}
                </Typography>
              )}
            </Box>
            <Stack spacing={1.5} sx={{ minWidth: { md: 260 } }}>
              <Stack
                direction="row"
                divider={<Divider orientation="vertical" flexItem />}
                sx={{ bgcolor: '#F8FAFC', borderRadius: 3 }}
              >
                <Stat value={productCount} label="Products" />
                <Stat value={shop.totalSales} label="Sales" />
                <Stat value={shop.rating.count} label="Reviews" />
              </Stack>
              {!isOwner && (
                <Button variant="contained" startIcon={<ChatBubbleOutlineRoundedIcon />} onClick={chat}>
                  Contact seller
                </Button>
              )}
            </Stack>
          </Stack>
        </Card>

        {shop.status === SHOP_STATUS.SUSPENDED && (
          <Alert severity="error" sx={{ mt: 2 }}>
            This shop is suspended and hidden from buyers.
          </Alert>
        )}

        <Box
          sx={{
            mt: 5,
            display: 'grid',
            gap: 4,
            gridTemplateColumns: { xs: '1fr', lg: '1fr 320px' },
            alignItems: 'start',
          }}
        >
          <Box>
            <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
              <Typography variant="h5">All products</Typography>
              <TextField
                select
                size="small"
                label="Sort by"
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value);
                  setPage(1);
                }}
                sx={{ minWidth: 180 }}
              >
                <MenuItem value="newest">Newest</MenuItem>
                <MenuItem value="best_selling">Best selling</MenuItem>
                <MenuItem value="price_asc">Price: low to high</MenuItem>
                <MenuItem value="price_desc">Price: high to low</MenuItem>
              </TextField>
            </Stack>
            {products.loading && !products.data ? (
              <PageLoader />
            ) : products.data?.products.length ? (
              <>
                <ProductGrid products={products.data.products} />
                <Pager page={products.data.page} pages={products.data.pages} onChange={setPage} />
              </>
            ) : (
              <Empty icon="📦" title="No products yet" text="This seller hasn't listed anything yet." />
            )}
          </Box>
          <Box>
            <Typography variant="h5" sx={{ mb: 2 }}>
              Recent reviews
            </Typography>
            {reviews.length === 0 ? (
              <Typography color="text.secondary">No reviews yet.</Typography>
            ) : (
              <Stack spacing={1.5}>
                {reviews.map((r) => (
                  <Card key={r._id} sx={{ p: 2 }}>
                    <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                      <Stars value={r.sellerRating} />
                      <Typography variant="caption" color="text.secondary">
                        {formatDate(r.createdAt)}
                      </Typography>
                    </Stack>
                    {r.comment && (
                      <Typography variant="body2" sx={{ mt: 1 }}>
                        “{r.comment}”
                      </Typography>
                    )}
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                      {r.buyer?.name} · {r.product?.title}
                    </Typography>
                  </Card>
                ))}
              </Stack>
            )}
          </Box>
        </Box>
      </Container>
    </Box>
  );
}
