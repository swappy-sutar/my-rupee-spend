import { Router } from 'express';
import {
  createCategory,
  getCategories,
  getCategorySpending,
  removeCategory,
  updateCategory,
} from '../controllers/categoryController.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { validate } from '../middlewares/validate.js';
import {
  categoryListQuerySchema,
  categorySpendingQuerySchema,
  createCategorySchema,
  deleteCategorySchema,
  updateCategorySchema,
} from '../validators/categoryValidator.js';

const router = Router();

router.use(authenticate);

router.get('/', validate(categoryListQuerySchema), getCategories);
router.get('/spending', validate(categorySpendingQuerySchema), getCategorySpending);
router.post('/', validate(createCategorySchema), createCategory);
router.patch('/:id', validate(updateCategorySchema), updateCategory);
router.delete('/:id', validate(deleteCategorySchema), removeCategory);

export default router;
