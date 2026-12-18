import { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Alert,
  Box,
  Button,
  Card,
  Divider,
  Link,
  MenuItem,
  Skeleton,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import CategoryOutlinedIcon from '@mui/icons-material/CategoryOutlined';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import api, { errMsg } from '../../../api/client';
import { useAuth } from '../../../context/AuthContext';
import { clearCache, useFetch } from '../../../hooks/useFetch';
import { Modal, StatusChip } from '../../../components/ui';
import { CATEGORY_STATUS, ROLES } from '../../../constants/enums';
import { CATEGORY_STATUS_META } from '../../../constants/labels';

/** Splits a saved category id into its main category and sub-category. */
function findSelection(tree, id) {
  for (const main of tree) {
    if (main._id === id) return { main, sub: null };
    const sub = main.children.find((c) => c._id === id);
    if (sub) return { main, sub };
  }
  return { main: null, sub: null };
}

const EMPTY_REQUEST = { name: '', parent: '', note: '', icon: '🛍️' };

/**
 * "Category" card of the product form.
 * Sellers pick a main category, then a sub-category. If theirs is missing they can request a new one
 * (an admin approves it in Admin panel › Categories). Admins can add a category right here.
 */
export default function CategorySection({ value, onChange }) {
  const { user } = useAuth();
  const isAdmin = user?.role === ROLES.ADMIN;
  const { data, loading, error, reload } = useFetch('/categories');
  const requests = useFetch(isAdmin ? null : '/categories/requests/mine');
  const [dialog, setDialog] = useState(false);
  const [draft, setDraft] = useState(EMPTY_REQUEST);
  const [busy, setBusy] = useState(false);

  const tree = data?.categories || [];
  const { main, sub } = findSelection(tree, value);
  const myRequests = requests.data?.requests || [];

  const openDialog = () => {
    setDraft({ ...EMPTY_REQUEST, parent: main?._id || '' });
    setDialog(true);
  };

  const submitDraft = async (e) => {
    // The dialog is rendered inside the product <form>; stop the submit from reaching it.
    e.preventDefault();
    e.stopPropagation();
    setBusy(true);
    try {
      if (isAdmin) {
        const { data: res } = await api.post('/admin/categories', {
          name: draft.name,
          icon: draft.icon,
          parent: draft.parent || null,
        });
        clearCache('/categories');
        await reload(true);
        onChange(res.category._id);
        toast.success(`${res.message} It is now selected.`);
      } else {
        const { data: res } = await api.post('/categories/requests', {
          name: draft.name,
          parent: draft.parent || null,
          note: draft.note,
        });
        requests.reload(true);
        toast.success(res.message, { duration: 6000 });
      }
      setDialog(false);
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const set = (k) => (e) => setDraft((d) => ({ ...d, [k]: e.target.value }));

  return (
    <Card sx={{ p: { xs: 2.5, md: 3.5 } }}>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
        <CategoryOutlinedIcon color="primary" />
        <Box sx={{ flex: 1 }}>
          <Typography variant="h6">Category</Typography>
          <Typography variant="body2" color="text.secondary">
            Choose where buyers will find this product. Pick the main category first, then the sub-category.
          </Typography>
        </Box>
      </Stack>

      <Box sx={{ mt: 2.5 }}>
        {loading ? (
          <Skeleton variant="rounded" height={56} />
        ) : error ? (
          <Alert severity="error" action={<Button onClick={() => reload()}>Retry</Button>}>
            {error}
          </Alert>
        ) : !tree.length ? (
          <Alert severity="warning">
            No categories exist yet.{' '}
            {isAdmin ? (
              <>
                Add one below, or manage them in{' '}
                <Link component={RouterLink} to="/admin/categories">
                  Admin panel › Categories
                </Link>
                .
              </>
            ) : (
              'Request one below. The admin adds categories in Admin panel › Categories.'
            )}
          </Alert>
        ) : (
          <>
            <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
              <TextField
                select
                required
                label="Main category"
                value={main?._id || ''}
                onChange={(e) => onChange(e.target.value)}
                helperText="e.g. Electronics, Fashion, Home"
              >
                {tree.map((c) => (
                  <MenuItem key={c._id} value={c._id}>
                    <Box component="span" sx={{ mr: 1 }}>
                      {c.icon}
                    </Box>
                    {c.name}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                select
                label="Sub-category"
                value={sub?._id || ''}
                onChange={(e) => onChange(e.target.value || main._id)}
                disabled={!main || !main.children.length}
                helperText={
                  !main
                    ? 'Choose a main category first'
                    : main.children.length
                      ? 'Optional, but helps buyers find you'
                      : 'This category has no sub-categories'
                }
                slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
              >
                <MenuItem value="">
                  <Typography color="text.secondary">{main ? `All of ${main.name}` : '—'}</Typography>
                </MenuItem>
                {main?.children.map((c) => (
                  <MenuItem key={c._id} value={c._id}>
                    {c.name}
                  </MenuItem>
                ))}
              </TextField>
            </Box>

            {main && (
              <Stack
                direction="row"
                spacing={0.5}
                sx={{ mt: 2, alignItems: 'center', flexWrap: 'wrap', color: 'text.secondary' }}
              >
                <Typography variant="body2">Buyers will find it in:</Typography>
                <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.primary' }}>
                  {main.icon} {main.name}
                </Typography>
                {sub && (
                  <>
                    <ChevronRightRoundedIcon fontSize="small" />
                    <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.primary' }}>
                      {sub.name}
                    </Typography>
                  </>
                )}
              </Stack>
            )}
          </>
        )}

        <Divider sx={{ my: 2.5 }} />
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ alignItems: { sm: 'center' } }}>
          <Typography variant="body2" color="text.secondary" sx={{ flex: 1 }}>
            {isAdmin ? 'Need a category that is not listed?' : "Can't find the right category? Ask us to add it."}
          </Typography>
          <Button variant="outlined" startIcon={<AddRoundedIcon />} onClick={openDialog}>
            {isAdmin ? 'Add new category' : 'Request a new category'}
          </Button>
          {isAdmin && (
            <Button component={RouterLink} to="/admin/categories">
              Manage all
            </Button>
          )}
        </Stack>

        {!isAdmin && myRequests.length > 0 && (
          <Box sx={{ mt: 2.5 }}>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              Your category requests
            </Typography>
            <Stack spacing={1}>
              {myRequests.slice(0, 5).map((r) => (
                <Stack
                  key={r._id}
                  direction="row"
                  spacing={1.5}
                  sx={{ alignItems: 'center', p: 1.25, borderRadius: 2, bgcolor: 'action.hover' }}
                >
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
                      {r.parent ? `${r.parent.name} › ` : ''}
                      {r.name}
                    </Typography>
                    {r.status === CATEGORY_STATUS.REJECTED && r.rejectionReason && (
                      <Typography variant="caption" color="error.main">
                        {r.rejectionReason}
                      </Typography>
                    )}
                  </Box>
                  <StatusChip map={CATEGORY_STATUS_META} value={r.status} />
                  {r.status === CATEGORY_STATUS.APPROVED && r._id !== value && (
                    <Button size="small" onClick={() => onChange(r._id)}>
                      Use
                    </Button>
                  )}
                </Stack>
              ))}
            </Stack>
          </Box>
        )}
      </Box>

      <Modal
        open={dialog}
        onClose={() => setDialog(false)}
        title={isAdmin ? 'Add a category' : 'Request a new category'}
        maxWidth="sm"
      >
        <Stack component="form" onSubmit={submitDraft} spacing={2.5} sx={{ pt: 1 }}>
          {!isAdmin && (
            <Alert severity="info">
              Our team reviews requests, usually within a day. You can save this product in the closest category now and
              move it later.
            </Alert>
          )}
          <Stack direction="row" spacing={1.5}>
            <TextField
              label="Category name"
              required
              autoFocus
              value={draft.name}
              onChange={set('name')}
              placeholder="e.g. Smart Watches"
              sx={{ flex: 1 }}
              slotProps={{ htmlInput: { minLength: 2, maxLength: 60 } }}
            />
            {isAdmin && (
              <TextField
                label="Emoji"
                value={draft.icon}
                onChange={set('icon')}
                sx={{ width: 96, '& input': { textAlign: 'center', fontSize: 20 } }}
                slotProps={{ htmlInput: { maxLength: 8 } }}
              />
            )}
          </Stack>
          <TextField
            select
            label="Where should it go?"
            value={draft.parent}
            onChange={set('parent')}
            slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
          >
            <MenuItem value="">As a new main category</MenuItem>
            {tree.map((c) => (
              <MenuItem key={c._id} value={c._id}>
                Inside {c.icon} {c.name}
              </MenuItem>
            ))}
          </TextField>
          {!isAdmin && (
            <TextField
              label="What will you sell in it? (optional)"
              multiline
              minRows={2}
              value={draft.note}
              onChange={set('note')}
              slotProps={{ htmlInput: { maxLength: 300 } }}
            />
          )}
          <Button type="submit" variant="contained" size="large" disabled={busy}>
            {busy ? 'Sending…' : isAdmin ? 'Add and select' : 'Send request'}
          </Button>
        </Stack>
      </Modal>
    </Card>
  );
}
