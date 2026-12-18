import { useEffect, useState } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  ButtonBase,
  Card,
  Chip,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import api, { errMsg } from '../../../api/client';
import { useCached, useFetch } from '../../../hooks/useFetch';
import ImageUploader from '../../../components/ImageUploader';
import { ErrorBox, PageHeader, PageLoader } from '../../../components/ui';
import { discountPercent } from '../../../utils/format';
import { ERROR_CODE, FULFILLMENT_TYPE, LIMITS, PRODUCT_CONDITION, PRODUCT_STATUS } from '../../../constants/enums';
import { CONDITION_LABEL, FULFILLMENT_META } from '../../../constants/labels';
import CategorySection from './CategorySection';

const EMPTY = {
  title: '',
  category: '',
  condition: PRODUCT_CONDITION.NEW,
  price: '',
  discountPrice: '',
  stock: 1,
  fulfillmentType: FULFILLMENT_TYPE.OWN_STOCK,
  description: '',
  images: [],
  options: [],
};
const OPTION_PRESETS = ['Size', 'Color', 'Material', 'Storage', 'Style'];

function Section({ title, subtitle, children }) {
  return (
    <Card sx={{ p: { xs: 2.5, md: 3.5 } }}>
      <Typography variant="h6">{title}</Typography>
      {subtitle && (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
          {subtitle}
        </Typography>
      )}
      <Box sx={{ mt: 2.5 }}>{children}</Box>
    </Card>
  );
}

function TypeCard({ active, icon, title, text, onClick }) {
  return (
    <ButtonBase
      onClick={onClick}
      sx={{
        flex: 1,
        justifyContent: 'flex-start',
        gap: 1.5,
        p: 2,
        borderRadius: 3,
        textAlign: 'left',
        border: '1.5px solid',
        borderColor: active ? 'primary.main' : 'divider',
        bgcolor: active ? 'primary.50' : '#fff',
      }}
    >
      <Box sx={{ color: active ? 'primary.main' : 'text.secondary' }}>{icon}</Box>
      <Box sx={{ flex: 1 }}>
        <Typography sx={{ fontWeight: 700, fontSize: 14.5 }}>{title}</Typography>
        <Typography variant="caption" color="text.secondary">
          {text}
        </Typography>
      </Box>
      {active && <CheckCircleRoundedIcon color="primary" />}
    </ButtonBase>
  );
}

