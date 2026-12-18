import { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Avatar,
  Box,
  Button,
  Card,
  IconButton,
  InputAdornment,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import PauseCircleOutlineRoundedIcon from '@mui/icons-material/PauseCircleOutlineRounded';
import PlayCircleOutlineRoundedIcon from '@mui/icons-material/PlayCircleOutlineRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import api, { errMsg } from '../../../api/client';
import { useFetch } from '../../../hooks/useFetch';
import { Empty, ErrorBox, FilterTabs, PageHeader, PageLoader, Pager, StatusChip } from '../../../components/ui';
import { formatPrice, imgUrl } from '../../../utils/format';
import { FULFILLMENT_META, PRODUCT_STATUS_META } from '../../../constants/labels';
import { ListingMeter } from '../SellerDashboardPage';
import { ERROR_CODE, PRODUCT_ACTION, PRODUCT_STATUS } from '../../../constants/enums';

export default function SellerProducts() {
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useFetch(
    `/seller/products?status=${status}&q=${encodeURIComponent(search)}&page=${page}`
  );
  const [busy, setBusy] = useState(null);

  const run = async (id, fn, confirmText) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(id);
    try {
      const { data: res } = await fn();
      toast.success(res.message);
      await reload(true);
    } catch (err) {
      const d = err.response?.data;
      toast.error(d?.code === ERROR_CODE.LISTING_LIMIT ? d.message : errMsg(err), { duration: d?.code ? 6000 : 3500 });
    } finally {
      setBusy(null);
    }
  };

  if (loading && !data) return <PageLoader />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  const { products, counts, listing } = data;
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const tabs = [
    { value: '', label: 'All', count: total },
    ...Object.entries(PRODUCT_STATUS_META).map(([value, s]) => ({ value, label: s.label, count: counts[value] || 0 })),
  ];

  const action = (title, icon, onClick, color) => (
    <Tooltip title={title}>
      <IconButton size="small" onClick={onClick} sx={{ color: color || 'text.secondary' }}>
        {icon}
      </IconButton>
    </Tooltip>
  );

  return (
    <Box>
      <PageHeader
        title="My products"
        subtitle="Add, edit, pause or remove your listings."
        actions={
          listing.canAdd ? (
            <Button component={RouterLink} to="/seller/products/new" variant="contained" startIcon={<AddRoundedIcon />}>
              Add product
            </Button>
          ) : (
            <Box sx={{ textAlign: 'right' }}>
              <Button variant="contained" disabled startIcon={<AddRoundedIcon />}>
                Add product
              </Button>
              <Typography variant="caption" color="error" sx={{ display: 'block', fontWeight: 700, mt: 0.5 }}>
                {listing.message}
              </Typography>
            </Box>
          )
        }
      />
      <Box sx={{ mb: 3 }}>
        <ListingMeter used={listing.used} limit={listing.limit} />
      </Box>

      <Card>
        <Stack direction={{ xs: 'column', md: 'row' }} sx={{ alignItems: { md: 'center' }, gap: 2, px: 2, pt: 1 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <FilterTabs
              tabs={tabs}
              value={status}
              onChange={(v) => {
                setStatus(v);
                setPage(1);
              }}
            />
          </Box>
          <Box
            component="form"
            onSubmit={(e) => {
              e.preventDefault();
              setSearch(q);
              setPage(1);
            }}
            sx={{ pb: { xs: 1, md: 0 } }}
          >
            <TextField
              size="small"
              placeholder="Search my products"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchRoundedIcon fontSize="small" />
                    </InputAdornment>
                  ),
                },
              }}
            />
          </Box>
        </Stack>

        {products.length === 0 ? (
          <Box sx={{ p: 3 }}>
            <Empty
              icon="📦"
              title="No products here"
              text={total ? 'Try another filter.' : 'Add your first product. It only takes a minute.'}
              action={
                !total && (
                  <Button component={RouterLink} to="/seller/products/new" variant="contained">
                    Add product
                  </Button>
                )
              }
            />
          </Box>
        ) : (
          <Box sx={{ overflowX: 'auto' }}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Product</TableCell>
                  <TableCell>Price</TableCell>
                  <TableCell>Stock</TableCell>
                  <TableCell>Sold</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {products.map((p) => (
                  <TableRow key={p._id} hover sx={{ opacity: busy === p._id ? 0.5 : 1 }}>
                    <TableCell>
                      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', minWidth: 260 }}>
                        <Avatar
                          variant="rounded"
                          src={imgUrl(p.images[0])}
                          sx={{ width: 52, height: 52, borderRadius: 2 }}
                        />
                        <Box sx={{ minWidth: 0 }}>
                          <Typography sx={{ fontWeight: 600, fontSize: 14 }} noWrap>
                            {p.title}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {p.category?.name}
                          </Typography>
                          {p.rejectionReason &&
                            [PRODUCT_STATUS.REJECTED, PRODUCT_STATUS.REMOVED].includes(p.status) && (
                              <Typography variant="caption" color="error" component="div">
                                Reason: {p.rejectionReason}
                              </Typography>
                            )}
                        </Box>
                      </Stack>
                    </TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>
                      <Typography sx={{ fontWeight: 700, fontSize: 14 }}>
                        {formatPrice(p.discountPrice || p.price)}
                      </Typography>
                      {p.discountPrice && (
                        <Typography variant="caption" color="text.secondary" sx={{ textDecoration: 'line-through' }}>
                          {formatPrice(p.price)}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell sx={{ fontWeight: 700, color: p.stock === 0 ? 'error.main' : 'inherit' }}>
                      {p.stock}
                    </TableCell>
                    <TableCell>{p.soldCount}</TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap', fontSize: 13 }}>
                      {FULFILLMENT_META[p.fulfillmentType]?.label}
                    </TableCell>
                    <TableCell>
                      <StatusChip map={PRODUCT_STATUS_META} value={p.status} />
                    </TableCell>
                    <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                      {action('View', <VisibilityOutlinedIcon fontSize="small" />, () =>
                        window.open(`/product/${p.slug}`, '_blank')
                      )}
                      {p.status !== PRODUCT_STATUS.REMOVED && (
                        <Tooltip title="Edit">
                          <IconButton size="small" component={RouterLink} to={`/seller/products/${p._id}/edit`}>
                            <EditOutlinedIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                      {[PRODUCT_STATUS.ACTIVE, PRODUCT_STATUS.PENDING].includes(p.status) &&
                        action('Pause', <PauseCircleOutlineRoundedIcon fontSize="small" />, () =>
                          run(p._id, () =>
                            api.patch(`/seller/products/${p._id}/status`, { action: PRODUCT_ACTION.PAUSE })
                          )
                        )}
                      {p.status === PRODUCT_STATUS.PAUSED &&
                        action(
                          'Activate',
                          <PlayCircleOutlineRoundedIcon fontSize="small" />,
                          () =>
                            run(p._id, () =>
                              api.patch(`/seller/products/${p._id}/status`, { action: PRODUCT_ACTION.ACTIVATE })
                            ),
                          'success.main'
                        )}
                      {action(
                        'Delete',
                        <DeleteOutlineRoundedIcon fontSize="small" />,
                        () =>
                          run(
                            p._id,
                            () => api.delete(`/seller/products/${p._id}`),
                            `Delete "${p.title}"? This cannot be undone.`
                          ),
                        'error.main'
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Box>
        )}
      </Card>
      <Pager page={data.page} pages={data.pages} onChange={setPage} />
    </Box>
  );
}
