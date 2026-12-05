import { Router } from 'express';
import analyticsRoutes from './analyticsRoutes.js';
import authRoutes from './authRoutes.js';
import budgetRoutes from './budgetRoutes.js';
import categoryRoutes from './categoryRoutes.js';
import expenseRoutes from './expenseRoutes.js';
import healthRoutes from './healthRoutes.js';
import incomeRoutes from './incomeRoutes.js';
import intimacyRoutes from './intimacyRoutes.js';
import menstrualRoutes from './menstrualRoutes.js';
import partnerMoneyRoutes from './partnerMoneyRoutes.js';
import personalHabitRoutes from './personalHabitRoutes.js';
import recurringRoutes from './recurringRoutes.js';
import sharedTripRoutes from './sharedTripRoutes.js';
import userRoutes from './userRoutes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/categories', categoryRoutes);
router.use('/expenses', expenseRoutes);
router.use('/incomes', incomeRoutes);
router.use('/budgets', budgetRoutes);
router.use('/recurring-expenses', recurringRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/shared-trips', sharedTripRoutes);
router.use('/partner-money', partnerMoneyRoutes);
router.use('/intimacy', intimacyRoutes);
router.use('/menstrual-tracker', menstrualRoutes);
router.use('/personal-habits', personalHabitRoutes);

export default router;
