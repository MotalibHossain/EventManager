import { metadataOf } from '@/components/site/Frame';
import { PolicyPage } from '@/components/site/PolicyPage';
import { TERMS } from '@/site/policy';
import { WORDS } from '@/site/words';

export const metadata = metadataOf('en', 'terms');

export default function Page() { return <PolicyPage w={WORDS.en} lang="en" at="terms" policy={TERMS.en} />; }
