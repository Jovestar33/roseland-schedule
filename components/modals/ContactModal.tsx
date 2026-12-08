'use client';
import { useState, useId } from 'react';
import Modal from './Modal';
import {CONTACT_ROLES,formatContactPhone} from '@/lib/contact-entry';
import type { ScheduleRow } from '@/lib/types';

type ContactPatch = Pick<ScheduleRow, 'contactName' | 'contactTitle' | 'contactPhone' | 'contactEmail'>;

interface Props {
  open: boolean;
  row: ScheduleRow | null;
  onSave: (patch: ContactPatch) => void;
  onClose: () => void;
}

const inp: React.CSSProperties = {
  fontFamily: 'var(--fb)',
  fontSize: '14px',
  padding: '8px 10px',
  border: '1.5px solid var(--g200)',
  borderRadius: '7px',
  width: '100%',
  boxSizing: 'border-box',
};

export default function ContactModal({ open, row, onSave, onClose }: Props) {
  if (!open || !row) return null;
  return <ContactForm row={row} onSave={onSave} onClose={onClose} />;
}

function ContactForm({ row, onSave, onClose }: Omit<Props, 'open' | 'row'> & { row: ScheduleRow }) {
  const fieldId = useId();
  const [name, setName] = useState(row.contactName);
  const [title, setTitle] = useState(row.contactTitle);
  const [phone, setPhone] = useState(row.contactPhone);
  const [email, setEmail] = useState(row.contactEmail);

  function handleSave() {
    onSave({
      contactName: name.trim(),
      contactTitle: title.trim(),
      contactPhone: formatContactPhone(phone),
      contactEmail: email.trim(),
    });
    onClose();
  }

  return (
    <Modal
      open
      dismissOnBackdrop={false}
      onClose={onClose}
      title="Location Contact"
      className="location-contact-modal"
      footer={
        <>
          <button className="btn btn-light" onClick={onClose}>Cancel</button>
          <button className="btn btn-light" disabled={!email.trim()} onClick={() => { window.location.href = `mailto:${email.trim()}`; }}>Email</button>
          <button className="btn btn-light" disabled={!phone.trim()} onClick={() => { window.location.href = `tel:${phone.trim()}`; }}>Call</button>
          <button className="btn btn-pink" onClick={handleSave}>Save Contact</button>
        </>
      }
    >
      <datalist id={fieldId+'-roles'}>{CONTACT_ROLES.map(v=><option key={v} value={v}/>)}</datalist><div className="location-contact-grid">
        <div className="location-contact-full">
          <label className="location-contact-label" htmlFor={fieldId+'-name'}>Name</label>
          <input autoFocus style={inp} type="text" placeholder="Contact name" id={fieldId+'-name'} value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="location-contact-full">
          <label className="location-contact-label" htmlFor={fieldId+'-title'}>Title</label>
          <input style={inp} type="text" list={fieldId+'-roles'} placeholder="Role / title" id={fieldId+'-title'} value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div className="location-contact-full">
          <label className="location-contact-label" htmlFor={fieldId+'-phone'}>Phone</label>
          <input style={inp} type="tel" placeholder="Phone" id={fieldId+'-phone'} value={phone} onBlur={()=>setPhone(formatContactPhone(phone))} onChange={(e) => setPhone(e.target.value)} />
        </div>
        <div className="location-contact-full">
          <label className="location-contact-label" htmlFor={fieldId+'-email'}>Email</label>
          <input style={inp} type="email" placeholder="Email" id={fieldId+'-email'} value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
      </div>
    </Modal>
  );
}
