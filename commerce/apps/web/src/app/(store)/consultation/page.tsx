import {ConsultationForm} from '@/components/store/ConsultationForm';
import {SceneFrame} from '@/components/store/photos';
import {waLink, WhatsAppIcon} from '@/components/store/ui';

export const metadata = {title: 'Ask for guidance', description: 'Not sure which piece suits you, or where it should go? Tell Adarshh Panndey’s team a little and they will reply.', alternates: {canonical: '/consultation'}};
export default function Consultation() {
  return (
    <div className="w guided" style={{paddingTop: 30}}>
      <div>
        <h1 className="disp">Ask for guidance</h1>
        <p>Not sure which piece suits you, or where it should go at home? Tell us a little and Adarshh Panndey’s team will reply.</p>
        <SceneFrame name="adarshh-consultation" sizes="(max-width: 1020px) 100vw, 50vw" eager />
      </div>
      <div>
        <ConsultationForm />
        <a className="btn wa block" style={{marginTop: 16}} href={waLink('Namaste, please help me choose a piece from the crystal shop.')} target="_blank" rel="noopener noreferrer"><WhatsAppIcon /> Ask on WhatsApp</a>
      </div>
    </div>
  );
}
