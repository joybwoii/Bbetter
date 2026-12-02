"use client";
import { useState } from 'react';
import { useToast } from '@/context/ToastContext';

export default function ContactPage() {
  const { success, error: showError } = useToast();
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (res.ok) {
        success(data.message || 'Message sent!');
        setSent(true);
        setForm({ name: '', email: '', subject: '', message: '' });
      } else {
        showError(data.error || 'Could not send message.');
      }
    } catch {
      showError('Network error. Please try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="container" style={{ padding: '3.5rem 1.5rem 5rem', maxWidth: '720px' }}>
      <h1 style={{ fontSize: '2.25rem', fontWeight: 800, marginBottom: '0.5rem' }}>Contact Us</h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>
        Need help with an order, shipping, or product question? Send us a message below.
      </p>

      {sent && (
        <div style={{ padding: '1rem 1.25rem', borderRadius: 'var(--radius-md)', background: 'rgba(21,128,61,0.08)', border: '1px solid rgba(21,128,61,0.25)', color: 'var(--success)', marginBottom: '1.5rem' }}>
          Thank you for reaching out! Our support team has received your message.
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        style={{
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius-lg)',
          padding: '1.75rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem',
        }}
      >
        <div>
          <label htmlFor="contact-name" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>Name *</label>
          <input id="contact-name" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="input" style={{ background: '#ffffff' }} />
        </div>
        <div>
          <label htmlFor="contact-email" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>Email *</label>
          <input id="contact-email" type="email" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className="input" style={{ background: '#ffffff' }} />
        </div>
        <div>
          <label htmlFor="contact-subject" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>Subject / Order ID</label>
          <input id="contact-subject" value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })} className="input" style={{ background: '#ffffff' }} />
        </div>
        <div>
          <label htmlFor="contact-msg" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>Message *</label>
          <textarea id="contact-msg" required minLength={10} rows={5} value={form.message} onChange={e => setForm({ ...form, message: e.target.value })} className="input" style={{ background: '#ffffff', resize: 'vertical' }} />
        </div>
        <div>
          <button type="submit" disabled={sending} className="btn btn-primary">
            {sending ? 'Sending...' : 'Send Message'}
          </button>
        </div>
      </form>
    </div>
  );
}
