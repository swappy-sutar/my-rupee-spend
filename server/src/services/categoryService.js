import mongoose from 'mongoose';
import { ALL_DEFAULT_CATEGORIES } from '../constants/expenseConstants.js';
import { ERROR_CODES } from '../constants/httpStatus.js';
import { Category } from '../models/Category.js';
import { Expense } from '../models/Expense.js';
import { BadRequestError, ConflictError, NotFoundError } from '../utils/AppError.js';
import { parseDateBoundaryToUtc } from '../utils/dateTz.js';

function slugifyCategoryName(name) {
  return (
    name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'category'
  );
}

export async function ensureDefaultCategories(userId) {
  const existing = await Category.find({ userId }).select('slug type');
  const existingKeys = new Set(existing.map((c) => `${c.slug}:${c.type}`));

  const missingDefaults = ALL_DEFAULT_CATEGORIES.filter(
    (cat) => !existingKeys.has(`${cat.slug}:${cat.type}`)
  ).map((cat) => ({
    ...cat,
    userId,
    isDefault: true,
    isArchived: false,
  }));

  if (missingDefaults.length === 0) {
    return;
  }

  try {
    await Category.insertMany(missingDefaults, { ordered: false });
  } catch (err) {
    if (err?.code !== 11000) {
      throw err;
    }
  }
}

export async function listCategories(userId, { type, includeArchived = false } = {}) {
  await ensureDefaultCategories(userId);

  const filter = { userId };
  if (!includeArchived) {
    filter.isArchived = false;
  }
  if (type) {
    filter.type = type === 'both' ? 'both' : { $in: [type, 'both'] };
  }

  const categories = await Category.find(filter).sort({ isDefault: -1, name: 1 });
  return categories.map((c) => c.toJSON());
}

export async function createCategory(userId, { name, type, icon, color }) {
  await ensureDefaultCategories(userId);

  const slug = slugifyCategoryName(name);
  const existing = await Category.findOne({ userId, slug, type });
  if (existing) {
    if (existing.isArchived) {
      existing.isArchived = false;
      existing.name = name;
      existing.icon = icon;
      existing.color = color;
      await existing.save();
      return existing.toJSON();
    }
    throw new ConflictError('Category with this name already exists', ERROR_CODES.DUPLICATE_RESOURCE);
  }

  const category = await Category.create({
    userId,
    name,
    slug,
    type,
    icon,
    color,
    isDefault: false,
  });

  return category.toJSON();
}

export async function updateCategory(userId, categoryId, updates) {
  const category = await Category.findOne({ _id: categoryId, userId });
  if (!category) {
    throw new NotFoundError('Category not found');
  }

  if (category.isDefault) {
    throw new BadRequestError('Default categories cannot be modified');
  }

  const nextName = updates.name !== undefined ? updates.name : category.name;
  const nextType = updates.type !== undefined ? updates.type : category.type;
  const nextSlug = slugifyCategoryName(nextName);

  if (nextSlug !== category.slug || nextType !== category.type) {
    const duplicate = await Category.findOne({
      userId,
      slug: nextSlug,
      type: nextType,
      _id: { $ne: category._id },
    });
    if (duplicate) {
      throw new ConflictError(
        'Another category with this name and type already exists',
        ERROR_CODES.DUPLICATE_RESOURCE
      );
    }
  }

  category.name = nextName;
  category.slug = nextSlug;
  category.type = nextType;
  if (updates.icon !== undefined) category.icon = updates.icon;
  if (updates.color !== undefined) category.color = updates.color;

  await category.save();
  return category.toJSON();
}