export default function ProductForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const meta = useCached('/meta');
  const existing = useFetch(editing ? `/seller/products/${id}` : null);
  const listing = useFetch(editing ? null : '/seller/products?limit=1');
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [limitHit, setLimitHit] = useState('');

  useEffect(() => {
    const p = existing.data?.product;
    if (!p) return;
    setForm({
      title: p.title,
      category: p.category,
      condition: p.condition,
      price: p.price,
      discountPrice: p.discountPrice ?? '',
      stock: p.stock,
      fulfillmentType: p.fulfillmentType,
      description: p.description,
      images: p.images,
      options: p.options.map((o) => ({ name: o.name, values: o.values })),
    });
  }, [existing.data]);

  if (editing && existing.loading) return <PageLoader />;
  if (editing && existing.error) return <ErrorBox message={existing.error} />;
  if (!editing && listing.loading) return <PageLoader />;

  const canAdd = editing || listing.data?.listing?.canAdd !== false;
  if (!canAdd || limitHit) {
    const l = listing.data?.listing;
    return (
      <Card sx={{ maxWidth: 560, mx: 'auto', mt: 4, p: 5, textAlign: 'center' }}>
        <Box
          sx={{
            width: 72,
            height: 72,
            mx: 'auto',
            borderRadius: '50%',
            display: 'grid',
            placeItems: 'center',
            bgcolor: 'warning.light',
            color: 'warning.main',
          }}
        >
          <LockOutlinedIcon fontSize="large" />
        </Box>
        <Typography variant="h5" sx={{ mt: 2 }}>
          You&apos;ve used all your free listings
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          {limitHit || `${l?.used} of ${l?.limit} active products are listed on the free plan.`}
        </Typography>
        <Chip
          label="Upgrade to list more - Coming Soon"
          color="secondary"
          sx={{ mt: 2.5, fontWeight: 800, px: 1, height: 34 }}
        />
        <Typography variant="body2" color="text.secondary" sx={{ mt: 2.5 }}>
          Pause or delete a product to free up a slot.
        </Typography>
        <Button component={RouterLink} to="/seller/products" variant="contained" sx={{ mt: 3 }}>
          Manage products
        </Button>
      </Card>
    );
  }

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const setOption = (i, patch) =>
    setForm((f) => ({ ...f, options: f.options.map((o, j) => (j === i ? { ...o, ...patch } : o)) }));
  const pct = discountPercent(Number(form.price), Number(form.discountPrice));
  const rejected = editing && existing.data?.product.status === PRODUCT_STATUS.REJECTED;

  const submit = async (e) => {
    e.preventDefault();
    if (!form.images.length) return toast.error('Add at least one photo.');
    if (!form.category) return toast.error('Choose a category for your product.');
    setSaving(true);
    const body = {
      ...form,
      price: Number(form.price),
      discountPrice: form.discountPrice === '' ? null : Number(form.discountPrice),
      stock: Number(form.stock),
      options: form.options
        .map((o) => ({ name: o.name.trim(), values: o.values }))
        .filter((o) => o.name && o.values.length),
    };
    try {
      const { data } = editing
        ? await api.put(`/seller/products/${id}`, body)
        : await api.post('/seller/products', body);
      toast.success(data.message, { duration: 5000 });
      navigate('/seller/products');
    } catch (err) {
      const d = err.response?.data;
      if (d?.code === ERROR_CODE.LISTING_LIMIT) setLimitHit(d.message);
      else toast.error(errMsg(err));
      setSaving(false);
    }
  };

  const rs = { input: { startAdornment: <InputAdornment position="start">Rs.</InputAdornment> } };

  return (
    <Box component="form" onSubmit={submit} sx={{ maxWidth: 980, mx: 'auto' }}>
      <PageHeader
        title={editing ? 'Edit product' : 'Add a product'}
        subtitle={
          !editing && meta?.requireProductApproval
            ? 'New products are reviewed by our team before they go live.'
            : 'Good photos and a clear title sell faster.'
        }
      />
      {rejected && (
        <Alert severity="error" sx={{ mb: 3 }}>
          Rejected: {existing.data.product.rejectionReason}. Fix the issue and save to send it for review again.
        </Alert>
      )}

      <Stack spacing={3}>
        <Section
          title="Photos"
          subtitle={`Up to ${LIMITS.PRODUCT_IMAGES_MAX} photos, ${LIMITS.UPLOAD_FILE_MB} MB each. The first one is the cover — change the order with the arrows.`}
        >
          <ImageUploader
            value={form.images}
            onChange={(images) => setForm((f) => ({ ...f, images }))}
            max={LIMITS.PRODUCT_IMAGES_MAX}
          />
        </Section>

        <CategorySection value={form.category} onChange={(category) => setForm((f) => ({ ...f, category }))} />

        <Section title="Details">
          <Stack spacing={2.5}>
            <TextField
              label="Title"
              required
              value={form.title}
              onChange={set('title')}
              placeholder="Brand, model, key feature (e.g. Wireless Earbuds Bluetooth 5.3 – Black)"
              helperText={`${form.title.length}/150`}
              slotProps={{ htmlInput: { minLength: 5, maxLength: 150 } }}
            />
            <Box>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>
                Condition
              </Typography>
              <ToggleButtonGroup
                exclusive
                color="primary"
                size="small"
                value={form.condition}
                onChange={(_, v) => v && setForm((f) => ({ ...f, condition: v }))}
              >
                {Object.entries(CONDITION_LABEL).map(([v, label]) => (
                  <ToggleButton key={v} value={v} sx={{ px: 2.5, textTransform: 'none', fontWeight: 600 }}>
                    {label}
                  </ToggleButton>
                ))}
              </ToggleButtonGroup>
            </Box>
            <TextField
              label="Description"
              multiline
              minRows={6}
              value={form.description}
              onChange={set('description')}
              placeholder="Material, size guide, what's in the box, warranty…"
              slotProps={{ htmlInput: { maxLength: 5000 } }}
            />
          </Stack>
        </Section>

        <Section title="Price & stock">
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' } }}>
            <TextField
              label="Price"
              type="number"
              required
              value={form.price}
              onChange={set('price')}
              slotProps={{ ...rs, htmlInput: { min: 1 } }}
            />
            <TextField
              label="Discount price (optional)"
              type="number"
              value={form.discountPrice}
              onChange={set('discountPrice')}
              helperText={pct > 0 ? `Buyers see ${pct}% off` : ' '}
              slotProps={{
                ...rs,
                htmlInput: { min: 0 },
                formHelperText: { sx: { color: 'success.main', fontWeight: 600 } },
              }}
            />
            <TextField
              label="Stock quantity"
              type="number"
              required
              value={form.stock}
              onChange={set('stock')}
              slotProps={{ htmlInput: { min: 0, step: 1 } }}
            />
          </Box>
          <Typography variant="subtitle2" sx={{ mt: 3, mb: 1.5 }}>
            Inventory type
          </Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
            <TypeCard
              active={form.fulfillmentType === FULFILLMENT_TYPE.OWN_STOCK}
              onClick={() => setForm((f) => ({ ...f, fulfillmentType: FULFILLMENT_TYPE.OWN_STOCK }))}
              icon={<Inventory2OutlinedIcon />}
              title={FULFILLMENT_META[FULFILLMENT_TYPE.OWN_STOCK].label}
              text="I have it and ship it myself"
            />
            <TypeCard
              active={form.fulfillmentType === FULFILLMENT_TYPE.DROPSHIPPING}
              onClick={() => setForm((f) => ({ ...f, fulfillmentType: FULFILLMENT_TYPE.DROPSHIPPING }))}
              icon={<LocalShippingOutlinedIcon />}
              title={FULFILLMENT_META[FULFILLMENT_TYPE.DROPSHIPPING].label}
              text="My supplier ships it to the buyer"
            />
          </Stack>
        </Section>

        <Section
          title="Variations (optional)"
          subtitle="Let buyers pick size, colour and more. Type a value and press Enter."
        >
          <Stack spacing={2}>
            {form.options.map((o, i) => (
              <Stack
                key={i}
                direction={{ xs: 'column', sm: 'row' }}
                spacing={1.5}
                sx={{ alignItems: { sm: 'flex-start' } }}
              >
                <Autocomplete
                  freeSolo
                  options={OPTION_PRESETS}
                  inputValue={o.name}
                  onInputChange={(_, v) => setOption(i, { name: v })}
                  sx={{ width: { sm: 200 } }}
                  renderInput={(p) => <TextField {...p} label="Name" placeholder="e.g. Size" />}
                />
                <Autocomplete
                  multiple
                  freeSolo
                  autoSelect
                  options={[]}
                  value={o.values}
                  onChange={(_, v) =>
                    setOption(i, {
                      values: [
                        ...new Set(
                          v
                            .flatMap((x) => String(x).split(','))
                            .map((x) => x.trim())
                            .filter(Boolean)
                        ),
                      ],
                    })
                  }
                  sx={{ flex: 1 }}
                  renderInput={(p) => (
                    <TextField {...p} label="Values" placeholder={o.values.length ? '' : 'e.g. S, M, L'} />
                  )}
                />
                <IconButton
                  onClick={() => setForm((f) => ({ ...f, options: f.options.filter((_, j) => j !== i) }))}
                  aria-label="Remove variation"
                  sx={{ mt: { sm: 1 } }}
                >
                  <DeleteOutlineRoundedIcon />
                </IconButton>
              </Stack>
            ))}
            {form.options.length < LIMITS.PRODUCT_OPTIONS_MAX && (
              <Box>
                <Button
                  variant="outlined"
                  startIcon={<AddRoundedIcon />}
                  onClick={() => setForm((f) => ({ ...f, options: [...f.options, { name: '', values: [] }] }))}
                >
                  Add variation
                </Button>
              </Box>
            )}
          </Stack>
        </Section>

        <Stack
          direction="row"
          spacing={1.5}
          sx={{
            position: 'sticky',
            bottom: 0,
            py: 2,
            px: 1,
            mx: -1,
            bgcolor: 'rgba(244,246,250,.92)',
            backdropFilter: 'blur(8px)',
            borderTop: 1,
            borderColor: 'divider',
            zIndex: 2,
          }}
        >
          <Button type="submit" variant="contained" size="large" disabled={saving} sx={{ px: 5 }}>
            {saving ? 'Saving…' : editing ? 'Save changes' : 'Publish product'}
          </Button>
          <Button component={RouterLink} to="/seller/products" size="large">
            Cancel
          </Button>
        </Stack>
      </Stack>
    </Box>
  );
}
