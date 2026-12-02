"use client";
import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import styles from './page.module.css';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import Script from 'next/script';

export default function CheckoutPage() {
  const { cart, cartTotal, clearCart, isInitialized } = useCart();
  const { user } = useAuth();
  const { error: showError, success: showSuccess } = useToast();
  const [step, setStep] = useState(1);
  const router = useRouter();
  const [isProcessing, setIsProcessing] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [placedOrderId, setPlacedOrderId] = useState('');
  const hasPlacedOrder = React.useRef(false);

  // Coupon state
  const [couponInput, setCouponInput] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountAmount: number;
    description: string;
  } | null>(null);

  const discountedTotal = appliedCoupon
    ? Math.max(0, cartTotal - appliedCoupon.discountAmount)
    : cartTotal;

  // Calculate available payment methods based on cart items
  const isCODAllowed = cart.length > 0 && cart.every(item => item.isCODEnabled !== false);
  const isOnlineAllowed = cart.length > 0 && cart.every(item => item.isOnlinePaymentEnabled !== false);

  // Form State
  const [formData, setFormData] = useState({
    email: '',
    firstName: '',
    lastName: '',
    address: '',
    apartment: '',
    city: '',
    state: '',
    pinCode: '',
    phone: '',
    paymentMethod: isCODAllowed ? 'cod' : (isOnlineAllowed ? 'online' : '')
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const [savedAddresses, setSavedAddresses] = useState<Array<{
    id: string;
    label?: string;
    firstName: string;
    lastName: string;
    address: string;
    apartment?: string;
    city: string;
    state: string;
    pinCode: string;
    phone: string;
    isDefault?: boolean;
  }>>([]);

  useEffect(() => {
    if (user?.email && !formData.email) {
      setFormData(prev => ({ ...prev, email: user.email! }));
    }
    if (!user) return;
    fetch('/api/account', { credentials: 'include' })
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        const addrs = Array.isArray(data?.profile?.addresses) ? data.profile.addresses : [];
        setSavedAddresses(addrs);
        const def = addrs.find((a: { isDefault?: boolean }) => a.isDefault) || addrs[0];
        if (def) {
          setFormData(prev => {
            if (prev.address) return prev;
            return {
              ...prev,
              firstName: prev.firstName || def.firstName || '',
              lastName: prev.lastName || def.lastName || '',
              address: def.address || '',
              apartment: def.apartment || '',
              city: def.city || '',
              state: def.state || '',
              pinCode: def.pinCode || '',
              phone: prev.phone || def.phone || '',
            };
          });
        }
      })
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    if (!isInitialized) return;
    if (cart.length === 0 && !orderSuccess && !hasPlacedOrder.current) {
      router.replace('/cart');
      return;
    }
    if (cart.length > 0 && !formData.paymentMethod) {
      setFormData(prev => ({
        ...prev,
        paymentMethod: isCODAllowed ? 'cod' : (isOnlineAllowed ? 'online' : '')
      }));
    }
  }, [cart, isInitialized, isCODAllowed, isOnlineAllowed, formData.paymentMethod, router, orderSuccess]);

  // Validate step 1 fields before proceeding
  const handleContinueToPayment = () => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!formData.email || !emailRegex.test(formData.email)) {
      showError('Please enter a valid email address.');
      return;
    }
    if (!formData.firstName.trim()) { showError('First name is required.'); return; }
    if (!formData.lastName.trim()) { showError('Last name is required.'); return; }
    if (!formData.address.trim()) { showError('Address is required.'); return; }
    if (!formData.city.trim()) { showError('City is required.'); return; }
    if (!formData.state.trim()) { showError('State is required.'); return; }
    if (!formData.pinCode.trim() || !/^\d{6}$/.test(formData.pinCode.trim())) {
      showError('Please enter a valid 6-digit PIN code.');
      return;
    }
    const phoneRegex = /^[0-9]{10,}$/;
    if (!phoneRegex.test(formData.phone.replace(/[\s-]/g, ''))) {
      showError('Please enter a valid mobile number (at least 10 digits).');
      return;
    }
    setStep(2);
  };

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) {
      showError('Please enter a coupon code.');
      return;
    }
    if (appliedCoupon) {
      // Remove coupon
      setAppliedCoupon(null);
      setCouponInput('');
      showSuccess('Coupon removed.');
      return;
    }
    setCouponLoading(true);
    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: couponInput.trim(), cartTotal }),
      });
      const data = await res.json();
      if (data.error) {
        showError(data.error);
      } else {
        setAppliedCoupon({
          code: data.code,
          discountAmount: data.discountAmount,
          description: data.description,
        });
        showSuccess(`Coupon applied! You save ₹${data.discountAmount.toLocaleString('en-IN')}`);
      }
    } catch {
      showError('Failed to validate coupon. Please try again.');
    } finally {
      setCouponLoading(false);
    }
  };

  const handlePayment = async () => {
    if (!formData.paymentMethod) {
      showError('Please select a payment method.');
      return;
    }

    setIsProcessing(true);

    try {
      const orderRes = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderDetails: {
            items: cart,
            shipping: formData,
            // NOTE: Backend recalculates total server-side — these values are validated
            total: discountedTotal,
            couponCode: appliedCoupon?.code || null,
            paymentMethod: formData.paymentMethod === 'cod' ? 'COD' : 'ONLINE',
            userEmail: user?.email || formData.email
          }
        })
      });
      
      const orderData = await orderRes.json();
      
      if (orderData.error) {
        showError(orderData.error);
        setIsProcessing(false);
        return;
      }

      if (formData.paymentMethod === 'online' && orderData.orderId) {
        // Use server-confirmed total for Razorpay
        const amountForPayment = orderData.total || discountedTotal;

        const rzpOrderRes = await fetch('/api/razorpay/create-order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            amount: amountForPayment,
            local_order_id: orderData.documentId
          })
        });
        const rzpOrderData = await rzpOrderRes.json();
        
        if (rzpOrderData.error) {
          showError('Failed to initialize payment gateway. Please try again.');
          setIsProcessing(false);
          return;
        }

        const options = {
          key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || '',
          amount: rzpOrderData.amount,
          currency: rzpOrderData.currency,
          name: "Bbetter",
          description: "Premium Lifestyle & Scents",
          order_id: rzpOrderData.id,
          handler: async function (response: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string; }) {
            try {
              const verifyRes = await fetch('/api/razorpay/verify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                  local_order_id: orderData.documentId
                })
              });
              const verifyData = await verifyRes.json();
              if (verifyData.success) {
                hasPlacedOrder.current = true;
                if (clearCart) clearCart();
                setPlacedOrderId(orderData.documentId);
                setOrderSuccess(true);
                setIsProcessing(false);
              } else {
                showError('Payment verification failed. Please contact support.');
                setIsProcessing(false);
              }
            } catch {
              showError('Error verifying payment. Please contact support.');
              setIsProcessing(false);
            }
          },
          prefill: {
            name: `${formData.firstName} ${formData.lastName}`,
            email: formData.email,
            contact: formData.phone
          },
          theme: {
            color: "#d4af37" 
          },
          modal: {
            ondismiss: function() {
              setIsProcessing(false);
            }
          }
        };

        const rzp1 = new (window as unknown as { Razorpay: new (options: unknown) => { on: (event: string, handler: (resp: { error: { description: string } }) => void) => void; open: () => void; } }).Razorpay(options);
        rzp1.on('payment.failed', function (response: { error: { description: string } }) {
          showError('Payment failed: ' + response.error.description);
          setIsProcessing(false);
        });
        rzp1.open();
        return; 
      }

      if (orderData.success) {
          hasPlacedOrder.current = true;
          if (clearCart) clearCart();
          setPlacedOrderId(orderData.documentId);
          setOrderSuccess(true);
          setIsProcessing(false);
      }

    } catch (err) {
      console.error(err);
      showError('Something went wrong. Please try again.');
      setIsProcessing(false);
    }
  };

  // Prevent rendering if cart is empty and no order has been placed
  const orderPlaced = hasPlacedOrder.current;
  if (!isInitialized) return null;
  if (cart.length === 0 && !orderSuccess && !orderPlaced) return null;

  return (
    <div className={styles.checkoutContainer}>
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
      <div className={styles.checkoutGrid}>
        
        {/* Left Column: Forms */}
        <div className={styles.mainCol}>
          <div className={styles.header}>
            <Link href="/" className={styles.logoLink}>
               <h2 style={{ fontWeight: 800, letterSpacing: '-0.04em', display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                 <img src="/logo-mark.png" alt="Bbetter logo" width={24} height={24} style={{ objectFit: 'contain' }} />
                 <span>Bbetter.</span>
               </h2>
            </Link>
            <div className={styles.steps}>
              <span className={`${styles.stepIndicator} ${step >= 1 ? styles.active : ''}`}>1. Shipping</span>
              <span className={styles.stepDivider}></span>
              <span className={`${styles.stepIndicator} ${step >= 2 ? styles.active : ''}`}>2. Payment</span>
            </div>
          </div>

          <div className={styles.formContainer}>
            {step === 1 ? (
              <div className={styles.shippingSection}>
                <h2 className={styles.sectionTitle}>Contact Information</h2>
                <input 
                  type="email" 
                  name="email"
                  className="input" 
                  placeholder="Email address *" 
                  style={{ marginBottom: '1rem' }} 
                  value={formData.email}
                  onChange={handleInputChange}
                  required
                />
                
                <h2 className={styles.sectionTitle} style={{ marginTop: '2rem' }}>Shipping Address</h2>
                {savedAddresses.length > 0 && (
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
                    {savedAddresses.map(addr => (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() =>
                          setFormData(prev => ({
                            ...prev,
                            firstName: addr.firstName,
                            lastName: addr.lastName,
                            address: addr.address,
                            apartment: addr.apartment || '',
                            city: addr.city,
                            state: addr.state,
                            pinCode: addr.pinCode,
                            phone: addr.phone,
                          }))
                        }
                        className="btn btn-outline"
                        style={{ padding: '0.35rem 0.85rem', fontSize: '0.75rem' }}
                      >
                        Use {addr.label || 'Saved'}: {addr.city}
                      </button>
                    ))}
                  </div>
                )}
                <div className={styles.formGrid}>
                  <input 
                    type="text" 
                    name="firstName"
                    className="input" 
                    placeholder="First Name *" 
                    value={formData.firstName}
                    onChange={handleInputChange}
                    required
                  />
                  <input 
                    type="text" 
                    name="lastName"
                    className="input" 
                    placeholder="Last Name *" 
                    value={formData.lastName}
                    onChange={handleInputChange}
                    required
                  />
                </div>
                <input 
                  type="text" 
                  name="address"
                  className={`input ${styles.fullWidth}`} 
                  placeholder="Address (House No, Building, Street, Area) *" 
                  value={formData.address}
                  onChange={handleInputChange}
                  required
                />
                <input 
                  type="text" 
                  name="apartment"
                  className={`input ${styles.fullWidth}`} 
                  placeholder="Apartment, suite, etc. (optional)" 
                  value={formData.apartment}
                  onChange={handleInputChange}
                />
                <div className={styles.formGrid}>
                  <input 
                    type="text" 
                    name="city"
                    className="input" 
                    placeholder="City *" 
                    value={formData.city}
                    onChange={handleInputChange}
                    required
                  />
                  <input 
                    type="text" 
                    name="state"
                    className="input" 
                    placeholder="State *" 
                    value={formData.state}
                    onChange={handleInputChange}
                    required
                  />
                  <input 
                    type="text" 
                    name="pinCode"
                    className="input" 
                    placeholder="PIN Code *" 
                    value={formData.pinCode}
                    onChange={handleInputChange}
                    required
                    maxLength={6}
                    pattern="[0-9]{6}"
                  />
                </div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.5rem', marginTop: '1rem' }}>
                  Mobile Number <span style={{ color: 'var(--error)' }}>*</span>
                </label>
                <input 
                  type="tel" 
                  name="phone"
                  className={`input ${styles.fullWidth}`} 
                  placeholder="e.g. 9876543210" 
                  value={formData.phone}
                  onChange={handleInputChange}
                  required
                />

                <button 
                  className={`btn btn-primary ${styles.actionBtn}`} 
                  onClick={handleContinueToPayment}
                >
                  Continue to Payment
                </button>
              </div>
            ) : (
              <div className={styles.paymentSection}>
                <div className={styles.shippingSummary}>
                  <div className={styles.summaryRow}>
                    <span className={styles.summaryLabel}>Contact</span>
                    <span className={styles.summaryValue}>{formData.email}</span>
                    <button className={styles.changeBtn} onClick={() => setStep(1)}>Change</button>
                  </div>
                  <div className={styles.summaryDivider}></div>
                  <div className={styles.summaryRow}>
                    <span className={styles.summaryLabel}>Ship to</span>
                    <span className={styles.summaryValue}>
                      {formData.address}, {formData.city}, {formData.state}, {formData.pinCode}
                    </span>
                    <button className={styles.changeBtn} onClick={() => setStep(1)}>Change</button>
                  </div>
                </div>

                <h2 className={styles.sectionTitle}>Payment</h2>
                <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem', fontSize: '0.875rem' }}>Choose your preferred payment method.</p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '2rem' }}>
                  <label 
                    style={{ 
                      padding: '1.5rem', backgroundColor: formData.paymentMethod === 'cod' ? 'var(--surface-hover)' : 'var(--surface)', 
                      borderRadius: 'var(--radius-md)', border: formData.paymentMethod === 'cod' ? '2px solid var(--primary)' : '1px solid var(--border)', 
                      display: 'flex', alignItems: 'center', gap: '1rem', cursor: isCODAllowed ? 'pointer' : 'not-allowed', opacity: isCODAllowed ? 1 : 0.5 
                    }}
                  >
                    <input 
                      type="radio" 
                      name="paymentMethod" 
                      value="cod" 
                      checked={formData.paymentMethod === 'cod'} 
                      onChange={handleInputChange} 
                      disabled={!isCODAllowed}
                      style={{ width: '1.25rem', height: '1.25rem', accentColor: 'var(--primary)' }}
                    />
                    <div>
                      <h3 style={{ fontWeight: 600, fontSize: '1rem' }}>Cash on Delivery (COD)</h3>
                      <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                        {isCODAllowed ? 'Pay at your doorstep when the order arrives.' : 'Not available for some items in your cart.'}
                      </p>
                    </div>
                  </label>

                  <label 
                    style={{ 
                      padding: '1.5rem', backgroundColor: formData.paymentMethod === 'online' ? 'var(--surface-hover)' : 'var(--surface)', 
                      borderRadius: 'var(--radius-md)', border: formData.paymentMethod === 'online' ? '2px solid var(--primary)' : '1px solid var(--border)', 
                      display: 'flex', alignItems: 'center', gap: '1rem', cursor: isOnlineAllowed ? 'pointer' : 'not-allowed', opacity: isOnlineAllowed ? 1 : 0.5 
                    }}
                  >
                    <input 
                      type="radio" 
                      name="paymentMethod" 
                      value="online" 
                      checked={formData.paymentMethod === 'online'} 
                      onChange={handleInputChange} 
                      disabled={!isOnlineAllowed}
                      style={{ width: '1.25rem', height: '1.25rem', accentColor: 'var(--primary)' }}
                    />
                    <div>
                      <h3 style={{ fontWeight: 600, fontSize: '1rem' }}>Online Payment</h3>
                      <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                        {isOnlineAllowed ? 'Pay securely via UPI, Credit/Debit Card, or Netbanking.' : 'Not available for some items in your cart.'}
                      </p>
                    </div>
                  </label>
                </div>

                {!isCODAllowed && !isOnlineAllowed && (
                  <div style={{ padding: '1rem', backgroundColor: '#fef2f2', color: '#991b1b', borderRadius: 'var(--radius-md)', marginBottom: '1rem' }}>
                    No valid payment methods are available for the items in your cart. Please review your cart.
                  </div>
                )}

                <div className={styles.actionRow}>
                  <button className={styles.backBtn} onClick={() => setStep(1)}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>
                    Return to shipping
                  </button>
                  <button 
                    className={`btn btn-primary ${styles.payBtn}`}
                    onClick={handlePayment}
                    disabled={isProcessing || (!isCODAllowed && !isOnlineAllowed)}
                  >
                    {isProcessing && <span className="spinner"></span>}
                    {isProcessing ? 'Processing...' : 'Place Order'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Order Summary */}
        <div className={styles.summaryCol}>
          <div className={styles.summaryCard}>
            <h2 className={styles.summaryTitle}>Order Summary</h2>
            
            <div className={styles.cartItems}>
              {cart.map(item => (
                <div key={item.id} className={styles.cartItem}>
                  <div className={styles.itemImage}>
                    {item.image && (
                      <Image src={item.image} alt={item.name} fill style={{ objectFit: 'contain' }} />
                    )}
                    <span className={styles.itemQty}>{item.quantity}</span>
                  </div>
                  <div className={styles.itemDetails}>
                    <span className={styles.itemName}>{item.name}</span>
                  </div>
                  <span className={styles.itemPrice}>₹{(item.price * item.quantity).toLocaleString('en-IN')}</span>
                </div>
              ))}
            </div>

            {/* Coupon Code Section — now functional */}
            <div className={styles.discountCode}>
              <input
                type="text"
                className="input"
                placeholder="Discount code"
                value={couponInput}
                onChange={e => setCouponInput(e.target.value.toUpperCase())}
                disabled={!!appliedCoupon || couponLoading}
                onKeyDown={e => e.key === 'Enter' && handleApplyCoupon()}
              />
              <button
                className={`btn btn-outline ${styles.applyBtn}`}
                onClick={handleApplyCoupon}
                disabled={couponLoading}
              >
                {couponLoading ? '...' : appliedCoupon ? 'Remove' : 'Apply'}
              </button>
            </div>

            {/* Show applied coupon feedback */}
            {appliedCoupon && (
              <div style={{ padding: '0.75rem 1rem', backgroundColor: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.3)', borderRadius: 'var(--radius-md)', marginBottom: '0.75rem', fontSize: '0.875rem', color: '#059669', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>🎉 <strong>{appliedCoupon.code}</strong> applied</span>
                <span style={{ fontWeight: 700 }}>-₹{appliedCoupon.discountAmount.toLocaleString('en-IN')}</span>
              </div>
            )}

            <div className={styles.totals}>
              <div className={styles.totalRow}>
                <span className={styles.totalLabel}>Subtotal</span>
                <span>₹{cartTotal.toLocaleString('en-IN')}</span>
              </div>
              {appliedCoupon && (
                <div className={styles.totalRow}>
                  <span className={styles.totalLabel} style={{ color: 'var(--success)' }}>Discount</span>
                  <span style={{ color: 'var(--success)', fontWeight: 600 }}>-₹{appliedCoupon.discountAmount.toLocaleString('en-IN')}</span>
                </div>
              )}
              <div className={styles.totalRow}>
                <span className={styles.totalLabel}>Shipping</span>
                <span>Free</span>
              </div>
              <div className={styles.totalDivider}></div>
              <div className={styles.totalRow} style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--foreground)' }}>
                <span className={styles.totalLabel}>Total</span>
                <span><span style={{ fontSize: '0.875rem', color: 'var(--text-muted)', fontWeight: 400, marginRight: '0.5rem'}}>INR</span>₹{discountedTotal.toLocaleString('en-IN')}</span>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* Processing Overlay */}
      {isProcessing && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 9998, display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.9)', animation: 'fadeIn 0.2s ease-out' }}>
          <div style={{ padding: '3rem 2.5rem', maxWidth: '380px', width: '90%', textAlign: 'center' }}>
            <div style={{ width: '64px', height: '64px', borderRadius: '0', background: 'var(--foreground)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem auto' }}>
              <span className="spinner" style={{ width: '2rem', height: '2rem', border: '3px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', margin: 0 }}></span>
            </div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '0.75rem', color: 'var(--foreground)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Processing Order</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', lineHeight: 1.6 }}>Please wait while we securely process your order.</p>
          </div>
        </div>
      )}

      {orderSuccess && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--background)', animation: 'fadeIn 0.2s ease-out' }}>
          <div style={{ padding: '3rem 2rem', maxWidth: '450px', width: '90%', textAlign: 'center' }}>
            <div style={{ width: '64px', height: '64px', background: 'var(--foreground)', color: 'var(--background)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 2rem auto' }}>
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" strokeLinejoin="miter"><polyline points="20 6 9 17 4 12"></polyline></svg>
            </div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 600, marginBottom: '0.5rem', color: 'var(--foreground)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Order Confirmed</h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: '2rem', lineHeight: 1.6, fontSize: '0.9rem' }}>Your order has been successfully placed.</p>
            {placedOrderId && (
              <div style={{ padding: '1rem', border: '1px solid var(--border)', marginBottom: '2.5rem' }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Order Number</span>
                <p style={{ fontWeight: 600, fontFamily: 'monospace', fontSize: '1rem', color: 'var(--foreground)', marginTop: '0.25rem', wordBreak: 'break-all' }}>{placedOrderId}</p>
              </div>
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {placedOrderId && (
                <Link href={`/track-order?id=${encodeURIComponent(placedOrderId)}`} className="btn btn-primary" style={{ padding: '1rem' }}>Track Order</Link>
              )}
              <Link href="/my-orders" className="btn btn-outline" style={{ padding: '1rem' }}>View Order Details</Link>
              <Link href="/shop" style={{ fontSize: '0.85rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Continue Shopping</Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
