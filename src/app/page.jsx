
import HomePage from '../HomePage';
import {pageMetadata} from '../data/seo';
import {loadFigures} from '../lib/figures';

// The description states a figure the team updates, so it is built with the page.
export async function generateMetadata() {
  await loadFigures();
  return pageMetadata('/');
}
export const revalidate = 60;
export default function Page() { return <HomePage />; }
