import { useState } from 'react';
import { Link as RouterLink, useSearchParams } from 'react-router-dom';
import {
  Alert,
  AvatarGroup,
  Avatar,
  Box,
  Button,
  Card,
  CardActionArea,
  Container,
  Stack,
  Typography,
} from '@mui/material';
import { useFetch } from '../../hooks/useFetch';
import { Empty, ErrorBox, FilterTabs, PageLoader, Pager, StatusChip } from '../../components/ui';
import { formatDate, formatPrice, imgUrl } from '../../utils/format';
import { ORDER_STATUS_META, PAYMENT_LABEL } from '../../constants/labels';

const TABS = [
  { value: '', label: 'All' },
  ...Object.entries(ORDER_STATUS_META).map(([value, s]) => ({ value, label: s.label })),
];

export default function Orders() {
  const [params, setParams] = useSearchParams();
  const placed = params.get('placed');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useFetch(`/orders?status=${status}&page=${page}`);

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      {placed && (
        <Alert
          severity="success"
          variant="filled"
          onClose={() => setParams({})}
          sx={{ mb: 3, borderRadius: 4, py: 1.5 }}
        >
          <Typography sx={{ fontWeight: 700 }}>Thank you! Your order has been placed.</Typography>
          <Typography variant="body2">
            Order {placed.split(',').length > 1 ? 'numbers' : 'number'}: <b>{placed.split(',').join(', ')}</b>. The
            seller will confirm it shortly.
          </Typography>
        </Alert>
      )}

      <Typography variant="h4" sx={{ mb: 2 }}>
        My orders
      </Typography>
      <FilterTabs
        tabs={TABS}
        value={status}
        onChange={(v) => {
          setStatus(v);
          setPage(1);
        }}
      />

      <Box sx={{ mt: 3 }}>
        {loading && !data ? (
          <PageLoader />
        ) : error ? (
          <ErrorBox message={error} onRetry={reload} />
        ) : data.orders.length === 0 ? (
          <Empty
            icon="📦"
            title="No orders here yet"
            text="When you buy something, you can track it here."
            action={
              <Button component={RouterLink} to="/" variant="contained">
                Start shopping
              </Button>
            }
          />
        ) : (
          <Stack spacing={2}>
            {data.orders.map((o) => (
              <Card
                key={o._id}
                sx={{
                  transition: '.2s',
                  '&:hover': { boxShadow: (t) => t.customShadows.md, borderColor: 'transparent' },
                }}
              >
                <CardActionArea component={RouterLink} to={`/orders/${o._id}`} sx={{ p: 2.5 }}>
                  <Stack direction="row" sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 1.5, mb: 2 }}>
                    <Typography sx={{ fontWeight: 700 }}>#{o.orderNumber}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {formatDate(o.createdAt)}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      · {o.shop?.name}
                    </Typography>
                    <Box sx={{ ml: 'auto' }}>
                      <StatusChip map={ORDER_STATUS_META} value={o.status} />
                    </Box>
                  </Stack>
                  <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                    <AvatarGroup
                      max={3}
                      sx={{
                        '& .MuiAvatar-root': { width: 56, height: 56, borderRadius: 2.5, border: '2px solid #fff' },
                      }}
                    >
                      {o.items.map((i) => (
                        <Avatar key={i._id} variant="rounded" src={imgUrl(i.image)} />
                      ))}
                    </AvatarGroup>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography sx={{ fontWeight: 600 }} noWrap>
                        {o.items[0].title}
                        {o.items.length > 1 && ` + ${o.items.length - 1} more`}
                      </Typography>
                      <Typography variant="body2" color="text.secondary" noWrap>
                        {PAYMENT_LABEL[o.paymentMethod]}
                        {o.tracking?.trackingNumber && ` · Tracking #${o.tracking.trackingNumber}`}
                      </Typography>
                    </Box>
                    <Typography sx={{ fontWeight: 800, fontSize: 17 }}>{formatPrice(o.total)}</Typography>
                  </Stack>
                </CardActionArea>
              </Card>
            ))}
            <Pager page={data.page} pages={data.pages} onChange={setPage} />
          </Stack>
        )}
      </Box>
    </Container>
  );
}
