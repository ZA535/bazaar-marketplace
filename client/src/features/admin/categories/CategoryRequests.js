import { useState } from 'react';
import toast from 'react-hot-toast';
import {
  Box,
  Button,
  Card,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import api, { errMsg } from '../../../api/client';
import { clearCache } from '../../../hooks/useFetch';
import { Empty, Modal, StatusChip } from '../../../components/ui';
import { CATEGORY_STATUS, REVIEW_ACTION } from '../../../constants/enums';
import { CATEGORY_STATUS_META } from '../../../constants/labels';
import { formatDate } from '../../../utils/format';

/** Categories that sellers asked for. Approving makes them visible in the product form right away. */
export default function CategoryRequests({ requests, onChanged }) {
  const [rejecting, setRejecting] = useState(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState('');

  const review = async (c, action, extra = {}) => {
    setBusy(c._id);
    try {
      const { data } = await api.patch(`/admin/categories/${c._id}/review`, { action, ...extra });
      toast.success(data.message);
      clearCache('/categories');
      setRejecting(null);
      onChanged();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy('');
    }
  };

  if (!requests.length) {
    return (
      <Card sx={{ p: 3 }}>
        <Empty
          icon="📭"
          title="No requests"
          text="When a seller can't find their category, their request shows up here."
        />
      </Card>
    );
  }

  return (
    <Card>
      <Box sx={{ overflowX: 'auto' }}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Requested category</TableCell>
              <TableCell>Seller</TableCell>
              <TableCell>Note</TableCell>
              <TableCell>Date</TableCell>
              <TableCell>Status</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {requests.map((c) => (
              <TableRow key={c._id} hover>
                <TableCell>
                  <Typography sx={{ fontWeight: 700 }}>{c.name}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {c.parent ? `Inside ${c.parent.name}` : 'New main category'}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Typography variant="body2">{c.requestedBy?.name || '—'}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {c.requestedBy?.email}
                  </Typography>
                </TableCell>
                <TableCell sx={{ maxWidth: 260 }}>
                  <Typography variant="body2" color="text.secondary">
                    {c.requestNote || '—'}
                  </Typography>
                  {c.status === CATEGORY_STATUS.REJECTED && (
                    <Typography variant="caption" color="error.main">
                      Reason: {c.rejectionReason}
                    </Typography>
                  )}
                </TableCell>
                <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatDate(c.createdAt)}</TableCell>
                <TableCell>
                  <StatusChip map={CATEGORY_STATUS_META} value={c.status} />
                </TableCell>
                <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                  {c.status === CATEGORY_STATUS.PENDING && (
                    <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
                      <Button
                        size="small"
                        variant="contained"
                        color="success"
                        startIcon={<CheckRoundedIcon />}
                        disabled={busy === c._id}
                        onClick={() => review(c, REVIEW_ACTION.APPROVE)}
                      >
                        Approve
                      </Button>
                      <Button
                        size="small"
                        variant="outlined"
                        color="error"
                        startIcon={<CloseRoundedIcon />}
                        disabled={busy === c._id}
                        onClick={() => {
                          setRejecting(c);
                          setReason('');
                        }}
                      >
                        Reject
                      </Button>
                    </Stack>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Box>

      <Modal open={Boolean(rejecting)} onClose={() => setRejecting(null)} title={`Reject "${rejecting?.name}"`}>
        <Stack
          component="form"
          spacing={2.5}
          sx={{ pt: 1 }}
          onSubmit={(e) => {
            e.preventDefault();
            review(rejecting, REVIEW_ACTION.REJECT, { reason });
          }}
        >
          <TextField
            label="Reason (shown to the seller)"
            multiline
            minRows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Please use Electronics › Wearables"
            slotProps={{ htmlInput: { maxLength: 300 } }}
          />
          <Button type="submit" variant="contained" color="error" size="large" disabled={Boolean(busy)}>
            Reject request
          </Button>
        </Stack>
      </Modal>
    </Card>
  );
}
