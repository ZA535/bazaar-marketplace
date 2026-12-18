import { useState } from 'react';
import { Link as RouterLink, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  AppBar,
  Badge,
  Box,
  Button,
  Chip,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
  Toolbar,
  Typography,
} from '@mui/material';
import MenuRoundedIcon from '@mui/icons-material/MenuRounded';
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import { useAuth } from '../context/AuthContext';
import Logo from '../components/Logo';
import { UserAvatar } from './Header';
import { ROLES } from '../constants/enums';

const WIDTH = 264;

/** Sidebar layout shared by the Seller Centre and the Admin panel. */
export default function DashboardLayout({ title, links, footerLink, banner, sidebarExtra }) {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();

  const isActive = (l) => (l.end ? pathname === l.to : pathname.startsWith(l.to));

  const nav = (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', px: 2.5, height: 68 }}>
        <Logo size={32} />
        <Chip label={title} size="small" sx={{ bgcolor: 'primary.50', color: 'primary.main' }} />
      </Stack>
      <Divider />
      <List sx={{ px: 1.5, py: 2, flex: 1 }}>
        {links.map((l) => {
          const active = isActive(l);
          const Icon = l.icon;
          return (
            <ListItemButton
              key={l.to}
              component={NavLink}
              to={l.to}
              end={l.end}
              onClick={() => setOpen(false)}
              sx={{
                mb: 0.5,
                py: 1.1,
                position: 'relative',
                color: active ? 'primary.main' : 'text.secondary',
                bgcolor: active ? 'primary.50' : 'transparent',
                '&:hover': {
                  bgcolor: active ? 'primary.50' : 'action.hover',
                  color: active ? 'primary.main' : 'text.primary',
                },
                '&::before': active
                  ? {
                      content: '""',
                      position: 'absolute',
                      left: -12,
                      top: 10,
                      bottom: 10,
                      width: 4,
                      borderRadius: 4,
                      bgcolor: 'primary.main',
                    }
                  : {},
              }}
            >
              <ListItemIcon sx={{ minWidth: 38, color: 'inherit' }}>
                <Badge badgeContent={l.badge} color="error" max={99}>
                  <Icon fontSize="small" />
                </Badge>
              </ListItemIcon>
              <ListItemText
                primary={l.label}
                slotProps={{ primary: { sx: { fontWeight: active ? 700 : 600, fontSize: 14.5 } } }}
              />
            </ListItemButton>
          );
        })}
      </List>
      {sidebarExtra && <Box sx={{ px: 2, pb: 2 }}>{sidebarExtra}</Box>}
      <Divider />
      <Box sx={{ p: 1.5 }}>
        {footerLink && (
          <ListItemButton component={RouterLink} to={footerLink.to} sx={{ color: 'text.secondary' }}>
            <ListItemIcon sx={{ minWidth: 38, color: 'inherit' }}>
              <OpenInNewRoundedIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText
              primary={footerLink.label}
              slotProps={{ primary: { sx: { fontWeight: 600, fontSize: 14 } } }}
            />
          </ListItemButton>
        )}
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      <Drawer
        variant="permanent"
        sx={{ display: { xs: 'none', lg: 'block' }, width: WIDTH, flexShrink: 0 }}
        slotProps={{ paper: { sx: { width: WIDTH, borderRight: 1, borderColor: 'divider' } } }}
      >
        {nav}
      </Drawer>
      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        sx={{ display: { lg: 'none' } }}
        slotProps={{ paper: { sx: { width: WIDTH } } }}
      >
        {nav}
      </Drawer>

      <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <AppBar
          position="sticky"
          sx={{
            bgcolor: 'rgba(255,255,255,.92)',
            backdropFilter: 'blur(12px)',
            borderBottom: 1,
            borderColor: 'divider',
          }}
        >
          <Toolbar sx={{ gap: 1.5, minHeight: { xs: 60, sm: 68 } }}>
            <IconButton onClick={() => setOpen(true)} sx={{ display: { lg: 'none' } }} aria-label="Open menu">
              <MenuRoundedIcon />
            </IconButton>
            <Typography variant="h6" sx={{ display: { xs: 'none', sm: 'block' } }}>
              {title}
            </Typography>
            <Box sx={{ flex: 1 }} />
            <Button
              component={RouterLink}
              to="/"
              variant="outlined"
              size="small"
              sx={{ display: { xs: 'none', sm: 'inline-flex' } }}
            >
              Visit marketplace
            </Button>
            <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', pl: 1 }}>
              <UserAvatar user={user} />
              <Box sx={{ display: { xs: 'none', md: 'block' } }}>
                <Typography sx={{ fontSize: 14, fontWeight: 700, lineHeight: 1.2 }}>{user?.name}</Typography>
                <Typography variant="caption" color="text.secondary">
                  {user?.role === ROLES.ADMIN ? 'Administrator' : user?.shop?.name}
                </Typography>
              </Box>
              <IconButton onClick={logout} aria-label="Log out" title="Log out">
                <LogoutRoundedIcon fontSize="small" />
              </IconButton>
            </Stack>
          </Toolbar>
        </AppBar>
        <Box component="main" sx={{ p: { xs: 2, sm: 3, lg: 4 }, flex: 1, maxWidth: 1400, width: '100%', mx: 'auto' }}>
          {banner}
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}
