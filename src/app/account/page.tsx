"use client";
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { SavedAddress } from '@/types';

export default function AccountPage() {
  const { user, loading: authLoading } = useAuth();
  const { success, error: showError } = useToast();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [showAddrForm, setShowAddrForm] = useState(false);
  const [newAddr, setNewAddr] = useState<Omit<SavedAddress, 'id'>>({
    label: 'Home',
    firstName: '',
    lastName: '',
    address: '',
    apartment: '',
    city: '',
    state: '',
    pinCode: '',
    phone: '',
    isDefault: false,
  });

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace('/auth/login?redirect=/account');
      return;
    }

    fetch('/api/account', { credentials: 'include' })
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (data?.profile) {
          setDisplayName(data.profile.displayName || user.displayName || '');
          setPhone(data.profile.phone || '');
          setAddresses(Array.isArray(data.profile.addresses) ? data.profile.addresses : []);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user, authLoading, router]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/account', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ displayName, phone }),
      });
      const data = await res.json();
      if (res.ok) {
        success('Profile updated');
      } else {
        showError(data.error || 'Failed to update profile');
      }
    } catch {
      showError('Network error');
    } finally {
      setSaving(false);
    }
  };

  const persistAddresses = async (nextAddresses: SavedAddress[], msg: string) => {
    setAddresses(nextAddresses);
    try {
      const res = await fetch('/api/account', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ addresses: nextAddresses }),
      });
      if (res.ok) {
        success(msg);
      } else {
        const data = await res.json();
        showError(data.error || 'Failed to save address');
      }
    } catch {
      showError('Network error');
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(newAddr.pinCode.trim())) {
      showError('Please enter a valid 6-digit PIN code.');
      return;
    }
    const created: SavedAddress = {
      ...newAddr,
      id: `addr_${Date.now()}`,
      isDefault: addresses.length === 0 ? true : newAddr.isDefault,
    };
    const next = created.isDefault
      ? [...addresses.map(a => ({ ...a, isDefault: false })), created]
      : [...addresses, created];
    await persistAddresses(next, 'Address saved');
    setShowAddrForm(false);
    setNewAddr({
      label: 'Home',
      firstName: '',
      lastName: '',
      address: '',
      apartment: '',
      city: '',
      state: '',
      pinCode: '',
      phone: '',
      isDefault: false,
    });
  };

  if (authLoading || loading) {
    return (
      <div className="container" style={{ padding: '3rem 1.5rem', maxWidth: '900px' }}>
        <div className="skeleton" style={{ height: '40px', width: '240px', marginBottom: '1.5rem' }} />
        <div className="skeleton" style={{ height: '240px', marginBottom: '1.5rem' }} />
      </div>
    );
  }

  return (
    <div className="container" style={{ padding: '3rem 1.5rem 5rem', maxWidth: '900px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '2rem', fontWeight: 800 }}>My Account</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>{user?.email}</p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <Link href="/my-orders" className="btn btn-outline" style={{ padding: '0.55rem 1.2rem', fontSize: '0.8rem' }}>
            My Orders
          </Link>
          <Link href="/wishlist" className="btn btn-outline" style={{ padding: '0.55rem 1.2rem', fontSize: '0.8rem' }}>
            Wishlist
          </Link>
          <Link href="/auth/forgot" className="btn btn-outline" style={{ padding: '0.55rem 1.2rem', fontSize: '0.8rem' }}>
            Reset Password
          </Link>
        </div>
      </div>

      {/* Profile Form */}
      <form
        onSubmit={handleSaveProfile}
        style={{
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius-lg)',
          padding: '1.5rem',
          marginBottom: '2rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem',
        }}
      >
        <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Profile Details</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
          <div>
            <label htmlFor="acc-name" style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.35rem' }}>
              Full Name
            </label>
            <input
              id="acc-name"
              type="text"
              required
              value={displayName}
              onChange={e => setDisplayName(e.target.value)}
              className="input"
              style={{ background: '#ffffff' }}
            />
          </div>
          <div>
            <label htmlFor="acc-phone" style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.35rem' }}>
              Phone Number
            </label>
            <input
              id="acc-phone"
              type="tel"
              value={phone}
              onChange={e => setPhone(e.target.value)}
              placeholder="10-digit mobile number"
              className="input"
              style={{ background: '#ffffff' }}
            />
          </div>
        </div>
        <div>
          <button type="submit" disabled={saving} className="btn btn-primary" style={{ padding: '0.6rem 1.4rem', fontSize: '0.82rem' }}>
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </form>

      {/* Saved Addresses */}
      <div
        style={{
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius-lg)',
          padding: '1.5rem',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Saved Addresses</h2>
          <button
            type="button"
            onClick={() => setShowAddrForm(prev => !prev)}
            className="btn btn-outline"
            style={{ padding: '0.45rem 1rem', fontSize: '0.78rem' }}
          >
            {showAddrForm ? 'Cancel' : '+ Add Address'}
          </button>
        </div>

        {showAddrForm && (
          <form onSubmit={handleAddAddress} style={{ background: '#ffffff', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: '1.25rem', marginBottom: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.85rem' }}>
              <input placeholder="Label (Home / Office)" value={newAddr.label} onChange={e => setNewAddr({ ...newAddr, label: e.target.value })} className="input" />
              <input required placeholder="First Name *" value={newAddr.firstName} onChange={e => setNewAddr({ ...newAddr, firstName: e.target.value })} className="input" />
              <input required placeholder="Last Name *" value={newAddr.lastName} onChange={e => setNewAddr({ ...newAddr, lastName: e.target.value })} className="input" />
            </div>
            <input required placeholder="Street Address *" value={newAddr.address} onChange={e => setNewAddr({ ...newAddr, address: e.target.value })} className="input" />
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '0.85rem' }}>
              <input placeholder="Apartment / Landmark" value={newAddr.apartment} onChange={e => setNewAddr({ ...newAddr, apartment: e.target.value })} className="input" />
              <input required placeholder="City *" value={newAddr.city} onChange={e => setNewAddr({ ...newAddr, city: e.target.value })} className="input" />
              <input required placeholder="State *" value={newAddr.state} onChange={e => setNewAddr({ ...newAddr, state: e.target.value })} className="input" />
              <input required placeholder="PIN Code (6 digits) *" value={newAddr.pinCode} onChange={e => setNewAddr({ ...newAddr, pinCode: e.target.value })} className="input" />
              <input required placeholder="Phone *" value={newAddr.phone} onChange={e => setNewAddr({ ...newAddr, phone: e.target.value })} className="input" />
            </div>
            <div>
              <button type="submit" className="btn btn-primary" style={{ padding: '0.55rem 1.25rem', fontSize: '0.8rem' }}>
                Save Address
              </button>
            </div>
          </form>
        )}

        {addresses.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No saved addresses yet.</p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem' }}>
            {addresses.map(addr => (
              <div key={addr.id} style={{ background: '#ffffff', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: '1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                  <strong>{addr.label || 'Address'}</strong>
                  {addr.isDefault && (
                    <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--success)', background: 'rgba(21,128,61,0.1)', padding: '0.15rem 0.5rem', borderRadius: '999px' }}>
                      Default
                    </span>
                  )}
                </div>
                <p style={{ fontSize: '0.88rem', lineHeight: 1.5, color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
                  {addr.firstName} {addr.lastName}<br />
                  {addr.address}{addr.apartment ? `, ${addr.apartment}` : ''}<br />
                  {addr.city}, {addr.state} - {addr.pinCode}<br />
                  Phone: {addr.phone}
                </p>
                <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.8rem' }}>
                  {!addr.isDefault && (
                    <button
                      type="button"
                      onClick={() =>
                        persistAddresses(
                          addresses.map(a => ({ ...a, isDefault: a.id === addr.id })),
                          'Default address updated'
                        )
                      }
                      style={{ textDecoration: 'underline', fontWeight: 600 }}
                    >
                      Set Default
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      persistAddresses(
                        addresses.filter(a => a.id !== addr.id),
                        'Address removed'
                      )
                    }
                    style={{ color: 'var(--danger)', textDecoration: 'underline' }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
