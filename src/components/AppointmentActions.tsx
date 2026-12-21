import { Download, MessageCircle } from 'lucide-react'
import { useState } from 'react'
import { downloadReceipt, whatsappText } from '../lib/receipt'
import type { Appointment, Doctor } from '../lib/types'
import { Button, Modal, anchorLook, toast } from './ui'

export const AppointmentActions = ({ appt, doc }: { appt: Appointment; doc: Doctor }) => {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const text = whatsappText(appt, doc)
  const download = async () => {
    setBusy(true)
    try {
      await downloadReceipt(appt, doc)
      toast('Receipt downloaded')
    } catch {
      toast('The receipt couldn’t be created. Try again.', 'bad')
    }
    setBusy(false)
  }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      toast('Message copied')
    } catch {
      toast('Your browser blocked copying. Select the text and copy it instead.', 'bad')
    }
  }
  return (
    <>
      <Button onClick={download} disabled={busy}><Download className="size-5" />{busy ? 'Preparing receipt' : 'Download receipt'}</Button>
      {appt.status !== 'cancelled' && <Button variant="outline" onClick={() => setOpen(true)}><MessageCircle className="size-5" />WhatsApp confirmation</Button>}
      <Modal open={open} onClose={() => setOpen(false)} title="WhatsApp confirmation">
        <p className="text-muted">This is the message a patient would receive. Nothing is sent unless you open WhatsApp and send it yourself.</p>
        <div className="mt-4 rounded-2xl bg-[#e6ddd3] p-4"><p className="max-w-[92%] rounded-xl rounded-tl-sm bg-white px-4 py-3 text-[0.95rem] leading-relaxed whitespace-pre-line text-[#111b21] select-text">{text.replaceAll('*', '')}</p></div>
        <div className="mt-5 flex flex-wrap gap-3">
          <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer" className={anchorLook({ variant: 'teal' })}>Open in WhatsApp</a>
          <Button variant="outline" onClick={copy}>Copy message</Button>
        </div>
      </Modal>
    </>
  )
}
