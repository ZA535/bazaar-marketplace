import { Link as RouterLink } from 'react-router-dom';
import { Alert, Box, Card, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';
import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import CheckCircleOutlineRoundedIcon from '@mui/icons-material/CheckCircleOutlineRounded';
import HourglassEmptyRoundedIcon from '@mui/icons-material/HourglassEmptyRounded';
import ReportGmailerrorredRoundedIcon from '@mui/icons-material/ReportGmailerrorredRounded';
import { useFetch } from '../../hooks/useFetch';
import { ErrorBox, PageHeader, PageLoader, StatCard, StatusChip } from '../../components/ui';
import { formatDate, formatPrice } from '../../utils/format';
import { PAYMENT_LABEL, PAYMENT_STATUS_META } from '../../constants/labels';

const monthName = (ym) => {
  const [y, m] = ym.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-PK', { month: 'long', year: 'numeric' });
};

function TableCard({ title, empty, head, rows }) {
  return (
    <Card>
      <Typography variant="h6" sx={{ p: 2.5 }}>
        {title}
      </Typography>
      {rows.length === 0 ? (
        <Typography color="text.secondary" sx={{ px: 2.5, pb: 3 }}>
          {empty}
        </Typography>
      ) : (
        <Box sx={{ overflowX: 'auto' }}>
          <Table>
            <TableHead>
              <TableRow>
                {head.map((h, i) => (
                  <TableCell key={h} align={i ? 'right' : 'left'}>
                    {h}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>{rows}</TableBody>
          </Table>
        </Box>
      )}
    </Card>
  );
}

export default function Earnings() {
  const { data, loading, error, reload } = useFetch('/seller/earnings');
  if (loading) return <PageLoader />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  const { totals, monthly, byMethod, recent, commissionNote } = data;

  return (
    <Box>
      <PageHeader title="My earnings" subtitle="Money from your orders. Buyers pay you directly." />
      <Alert severity="success" icon={false} sx={{ mb: 3, fontWeight: 600 }}>
        🎉 {commissionNote}
      </Alert>

      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr 1fr', lg: 'repeat(4, 1fr)' }, mb: 3 }}>
        <StatCard
          label="Total earned"
          value={formatPrice(totals.earned)}
          sub={`${totals.deliveredOrders} delivered orders`}
          icon={<AccountBalanceWalletOutlinedIcon />}
          tone="success"
        />
        <StatCard
          label="Payments received"
          value={formatPrice(totals.received)}
          sub="Marked as paid"
          icon={<CheckCircleOutlineRoundedIcon />}
          tone="primary"
        />
        <StatCard
          label="In progress"
          value={formatPrice(totals.pending)}
          sub="Not delivered yet"
          icon={<HourglassEmptyRoundedIcon />}
          tone="warning"
        />
        <StatCard
          label="Delivered, unpaid"
          value={formatPrice(totals.awaitingPayment)}
          sub="Follow up with buyers"
          icon={<ReportGmailerrorredRoundedIcon />}
          tone="error"
        />
      </Box>

      <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' }, mb: 3 }}>
        <TableCard
          title="Last 6 months"
          empty="No delivered orders in the last 6 months."
          head={['Month', 'Orders', 'Earnings']}
          rows={monthly.map((m) => (
            <TableRow key={m.month} hover>
              <TableCell>{monthName(m.month)}</TableCell>
              <TableCell align="right">{m.orders}</TableCell>
              <TableCell align="right" sx={{ fontWeight: 700 }}>
                {formatPrice(m.amount)}
              </TableCell>
            </TableRow>
          ))}
        />
        <TableCard
          title="By payment method"
          empty="Nothing yet."
          head={['Method', 'Orders', 'Amount']}
          rows={byMethod.map((m) => (
            <TableRow key={m._id} hover>
              <TableCell>{PAYMENT_LABEL[m._id]}</TableCell>
              <TableCell align="right">{m.orders}</TableCell>
              <TableCell align="right" sx={{ fontWeight: 700 }}>
                {formatPrice(m.amount)}
              </TableCell>
            </TableRow>
          ))}
        />
      </Box>

      <TableCard
        title="Recent delivered orders"
        empty="Delivered orders will show here."
        head={['Order', 'Delivered', 'Method', 'Payment', 'Amount']}
        rows={recent.map((o) => (
          <TableRow key={o._id} hover>
            <TableCell>
              <Typography
                component={RouterLink}
                to={`/seller/orders/${o._id}`}
                sx={{ fontWeight: 700, color: 'primary.main' }}
              >
                #{o.orderNumber}
              </Typography>
            </TableCell>
            <TableCell align="right">{formatDate(o.deliveredAt)}</TableCell>
            <TableCell align="right">{PAYMENT_LABEL[o.paymentMethod]}</TableCell>
            <TableCell align="right">
              <StatusChip map={PAYMENT_STATUS_META} value={o.payment.status} />
            </TableCell>
            <TableCell align="right" sx={{ fontWeight: 700 }}>
              {formatPrice(o.total)}
            </TableCell>
          </TableRow>
        ))}
      />
    </Box>
  );
}
