import { Link as RouterLink } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Card,
  Chip,
  CircularProgress,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  Pagination,
  Rating,
  Stack,
  Tab,
  Tabs,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import { discountPercent, formatPrice } from '../utils/format';

export function PageLoader({ minHeight = '40vh' }) {
  return (
    <Box sx={{ minHeight, display: 'grid', placeItems: 'center' }}>
      <CircularProgress size={34} thickness={4.5} />
    </Box>
  );
}

export function ErrorBox({ message, onRetry }) {
  return (
    <Box sx={{ maxWidth: 480, mx: 'auto', my: 6 }}>
      <Alert
        severity="error"
        variant="outlined"
        action={
          onRetry && (
            <Button color="inherit" size="small" onClick={() => onRetry()}>
              Retry
            </Button>
          )
        }
      >
        {message}
      </Alert>
    </Box>
  );
}

export function Empty({ icon = '🛍️', title, text, action }) {
  return (
    <Card sx={{ py: { xs: 6, sm: 8 }, px: 3, textAlign: 'center' }}>
      <Box
        sx={{
          width: 84,
          height: 84,
          mx: 'auto',
          mb: 2,
          borderRadius: '50%',
          display: 'grid',
          placeItems: 'center',
          fontSize: 40,
          bgcolor: 'primary.50',
        }}
      >
        {icon}
      </Box>
      <Typography variant="h6">{title}</Typography>
      {text && (
        <Typography color="text.secondary" sx={{ mt: 0.5, maxWidth: 380, mx: 'auto' }}>
          {text}
        </Typography>
      )}
      {action && <Box sx={{ mt: 3 }}>{action}</Box>}
    </Card>
  );
}

export function Stars({ value = 0, count, size = 'small', showValue = false }) {
  return (
    <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
      <Rating value={Number(value) || 0} precision={0.5} readOnly size={size} />
      {showValue && (
        <Typography variant="body2" sx={{ fontWeight: 700 }}>
          {Number(value).toFixed(1)}
        </Typography>
      )}
      {count !== undefined && (
        <Typography variant="caption" color="text.secondary">
          ({count})
        </Typography>
      )}
    </Stack>
  );
}

export function StarPicker({ label, value, onChange }) {
  return (
    <Box>
      {label && (
        <Typography variant="subtitle2" sx={{ mb: 0.5 }}>
          {label}
        </Typography>
      )}
      <Rating value={value} onChange={(_, v) => v && onChange(v)} size="large" />
    </Box>
  );
}

export function StatusChip({ map, value, size = 'small' }) {
  const s = map[value] || { label: value, color: 'default' };
  return <Chip size={size} label={s.label} sx={softChip(s.color)} />;
}

/** Light background tint for a palette colour (primary uses its 50 shade). */
export const tint = (t, color) => (color === 'primary' ? t.palette.primary[50] : t.palette[color].light);

/** Soft (tinted) chip style, since MUI has no built-in "soft" variant. */
export const softChip = (color) =>
  color === 'default'
    ? { bgcolor: 'action.selected', color: 'text.secondary' }
    : (t) => ({ bgcolor: tint(t, color), color: t.palette[color].dark });

export function PriceTag({ price, discountPrice, size = 'md' }) {
  const pct = discountPercent(price, discountPrice);
  const lg = size === 'lg';
  return (
    <Stack direction="row" sx={{ alignItems: 'baseline', flexWrap: 'wrap', columnGap: 1 }}>
      <Typography sx={{ fontWeight: 800, fontSize: lg ? 32 : 17, letterSpacing: '-0.02em' }}>
        {formatPrice(discountPrice || price)}
      </Typography>
      {pct > 0 && (
        <>
          <Typography color="text.secondary" sx={{ textDecoration: 'line-through', fontSize: lg ? 16 : 12.5 }}>
            {formatPrice(price)}
          </Typography>
          {lg && (
            <Typography color="error.main" sx={{ fontWeight: 700, fontSize: 16 }}>
              -{pct}%
            </Typography>
          )}
        </>
      )}
    </Stack>
  );
}

export function Pager({ page, pages, onChange }) {
  if (!pages || pages <= 1) return null;
  return (
    <Stack sx={{ alignItems: 'center', mt: 4 }}>
      <Pagination page={page} count={pages} color="primary" shape="rounded" onChange={(_, p) => onChange(p)} />
    </Stack>
  );
}

