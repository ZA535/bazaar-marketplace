import { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Avatar,
  Box,
  Button,
  Card,
  Chip,
  InputAdornment,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import VerifiedRoundedIcon from '@mui/icons-material/VerifiedRounded';
import api, { errMsg } from '../../api/client';
import { useFetch } from '../../hooks/useFetch';
import { ErrorBox, FilterTabs, PageHeader, PageLoader, Pager, Stars, softChip } from '../../components/ui';
import { formatDate, imgUrl } from '../../utils/format';
import { SHOP_STATUS } from '../../constants/enums';
import { SHOP_STATUS_META } from '../../constants/labels';

export default function AdminShops() {
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useFetch(
    `/admin/shops?status=${status}&page=${page}&q=${encodeURIComponent(search)}`
  );

  const update = async (s, body, confirmText) => {
    if (confirmText && !window.confirm(confirmText)) return;
    try {
      const { data: res } = await api.patch(`/admin/shops/${s._id}`, body);
      toast.success(res.message);
      reload(true);
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  if (loading && !data) return <PageLoader />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;

  return (
    <Box>
      <PageHeader title="Shops" subtitle="Verify trusted sellers or suspend problem shops." />
      <Card>
        <Stack direction={{ xs: 'column', md: 'row' }} sx={{ alignItems: { md: 'center' }, gap: 2, px: 2, pt: 1 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <FilterTabs
              tabs={[
                { value: '', label: 'All' },
                ...Object.entries(SHOP_STATUS_META).map(([value, s]) => ({ value, label: s.label })),
              ]}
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
              placeholder="Shop name"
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
        <Box sx={{ overflowX: 'auto' }}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Shop</TableCell>
                <TableCell>Owner</TableCell>
                <TableCell>City</TableCell>
                <TableCell>Products</TableCell>
                <TableCell>Rating</TableCell>
                <TableCell>Created</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {data.shops.map((s) => (
                <TableRow key={s._id} hover>
                  <TableCell>
                    <Stack
                      component={RouterLink}
                      to={`/shop/${s.slug}`}
                      direction="row"
                      spacing={1.5}
                      sx={{ alignItems: 'center', minWidth: 200, '&:hover p': { color: 'primary.main' } }}
                    >
                      <Avatar src={imgUrl(s.logo)} sx={{ width: 40, height: 40 }} />
                      <Typography sx={{ fontWeight: 600, fontSize: 14 }}>{s.name}</Typography>
                      {s.isVerified && <VerifiedRoundedIcon color="primary" sx={{ fontSize: 18 }} />}
                    </Stack>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">{s.owner?.name}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {s.owner?.phone}
                    </Typography>
                  </TableCell>
                  <TableCell>{s.city}</TableCell>
                  <TableCell>{s.productCount}</TableCell>
                  <TableCell>
                    {s.rating.count ? <Stars value={s.rating.average} count={s.rating.count} /> : '—'}
                  </TableCell>
                  <TableCell sx={{ whiteSpace: 'nowrap', color: 'text.secondary', fontSize: 13 }}>
                    {formatDate(s.createdAt)}
                  </TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      label={SHOP_STATUS_META[s.status]?.label}
                      sx={softChip(SHOP_STATUS_META[s.status]?.color)}
                    />
                  </TableCell>
                  <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                    <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
                      <Button size="small" variant="outlined" onClick={() => update(s, { isVerified: !s.isVerified })}>
                        {s.isVerified ? 'Unverify' : 'Verify'}
                      </Button>
                      {s.status === SHOP_STATUS.ACTIVE ? (
                        <Button
                          size="small"
                          variant="contained"
                          color="error"
                          onClick={() =>
                            update(
                              s,
                              { status: SHOP_STATUS.SUSPENDED },
                              `Suspend ${s.name}? All its products will be hidden.`
                            )
                          }
                        >
                          Suspend
                        </Button>
                      ) : (
                        <Button
                          size="small"
                          variant="contained"
                          onClick={() => update(s, { status: SHOP_STATUS.ACTIVE })}
                        >
                          Reactivate
                        </Button>
                      )}
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>
      </Card>
      <Pager page={data.page} pages={data.pages} onChange={setPage} />
    </Box>
  );
}
