import { DesignScreen } from '@/components/app/screens';

/** One file for all designs, as for the events. */
export const generateStaticParams = () => [{ id: '_' }];

export default function Page() { return <DesignScreen />; }
