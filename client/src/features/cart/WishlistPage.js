import { Link as RouterLink } from 'react-router-dom';
import { Button, Container, Typography } from '@mui/material';
import { useAuth } from '../../context/AuthContext';
import { useFetch } from '../../hooks/useFetch';
import { ProductGrid } from '../catalog/ProductCard';
import { Empty, ErrorBox, PageLoader } from '../../components/ui';

export default function Wishlist() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useFetch('/wishlist');
  if (loading) return <PageLoader />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  // Hide items un-hearted on this page without refetching.
  const products = data.products.filter((p) => user.wishlist.includes(String(p._id)));

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <Typography variant="h4" sx={{ mb: 3 }}>
        Wishlist{' '}
        <Typography component="span" variant="h4" color="text.secondary">
          ({products.length})
        </Typography>
      </Typography>
      {products.length === 0 ? (
        <Empty
          icon="❤️"
          title="No saved items yet"
          text="Tap the heart on any product to save it here."
          action={
            <Button component={RouterLink} to="/" variant="contained">
              Browse products
            </Button>
          }
        />
      ) : (
        <ProductGrid products={products} />
      )}
    </Container>
  );
}
