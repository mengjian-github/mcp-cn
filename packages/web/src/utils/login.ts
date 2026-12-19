import { isPreview } from '@/lib/preview/mode';

export const login = () => {
  if (isPreview) return;
};

export type UserInfo = {
  is_login: boolean;
  user_id: string;
  user_name: string;
};

export const checkLogin = (): Promise<UserInfo['is_login']> =>
  Promise.resolve(!isPreview);

export const getUserInfo = (): Promise<UserInfo> =>
  Promise.resolve(isPreview ? {
    is_login: false,
    user_id: '',
    user_name: '',
  } : {
    is_login: true,
    user_id: '123',
    user_name: 'test',
  });

export const logout = () => {
  if (isPreview) return;
};
