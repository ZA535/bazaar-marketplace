import { useState } from 'react';
import toast from 'react-hot-toast';
import {
  Box,
  Button,
  Card,
  Chip,
  FormControlLabel,
  IconButton,
  Stack,
  Switch,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import api, { errMsg } from '../../api/client';
import { useFetch } from '../../hooks/useFetch';
import ImageUploader from '../../components/ImageUploader';
import { Empty, ErrorBox, Modal, PageHeader, PageLoader, softChip } from '../../components/ui';

const EMPTY = {
  title: '',
  subtitle: '',
  image: '',
  link: '',
  buttonText: 'Shop now',
  bgColor: '#1e3a8a',
  sortOrder: 0,
  isActive: true,
};

export default function AdminBanners() {
  const { data, loading, error, reload } = useFetch('/admin/banners');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);

  if (loading) return <PageLoader />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;

  const open = (b) => {
    setEditing(b || 'new');
    setForm(b ? { ...EMPTY, ...b } : EMPTY);
  };
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const save = async (e) => {
    e.preventDefault();
    if (!form.image) return toast.error('Upload a banner image.');
    setBusy(true);
    try {
      const { data: res } =
        editing === 'new'
          ? await api.post('/admin/banners', form)
          : await api.put(`/admin/banners/${editing._id}`, form);
      toast.success(res.message);
      setEditing(null);
      reload(true);
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (b) => {
    if (!window.confirm('Delete this banner?')) return;
    try {
      await api.delete(`/admin/banners/${b._id}`);
      reload(true);
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  return (
    <Box>
      <PageHeader
        title="Homepage banners"
        subtitle="Offer slides shown at the top of the homepage."
        actions={
          <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={() => open(null)}>
            Add banner
          </Button>
        }
      />
      {data.banners.length === 0 ? (
        <Empty icon="🖼️" title="No banners" text="Add an offer banner for the homepage slider." />
      ) : (
        <Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } }}>
          {data.banners.map((b) => (
            <Card key={b._id}>
              <Box sx={{ position: 'relative', aspectRatio: '16 / 5', bgcolor: b.bgColor }}>
                <Box
                  component="img"
                  src={b.image}
                  alt=""
                  sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
                />
                <Box
                  sx={{
                    position: 'absolute',
                    inset: 0,
                    background: 'linear-gradient(90deg, rgba(8,15,40,.55), transparent 70%)',
                  }}
                />
                <Box sx={{ position: 'relative', p: 2.5, color: '#fff' }}>
                  <Typography sx={{ fontWeight: 800 }}>{b.title}</Typography>
                  <Typography variant="caption" sx={{ opacity: 0.9 }}>
                    {b.subtitle}
                  </Typography>
                </Box>
              </Box>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center', p: 1.5 }}>
                <Chip
                  size="small"
                  label={b.isActive ? 'Live' : 'Hidden'}
                  sx={softChip(b.isActive ? 'success' : 'default')}
                />
                <Typography variant="caption" color="text.secondary" noWrap sx={{ flex: 1 }}>
                  {b.link || 'No link'} · order {b.sortOrder}
                </Typography>
                <Tooltip title="Edit">
                  <IconButton size="small" onClick={() => open(b)}>
                    <EditOutlinedIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Delete">
                  <IconButton size="small" color="error" onClick={() => remove(b)}>
                    <DeleteOutlineRoundedIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </Stack>
            </Card>
          ))}
        </Box>
      )}

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? 'Add banner' : 'Edit banner'}
        maxWidth="sm"
      >
        <Stack component="form" onSubmit={save} spacing={2.5} sx={{ pt: 1 }}>
          <Box>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              Image (recommended 1600 × 500)
            </Typography>
            <ImageUploader
              single
              aspect="16 / 5"
              value={form.image ? [form.image] : []}
              onChange={(v) => setForm((f) => ({ ...f, image: v[0] || '' }))}
            />
          </Box>
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
            <TextField label="Title" value={form.title} onChange={set('title')} />
            <TextField label="Subtitle" value={form.subtitle} onChange={set('subtitle')} />
            <TextField label="Link" placeholder="/search?category=fashion" value={form.link} onChange={set('link')} />
            <TextField label="Button text" value={form.buttonText} onChange={set('buttonText')} />
          </Box>
          <Stack direction="row" spacing={2} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
            <TextField
              label="Background"
              type="color"
              value={form.bgColor}
              onChange={set('bgColor')}
              sx={{ width: 120 }}
            />
            <TextField
              label="Sort order"
              type="number"
              value={form.sortOrder}
              onChange={set('sortOrder')}
              sx={{ width: 120 }}
            />
            <FormControlLabel
              control={
                <Switch
                  checked={form.isActive}
                  onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
                />
              }
              label="Show on homepage"
            />
          </Stack>
          <Button type="submit" variant="contained" size="large" disabled={busy}>
            Save banner
          </Button>
        </Stack>
      </Modal>
    </Box>
  );
}
