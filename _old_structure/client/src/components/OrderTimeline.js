import { Alert, Box, Collapse, Button, Step, StepLabel, Stepper, Typography } from '@mui/material';
import { useState } from 'react';
import { formatDateTime } from '../utils/format';

const STEPS = [
  { key: 'placed', label: 'Order placed' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'delivered', label: 'Delivered' },
];

/** Placed › Accepted › Shipped › Delivered progress plus the full event history. */
export default function OrderTimeline({ order }) {
  const [showLog, setShowLog] = useState(false);
  const reached = STEPS.findIndex((s) => s.key === order.status);
  const when = (key) => [...order.timeline].reverse().find((e) => e.status === key)?.at;

  return (
    <Box>
      {order.status === 'cancelled' ? (
        <Alert severity="error" variant="outlined">
          <Typography sx={{ fontWeight: 700 }}>Order cancelled</Typography>
          {order.cancelReason && <Typography variant="body2">{order.cancelReason}</Typography>}
        </Alert>
      ) : (
        <Stepper activeStep={order.status === 'delivered' ? STEPS.length : reached + 1} alternativeLabel>
          {STEPS.map((s, i) => (
            <Step key={s.key} completed={i <= reached}>
              <StepLabel optional={i <= reached && when(s.key) ? <Typography variant="caption" color="text.secondary">{formatDateTime(when(s.key))}</Typography> : null}>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>{s.label}</Typography>
              </StepLabel>
            </Step>
          ))}
        </Stepper>
      )}

      <Button size="small" onClick={() => setShowLog((v) => !v)} sx={{ mt: 2 }}>
        {showLog ? 'Hide' : 'Show'} order history ({order.timeline.length})
      </Button>
      <Collapse in={showLog}>
        <Box component="ol" sx={{ listStyle: 'none', pl: 2, ml: 1, mt: 1, borderLeft: 2, borderColor: 'divider' }}>
          {[...order.timeline].reverse().map((e, i) => (
            <Box component="li" key={i} sx={{ position: 'relative', pb: 1.5, '&::before': { content: '""', position: 'absolute', left: -23, top: 6, width: 10, height: 10, borderRadius: '50%', bgcolor: i === 0 ? 'primary.main' : 'divider' } }}>
              <Typography variant="caption" color="text.secondary">{formatDateTime(e.at)}</Typography>
              <Typography variant="body2">{e.note || e.status}</Typography>
            </Box>
          ))}
        </Box>
      </Collapse>
    </Box>
  );
}
