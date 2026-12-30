import { metadataOf } from '@/components/site/Frame';
import { PolicyPage } from '@/components/site/PolicyPage';
import { PRIVACY } from '@/site/policy';
import { WORDS } from '@/site/words';

export const metadata = metadataOf('en', 'privacy');

export default function Page() { return <PolicyPage w={WORDS.en} lang="en" at="privacy" policy={PRIVACY.en} />; }
