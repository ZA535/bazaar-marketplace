import { CATEGORY_STATUS } from '../../constants/enums.js';
import { AppError } from '../../utils/AppError.js';
import { escapeRegex, isId, num, optionalImage, str } from '../../utils/validators.js';
import Category from './category.model.js';

/** A parent must exist and be top-level (we support category › sub-category). */
async function readParent(parentId, selfId, visibleOnly = false) {
  if (!parentId) return null;
  if (!isId(parentId) || String(parentId) === String(selfId)) throw AppError.badRequest('Invalid parent category.');
  const parent = await Category.findOne({ _id: parentId, ...(visibleOnly ? Category.visibleFilter() : {}) });
  if (!parent) throw AppError.badRequest('Parent category not found.');
  if (parent.parent) throw AppError.badRequest('Only two levels are supported (category › sub-category).');
  return parent._id;
}

/** Fails if a category with this name already exists under the same parent. */
export async function assertUniqueName(name, parent, exceptId) {
  const clash = await Category.findOne({
    name: new RegExp(`^${escapeRegex(name)}$`, 'i'),
    parent: parent || null,
    status: { $ne: CATEGORY_STATUS.REJECTED },
    ...(exceptId ? { _id: { $ne: exceptId } } : {}),
  }).select('status');
  if (clash) {
    throw AppError.conflict(
      clash.status === CATEGORY_STATUS.PENDING
        ? 'This category was already requested and is waiting for approval.'
        : 'This category already exists.'
    );
  }
}

/** Admin create/update form. */
export async function readCategory(body, selfId) {
  const name = str(body.name, 60);
  if (name.length < 2) throw AppError.badRequest('Category name is required.');
  const sortOrder = num(body.sortOrder) ?? 0;
  return {
    name,
    icon: str(body.icon, 8) || '🛍️',
    image: optionalImage(body.image),
    parent: await readParent(body.parent, selfId),
    sortOrder: Number.isNaN(sortOrder) ? 0 : Math.max(-1000, Math.min(1000, sortOrder)),
    isActive: body.isActive !== false,
  };
}

/** Seller's request for a new category. */
export async function readCategoryRequest(body) {
  const name = str(body.name, 60);
  if (name.length < 2) throw AppError.badRequest('Please enter the category name.');
  return { name, parent: await readParent(body.parent, null, true), requestNote: str(body.note, 300) };
}
