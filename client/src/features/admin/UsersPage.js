import { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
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
import api, { errMsg } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useFetch } from '../../hooks/useFetch';
import { UserAvatar } from '../../layouts/Header';
import { ErrorBox, FilterTabs, PageHeader, PageLoader, Pager, softChip } from '../../components/ui';
import { formatDate } from '../../utils/format';
import { ROLES } from '../../constants/enums';
import { ROLE_LABEL } from '../../constants/labels';

const ROLE_COLOR = { admin: 'error', seller: 'primary', buyer: 'default' };

export default function AdminUsers() {
  const { user: me } = useAuth();
  const [role, setRole] = useState('');
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useFetch(
    `/admin/users?role=${role}&page=${page}&q=${encodeURIComponent(search)}`
  );

  const update = async (u, body, confirmText) => {
    if (confirmText && !window.confirm(confirmText)) return;
    try {
      const { data: res } = await api.patch(`/admin/users/${u._id}`, body);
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
      <PageHeader title="Users" subtitle="Buyers, sellers and admins." />
      <Card>
        <Stack direction={{ xs: 'column', md: 'row' }} sx={{ alignItems: { md: 'center' }, gap: 2, px: 2, pt: 1 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <FilterTabs
              tabs={[
                { value: '', label: 'All' },
                ...Object.entries(ROLE_LABEL).map(([value, label]) => ({ value, label: `${label}s` })),
              ]}
              value={role}
              onChange={(v) => {
                setRole(v);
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
              placeholder="Name, email or phone"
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
                <TableCell>User</TableCell>
                <TableCell>Phone</TableCell>
                <TableCell>Role</TableCell>
                <TableCell>Shop</TableCell>
                <TableCell>Joined</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {data.users.map((u) => (
                <TableRow key={u._id} hover>
                  <TableCell>
                    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', minWidth: 220 }}>
                      <UserAvatar user={u} size={38} />
                      <Box sx={{ minWidth: 0 }}>
                        <Typography sx={{ fontWeight: 600, fontSize: 14 }} noWrap>
                          {u.name}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" noWrap component="div">
                          {u.email}
                        </Typography>
                      </Box>
                    </Stack>
                  </TableCell>
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>
                    {u.phone}
                    {!u.isPhoneVerified && (
                      <Typography variant="caption" color="warning.main" component="div">
                        Not verified
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      label={u.role}
                      sx={[{ textTransform: 'capitalize' }, softChip(ROLE_COLOR[u.role])]}
                    />
                  </TableCell>
                  <TableCell>
                    {u.shop ? (
                      <Typography
                        component={RouterLink}
                        to={`/shop/${u.shop.slug}`}
                        variant="body2"
                        sx={{ fontWeight: 600, color: 'primary.main' }}
                      >
                        {u.shop.name}
                      </Typography>
                    ) : (
                      '—'
                    )}
                  </TableCell>
                  <TableCell sx={{ whiteSpace: 'nowrap', color: 'text.secondary', fontSize: 13 }}>
                    {formatDate(u.createdAt)}
                  </TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      label={u.isBlocked ? 'Blocked' : 'Active'}
                      sx={softChip(u.isBlocked ? 'error' : 'success')}
                    />
                  </TableCell>
                  <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                    {String(u._id) !== String(me._id) && (
                      <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
                        {u.role !== ROLES.ADMIN ? (
                          <Button
                            size="small"
                            variant="outlined"
                            onClick={() =>
                              update(u, { role: ROLES.ADMIN }, `Make ${u.name} an admin? They will get full control.`)
                            }
                          >
                            Make admin
                          </Button>
                        ) : (
                          <Button
                            size="small"
                            variant="outlined"
                            onClick={() =>
                              update(
                                u,
                                { role: u.shop ? ROLES.SELLER : ROLES.BUYER },
                                `Remove admin rights from ${u.name}?`
                              )
                            }
                          >
                            Remove admin
                          </Button>
                        )}
                        <Button
                          size="small"
                          variant={u.isBlocked ? 'outlined' : 'contained'}
                          color={u.isBlocked ? 'primary' : 'error'}
                          onClick={() =>
                            update(
                              u,
                              { isBlocked: !u.isBlocked },
                              u.isBlocked
                                ? `Unblock ${u.name}?`
                                : `Block ${u.name}? They won't be able to log in and their shop will be hidden.`
                            )
                          }
                        >
                          {u.isBlocked ? 'Unblock' : 'Block'}
                        </Button>
                      </Stack>
                    )}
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
