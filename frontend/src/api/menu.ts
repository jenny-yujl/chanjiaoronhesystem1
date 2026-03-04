import client from '../lib/api-client';

export interface Menu {
  id: number;
  title: string;
  icon_url: string;
  route: string;
  group_name: string;
  sort_order: number;
}

export const getMenus = () => {
  return client.get<Menu[]>('/menus');
};
