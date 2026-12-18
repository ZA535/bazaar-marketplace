import { useEffect, useState } from 'react';
import { Link as RouterLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AppBar,
  Autocomplete,
  Avatar,
  Badge,
  Box,
  Button,
  ButtonBase,
  Chip,
  CircularProgress,
  Container,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  ListSubheader,
  Menu,
  MenuItem,
  Paper,
  Popover,
  Select,
  Stack,
  Typography,
  useScrollTrigger,
} from '@mui/material';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import MenuRoundedIcon from '@mui/icons-material/MenuRounded';
import GridViewRoundedIcon from '@mui/icons-material/GridViewRounded';
import FavoriteBorderRoundedIcon from '@mui/icons-material/FavoriteBorderRounded';
import ChatBubbleOutlineRoundedIcon from '@mui/icons-material/ChatBubbleOutlineRounded';
import ShoppingCartOutlinedIcon from '@mui/icons-material/ShoppingCartOutlined';
import PersonOutlineRoundedIcon from '@mui/icons-material/PersonOutlineRounded';
import KeyboardArrowDownRoundedIcon from '@mui/icons-material/KeyboardArrowDownRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import HelpOutlineRoundedIcon from '@mui/icons-material/HelpOutlineRounded';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import LocalOfferOutlinedIcon from '@mui/icons-material/LocalOfferOutlined';
import NewReleasesOutlinedIcon from '@mui/icons-material/NewReleasesOutlined';
import WhatshotOutlinedIcon from '@mui/icons-material/WhatshotOutlined';
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useCached } from '../hooks/useFetch';
import { formatPrice, imgUrl } from '../utils/format';
import Logo from '../components/Logo';
import { ROLES } from '../constants/enums';

const initials = (name = '') =>
  name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

export function UserAvatar({ user, size = 34 }) {
  return (
    <Avatar
      src={user?.avatar || undefined}
      sx={{ width: size, height: size, fontSize: size * 0.4, fontWeight: 700, bgcolor: 'primary.main' }}
    >
      {initials(user?.name)}
    </Avatar>
  );
}

/* ---------------------------------- Promo strip ---------------------------------- */

