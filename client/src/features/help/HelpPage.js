import { Link as RouterLink } from 'react-router-dom';
import { Box, Button, Card, Container, Stack, Typography } from '@mui/material';
import ShoppingBagOutlinedIcon from '@mui/icons-material/ShoppingBagOutlined';
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import { APP_NAME } from '../../utils/format';

function Section({ id, icon, title, children }) {
  return (
    <Card id={id} sx={{ p: { xs: 2.5, md: 4 }, scrollMarginTop: 160 }}>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', mb: 2 }}>
        <Box
          sx={{
            width: 44,
            height: 44,
            borderRadius: 3,
            display: 'grid',
            placeItems: 'center',
            bgcolor: 'primary.50',
            color: 'primary.main',
          }}
        >
          {icon}
        </Box>
        <Typography variant="h5">{title}</Typography>
      </Stack>
      <Box sx={{ color: 'text.secondary', lineHeight: 1.8, '& b': { color: 'text.primary' }, '& li': { mb: 0.75 } }}>
        {children}
      </Box>
    </Card>
  );
}

export default function Help() {
  return (
    <Box>
      <Box
        sx={{
          py: { xs: 6, md: 9 },
          textAlign: 'center',
          color: '#fff',
          background: 'linear-gradient(120deg,#0B1B3F,#2A5BE0)',
        }}
      >
        <Typography variant="overline" sx={{ opacity: 0.8 }}>
          Help centre
        </Typography>
        <Typography sx={{ fontWeight: 800, fontSize: { xs: 30, md: 44 }, letterSpacing: '-0.03em' }}>
          How {APP_NAME} works
        </Typography>
        <Typography sx={{ opacity: 0.85, mt: 1 }}>Buying, paying, selling and staying safe.</Typography>
      </Box>
      <Container maxWidth="md" sx={{ py: 5 }}>
        <Stack spacing={3}>
          <Section id="buying" icon={<ShoppingBagOutlinedIcon />} title="Buying">
            <p>
              Search or browse categories, add items to your cart, and check out with your name, phone, address and
              city. If your cart has items from several sellers, each seller gets a separate order.
            </p>
            <p>
              Track every order from <b>My orders</b>: Placed › Accepted › Shipped › Delivered. Once it&apos;s delivered
              you can rate the product and the seller.
            </p>
          </Section>
          <Section id="payments" icon={<PaymentsOutlinedIcon />} title="Payments">
            <p>{APP_NAME} does not collect money. You pay the seller directly using one of the options they accept:</p>
            <ul>
              <li>
                <b>Cash on Delivery</b> – pay the rider when the parcel arrives.
              </li>
              <li>
                <b>JazzCash / EasyPaisa</b> – send money to the seller&apos;s mobile account shown at checkout, then add
                the transaction ID.
              </li>
              <li>
                <b>Bank transfer</b> – transfer to the seller&apos;s account or IBAN and add the reference.
              </li>
              <li>
                <b>Debit / credit card</b> – coming soon.
              </li>
            </ul>
          </Section>
          <Section id="selling" icon={<StorefrontOutlinedIcon />} title="Selling">
            <p>
              Create a free account, verify your phone with OTP and open your shop. In Phase 1 there is{' '}
              <b>no listing fee and no commission</b>. Keep up to <b>20 products</b> active at once; paused products
              don&apos;t count.
            </p>
            <p>
              New products are reviewed before they go live. From Seller Centre you accept orders, add tracking numbers,
              confirm payments and see your earnings.
            </p>
            <Button component={RouterLink} to="/register?as=seller" variant="contained">
              Start selling
            </Button>
          </Section>
          <Section id="safety" icon={<ShieldOutlinedIcon />} title="Buying safely">
            <ul>
              <li>Prefer Cash on Delivery with sellers you haven&apos;t bought from before.</li>
              <li>
                Only send advance payments to the account shown on your order page, never to numbers sent in chat.
              </li>
              <li>Keep conversations inside {APP_NAME} messages so there is a record.</li>
              <li>Check seller ratings and reviews before you buy.</li>
            </ul>
          </Section>
        </Stack>
      </Container>
    </Box>
  );
}
