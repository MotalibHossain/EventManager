import { metadataOf } from '@/components/site/Frame';
import { PolicyPage } from '@/components/site/PolicyPage';
import { PRIVACY } from '@/site/policy';
import { WORDS } from '@/site/words';

export const metadata = metadataOf('bn', 'privacy');

export default function Page() { return <PolicyPage w={WORDS.bn} lang="bn" at="privacy" policy={PRIVACY.bn} />; }