function PromoBar() {
  const { user } = useAuth();
  const link = { color: 'rgba(255,255,255,.82)', fontSize: 12.5, fontWeight: 500, '&:hover': { color: '#fff' } };
  return (
    <Box sx={{ bgcolor: 'navy.main', color: '#fff', display: { xs: 'none', md: 'block' } }}>
      <Container maxWidth="xl">
        <Stack direction="row" sx={{ height: 36, alignItems: 'center', justifyContent: 'space-between' }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <VerifiedUserOutlinedIcon sx={{ fontSize: 16, color: 'secondary.main' }} />
            <Typography sx={{ fontSize: 12.5, fontWeight: 500 }}>
              Pay on delivery across Pakistan · Sellers list <b style={{ color: '#FFC85C' }}>FREE</b> with 0% commission
            </Typography>
          </Stack>
          <Stack direction="row" spacing={3}>
            <Box component={RouterLink} to={user?.shop ? '/seller' : '/register?as=seller'} sx={link}>
              {user?.shop ? 'Seller Centre' : 'Sell on Bazaar'}
            </Box>
            <Box component={RouterLink} to="/orders" sx={link}>
              Track order
            </Box>
            <Box component={RouterLink} to="/help" sx={link}>
              Help centre
            </Box>
          </Stack>
        </Stack>
      </Container>
    </Box>
  );
}

/* ---------------------------------- Search ---------------------------------- */

function SearchBox({ categories, compact = false }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [input, setInput] = useState(params.get('q') || '');
  const [category, setCategory] = useState(params.get('category') || '');
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setInput(params.get('q') || '');
    setCategory(params.get('category') || '');
  }, [params]);

  // Live suggestions, debounced.
  useEffect(() => {
    const q = input.trim();
    if (q.length < 2) {
      setOptions([]);
      return undefined;
    }
    let alive = true;
    setLoading(true);
    const timer = setTimeout(() => {
      api
        .get('/products', { params: { q, limit: 6, ...(category ? { category } : {}) } })
        .then(({ data }) => alive && setOptions(data.products))
        .catch(() => {})
        .finally(() => alive && setLoading(false));
    }, 250);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [input, category]);

  const go = () => {
    const next = new URLSearchParams();
    if (input.trim()) next.set('q', input.trim());
    if (category) next.set('category', category);
    navigate(`/search?${next}`);
  };

  return (
    <Box
      component="form"
      onSubmit={(e) => {
        e.preventDefault();
        go();
      }}
      sx={{
        display: 'flex',
        alignItems: 'stretch',
        flex: 1,
        height: compact ? 44 : 48,
        bgcolor: '#F4F6FA',
        border: '1.5px solid',
        borderColor: 'transparent',
        borderRadius: 3,
        transition: 'all .2s',
        '&:focus-within': { bgcolor: '#fff', borderColor: 'primary.main', boxShadow: '0 0 0 4px rgba(42,91,224,.12)' },
      }}
    >
      {!compact && (
        <Select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          displayEmpty
          variant="standard"
          disableUnderline
          IconComponent={KeyboardArrowDownRoundedIcon}
          inputProps={{ 'aria-label': 'Category' }}
          MenuProps={{ slotProps: { paper: { sx: { maxHeight: 420, mt: 1 } } } }}
          sx={{
            minWidth: 150,
            maxWidth: 170,
            pl: 2,
            fontSize: 14,
            fontWeight: 600,
            color: 'text.secondary',
            borderRight: '1px solid',
            borderColor: 'divider',
            '& .MuiSelect-select:focus': { bgcolor: 'transparent' },
          }}
        >
          <MenuItem value="">All categories</MenuItem>
          {categories.map((c) => (
            <MenuItem key={c._id} value={c.slug}>
              {c.icon} &nbsp;{c.name}
            </MenuItem>
          ))}
        </Select>
      )}
      <Autocomplete
        freeSolo
        fullWidth
        options={options}
        loading={loading}
        filterOptions={(x) => x}
        getOptionLabel={(o) => (typeof o === 'string' ? o : o.title)}
        inputValue={input}
        onInputChange={(_, v, reason) => reason !== 'reset' && setInput(v)}
        onChange={(_, v) => v && typeof v === 'object' && navigate(`/product/${v.slug}`)}
        slotProps={{
          paper: {
            sx: {
              mt: 1,
              borderRadius: 3,
              boxShadow: (t) => t.customShadows.lg,
              border: '1px solid',
              borderColor: 'divider',
            },
          },
        }}
        sx={{ flex: 1 }}
        renderOption={({ key, ...props }, o) => (
          <Box component="li" key={key} {...props} sx={{ gap: 1.5, py: '8px !important' }}>
            <Box
              component="img"
              src={imgUrl(o.images?.[0])}
              alt=""
              sx={{ width: 40, height: 40, borderRadius: 1.5, objectFit: 'cover', flexShrink: 0 }}
            />
            <Typography variant="body2" sx={{ flex: 1 }} noWrap>
              {o.title}
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 700 }}>
              {formatPrice(o.effectivePrice)}
            </Typography>
          </Box>
        )}
        renderInput={(params) => (
          <Box
            ref={params.slotProps.input.ref}
            sx={{ display: 'flex', alignItems: 'center', height: '100%', pl: 1.75 }}
          >
            <SearchRoundedIcon sx={{ color: 'text.secondary', fontSize: 22 }} />
            <Box
              component="input"
              {...params.slotProps.htmlInput}
              placeholder="Search for products, brands and shops"
              aria-label="Search"
              sx={{
                flex: 1,
                minWidth: 0,
                border: 0,
                outline: 0,
                bgcolor: 'transparent',
                font: 'inherit',
                fontSize: 15,
                px: 1.25,
                height: '100%',
              }}
            />
            {loading && <CircularProgress size={18} sx={{ mr: 1 }} />}
          </Box>
        )}
      />
      <Button
        type="submit"
        variant="contained"
        aria-label="Search"
        sx={{ m: 0.5, px: compact ? 1.5 : 3, minWidth: 0, borderRadius: 2.5 }}
      >
        {compact ? <SearchRoundedIcon /> : 'Search'}
      </Button>
    </Box>
  );
}

/* ---------------------------------- Category mega menu ---------------------------------- */

