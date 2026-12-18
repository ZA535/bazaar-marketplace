import { useState } from 'react';
import {
  Autocomplete,
  Box,
  Button,
  ButtonBase,
  Card,
  InputAdornment,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import CheckBoxRoundedIcon from '@mui/icons-material/CheckBoxRounded';
import CheckBoxOutlineBlankRoundedIcon from '@mui/icons-material/CheckBoxOutlineBlankRounded';
import ImageUploader from '../../components/ImageUploader';
import { PK_CITIES } from '../../constants/labels';
import { PAYMENT_METHOD } from '../../constants/enums';

const METHODS = [
  { id: PAYMENT_METHOD.COD, icon: '💵', label: 'Cash on Delivery', text: 'Buyer pays the rider in cash' },
  { id: PAYMENT_METHOD.JAZZCASH, icon: '📱', label: 'JazzCash', text: 'Buyer sends to your JazzCash number' },
  { id: PAYMENT_METHOD.EASYPAISA, icon: '📲', label: 'EasyPaisa', text: 'Buyer sends to your EasyPaisa number' },
  { id: PAYMENT_METHOD.BANK, icon: '🏦', label: 'Bank Transfer', text: 'Buyer transfers to your bank account' },
];

export const emptyShop = (user) => ({
  name: '',
  city: '',
  phone: user?.phone || '',
  email: user?.email || '',
  address: '',
  description: '',
  logo: '',
  banner: '',
  shippingFee: 0,
  paymentMethods: [PAYMENT_METHOD.COD],
  paymentAccounts: {
    jazzcash: { accountTitle: '', accountNumber: '' },
    easypaisa: { accountTitle: '', accountNumber: '' },
    bank: { bankName: '', accountTitle: '', accountNumber: '', iban: '' },
  },
});

function Section({ title, subtitle, children }) {
  return (
    <Card sx={{ p: { xs: 2.5, md: 3.5 } }}>
      <Typography variant="h6">{title}</Typography>
      {subtitle && (
        <Typography variant="body2" color="text.secondary">
          {subtitle}
        </Typography>
      )}
      <Box sx={{ mt: 2.5 }}>{children}</Box>
    </Card>
  );
}

/** Shop profile + payment settings. Used for onboarding and editing. */
export default function ShopForm({ initial, onSubmit, submitLabel, busy }) {
  const [shop, setShop] = useState(() => ({
    ...initial,
    name: initial.name || '',
    city: initial.city || '',
    phone: initial.phone || '',
    email: initial.email || '',
    address: initial.address || '',
    description: initial.description || '',
    logo: initial.logo || '',
    banner: initial.banner || '',
    shippingFee: initial.shippingFee ?? 0,
    paymentMethods: initial.paymentMethods?.length ? initial.paymentMethods : [PAYMENT_METHOD.COD],
    paymentAccounts: {
      jazzcash: { accountTitle: '', accountNumber: '', ...initial.paymentAccounts?.jazzcash },
      easypaisa: { accountTitle: '', accountNumber: '', ...initial.paymentAccounts?.easypaisa },
      bank: { bankName: '', accountTitle: '', accountNumber: '', iban: '', ...initial.paymentAccounts?.bank },
    },
  }));
  const set = (k) => (e) => setShop((s) => ({ ...s, [k]: e.target.value }));
  const setAcc = (m, k) => (e) =>
    setShop((s) => ({
      ...s,
      paymentAccounts: { ...s.paymentAccounts, [m]: { ...s.paymentAccounts[m], [k]: e.target.value } },
    }));
  const toggle = (id) =>
    setShop((s) => ({
      ...s,
      paymentMethods: s.paymentMethods.includes(id)
        ? s.paymentMethods.filter((m) => m !== id)
        : [...s.paymentMethods, id],
    }));

  return (
    <Stack
      component="form"
      spacing={3}
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ ...shop, shippingFee: Number(shop.shippingFee) || 0 });
      }}
    >
      <Section title="Shop details" subtitle="This is what buyers see on your shop page.">
        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
          <TextField
            label="Shop name"
            required
            value={shop.name}
            onChange={set('name')}
            placeholder="e.g. Ali Electronics"
            slotProps={{ htmlInput: { minLength: 3, maxLength: 60 } }}
          />
          <Autocomplete
            freeSolo
            options={PK_CITIES}
            inputValue={shop.city}
            onInputChange={(_, v) => setShop((s) => ({ ...s, city: v }))}
            renderInput={(p) => <TextField {...p} label="City" required />}
          />
          <TextField
            label="Shop phone"
            required
            value={shop.phone}
            onChange={set('phone')}
            slotProps={{ htmlInput: { inputMode: 'tel' } }}
          />
          <TextField label="Shop email (optional)" type="email" value={shop.email} onChange={set('email')} />
          <TextField
            label="Pickup / shop address (optional)"
            value={shop.address}
            onChange={set('address')}
            sx={{ gridColumn: { sm: '1 / -1' } }}
          />
          <TextField
            label="About your shop"
            multiline
            minRows={3}
            value={shop.description}
            onChange={set('description')}
            placeholder="What do you sell? Why should buyers trust you?"
            sx={{ gridColumn: { sm: '1 / -1' } }}
            slotProps={{ htmlInput: { maxLength: 1000 } }}
          />
        </Box>
        <Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: { xs: '1fr', sm: '160px 1fr' }, mt: 3 }}>
          <Box>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              Logo
            </Typography>
            <ImageUploader
              single
              value={shop.logo ? [shop.logo] : []}
              onChange={(v) => setShop((s) => ({ ...s, logo: v[0] || '' }))}
            />
          </Box>
          <Box>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              Cover banner (optional)
            </Typography>
            <ImageUploader
              single
              aspect="4 / 1"
              value={shop.banner ? [shop.banner] : []}
              onChange={(v) => setShop((s) => ({ ...s, banner: v[0] || '' }))}
            />
          </Box>
        </Box>
      </Section>

      <Section title="How buyers pay you" subtitle="Buyers pay you directly. 0% commission in Phase 1.">
        <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
          {METHODS.map((m) => {
            const on = shop.paymentMethods.includes(m.id);
            return (
              <ButtonBase
                key={m.id}
                onClick={() => toggle(m.id)}
                sx={{
                  justifyContent: 'flex-start',
                  gap: 1.5,
                  p: 2,
                  borderRadius: 3,
                  textAlign: 'left',
                  border: '1.5px solid',
                  borderColor: on ? 'primary.main' : 'divider',
                  bgcolor: on ? 'primary.50' : '#fff',
                }}
              >
                {on ? (
                  <CheckBoxRoundedIcon color="primary" />
                ) : (
                  <CheckBoxOutlineBlankRoundedIcon sx={{ color: 'divider' }} />
                )}
                <Box sx={{ fontSize: 22 }}>{m.icon}</Box>
                <Box>
                  <Typography sx={{ fontWeight: 700, fontSize: 14.5 }}>{m.label}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {m.text}
                  </Typography>
                </Box>
              </ButtonBase>
            );
          })}
          <Stack
            direction="row"
            spacing={1.5}
            sx={{
              alignItems: 'center',
              p: 2,
              borderRadius: 3,
              border: '1.5px dashed',
              borderColor: 'divider',
              opacity: 0.6,
            }}
          >
            <CheckBoxOutlineBlankRoundedIcon sx={{ color: 'divider' }} />
            <Box sx={{ fontSize: 22 }}>💳</Box>
            <Box>
              <Typography sx={{ fontWeight: 700, fontSize: 14.5 }}>Debit / Credit Card</Typography>
              <Typography variant="caption" color="text.secondary">
                Coming soon
              </Typography>
            </Box>
          </Stack>
        </Box>

        <Stack spacing={2} sx={{ mt: 2.5 }}>
          {[PAYMENT_METHOD.JAZZCASH, PAYMENT_METHOD.EASYPAISA]
            .filter((m) => shop.paymentMethods.includes(m))
            .map((m) => (
              <Box key={m} sx={{ p: 2.5, borderRadius: 3, bgcolor: '#F8FAFC', border: 1, borderColor: 'divider' }}>
                <Typography variant="subtitle2" sx={{ mb: 1.5 }}>
                  {m === PAYMENT_METHOD.JAZZCASH ? 'JazzCash' : 'EasyPaisa'} account
                </Typography>
                <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
                  <TextField
                    size="small"
                    label="Account title"
                    required
                    value={shop.paymentAccounts[m].accountTitle}
                    onChange={setAcc(m, 'accountTitle')}
                  />
                  <TextField
                    size="small"
                    label="Mobile account number"
                    required
                    placeholder="03…"
                    value={shop.paymentAccounts[m].accountNumber}
                    onChange={setAcc(m, 'accountNumber')}
                    slotProps={{ htmlInput: { inputMode: 'tel' } }}
                  />
                </Box>
              </Box>
            ))}
          {shop.paymentMethods.includes(PAYMENT_METHOD.BANK) && (
            <Box sx={{ p: 2.5, borderRadius: 3, bgcolor: '#F8FAFC', border: 1, borderColor: 'divider' }}>
              <Typography variant="subtitle2" sx={{ mb: 1.5 }}>
                Bank account
              </Typography>
              <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
                <TextField
                  size="small"
                  label="Bank name"
                  required
                  value={shop.paymentAccounts.bank.bankName}
                  onChange={setAcc(PAYMENT_METHOD.BANK, 'bankName')}
                />
                <TextField
                  size="small"
                  label="Account title"
                  required
                  value={shop.paymentAccounts.bank.accountTitle}
                  onChange={setAcc(PAYMENT_METHOD.BANK, 'accountTitle')}
                />
                <TextField
                  size="small"
                  label="Account number"
                  value={shop.paymentAccounts.bank.accountNumber}
                  onChange={setAcc(PAYMENT_METHOD.BANK, 'accountNumber')}
                />
                <TextField
                  size="small"
                  label="IBAN"
                  placeholder="PK…"
                  value={shop.paymentAccounts.bank.iban}
                  onChange={setAcc(PAYMENT_METHOD.BANK, 'iban')}
                />
              </Box>
            </Box>
          )}
        </Stack>

        <TextField
          label="Delivery charge per order"
          type="number"
          value={shop.shippingFee}
          onChange={set('shippingFee')}
          helperText="Use 0 for free delivery."
          sx={{ mt: 3, maxWidth: 280 }}
          slotProps={{
            input: { startAdornment: <InputAdornment position="start">Rs.</InputAdornment> },
            htmlInput: { min: 0 },
          }}
        />
      </Section>

      <Box>
        <Button
          type="submit"
          variant="contained"
          size="large"
          disabled={busy || shop.paymentMethods.length === 0}
          sx={{ px: 5 }}
        >
          {submitLabel}
        </Button>
      </Box>
    </Stack>
  );
}
