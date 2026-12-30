import { FirstPage } from '@/components/site/FirstPage';
import { metadataOf } from '@/components/site/Frame';
import { WORDS } from '@/site/words';

export const metadata = metadataOf('en');

export default function Page() { return <FirstPage w={WORDS.en} lang="en" />; }
