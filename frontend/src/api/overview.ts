import api from '../lib/api-client';

export interface Announcement {
  id: number;
  pgroup_id: string;
  title: string;
  content: string;
  type: 'notice' | 'event' | 'update';
  status: 'active' | 'inactive';
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface OverviewCounts {
  sections: number;
  modules: number;
  tools: number;
  banners: number;
  draft_sections: number;
  draft_modules: number;
}

export interface MonthlyTrend {
  month: string;
  sections: number;
  modules: number;
}

export interface OverviewStats {
  stat_items: import('./admin').StatItem[];
  counts: OverviewCounts;
  monthly_trend: MonthlyTrend[];
}

export const getAnnouncements = (params?: any) =>
  api.get('/announcements', { params });

export const createAnnouncement = (data: Partial<Announcement>) =>
  api.post('/announcements', data);

export const updateAnnouncement = (id: number, data: Partial<Announcement>) =>
  api.put(`/announcements/${id}`, data);

export const deleteAnnouncement = (id: number) =>
  api.delete(`/announcements/${id}`);

export const getOverviewStats = () =>
  api.get('/overview/stats');
