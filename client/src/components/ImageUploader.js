import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { Box, ButtonBase, Chip, CircularProgress, IconButton, Stack, Typography } from '@mui/material';
import AddPhotoAlternateOutlinedIcon from '@mui/icons-material/AddPhotoAlternateOutlined';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import { errMsg, uploadImages } from '../api/client';

const roundBtn = {
  bgcolor: 'rgba(255,255,255,.95)',
  boxShadow: 1,
  borderRadius: '50%',
  p: 0.4,
  '&:hover': { bgcolor: '#fff' },
};

/** Upload and arrange up to `max` images. The first image is the cover. */
export default function ImageUploader({ value = [], onChange, max = 6, single = false, aspect = '1 / 1', columns }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const limit = single ? 1 : max;

  const pick = async (e) => {
    const files = [...e.target.files].slice(0, single ? 1 : limit - value.length);
    e.target.value = '';
    if (!files.length) return;
    const tooBig = files.find((f) => f.size > 5 * 1024 * 1024);
    if (tooBig) return toast.error(`${tooBig.name} is larger than 5 MB.`);
    setBusy(true);
    try {
      const urls = await uploadImages(files);
      onChange(single ? urls.slice(0, 1) : [...value, ...urls].slice(0, max));
    } catch (err) {
      toast.error(errMsg(err, 'Upload failed.'));
    } finally {
      setBusy(false);
    }
  };

  const move = (i, dir) => {
    const next = [...value];
    [next[i], next[i + dir]] = [next[i + dir], next[i]];
    onChange(next);
  };

  return (
    <Box>
      <Box
        sx={{
          display: 'grid',
          gap: 1.5,
          gridTemplateColumns: columns || (single ? '1fr' : { xs: 'repeat(3, 1fr)', sm: 'repeat(6, 1fr)' }),
        }}
      >
        {value.map((src, i) => (
          <Box
            key={src}
            sx={{
              position: 'relative',
              aspectRatio: aspect,
              borderRadius: 3,
              overflow: 'hidden',
              border: 1,
              borderColor: 'divider',
              bgcolor: '#F1F4F9',
              '&:hover .move': { opacity: 1 },
            }}
          >
            <Box component="img" src={src} alt="" sx={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            {!single && i === 0 && (
              <Chip
                label="Cover"
                size="small"
                sx={{
                  position: 'absolute',
                  left: 6,
                  top: 6,
                  height: 20,
                  fontSize: 10.5,
                  bgcolor: 'rgba(15,23,42,.8)',
                  color: '#fff',
                }}
              />
            )}
            <IconButton
              size="small"
              onClick={() => onChange(value.filter((_, j) => j !== i))}
              sx={{ ...roundBtn, position: 'absolute', right: 6, top: 6 }}
              aria-label="Remove image"
            >
              <CloseRoundedIcon sx={{ fontSize: 16 }} />
            </IconButton>
            {!single && value.length > 1 && (
              <Stack
                className="move"
                direction="row"
                sx={{
                  position: 'absolute',
                  left: 6,
                  right: 6,
                  bottom: 6,
                  justifyContent: 'space-between',
                  opacity: 0,
                  transition: 'opacity .2s',
                }}
              >
                <IconButton
                  size="small"
                  disabled={i === 0}
                  onClick={() => move(i, -1)}
                  sx={{ ...roundBtn, visibility: i === 0 ? 'hidden' : 'visible' }}
                  aria-label="Move left"
                >
                  <ChevronLeftRoundedIcon sx={{ fontSize: 16 }} />
                </IconButton>
                <IconButton
                  size="small"
                  disabled={i === value.length - 1}
                  onClick={() => move(i, 1)}
                  sx={{ ...roundBtn, visibility: i === value.length - 1 ? 'hidden' : 'visible' }}
                  aria-label="Move right"
                >
                  <ChevronRightRoundedIcon sx={{ fontSize: 16 }} />
                </IconButton>
              </Stack>
            )}
          </Box>
        ))}
        {value.length < limit && (
          <ButtonBase
            onClick={() => inputRef.current?.click()}
            disabled={busy}
            sx={{
              aspectRatio: aspect,
              borderRadius: 3,
              border: '2px dashed',
              borderColor: 'divider',
              flexDirection: 'column',
              gap: 0.5,
              color: 'text.secondary',
              bgcolor: '#FAFBFD',
              transition: '.2s',
              '&:hover': { borderColor: 'primary.main', color: 'primary.main', bgcolor: 'primary.50' },
            }}
          >
            {busy ? <CircularProgress size={22} /> : <AddPhotoAlternateOutlinedIcon />}
            <Typography variant="caption" sx={{ fontWeight: 600 }}>
              {busy ? 'Uploading…' : single ? 'Upload' : `Add photo ${value.length}/${max}`}
            </Typography>
          </ButtonBase>
        )}
      </Box>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        multiple={!single}
        hidden
        onChange={pick}
      />
    </Box>
  );
}
