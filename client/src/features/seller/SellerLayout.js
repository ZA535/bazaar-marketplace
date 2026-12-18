import { Alert, Box, Card, Typography } from '@mui/material';
import SpaceDashboardOutlinedIcon from '@mui/icons-material/SpaceDashboardOutlined';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import AddBoxOutlinedIcon from '@mui/icons-material/AddBoxOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import ChatBubbleOutlineRoundedIcon from '@mui/icons-material/ChatBubbleOutlineRounded';
import DashboardLayout from '../../layouts/DashboardLayout';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { SHOP_STATUS } from '../../constants/enums';

function FreePlanCard() {
  return (
    <Card sx={{ p: 2, bgcolor: 'primary.50', borderColor: 'primary.100' }}>
      <Typography sx={{ fontWeight: 700, fontSize: 14 }}>Free plan · Phase 1</Typography>
      <Typography variant="caption" color="text.secondary" component="div" sx={{ mb: 1.25 }}>
        0% commission · up to 20 active products
      </Typography>
      <Typography variant="caption" sx={{ fontWeight: 700, color: 'primary.main' }}>
        Paid plans: coming soon
      </Typography>
    </Card>
  );
}

export default function SellerLayout() {
  const { user } = useAuth();
  const { unread } = useSocket();
  const links = [
    { to: '/seller', label: 'Dashboard', icon: SpaceDashboardOutlinedIcon, end: true },
    { to: '/seller/products', label: 'My Products', icon: Inventory2OutlinedIcon, end: true },
    { to: '/seller/products/new', label: 'Add Product', icon: AddBoxOutlinedIcon },
    { to: '/seller/orders', label: 'My Orders', icon: ReceiptLongOutlinedIcon },
    { to: '/seller/earnings', label: 'My Earnings', icon: AccountBalanceWalletOutlinedIcon },
    { to: '/seller/shop', label: 'Shop Profile', icon: StorefrontOutlinedIcon },
    { to: '/messages', label: 'Messages', icon: ChatBubbleOutlineRoundedIcon, badge: unread },
  ];
  const banner =
    user.shop?.status === SHOP_STATUS.SUSPENDED ? (
      <Box sx={{ mb: 3 }}>
        <Alert severity="error">
          Your shop is suspended, so buyers can&apos;t see your products. Please contact support.
        </Alert>
      </Box>
    ) : null;
  return (
    <DashboardLayout
      title="Seller Centre"
      links={links}
      banner={banner}
      sidebarExtra={<FreePlanCard />}
      footerLink={{ to: `/shop/${user.shop?.slug}`, label: 'View my shop' }}
    />
  );
}
