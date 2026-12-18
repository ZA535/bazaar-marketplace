import { useEffect, useState } from 'react';
import { Link as RouterLink, useSearchParams } from 'react-router-dom';
import {
  Box,
  Breadcrumbs,
  Button,
  Card,
  Chip,
  Collapse,
  Container,
  Divider,
  Drawer,
  FormControlLabel,
  IconButton,
  List,
  ListItemButton,
  ListItemText,
  MenuItem,
  Radio,
  RadioGroup,
  Rating,
  Skeleton,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import TuneRoundedIcon from '@mui/icons-material/TuneRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import { useCached, useFetch } from '../../hooks/useFetch';
import { ProductGrid } from './ProductCard';
import { Empty, ErrorBox, Pager } from '../../components/ui';
import { CONDITION_LABEL } from '../../constants/labels';

const SORTS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'best_selling', label: 'Best selling' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'rating', label: 'Top rated' },
];

function FilterBlock({ title, children }) {
  return (
    <Box sx={{ py: 2 }}>
      <Typography variant="subtitle2" sx={{ mb: 1.25, fontWeight: 700 }}>
        {title}
      </Typography>
      {children}
    </Box>
  );
}

function Filters({ params, set, categories, cities, onClose }) {
  const [min, setMin] = useState(params.get('minPrice') || '');
  const [max, setMax] = useState(params.get('maxPrice') || '');
  useEffect(() => {
    setMin(params.get('minPrice') || '');
    setMax(params.get('maxPrice') || '');
  }, [params]);
  const active = params.get('category') || '';

  const catItem = (c, depth = 0) => (
    <ListItemButton
      key={c._id}
      selected={active === c.slug}
      onClick={() => set({ category: c.slug })}
      sx={{ py: 0.6, pl: 1 + depth * 2.5, '&.Mui-selected': { color: 'primary.main', bgcolor: 'primary.50' } }}
    >
      <ListItemText
        primary={depth ? c.name : `${c.icon}  ${c.name}`}
        slotProps={{ primary: { sx: { fontSize: 14, fontWeight: active === c.slug ? 700 : 500 } } }}
      />
    </ListItemButton>
  );

  return (
    <Box>
      {onClose && (
        <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
          <Typography variant="h6">Filters</Typography>
          <IconButton onClick={onClose} aria-label="Close filters">
            <CloseRoundedIcon />
          </IconButton>
        </Stack>
      )}
      <FilterBlock title="Category">
        <List dense disablePadding>
          <ListItemButton
            selected={!active}
            onClick={() => set({ category: '' })}
            sx={{ py: 0.6, pl: 1, '&.Mui-selected': { color: 'primary.main', bgcolor: 'primary.50' } }}
          >
            <ListItemText
              primary="All categories"
              slotProps={{ primary: { sx: { fontSize: 14, fontWeight: !active ? 700 : 500 } } }}
            />
          </ListItemButton>
          {categories.map((c) => (
            <Box key={c._id}>
              {catItem(c)}
              <Collapse in={active === c.slug || c.children.some((ch) => ch.slug === active)}>
                {c.children.map((ch) => catItem(ch, 1))}
              </Collapse>
            </Box>
          ))}
        </List>
      </FilterBlock>
      <Divider />
      <FilterBlock title="Price (Rs.)">
        <Stack
          component="form"
          direction="row"
          spacing={1}
          onSubmit={(e) => {
            e.preventDefault();
            set({ minPrice: min, maxPrice: max });
          }}
        >
          <TextField
            size="small"
            type="number"
            placeholder="Min"
            value={min}
            onChange={(e) => setMin(e.target.value)}
          />
          <TextField
            size="small"
            type="number"
            placeholder="Max"
            value={max}
            onChange={(e) => setMax(e.target.value)}
          />
          <Button type="submit" variant="outlined" sx={{ minWidth: 0, px: 1.5 }}>
            Go
          </Button>
        </Stack>
      </FilterBlock>
      <Divider />
      <FilterBlock title="Seller location">
        <TextField
          select
          size="small"
          fullWidth
          value={params.get('city') || ''}
          onChange={(e) => set({ city: e.target.value })}
        >
          <MenuItem value="">Anywhere in Pakistan</MenuItem>
          {cities.map((c) => (
            <MenuItem key={c} value={c}>
              {c}
            </MenuItem>
          ))}
        </TextField>
      </FilterBlock>
      <Divider />
      <FilterBlock title="Customer rating">
        <RadioGroup value={params.get('rating') || ''} onChange={(e) => set({ rating: e.target.value })}>
          {['4', '3', ''].map((r) => (
            <FormControlLabel
              key={r}
              value={r}
              control={<Radio size="small" />}
              label={
                r ? (
                  <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                    <Rating value={Number(r)} readOnly size="small" />
                    <Typography variant="body2">& up</Typography>
                  </Stack>
                ) : (
                  <Typography variant="body2">Any rating</Typography>
                )
              }
            />
          ))}
        </RadioGroup>
      </FilterBlock>
      <Divider />
      <FilterBlock title="Condition">
        <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1 }}>
          {[['', 'Any'], ...Object.entries(CONDITION_LABEL)].map(([v, l]) => {
            const on = (params.get('condition') || '') === v;
            return (
              <Chip
                key={v}
                label={l}
                clickable
                onClick={() => set({ condition: v })}
                color={on ? 'primary' : 'default'}
                variant={on ? 'filled' : 'outlined'}
              />
            );
          })}
        </Stack>
      </FilterBlock>
    </Box>
  );
}

