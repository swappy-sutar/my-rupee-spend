import { PAGINATION_DEFAULTS } from '../constants/appConstants.js';

export function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function buildPagination(pageInput, limitInput) {
  const page = Math.max(PAGINATION_DEFAULTS.PAGE, Number.parseInt(pageInput, 10) || 1);
  const rawLimit = Number.parseInt(limitInput, 10) || PAGINATION_DEFAULTS.LIMIT;
  const limit = Math.min(PAGINATION_DEFAULTS.MAX_LIMIT, Math.max(1, rawLimit));
  const skip = (page - 1) * limit;

  return { page, limit, skip };
}

export function buildPaginationMeta({ page, limit, total }) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return {
    page,
    limit,
    total,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}

export function buildSortObject(sortBy, sortOrder, allowedFields, defaultField) {
  const field = allowedFields[sortBy] || defaultField;
  const direction = sortOrder === 'asc' ? 1 : -1;
  return { [field]: direction, _id: direction };
}
