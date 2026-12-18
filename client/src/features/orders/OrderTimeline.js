import { Alert, Box, Collapse, Button, Step, StepLabel, Stepper, Typography } from '@mui/material';
import { useState } from 'react';
import { formatDateTime } from '../../utils/format';
import { ORDER_STATUS } from '../../constants/enums';

const STEPS = [
  { key: ORDER_STATUS.PLACED, label: 'Order placed' },
  { key: ORDER_STATUS.ACCEPTED, label: 'Accepted' },
  { key: ORDER_STATUS.SHIPPED, label: 'Shipped' },
  { key: ORDER_STATUS.DELIVERED, label: 'Delivered' },
];

/** Placed › Accepted › Shipped › Delivered progress plus the full event history. */
export default function OrderTimeline({ order }) {
  const [showLog, setShowLog] = useState(false);
  const reached = STEPS.findIndex((s) => s.key === order.status);
  const when = (key) => [...order.timeline].reverse().find((e) => e.status === key)?.at;

  return (
    <Box>
      {order.status === ORDER_STATUS.CANCELLED ? (
        <Alert severity="error" variant="outlined">
          <Typography sx={{ fontWeight: 700 }}>Order cancelled</Typography>
          {order.cancelReason && <Typography variant="body2">{order.cancelReason}</Typography>}
        </Alert>
      ) : (
        <Stepper activeStep={order.status === ORDER_STATUS.DELIVERED ? STEPS.length : reached + 1} alternativeLabel>
          {STEPS.map((s, i) => (
            <Step key={s.key} completed={i <= reached}>
              <StepLabel
                optional={
                  i <= reached && when(s.key) ? (
                    <Typography variant="caption" color="text.secondary">
                      {formatDateTime(when(s.key))}
                    </Typography>
                  ) : null
                }
              >
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {s.label}
                </Typography>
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
            <Box
              component="li"
              key={i}
              sx={{
                position: 'relative',
                pb: 1.5,
                '&::before': {
                  content: '""',
                  position: 'absolute',
                  left: -23,
                  top: 6,
                  width: 10,
                  height: 10,
                  borderRadius: '50%',
                  bgcolor: i === 0 ? 'primary.main' : 'divider',
                },
              }}
            >
              <Typography variant="caption" color="text.secondary">
                {formatDateTime(e.at)}
              </Typography>
              <Typography variant="body2">{e.note || e.status}</Typography>
            </Box>
          ))}
        </Box>
      </Collapse>
    </Box>
  );
}
