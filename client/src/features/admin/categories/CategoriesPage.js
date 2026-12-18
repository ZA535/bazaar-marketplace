import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Box,
  Button,
  Card,
  Chip,
  FormControlLabel,
  IconButton,
  MenuItem,
  Stack,
  Switch,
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
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import SubdirectoryArrowRightRoundedIcon from '@mui/icons-material/SubdirectoryArrowRightRounded';
import api, { errMsg } from '../../../api/client';
import { clearCache, useFetch } from '../../../hooks/useFetch';
import ImageUploader from '../../../components/ImageUploader';
import { ErrorBox, FilterTabs, Modal, PageHeader, PageLoader, softChip } from '../../../components/ui';
import { CATEGORY_STATUS } from '../../../constants/enums';
import CategoryRequests from './CategoryRequests';

const EMPTY = { name: '', icon: '🛍️', image: '', parent: '', sortOrder: 0, isActive: true };
const NEW = 'new'; // editing state for "Add category"
const TAB = { CATEGORIES: 'categories', REQUESTS: 'requests' };

export default function AdminCategories() {
  const { data, loading, error, reload } = useFetch('/admin/categories');
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === TAB.REQUESTS ? TAB.REQUESTS : TAB.CATEGORIES;
  const [editing, setEditing] = useState(null); // null | NEW | category
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);

  if (loading) return <PageLoader />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  const all = data.categories.filter((c) => c.status === CATEGORY_STATUS.APPROVED);
  const requests = data.categories
    .filter((c) => c.requestedBy && c.status !== CATEGORY_STATUS.APPROVED)
    .sort(
      (a, b) =>
        (a.status === CATEGORY_STATUS.PENDING ? -1 : 1) - (b.status === CATEGORY_STATUS.PENDING ? -1 : 1) ||
        new Date(b.createdAt) - new Date(a.createdAt)
    );
  const pendingCount = requests.filter((c) => c.status === CATEGORY_STATUS.PENDING).length;
  const parents = all.filter((c) => !c.parent);
  const ordered = parents.flatMap((p) => [p, ...all.filter((c) => c.parent?._id === p._id)]);

  const open = (c) => {
    setEditing(c || NEW);
    setForm(
      c
        ? {
            name: c.name,
            icon: c.icon,
            image: c.image,
            parent: c.parent?._id || '',
            sortOrder: c.sortOrder,
            isActive: c.isActive,
          }
        : EMPTY
    );
  };

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const body = { ...form, parent: form.parent || null };
      const { data: res } =
        editing === NEW
          ? await api.post('/admin/categories', body)
          : await api.put(`/admin/categories/${editing._id}`, body);
      toast.success(res.message);
      clearCache('/categories');
      setEditing(null);
      reload(true);
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (c) => {
    if (!window.confirm(`Delete "${c.name}"?`)) return;
    try {
      const { data: res } = await api.delete(`/admin/categories/${c._id}`);
      toast.success(res.message);
      clearCache('/categories');
      reload(true);
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <Box>
      <PageHeader
        title="Categories"
        subtitle="Two levels: category › sub-category. Sellers choose these in the Category section of the product form."
        actions={
          <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={() => open(null)}>
            Add category
          </Button>
        }
      />
      <Card sx={{ mb: 2.5 }}>
        <FilterTabs
          tabs={[
            { value: TAB.CATEGORIES, label: 'All categories', count: all.length },
            { value: TAB.REQUESTS, label: 'Seller requests', count: pendingCount },
          ]}
          value={tab}
          onChange={(v) => setParams(v === TAB.REQUESTS ? { tab: v } : {})}
        />
      </Card>
      {tab === TAB.REQUESTS ? (
        <CategoryRequests requests={requests} onChanged={() => reload(true)} />
      ) : (
        <Card>
          <Box sx={{ overflowX: 'auto' }}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Category</TableCell>
                  <TableCell>Products</TableCell>
                  <TableCell>Order</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {ordered.map((c) => (
                  <TableRow key={c._id} hover>
                    <TableCell>
                      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', pl: c.parent ? 4 : 0 }}>
                        {c.parent ? (
                          <SubdirectoryArrowRightRoundedIcon fontSize="small" sx={{ color: 'text.disabled' }} />
                        ) : (
                          <Box sx={{ fontSize: 22 }}>{c.icon}</Box>
                        )}
                        <Typography sx={{ fontWeight: c.parent ? 500 : 700 }}>{c.name}</Typography>
                      </Stack>
                    </TableCell>
                    <TableCell>{c.productCount}</TableCell>
                    <TableCell>{c.sortOrder}</TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={c.isActive ? 'Visible' : 'Hidden'}
                        sx={softChip(c.isActive ? 'success' : 'default')}
                      />
                    </TableCell>
                    <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                      <Tooltip title="Edit">
                        <IconButton size="small" onClick={() => open(c)}>
                          <EditOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete">
                        <IconButton size="small" color="error" onClick={() => remove(c)}>
                          <DeleteOutlineRoundedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Box>
        </Card>
      )}

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing === NEW ? 'Add category' : 'Edit category'}
      >
        <Stack component="form" onSubmit={save} spacing={2.5} sx={{ pt: 1 }}>
          <Stack direction="row" spacing={1.5}>
            <TextField label="Name" required value={form.name} onChange={set('name')} sx={{ flex: 1 }} />
            <TextField
              label="Emoji"
              value={form.icon}
              onChange={set('icon')}
              sx={{ width: 96, '& input': { textAlign: 'center', fontSize: 20 } }}
              slotProps={{ htmlInput: { maxLength: 8 } }}
            />
          </Stack>
          <TextField select label="Parent" value={form.parent} onChange={set('parent')}>
            <MenuItem value="">None (top-level)</MenuItem>
            {parents
              .filter((p) => editing === NEW || p._id !== editing?._id)
              .map((p) => (
                <MenuItem key={p._id} value={p._id}>
                  {p.icon} {p.name}
                </MenuItem>
              ))}
          </TextField>
          <Box>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              Image (optional, replaces the emoji on the homepage)
            </Typography>
            <ImageUploader
              single
              columns="120px"
              value={form.image ? [form.image] : []}
              onChange={(v) => setForm((f) => ({ ...f, image: v[0] || '' }))}
            />
          </Box>
          <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
            <TextField
              label="Sort order"
              type="number"
              value={form.sortOrder}
              onChange={set('sortOrder')}
              sx={{ width: 130 }}
            />
            <FormControlLabel
              control={
                <Switch
                  checked={form.isActive}
                  onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
                />
              }
              label="Visible to buyers"
            />
          </Stack>
          <Button type="submit" variant="contained" size="large" disabled={busy}>
            Save
          </Button>
        </Stack>
      </Modal>
    </Box>
  );
}
