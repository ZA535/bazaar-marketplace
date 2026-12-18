import { MESSAGES } from '../../constants/messages.js';
import { AppError } from '../../utils/AppError.js';
import { isId, num, optionalImage, safeLink, str } from '../../utils/validators.js';
import Banner from './banner.model.js';

const COLOR_RE = /^#[0-9a-f]{3,8}$/i;

function readBanner(body) {
  const image = optionalImage(body.image);
  if (!image) throw AppError.badRequest('Banner image is required.');
  const sortOrder = num(body.sortOrder) ?? 0;
  return {
    title: str(body.title, 100),
    subtitle: str(body.subtitle, 200),
    image,
    link: safeLink(body.link),
    buttonText: str(body.buttonText, 30) || 'Shop now',
    bgColor: COLOR_RE.test(body.bgColor || '') ? body.bgColor : '#1e3a8a',
    sortOrder: Number.isNaN(sortOrder) ? 0 : sortOrder,
    isActive: body.isActive !== false,
  };
}

// GET /api/admin/banners
export async function listBanners(_req, res) {
  res.json({ banners: await Banner.find().sort('sortOrder -createdAt').lean() });
}

// POST /api/admin/banners
export async function createBanner(req, res) {
  const banner = await Banner.create(readBanner(req.body));
  res.status(201).json({ banner, message: 'Banner added.' });
}

// PUT /api/admin/banners/:id
export async function updateBanner(req, res) {
  if (!isId(req.params.id)) throw AppError.badRequest(MESSAGES.invalid('banner'));
  const banner = await Banner.findByIdAndUpdate(req.params.id, readBanner(req.body), {
    returnDocument: 'after',
    runValidators: true,
  });
  if (!banner) throw AppError.notFound(MESSAGES.notFound('Banner'));
  res.json({ banner, message: 'Banner saved.' });
}

// DELETE /api/admin/banners/:id
export async function deleteBanner(req, res) {
  if (!isId(req.params.id)) throw AppError.badRequest(MESSAGES.invalid('banner'));
  await Banner.deleteOne({ _id: req.params.id });
  res.json({ message: 'Banner deleted.' });
}
