import ReportSalesPage from '../../../components/ReportSalesPage';
import {reportPageFor, reportPages} from '../../../data/reportPages';
import {pageMetadata} from '../../../data/seo';

const BASE = '/numerology-report/';
/** /numerology-report/2027, /name and /mobile; any other address is a 404. */
export const dynamicParams = false;
export const generateStaticParams = () => reportPages.filter((page) => page.path.startsWith(BASE)).map((page) => ({report: page.path.slice(BASE.length)}));
export async function generateMetadata({params}) {
  return pageMetadata(BASE + (await params).report);
}
export default async function Page({params}) {
  return <ReportSalesPage page={reportPageFor(BASE + (await params).report)}/>;
}
