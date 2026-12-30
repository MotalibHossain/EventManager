import { FirstPage } from '@/components/site/FirstPage';
import { metadataOf } from '@/components/site/Frame';
import { WORDS } from '@/site/words';

export const metadata = metadataOf('bn');

export default function Page() { return <FirstPage w={WORDS.bn} lang="bn" />; }
