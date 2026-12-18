import { Link as RouterLink } from 'react-router-dom';
import { Button, Container } from '@mui/material';
import { Empty } from '../../components/ui';

export default function NotFound() {
  return (
    <Container maxWidth="sm" sx={{ py: 8 }}>
      <Empty
        icon="🧭"
        title="Page not found"
        text="The page you are looking for doesn't exist or was moved."
        action={
          <Button component={RouterLink} to="/" variant="contained">
            Go home
          </Button>
        }
      />
    </Container>
  );
}