function MegaMenu({ categories }) {
  const [anchor, setAnchor] = useState(null);
  const [active, setActive] = useState(0);
  const navigate = useNavigate();
  const current = categories[active];
  const open = (path) => {
    setAnchor(null);
    navigate(path);
  };

  return (
    <>
      <Button
        onClick={(e) => setAnchor(e.currentTarget)}
        startIcon={<GridViewRoundedIcon />}
        endIcon={<KeyboardArrowDownRoundedIcon />}
        variant="contained"
        sx={{ bgcolor: 'navy.main', '&:hover': { bgcolor: 'primary.800' }, flexShrink: 0, height: 38 }}
      >
        All categories
      </Button>
      <Popover
        open={Boolean(anchor)}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        slotProps={{
          paper: {
            sx: {
              mt: 1.25,
              width: 760,
              maxWidth: '95vw',
              borderRadius: 4,
              overflow: 'hidden',
              boxShadow: (t) => t.customShadows.lg,
              border: '1px solid',
              borderColor: 'divider',
            },
          },
        }}
      >
        <Stack direction="row" sx={{ minHeight: 380 }}>
          <List dense sx={{ width: 250, bgcolor: '#F8FAFC', borderRight: 1, borderColor: 'divider', p: 1 }}>
            {categories.map((c, i) => (
              <ListItemButton
                key={c._id}
                selected={i === active}
                onMouseEnter={() => setActive(i)}
                onClick={() => open(`/search?category=${c.slug}`)}
                sx={{
                  py: 1,
                  '&.Mui-selected': { bgcolor: '#fff', boxShadow: (t) => t.customShadows.sm, color: 'primary.main' },
                }}
              >
                <ListItemIcon sx={{ minWidth: 34, fontSize: 20 }}>{c.icon}</ListItemIcon>
                <ListItemText primary={c.name} slotProps={{ primary: { sx: { fontWeight: 600, fontSize: 14 } } }} />
                <ChevronRightRoundedIcon fontSize="small" sx={{ opacity: 0.5 }} />
              </ListItemButton>
            ))}
          </List>
          {current && (
            <Box sx={{ flex: 1, p: 3, display: 'flex', flexDirection: 'column' }}>
              <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', mb: 2 }}>
                <Box sx={{ fontSize: 30 }}>{current.icon}</Box>
                <Box>
                  <Typography variant="h6">{current.name}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    Handpicked from trusted local sellers
                  </Typography>
                </Box>
              </Stack>
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
                {current.children.map((ch) => (
                  <ButtonBase
                    key={ch._id}
                    onClick={() => open(`/search?category=${ch.slug}`)}
                    sx={{
                      justifyContent: 'flex-start',
                      px: 1.5,
                      py: 1.25,
                      borderRadius: 2,
                      fontSize: 14,
                      fontWeight: 500,
                      '&:hover': { bgcolor: 'primary.50', color: 'primary.main' },
                    }}
                  >
                    {ch.name}
                  </ButtonBase>
                ))}
              </Box>
              <Box sx={{ mt: 'auto', pt: 2 }}>
                <Button onClick={() => open(`/search?category=${current.slug}`)} endIcon={<ChevronRightRoundedIcon />}>
                  Shop all {current.name}
                </Button>
              </Box>
            </Box>
          )}
        </Stack>
      </Popover>
    </>
  );
}

/* ---------------------------------- Header actions ---------------------------------- */

function HeaderAction({ to, icon, label, count }) {
  return (
    <ButtonBase
      component={RouterLink}
      to={to}
      aria-label={label}
      sx={{
        flexDirection: 'column',
        gap: 0.25,
        px: 1.25,
        py: 0.5,
        borderRadius: 2,
        color: 'text.primary',
        minWidth: 64,
        '&:hover': { bgcolor: 'action.hover', color: 'primary.main' },
      }}
    >
      <Badge badgeContent={count} color="error" max={99} overlap="circular">
        {icon}
      </Badge>
      <Typography sx={{ fontSize: 11.5, fontWeight: 600, display: { xs: 'none', lg: 'block' } }}>{label}</Typography>
    </ButtonBase>
  );
}

