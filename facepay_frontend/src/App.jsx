import React, { useState } from 'react';
import { ShoppingCart, Coffee, Pizza, Apple, Trash2, ArrowRight, Lock } from 'lucide-react';
import FaceCheckout from './FaceCheckout';
import AdminDashboard from './AdminDashboard';

const PRODUCTS = [
  { id: 1, name: 'Chicken Sandwich', price: 7.50, category: 'meal', icon: <Pizza size={24}/> },
  { id: 2, name: 'Vegan Wrap', price: 6.00, category: 'meal', icon: <Pizza size={24}/> },
  { id: 3, name: 'Iced Latte', price: 4.50, category: 'beverage', icon: <Coffee size={24}/> },
  { id: 4, name: 'Energy Drink', price: 3.00, category: 'beverage', icon: <Coffee size={24}/> },
  { id: 5, name: 'Protein Bar', price: 2.50, category: 'wellness', icon: <Apple size={24}/> },
  { id: 6, name: 'Fresh Fruit Cup', price: 3.50, category: 'wellness', icon: <Apple size={24}/> },
];

export default function App() {
  const [cart, setCart] = useState([]);
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  
  // New Admin States
  const [viewState, setViewState] = useState('pos'); // 'pos', 'admin_login', 'admin_dashboard'
  const [adminPin, setAdminPin] = useState('');
  const [loginError, setLoginError] = useState('');

  const addToCart = (product) => setCart([...cart, product]);
  const removeFromCart = (indexToRemove) => setCart(cart.filter((_, index) => index !== indexToRemove));
  const cartTotal = cart.reduce((sum, item) => sum + item.price, 0);

  // Hardcoded secure PIN for prototype (e.g., 1234)
  const handleAdminLogin = (e) => {
    e.preventDefault();
    if (adminPin === '1234') {
        setViewState('admin_dashboard');
        setAdminPin('');
        setLoginError('');
    } else {
        setLoginError('Invalid PIN code.');
        setAdminPin('');
    }
  };

  // Route 1: Face Checkout Screen
  if (isCheckingOut) {
    return (
      <FaceCheckout 
        totalAmount={cartTotal} 
        category={cart.length > 0 ? cart[0].category : 'meal'} 
        onCancel={() => setIsCheckingOut(false)}
        onSuccess={() => {
          setCart([]); 
          setIsCheckingOut(false);
        }}
      />
    );
  }

  // Route 2: Admin Dashboard (Authenticated)
  if (viewState === 'admin_dashboard') {
    return <AdminDashboard onBackToPOS={() => setViewState('pos')} />;
  }

  // Route 3: Admin Login Screen
  if (viewState === 'admin_login') {
      return (
          <div style={{ height: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center', backgroundColor: '#f3f4f6' }}>
              <form onSubmit={handleAdminLogin} style={{ backgroundColor: 'white', padding: '40px', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', width: '350px', textAlign: 'center' }}>
                  <Lock size={48} color="#3b82f6" style={{ marginBottom: '20px' }} />
                  <h2 style={{ margin: '0 0 20px 0', color: '#1f2937' }}>Admin Access</h2>
                  <input 
                      type="password" 
                      placeholder="Enter 4-Digit PIN" 
                      value={adminPin}
                      onChange={(e) => setAdminPin(e.target.value)}
                      maxLength="4"
                      autoFocus
                      style={{ width: '100%', padding: '15px', fontSize: '20px', textAlign: 'center', borderRadius: '8px', border: '1px solid #d1d5db', marginBottom: '15px', boxSizing: 'border-box' }}
                  />
                  {loginError && <p style={{ color: '#ef4444', margin: '0 0 15px 0', fontSize: '14px' }}>{loginError}</p>}
                  <button type="submit" style={{ width: '100%', padding: '15px', backgroundColor: '#3b82f6', color: 'white', border: 'none', borderRadius: '8px', fontSize: '16px', fontWeight: 'bold', cursor: 'pointer', marginBottom: '10px' }}>
                      Unlock
                  </button>
                  <button type="button" onClick={() => setViewState('pos')} style={{ width: '100%', padding: '15px', backgroundColor: 'transparent', color: '#6b7280', border: 'none', cursor: 'pointer' }}>
                      Cancel
                  </button>
              </form>
          </div>
      )
  }

  // Route 4: Main POS Screen (Default)
  return (
    <div style={{ display: 'flex', height: '100vh', fontFamily: 'system-ui, sans-serif', backgroundColor: '#f3f4f6' }}>
      <div style={{ flex: 2, padding: '30px', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
            <h1 style={{ margin: 0, color: '#1f2937' }}>FacePay Campus Menu</h1>
            <button onClick={() => setViewState('admin_login')} style={{ padding: '8px 16px', backgroundColor: '#1f2937', color: 'white', borderRadius: '6px', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Lock size={16} /> Admin
            </button>
        </div>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '20px' }}>
          {PRODUCTS.map(product => (
            <button 
              key={product.id}
              onClick={() => addToCart(product)}
              style={{
                backgroundColor: 'white', border: '1px solid #e5e7eb', borderRadius: '12px', padding: '20px',
                cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px',
                boxShadow: '0 1px 3px rgba(0,0,0,0.1)', transition: 'transform 0.1s'
              }}
              onMouseDown={(e) => e.currentTarget.style.transform = 'scale(0.97)'}
              onMouseUp={(e) => e.currentTarget.style.transform = 'scale(1)'}
            >
              <div style={{ color: '#3b82f6' }}>{product.icon}</div>
              <span style={{ fontWeight: 'bold', fontSize: '16px', color: '#374151' }}>{product.name}</span>
              <span style={{ color: '#6b7280' }}>${product.price.toFixed(2)}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Shopping Cart Sidebar */}
      <div style={{ flex: 1, backgroundColor: 'white', borderLeft: '1px solid #e5e7eb', display: 'flex', flexDirection: 'column' }}>
        <div style={{ padding: '30px', borderBottom: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <ShoppingCart size={28} color="#1f2937" />
          <h2 style={{ margin: 0, color: '#1f2937' }}>Current Order</h2>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '20px' }}>
          {cart.length === 0 ? (
            <p style={{ textAlign: 'center', color: '#9ca3af', marginTop: '40px' }}>Cart is empty. Select items to begin.</p>
          ) : (
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {cart.map((item, index) => (
                <li key={index} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '15px 0', borderBottom: '1px solid #f3f4f6' }}>
                  <div>
                    <div style={{ fontWeight: '500', color: '#374151' }}>{item.name}</div>
                    <div style={{ fontSize: '12px', color: '#6b7280', textTransform: 'capitalize' }}>{item.category} Credit</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                    <span style={{ fontWeight: 'bold' }}>${item.price.toFixed(2)}</span>
                    <button onClick={() => removeFromCart(index)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444' }}>
                      <Trash2 size={18} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div style={{ padding: '30px', backgroundColor: '#f9fafb', borderTop: '1px solid #e5e7eb' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '24px', fontWeight: 'bold', marginBottom: '20px', color: '#1f2937' }}>
            <span>Total:</span>
            <span>${cartTotal.toFixed(2)}</span>
          </div>
          <button 
            disabled={cart.length === 0}
            onClick={() => setIsCheckingOut(true)}
            style={{ 
              width: '100%', padding: '18px', backgroundColor: cart.length === 0 ? '#9ca3af' : '#10b981', 
              color: 'white', border: 'none', borderRadius: '8px', fontSize: '18px', fontWeight: 'bold',
              cursor: cart.length === 0 ? 'not-allowed' : 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px'
            }}
          >
            Pay with Face <ArrowRight size={20} />
          </button>
        </div>
      </div>
    </div>
  );
}