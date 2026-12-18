import SpaceDashboardOutlinedIcon from '@mui/icons-material/SpaceDashboardOutlined';
import FactCheckOutlinedIcon from '@mui/icons-material/FactCheckOutlined';
import PeopleOutlineRoundedIcon from '@mui/icons-material/PeopleOutlineRounded';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import CategoryOutlinedIcon from '@mui/icons-material/CategoryOutlined';
import ViewCarouselOutlinedIcon from '@mui/icons-material/ViewCarouselOutlined';
import DashboardLayout from '../../components/DashboardLayout';

const links = [
  { to: '/admin', label: 'Overview', icon: SpaceDashboardOutlinedIcon, end: true },
  { to: '/admin/products', label: 'Products & approvals', icon: FactCheckOutlinedIcon },
  { to: '/admin/users', label: 'Users', icon: PeopleOutlineRoundedIcon },
  { to: '/admin/shops', label: 'Shops', icon: StorefrontOutlinedIcon },
  { to: '/admin/orders', label: 'Orders', icon: ReceiptLongOutlinedIcon },
  { to: '/admin/categories', label: 'Categories', icon: CategoryOutlinedIcon },
  { to: '/admin/banners', label: 'Banners', icon: ViewCarouselOutlinedIcon },
];

export default function AdminLayout() {
  return <DashboardLayout title="Admin" links={links} footerLink={{ to: '/', label: 'View marketplace' }} />;
}