export async function deleteCategory(userId, categoryId, { reassignToCategoryId } = {}) {
  const category = await Category.findOne({ _id: categoryId, userId });
  if (!category) {
    throw new NotFoundError('Category not found');
  }

  if (category.isDefault) {
    throw new BadRequestError('Default categories cannot be deleted');
  }

  const referencedCount = await Expense.countDocuments({
    categoryId: category._id,
    createdBy: userId,
    isDeleted: false,
  });

  if (referencedCount > 0) {
    if (!reassignToCategoryId) {
      throw new ConflictError(
        `Category is still used by ${referencedCount} expense(s). Choose a replacement category to reassign them before deleting.`,
        ERROR_CODES.CONFLICT,
        { referencedCount }
      );
    }

    if (String(reassignToCategoryId) === String(category._id)) {
      throw new BadRequestError('Replacement category must be different from the deleted category');
    }

    const replacement = await Category.findOne({
      _id: reassignToCategoryId,
      userId,
      isArchived: false,
    });
    if (!replacement) {
      throw new BadRequestError('Selected replacement category does not exist or is unavailable');
    }

    if (
      category.type !== 'both' &&
      replacement.type !== 'both' &&
      replacement.type !== category.type
    ) {
      throw new BadRequestError(
        `Replacement category type (${replacement.type}) is incompatible with ${category.type}`
      );
    }

    await Expense.updateMany(
      { categoryId: category._id, createdBy: userId, isDeleted: false },
      { $set: { categoryId: replacement._id } }
    );
  }

  await Category.deleteOne({ _id: category._id, userId });

  return {
    deletedId: category._id.toString(),
    reassignedCount: referencedCount,
    reassignToCategoryId: reassignToCategoryId || null,
  };
}

export async function getCategorySpending(
  userId,
  { type, startDate, endDate } = {},
  userTimezone = 'Asia/Kolkata'
) {
  const categories = await listCategories(userId, { type, includeArchived: false });
  const categoryIds = categories.map((c) =>
    mongoose.Types.ObjectId.isValid(c.id) ? new mongoose.Types.ObjectId(c.id) : c.id
  );

  const matchFilter = {
    createdBy: mongoose.Types.ObjectId.isValid(userId)
      ? new mongoose.Types.ObjectId(userId)
      : userId,
    isDeleted: false,
    categoryId: { $in: categoryIds },
  };

  if (startDate || endDate) {
    matchFilter.expenseDate = {};
    if (startDate) {
      matchFilter.expenseDate.$gte = parseDateBoundaryToUtc(startDate, 'start', userTimezone);
    }
    if (endDate) {
      matchFilter.expenseDate.$lte = parseDateBoundaryToUtc(endDate, 'end', userTimezone);
    }
  }

  const aggregated = await Expense.aggregate([
    { $match: matchFilter },
    {
      $group: {
        _id: '$categoryId',
        totalAmountPaise: { $sum: '$amountPaise' },
        expenseCount: { $sum: 1 },
      },
    },
  ]);

  const spendingMap = new Map(
    aggregated.map((row) => [
      String(row._id),
      {
        totalAmountPaise: row.totalAmountPaise || 0,
        expenseCount: row.expenseCount || 0,
      },
    ])
  );

  const grandTotalPaise = aggregated.reduce((sum, row) => sum + (row.totalAmountPaise || 0), 0);

  const items = categories
    .map((cat) => {
      const stats = spendingMap.get(cat.id) || { totalAmountPaise: 0, expenseCount: 0 };
      const percentage =
        grandTotalPaise > 0
          ? Math.round((stats.totalAmountPaise * 1000) / grandTotalPaise) / 10
          : 0;

      return {
        ...cat,
        totalAmountPaise: stats.totalAmountPaise,
        expenseCount: stats.expenseCount,
        percentage,
      };
    })
    .sort((a, b) => {
      if (b.totalAmountPaise !== a.totalAmountPaise) {
        return b.totalAmountPaise - a.totalAmountPaise;
      }
      return a.name.localeCompare(b.name);
    });

  return {
    grandTotalPaise,
    totalExpenseCount: items.reduce((sum, item) => sum + item.expenseCount, 0),
    categories: items,
  };
}