export function Modal({ open, onClose, title, children, maxWidth = 'xs' }) {
  const theme = useTheme();
  const mobile = useMediaQuery(theme.breakpoints.down('sm'));
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth={maxWidth} fullScreen={mobile}>
      <DialogTitle sx={{ pr: 7 }}>
        {title}
        <IconButton onClick={onClose} aria-label="Close" sx={{ position: 'absolute', right: 12, top: 12 }}>
          <CloseRoundedIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent>{children}</DialogContent>
    </Dialog>
  );
}

export function SectionHeader({ title, subtitle, to, linkText = 'See all' }) {
  return (
    <Stack direction="row" sx={{ alignItems: 'flex-end', justifyContent: 'space-between', mb: 2, gap: 2 }}>
      <Box>
        <Typography variant="h5">{title}</Typography>
        {subtitle && (
          <Typography variant="body2" color="text.secondary">
            {subtitle}
          </Typography>
        )}
      </Box>
      {to && (
        <Button component={RouterLink} to={to} endIcon={<ChevronRightRoundedIcon />} sx={{ flexShrink: 0 }}>
          {linkText}
        </Button>
      )}
    </Stack>
  );
}

/** Scrollable tabs with optional counts. tabs: [{ value, label, count }] */
export function FilterTabs({ tabs, value, onChange }) {
  return (
    <Tabs
      value={value}
      onChange={(_, v) => onChange(v)}
      variant="scrollable"
      scrollButtons="auto"
      allowScrollButtonsMobile
      sx={{ borderBottom: 1, borderColor: 'divider' }}
    >
      {tabs.map((t) => (
        <Tab
          key={t.value}
          value={t.value}
          label={
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <span>{t.label}</span>
              {t.count !== undefined && (
                <Box
                  component="span"
                  sx={{
                    px: 0.9,
                    py: 0.1,
                    borderRadius: 1.5,
                    fontSize: 12,
                    fontWeight: 700,
                    bgcolor: value === t.value ? 'primary.50' : 'action.hover',
                    color: value === t.value ? 'primary.main' : 'text.secondary',
                  }}
                >
                  {t.count}
                </Box>
              )}
            </Stack>
          }
        />
      ))}
    </Tabs>
  );
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      spacing={2}
      sx={{ mb: 3, justifyContent: 'space-between', alignItems: { sm: 'center' } }}
    >
      <Box>
        <Typography variant="h4">{title}</Typography>
        {subtitle && (
          <Typography color="text.secondary" sx={{ mt: 0.5 }}>
            {subtitle}
          </Typography>
        )}
      </Box>
      {actions && (
        <Stack direction="row" spacing={1.5} sx={{ flexShrink: 0 }}>
          {actions}
        </Stack>
      )}
    </Stack>
  );
}

export function StatCard({ label, value, sub, icon, tone = 'primary', to }) {
  const body = (
    <Card
      sx={{
        p: 2.5,
        height: '100%',
        transition: '0.2s',
        '&:hover': to ? { boxShadow: (t) => t.customShadows.md, borderColor: 'transparent' } : {},
      }}
    >
      <Stack direction="row" spacing={2} sx={{ alignItems: 'flex-start' }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="overline" color="text.secondary" sx={{ lineHeight: 1.4 }}>
            {label}
          </Typography>
          <Typography sx={{ fontSize: 26, fontWeight: 800, letterSpacing: '-0.02em', mt: 0.5 }} noWrap>
            {value}
          </Typography>
          {sub && (
            <Typography variant="caption" color="text.secondary">
              {sub}
            </Typography>
          )}
        </Box>
        {icon && (
          <Box
            sx={(t) => ({
              width: 44,
              height: 44,
              borderRadius: 3,
              display: 'grid',
              placeItems: 'center',
              bgcolor: tint(t, tone),
              color: t.palette[tone].main,
            })}
          >
            {icon}
          </Box>
        )}
      </Stack>
    </Card>
  );
  return to ? (
    <RouterLink to={to} style={{ display: 'block', height: '100%' }}>
      {body}
    </RouterLink>
  ) : (
    body
  );
}
