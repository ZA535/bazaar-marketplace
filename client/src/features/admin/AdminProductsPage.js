import { useState } from 'react';
import { Link as RouterLink, useSearchParams } from 'react-router-dom';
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
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import StarRoundedIcon from '@mui/icons-material/StarRounded';
import StarBorderRoundedIcon from '@mui/icons-material/StarBorderRounded';
import BlockRoundedIcon from '@mui/icons-material/BlockRounded';
import api, { errMsg } from '../../api/client';
import { useFetch } from '../../hooks/useFetch';
import { Empty, ErrorBox, FilterTabs, Modal, PageHeader, PageLoader, Pager, StatusChip } from '../../components/ui';
import { formatDate, formatPrice, imgUrl } from '../../utils/format';
import { FULFILLMENT_META, PRODUCT_STATUS_META } from '../../constants/labels';
import { PRODUCT_ACTION, PRODUCT_STATUS } from '../../constants/enums';

export default function AdminProducts() {
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || '';
  const page = Number(params.get('page')) || 1;
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const { data, loading, error, reload } = useFetch(
    `/admin/products?status=${status}&page=${page}&q=${encodeURIComponent(search)}`
  );
  const [busy, setBusy] = useState(null);
  const [ask, setAsk] = useState(null); // { product, action, title }
  const [reason, setReason] = useState('');

  const run = async (p, path, body) => {
    setBusy(p._id);
    try {
      const { data: res } = await api.patch(`/admin/products/${p._id}/${path}`, body);
      toast.success(res.message);
      setAsk(null);
      setReason('');
      await reload(true);
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(null);
    }
  };

  if (loading && !data) return <PageLoader />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  const { products, counts } = data;
  const tabs = [
    { value: '', label: 'All', count: Object.values(counts).reduce((a, b) => a + b, 0) },
    ...Object.entries(PRODUCT_STATUS_META).map(([value, s]) => ({ value, label: s.label, count: counts[value] || 0 })),
  ];
  const tip = (title, node) => <Tooltip title={title}>{node}</Tooltip>;

  return (
    <Box>
      <PageHeader
        title="Products & approvals"
        subtitle="Approve new listings, remove bad ones and pick homepage features."
      />
      <Card>
        <Stack direction={{ xs: 'column', md: 'row' }} sx={{ alignItems: { md: 'center' }, gap: 2, px: 2, pt: 1 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <FilterTabs tabs={tabs} value={status} onChange={(v) => setParams(v ? { status: v } : {})} />
          </Box>
          <Box
            component="form"
            onSubmit={(e) => {
              e.preventDefault();
              setSearch(q);
            }}
            sx={{ pb: { xs: 1, md: 0 } }}
          >
            <TextField
              size="small"
              placeholder="Search title"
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
              icon="✅"
              title="Nothing here"
              text={status === PRODUCT_STATUS.PENDING ? 'No products are waiting for approval.' : 'No products match.'}
            />
          </Box>
        ) : (
          <Box sx={{ overflowX: 'auto' }}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Product</TableCell>
                  <TableCell>Shop</TableCell>
                  <TableCell>Price</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Added</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {products.map((p) => (
                  <TableRow key={p._id} hover sx={{ opacity: busy === p._id ? 0.5 : 1 }}>
                    <TableCell>
                      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', minWidth: 280 }}>
                        <Avatar
                          variant="rounded"
                          src={imgUrl(p.images[0])}
                          sx={{ width: 52, height: 52, borderRadius: 2 }}
                        />
                        <Box sx={{ minWidth: 0 }}>
                          <Typography sx={{ fontWeight: 600, fontSize: 14 }} noWrap>
                            {p.title}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" sx={{ textTransform: 'capitalize' }}>
                            {p.category?.name} · {p.condition} · stock {p.stock}
                          </Typography>
                          {p.rejectionReason && (
                            <Typography variant="caption" color="error" component="div">
                              {p.rejectionReason}
                            </Typography>
                          )}
                        </Box>
                      </Stack>
                    </TableCell>
                    <TableCell>
                      <Typography
                        component={RouterLink}
                        to={`/shop/${p.shop?.slug}`}
                        variant="body2"
                        sx={{ fontWeight: 600, color: 'primary.main' }}
                      >
                        {p.shop?.name}
                      </Typography>
                    </TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap', fontWeight: 700 }}>
                      {formatPrice(p.discountPrice || p.price)}
                    </TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap', fontSize: 13 }}>
                      {FULFILLMENT_META[p.fulfillmentType]?.label}
                    </TableCell>
                    <TableCell>
                      <StatusChip map={PRODUCT_STATUS_META} value={p.status} />
                      {p.isFeatured && (
                        <Typography
                          variant="caption"
                          sx={{ display: 'block', color: 'secondary.dark', fontWeight: 700, mt: 0.5 }}
                        >
                          ★ Featured
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap', color: 'text.secondary', fontSize: 13 }}>
                      {formatDate(p.createdAt)}
                    </TableCell>
                    <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                      {tip(
                        'Preview',
                        <IconButton size="small" onClick={() => window.open(`/product/${p.slug}`, '_blank')}>
                          <VisibilityOutlinedIcon fontSize="small" />
                        </IconButton>
                      )}
                      {![PRODUCT_STATUS.ACTIVE, PRODUCT_STATUS.PAUSED].includes(p.status) &&
                        tip(
                          'Approve',
                          <IconButton
                            size="small"
                            color="success"
                            onClick={() => run(p, 'status', { action: PRODUCT_ACTION.APPROVE })}
                          >
                            <CheckRoundedIcon fontSize="small" />
                          </IconButton>
                        )}
                      {p.status === PRODUCT_STATUS.PENDING &&
                        tip(
                          'Reject',
                          <IconButton
                            size="small"
                            color="error"
                            onClick={() =>
                              setAsk({ product: p, action: PRODUCT_ACTION.REJECT, title: 'Reject product' })
                            }
                          >
                            <CloseRoundedIcon fontSize="small" />
                          </IconButton>
                        )}
                      {p.status === PRODUCT_STATUS.ACTIVE &&
                        tip(
                          p.isFeatured ? 'Remove from Featured' : 'Feature on homepage',
                          <IconButton
                            size="small"
                            onClick={() => run(p, 'feature', { isFeatured: !p.isFeatured })}
                            sx={{ color: 'secondary.dark' }}
                          >
                            {p.isFeatured ? (
                              <StarRoundedIcon fontSize="small" />
                            ) : (
                              <StarBorderRoundedIcon fontSize="small" />
                            )}
                          </IconButton>
                        )}
                      {p.status !== PRODUCT_STATUS.REMOVED &&
                        tip(
                          'Remove listing',
                          <IconButton
                            size="small"
                            color="error"
                            onClick={() =>
                              setAsk({ product: p, action: PRODUCT_ACTION.REMOVE, title: 'Remove listing' })
                            }
                          >
                            <BlockRoundedIcon fontSize="small" />
                          </IconButton>
                        )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Box>
        )}
      </Card>
      <Pager
        page={data.page}
        pages={data.pages}
        onChange={(p) => setParams({ ...(status ? { status } : {}), page: String(p) })}
      />

      <Modal open={Boolean(ask)} onClose={() => setAsk(null)} title={ask?.title}>
        {ask && (
          <Stack
            component="form"
            spacing={2.5}
            sx={{ pt: 1 }}
            onSubmit={(e) => {
              e.preventDefault();
              run(ask.product, 'status', { action: ask.action, reason });
            }}
          >
            <Typography color="text.secondary">{ask.product.title}</Typography>
            <TextField
              label="Reason (the seller will see this)"
              multiline
              minRows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Photos are unclear / prohibited item"
            />
            <Button type="submit" variant="contained" color="error" size="large">
              {ask.action === PRODUCT_ACTION.REJECT ? 'Reject product' : 'Remove listing'}
            </Button>
          </Stack>
        )}
      </Modal>
    </Box>
  );
}
