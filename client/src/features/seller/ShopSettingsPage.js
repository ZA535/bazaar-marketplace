import { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Box, Button } from '@mui/material';
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded';
import api, { errMsg } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useFetch } from '../../hooks/useFetch';
import { ErrorBox, PageHeader, PageLoader } from '../../components/ui';
import ShopForm from './ShopForm';

export default function ShopSettings() {
  const { patchUser, user } = useAuth();
  const { data, loading, error, reload } = useFetch('/seller/shop');
  const [busy, setBusy] = useState(false);
  if (loading) return <PageLoader />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;

  const save = async (shop) => {
    setBusy(true);
    try {
      const { data: res } = await api.put('/seller/shop', shop);
      patchUser({ shop: { ...user.shop, name: res.shop.name, logo: res.shop.logo } });
      toast.success(res.message);
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Box sx={{ maxWidth: 980, mx: 'auto' }}>
      <PageHeader
        title="Shop profile"
        subtitle="Your public shop details and how buyers pay you."
        actions={
          <Button
            component={RouterLink}
            to={`/shop/${data.shop.slug}`}
            variant="outlined"
            endIcon={<OpenInNewRoundedIcon />}
          >
            View shop
          </Button>
        }
      />
      <ShopForm
        key={data.shop.updatedAt}
        initial={data.shop}
        onSubmit={save}
        submitLabel={busy ? 'Saving…' : 'Save changes'}
        busy={busy}
      />
    </Box>
  );
}
