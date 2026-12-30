import { useApp } from './app';
import { Parts, type Part } from './SharedForms';
import { useWebsiteParts } from './Website';

/** The settings of the super admin: those of the own organisation, and below them those of the whole website. */
export function WebsiteSettings({ parts }: { parts: Part[] }) {
  const { t } = useApp(), site = useWebsiteParts();
  return <Parts name={t('Settings', 'সেটিংস')} parts={[...parts, ...site]} />;
}