function AccountMenu() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [anchor, setAnchor] = useState(null);
  const go = (path) => {
    setAnchor(null);
    navigate(path);
  };
  const item = (path, icon, label) => (
    <MenuItem onClick={() => go(path)}>
      <ListItemIcon>{icon}</ListItemIcon>
      {label}
    </MenuItem>
  );

  return (
    <>
      <ButtonBase
        onClick={(e) => setAnchor(e.currentTarget)}
        aria-label="Account menu"
        sx={{ gap: 1, pl: 0.75, pr: 1, py: 0.5, borderRadius: 3, '&:hover': { bgcolor: 'action.hover' } }}
      >
        <UserAvatar user={user} />
        <Box sx={{ textAlign: 'left', display: { xs: 'none', lg: 'block' } }}>
          <Typography sx={{ fontSize: 11.5, color: 'text.secondary', lineHeight: 1.2 }}>
            Hello, {user.name.split(' ')[0]}
          </Typography>
          <Stack direction="row" sx={{ alignItems: 'center' }}>
            <Typography sx={{ fontSize: 13.5, fontWeight: 700, lineHeight: 1.3 }}>Account</Typography>
            <KeyboardArrowDownRoundedIcon sx={{ fontSize: 18 }} />
          </Stack>
        </Box>
      </ButtonBase>
      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { mt: 1, width: 270 } } }}
      >
        <Stack direction="row" spacing={1.5} sx={{ px: 2, py: 1.5, alignItems: 'center' }}>
          <UserAvatar user={user} size={42} />
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ fontWeight: 700 }} noWrap>
              {user.name}
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap component="div">
              {user.email}
            </Typography>
          </Box>
        </Stack>
        <Divider sx={{ my: 0.5 }} />
        {item('/orders', <Inventory2OutlinedIcon fontSize="small" />, 'My orders')}
        {item('/wishlist', <FavoriteBorderRoundedIcon fontSize="small" />, 'Wishlist')}
        {item('/messages', <ChatBubbleOutlineRoundedIcon fontSize="small" />, 'Messages')}
        {item('/account', <SettingsOutlinedIcon fontSize="small" />, 'Account settings')}
        <Divider sx={{ my: 0.5 }} />
        {user.shop
          ? item('/seller', <DashboardOutlinedIcon fontSize="small" />, 'Seller Centre')
          : item('/seller/onboarding', <StorefrontOutlinedIcon fontSize="small" />, 'Start selling — free')}
        {user.role === ROLES.ADMIN &&
          item('/admin', <AdminPanelSettingsOutlinedIcon fontSize="small" />, 'Admin panel')}
        <Divider sx={{ my: 0.5 }} />
        <MenuItem
          onClick={() => {
            setAnchor(null);
            logout();
          }}
          sx={{ color: 'error.main' }}
        >
          <ListItemIcon>
            <LogoutRoundedIcon fontSize="small" color="error" />
          </ListItemIcon>
          Log out
        </MenuItem>
      </Menu>
    </>
  );
}

/* ---------------------------------- Mobile drawer ---------------------------------- */

function MobileDrawer({ open, onClose, categories }) {
  const { user, logout } = useAuth();
  const { unread } = useSocket();
  const navigate = useNavigate();
  const go = (path) => {
    onClose();
    navigate(path);
  };
  const row = (path, icon, label, badge) => (
    <ListItemButton onClick={() => go(path)}>
      <ListItemIcon sx={{ minWidth: 40 }}>{icon}</ListItemIcon>
      <ListItemText primary={label} slotProps={{ primary: { sx: { fontWeight: 600 } } }} />
      {badge > 0 && <Chip size="small" color="error" label={badge} />}
    </ListItemButton>
  );

  return (
    <Drawer open={open} onClose={onClose} slotProps={{ paper: { sx: { width: 310, borderRadius: '0 20px 20px 0' } } }}>
      <Box sx={{ p: 2.5, background: 'linear-gradient(135deg, #152F82 0%, #2A5BE0 100%)', color: '#fff' }}>
        {user ? (
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
            <UserAvatar user={user} size={46} />
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ opacity: 0.8, fontSize: 13 }}>Welcome back</Typography>
              <Typography sx={{ fontWeight: 700, fontSize: 18 }} noWrap>
                {user.name}
              </Typography>
            </Box>
          </Stack>
        ) : (
          <>
            <Typography sx={{ fontWeight: 700, fontSize: 18 }}>Welcome to Bazaar</Typography>
            <Typography sx={{ opacity: 0.85, fontSize: 13, mb: 2 }}>Sign in for orders, wishlist and chat.</Typography>
            <Stack direction="row" spacing={1}>
              <Button variant="contained" color="secondary" onClick={() => go('/login')}>
                Sign in
              </Button>
              <Button
                variant="outlined"
                sx={{ color: '#fff', borderColor: 'rgba(255,255,255,.5)' }}
                onClick={() => go('/register')}
              >
                Join free
              </Button>
            </Stack>
          </>
        )}
      </Box>
      <List sx={{ px: 1 }}>
        {row('/', <HomeOutlinedIcon />, 'Home')}
        {user && row('/orders', <Inventory2OutlinedIcon />, 'My orders')}
        {user && row('/wishlist', <FavoriteBorderRoundedIcon />, 'Wishlist')}
        {user && row('/messages', <ChatBubbleOutlineRoundedIcon />, 'Messages', unread)}
        {user && row('/account', <SettingsOutlinedIcon />, 'Account settings')}
      </List>
      <Divider />
      <List
        dense
        sx={{ px: 1 }}
        subheader={<ListSubheader sx={{ fontWeight: 700, lineHeight: '40px' }}>Shop by category</ListSubheader>}
      >
        {categories.map((c) => (
          <ListItemButton key={c._id} onClick={() => go(`/search?category=${c.slug}`)}>
            <ListItemIcon sx={{ minWidth: 40, fontSize: 20 }}>{c.icon}</ListItemIcon>
            <ListItemText primary={c.name} />
          </ListItemButton>
        ))}
      </List>
      <Divider />
      <List sx={{ px: 1 }}>
        {user?.shop
          ? row('/seller', <DashboardOutlinedIcon />, 'Seller Centre')
          : row(user ? '/seller/onboarding' : '/register?as=seller', <StorefrontOutlinedIcon />, 'Sell for free')}
        {user?.role === ROLES.ADMIN && row('/admin', <AdminPanelSettingsOutlinedIcon />, 'Admin panel')}
        {row('/help', <HelpOutlineRoundedIcon />, 'Help centre')}
        {user && (
          <ListItemButton
            onClick={() => {
              onClose();
              logout();
            }}
            sx={{ color: 'error.main' }}
          >
            <ListItemIcon sx={{ minWidth: 40 }}>
              <LogoutRoundedIcon color="error" />
            </ListItemIcon>
            <ListItemText primary="Log out" slotProps={{ primary: { sx: { fontWeight: 600 } } }} />
          </ListItemButton>
        )}
      </List>
    </Drawer>
  );
}

