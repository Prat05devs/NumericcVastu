import ReportSalesPage from '../../components/ReportSalesPage';
import {reportPageFor} from '../../data/reportPages';
import {pageMetadata} from '../../data/seo';

const PATH = '/numerology-report';
export const metadata = pageMetadata(PATH);

/** The complete numerology report. The other reports are at /numerology-report/<report>. */
export default function Page() {
  return <ReportSalesPage page={reportPageFor(PATH)}/>;
}
