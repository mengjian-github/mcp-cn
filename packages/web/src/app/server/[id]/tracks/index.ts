import { trackEvent } from '@/utils/track';
import { ClientType, PlatformType } from '../interfaces';
export interface InstallationTrackParams {
  relation?: 'npm' | 'json';
  client?: ClientType;
  platform?: PlatformType;
  click_name: 'copy' | 'connect' | 'switch_client' | 'switch_platform' | 'switch_relation' | 'one_click_install';
}

export const trackInstallation = (params: InstallationTrackParams) => {
  trackEvent('mcp_installation_click', {
    click_name: params.click_name,
    relation: params.relation,
  });
};
