import { EventScreen } from '@/components/app/EventScreen';

// Events are made while the website runs, so there cannot be a file for each of them. One file, called "_", serves them all
// (src/server/site.ts), and the page reads the number and the tab from the address.
export const generateStaticParams = () => [{ id: '_', part: [] }];

export default function Page() { return <EventScreen />; }
