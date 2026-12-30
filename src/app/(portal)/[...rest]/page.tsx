import { NotFound } from '@/components/app/Portal';

/** Every address that does not exist. The Worker sends the file /not-found for them. */
export const generateStaticParams = () => [{ rest: ['not-found'] }];

export default function Page() { return <NotFound />; }
