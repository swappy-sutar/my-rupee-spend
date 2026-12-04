import { apiClient } from './apiClient';

export const partnerMoneyService = {
  async listPartners() {
    const res = await apiClient.get('/partner-money/partners');
    return res.data?.partners || [];
  },

  async connectPartner(email) {
    const res = await apiClient.post('/partner-money/partners/connect', { email });
    return res.data;
  },

  async getDashboard(params = {}) {
    const res = await apiClient.get('/partner-money/dashboard', { params });
    return res.data;
  },

  async getSummary() {
    const res = await apiClient.get('/partner-money/summary');
    return res.data?.summary;
  },

  async getOutstanding() {
    const res = await apiClient.get('/partner-money/outstanding');
    return res.data;
  },

  async listTransfers(params = {}) {
    const res = await apiClient.get('/partner-money/transfers', { params });
    return res.data;
  },

  async createTransfer(payload) {
    const res = await apiClient.post('/partner-money/transfers', payload);
    return res.data?.transfer;
  },

  async getTransferDetail(id) {
    const res = await apiClient.get(`/partner-money/transfers/${id}`);
    return res.data;
  },

  async recordRepayment(transferId, payload) {
    const res = await apiClient.post(`/partner-money/transfers/${transferId}/repayments`, payload);
    return res.data;
  },

  async listRepayments(transferId) {
    const res = await apiClient.get(`/partner-money/transfers/${transferId}/repayments`);
    return res.data?.repayments || [];
  },

  async cancelTransfer(transferId, reason = '') {
    const res = await apiClient.post(`/partner-money/transfers/${transferId}/cancel`, { reason });
    return res.data?.transfer;
  },

  async updateTransfer(transferId, payload) {
    const res = await apiClient.patch(`/partner-money/transfers/${transferId}`, payload);
    return res.data?.transfer;
  },

  async deleteTransfer(transferId) {
    const res = await apiClient.delete(`/partner-money/transfers/${transferId}`);
    return res.data;
  },

  async getMonthlyReport(params = {}) {
    const res = await apiClient.get('/partner-money/reports/monthly', { params });
    return res.data;
  },

  async getYearlyReport(params = {}) {
    const res = await apiClient.get('/partner-money/reports/yearly', { params });
    return res.data;
  },

  async listNotifications(params = {}) {
    const res = await apiClient.get('/partner-money/notifications', { params });
    return res.data;
  },

  async markNotificationRead(notificationId) {
    const res = await apiClient.patch(`/partner-money/notifications/${notificationId}/read`);
    return res.data?.notification;
  },

  async markAllNotificationsRead() {
    const res = await apiClient.patch('/partner-money/notifications/read-all');
    return res.data;
  },
};
