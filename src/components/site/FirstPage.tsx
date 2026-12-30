'use client';
import { Bar } from './Bar';
import { Care } from './Care';
import { Closing } from './Closing';
import { EventTypes } from './EventTypes';
import { Features } from './Features';
import { Footer } from './Footer';
import { Hero } from './Hero';
import { HowItWorks } from './HowItWorks';
import { PublicPage, useHere, type PageProps } from './page';
import { Questions } from './Questions';

/** The first page. The super admin can hide each section between the opening and the end. */
function Content() {
  const { show } = useHere();
  return <main id="content"><Hero />{show('features') && <Features />}{show('how') && <HowItWorks />}{show('uses') && <EventTypes />}{show('care') && <Care />}{show('questions') && <Questions />}<Closing /></main>;
}
export const FirstPage = (p: PageProps) => <PublicPage {...p} title={p.w.title} about={p.w.about}><Bar /><Content /><Footer /></PublicPage>;