/* ---------------------------------- Header ---------------------------------- */

export default function Header() {
  const { user } = useAuth();
  const { unread } = useSocket();
  const location = useLocation();
  const categories = useCached('/categories')?.categories || [];
  const [drawer, setDrawer] = useState(false);
  const scrolled = useScrollTrigger({ disableHysteresis: true, threshold: 8 });

  useEffect(() => {
    setDrawer(false);
  }, [location.pathname]);

  const quickLink = (to, label, icon, color) => (
    <Button
      key={to}
      component={RouterLink}
      to={to}
      size="small"
      startIcon={icon}
      sx={{
        color: color || 'text.primary',
        fontWeight: 600,
        flexShrink: 0,
        '&:hover': { color: 'primary.main', bgcolor: 'transparent' },
      }}
    >
      {label}
    </Button>
  );

  return (
    <>
      <PromoBar />
      <AppBar
        position="sticky"
        sx={{
          bgcolor: 'rgba(255,255,255,.96)',
          backdropFilter: 'saturate(180%) blur(12px)',
          borderBottom: 1,
          borderColor: 'divider',
          boxShadow: scrolled ? (t) => t.customShadows.md : 'none',
          transition: 'box-shadow .2s',
        }}
      >
        <Container maxWidth="xl">
          {/* Main row */}
          <Stack direction="row" spacing={{ xs: 1, md: 3 }} sx={{ alignItems: 'center', height: { xs: 60, md: 76 } }}>
            <IconButton onClick={() => setDrawer(true)} sx={{ display: { md: 'none' }, ml: -1 }} aria-label="Open menu">
              <MenuRoundedIcon />
            </IconButton>
            <Logo />
            <Box sx={{ flex: 1, display: { xs: 'none', md: 'flex' } }}>
              <SearchBox categories={categories} />
            </Box>
            <Box sx={{ flex: 1, display: { md: 'none' } }} />
            <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
              {user ? (
                <>
                  <Box sx={{ display: { xs: 'none', sm: 'flex' } }}>
                    <HeaderAction
                      to="/wishlist"
                      label="Wishlist"
                      count={user.wishlist?.length}
                      icon={<FavoriteBorderRoundedIcon />}
                    />
                    <HeaderAction
                      to="/messages"
                      label="Messages"
                      count={unread}
                      icon={<ChatBubbleOutlineRoundedIcon />}
                    />
                  </Box>
                  <HeaderAction to="/cart" label="Cart" count={user.cartCount} icon={<ShoppingCartOutlinedIcon />} />
                  <Box sx={{ display: { xs: 'none', md: 'block' } }}>
                    <AccountMenu />
                  </Box>
                </>
              ) : (
                <>
                  <HeaderAction to="/cart" label="Cart" icon={<ShoppingCartOutlinedIcon />} />
                  <Button
                    component={RouterLink}
                    to="/login"
                    variant="outlined"
                    startIcon={<PersonOutlineRoundedIcon />}
                    sx={{ display: { xs: 'none', sm: 'inline-flex' }, ml: 1 }}
                  >
                    Sign in
                  </Button>
                  <Button
                    component={RouterLink}
                    to="/register"
                    variant="contained"
                    sx={{ display: { xs: 'none', lg: 'inline-flex' } }}
                  >
                    Join free
                  </Button>
                </>
              )}
            </Stack>
          </Stack>

          {/* Mobile search */}
          <Box sx={{ display: { md: 'none' }, pb: 1.25 }}>
            <SearchBox categories={categories} compact />
          </Box>

          {/* Category row */}
          <Stack
            direction="row"
            spacing={1}
            sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center', pb: 1.25 }}
          >
            <MegaMenu categories={categories} />
            <Box className="no-scrollbar" sx={{ display: 'flex', gap: 0.5, overflowX: 'auto', flex: 1, px: 1 }}>
              {categories.map((c) => quickLink(`/search?category=${c.slug}`, c.name))}
            </Box>
            <Divider orientation="vertical" flexItem sx={{ my: 1 }} />
            {quickLink('/search?sort=price_asc', 'Deals', <LocalOfferOutlinedIcon />, 'error.main')}
            {quickLink('/search?sort=newest', 'New arrivals', <NewReleasesOutlinedIcon />)}
            {quickLink('/search?sort=best_selling', 'Best sellers', <WhatshotOutlinedIcon />)}
          </Stack>
        </Container>

        {/* Mobile category chips */}
        <Box
          className="no-scrollbar"
          sx={{ display: { xs: 'flex', md: 'none' }, gap: 1, overflowX: 'auto', px: 2, pb: 1.25 }}
        >
          {categories.map((c) => (
            <Chip
              key={c._id}
              component={RouterLink}
              to={`/search?category=${c.slug}`}
              clickable
              label={`${c.icon} ${c.name}`}
              variant="outlined"
              sx={{ bgcolor: '#fff', fontWeight: 600 }}
            />
          ))}
        </Box>
      </AppBar>
      <MobileDrawer open={drawer} onClose={() => setDrawer(false)} categories={categories} />
    </>
  );
}