export default function Search() {
  const [params, setParams] = useSearchParams();
  const [drawer, setDrawer] = useState(false);
  const categories = useCached('/categories')?.categories || [];
  const cities = useCached('/meta')?.cities || [];
  const { data, loading, error, reload } = useFetch(`/products?${params}`);

  const set = (patch) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!('page' in patch)) next.delete('page');
    setParams(next);
    setDrawer(false);
  };

  const q = params.get('q');
  const chips = [
    ['minPrice', params.get('minPrice') && `From Rs. ${params.get('minPrice')}`],
    ['maxPrice', params.get('maxPrice') && `Up to Rs. ${params.get('maxPrice')}`],
    ['city', params.get('city')],
    ['rating', params.get('rating') && `${params.get('rating')}★ & up`],
    ['condition', params.get('condition')],
  ].filter(([, label]) => label);
  const heading = q ? `Results for “${q}”` : data?.category ? data.category.name : 'All products';

  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      <Breadcrumbs sx={{ mb: 2, fontSize: 13 }}>
        <Box component={RouterLink} to="/" sx={{ '&:hover': { color: 'primary.main' } }}>
          Home
        </Box>
        <Typography sx={{ fontSize: 13 }} color="text.primary">
          {heading}
        </Typography>
      </Breadcrumbs>
      <Box sx={{ display: 'flex', gap: 3, alignItems: 'flex-start' }}>
        <Card
          sx={{
            width: 270,
            flexShrink: 0,
            px: 2.5,
            py: 0.5,
            display: { xs: 'none', lg: 'block' },
            position: 'sticky',
            top: 150,
          }}
        >
          <Filters params={params} set={set} categories={categories} cities={cities} />
        </Card>
        <Drawer open={drawer} onClose={() => setDrawer(false)} slotProps={{ paper: { sx: { width: 320, p: 2.5 } } }}>
          <Filters params={params} set={set} categories={categories} cities={cities} onClose={() => setDrawer(false)} />
        </Drawer>

        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Stack direction="row" sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 1.5, mb: 2 }}>
            <Box sx={{ mr: 'auto' }}>
              <Typography variant="h4">{heading}</Typography>
              <Typography variant="body2" color="text.secondary">
                {data ? `${data.total.toLocaleString()} results` : 'Searching…'}
              </Typography>
            </Box>
            <Button
              variant="outlined"
              startIcon={<TuneRoundedIcon />}
              onClick={() => setDrawer(true)}
              sx={{ display: { lg: 'none' } }}
            >
              Filters
            </Button>
            <TextField
              select
              size="small"
              label="Sort by"
              value={params.get('sort') || 'newest'}
              onChange={(e) => set({ sort: e.target.value })}
              sx={{ minWidth: 190 }}
            >
              {SORTS.map((s) => (
                <MenuItem key={s.value} value={s.value}>
                  {s.label}
                </MenuItem>
              ))}
            </TextField>
          </Stack>

          {chips.length > 0 && (
            <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1, mb: 2 }}>
              {chips.map(([key, label]) => (
                <Chip
                  key={key}
                  label={label}
                  onDelete={() => set({ [key]: '' })}
                  sx={{ bgcolor: 'primary.50', color: 'primary.main', textTransform: 'capitalize' }}
                />
              ))}
              <Button size="small" onClick={() => setParams(q ? { q } : {})}>
                Clear all
              </Button>
            </Stack>
          )}

          {loading && !data ? (
            <Box
              sx={{
                display: 'grid',
                gap: 2,
                gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(3, 1fr)', md: 'repeat(4, 1fr)' },
              }}
            >
              {Array.from({ length: 8 }).map((_, i) => (
                <Box key={i}>
                  <Skeleton variant="rounded" sx={{ aspectRatio: '1/1', height: 'auto', borderRadius: 4 }} />
                  <Skeleton sx={{ mt: 1 }} />
                  <Skeleton width="50%" />
                </Box>
              ))}
            </Box>
          ) : error ? (
            <ErrorBox message={error} onRetry={reload} />
          ) : data.products.length === 0 ? (
            <Empty
              icon="🔍"
              title="No products found"
              text="Try different keywords or remove some filters."
              action={
                <Button variant="contained" onClick={() => setParams({})}>
                  Browse all products
                </Button>
              }
            />
          ) : (
            <Box sx={{ opacity: loading ? 0.55 : 1, transition: 'opacity .2s' }}>
              <ProductGrid products={data.products} />
              <Pager
                page={data.page}
                pages={data.pages}
                onChange={(p) => {
                  set({ page: String(p) });
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            </Box>
          )}
        </Box>
      </Box>
    </Container>
  );
}
