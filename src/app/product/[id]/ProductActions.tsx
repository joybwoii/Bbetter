"use client";
import React from 'react';
import { useCart, CartItem } from '@/context/CartContext';
import styles from './page.module.css';
import { useRouter } from 'next/navigation';

interface ProductActionsProps {
  product: {
    id: string;
    name: string;
    price: number;
    image?: string;
    category?: string;
    stock?: number;
    isCODEnabled?: boolean;
    isOnlinePaymentEnabled?: boolean;
  };
}

export default function ProductActions({ product }: ProductActionsProps) {
  const { addToCart, setIsCartOpen } = useCart();
  const router = useRouter();
  const [isAdding, setIsAdding] = React.useState(false);
  const [isBuying, setIsBuying] = React.useState(false);
  const isOutOfStock = product.stock === 0;

  const buildCartItem = (): CartItem => ({
    id: product.id,
    name: product.name,
    price: product.price,
    quantity: 1,
    image: product.image,
    category: product.category,
    stock: product.stock,
    isCODEnabled: product.isCODEnabled,
    isOnlinePaymentEnabled: product.isOnlinePaymentEnabled,
  });

  const handleAddToCart = async () => {
    if (isAdding || isBuying || isOutOfStock) return;
    setIsAdding(true);
    addToCart(buildCartItem());
    setIsAdding(false);
  };

  const handleBuyNow = async () => {
    if (isAdding || isBuying || isOutOfStock) return;
    setIsBuying(true);
    addToCart(buildCartItem());
    
    // Close the cart drawer that addToCart automatically opens
    setIsCartOpen(false);
    
    setIsBuying(false);
    router.push('/checkout');
  };

  return (
    <div className={styles.actions}>
      <button 
        className={`btn btn-primary ${styles.buyNowBtn}`}
        onClick={handleBuyNow}
        disabled={isAdding || isBuying || isOutOfStock}
      >
        {isBuying && <span className="spinner"></span>}
        {isOutOfStock ? 'Out of Stock' : isBuying ? 'Processing...' : 'Buy Now'}
      </button>
      <button 
        className={`btn btn-outline ${styles.buyNowBtn}`} 
        style={{ borderColor: 'var(--border)' }}
        onClick={handleAddToCart}
        disabled={isAdding || isBuying || isOutOfStock}
      >
        {isAdding && <span className="spinner spinner-primary"></span>}
        {isOutOfStock ? 'Unavailable' : isAdding ? 'Adding to Cart...' : 'Add to Cart'}
      </button>
    </div>
  );
}