/* ---------------------------------- Mobile bottom navigation ---------------------------------- */

export function MobileBottomNav() {
  const { user } = useAuth();
  const { unread } = useSocket();
  const { pathname } = useLocation();
  const tabs = [
    { to: '/', label: 'Home', icon: <HomeOutlinedIcon />, match: (p) => p === '/' },
    { to: '/search', label: 'Explore', icon: <SearchRoundedIcon />, match: (p) => p.startsWith('/search') },
    {
      to: '/cart',
      label: 'Cart',
      icon: <ShoppingCartOutlinedIcon />,
      count: user?.cartCount,
      match: (p) => p.startsWith('/cart'),
    },
    {
      to: '/messages',
      label: 'Chats',
      icon: <ChatBubbleOutlineRoundedIcon />,
      count: unread,
      match: (p) => p.startsWith('/messages'),
    },
    {
      to: user ? '/account' : '/login',
      label: user ? 'Account' : 'Sign in',
      icon: <PersonOutlineRoundedIcon />,
      match: (p) => p.startsWith('/account') || p.startsWith('/orders'),
    },
  ];
  return (
    <Paper
      elevation={8}
      sx={{
        display: { xs: 'flex', md: 'none' },
        position: 'fixed',
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 1100,
        borderRadius: '18px 18px 0 0',
        pb: 'env(safe-area-inset-bottom)',
      }}
    >
      {tabs.map((t) => {
        const active = t.match(pathname);
        return (
          <ButtonBase
            key={t.label}
            component={RouterLink}
            to={t.to}
            sx={{
              flex: 1,
              flexDirection: 'column',
              py: 1,
              gap: 0.25,
              color: active ? 'primary.main' : 'text.secondary',
            }}
          >
            <Badge badgeContent={t.count} color="error" max={99}>
              {t.icon}
            </Badge>
            <Typography sx={{ fontSize: 11, fontWeight: active ? 700 : 500 }}>{t.label}</Typography>
          </ButtonBase>
        );
      })}
    </Paper>
  );
}
