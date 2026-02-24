import React, { useState, useEffect } from 'react';
import API from '../api';
import { useAuth } from '../contexts/AuthContext';
import { LogOut, ShoppingCart, Trash2, Search, Coffee, Pizza, Croissant, Utensils, CheckCircle, Clock } from 'lucide-react';

const Dashboard = () => {
  const { logout } = useAuth();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Sale/Cart State
  const [cart, setCart] = useState([]);
  const [saleError, setSaleError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [fetchError, setFetchError] = useState('');

  // New POS States
  const [orderType, setOrderType] = useState('DINE IN');
  const [tableNo, setTableNo] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  
  // Category State
  const [activeCategory, setActiveCategory] = useState('All');

  // Hardcoded Categories for UI
  const categories = [
    { name: 'All', icon: Utensils },
    { name: 'Pizza', icon: Pizza },
    { name: 'Burgers', icon: Utensils },
    { name: 'Drinks', icon: Coffee },
    { name: 'Desserts', icon: Croissant }
  ];

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      setFetchError('');
      const res = await API.get('/products');
      if (Array.isArray(res.data)) {
        setProducts(res.data);
      } else {
        setProducts([]);
        setFetchError('Invalid menu mapping from server.');
      }
    } catch (error) {
      console.error('Error fetching products', error);
      setProducts([]);
      if (error.response?.status === 401) {
         setFetchError('Session expired or Invalid Staff login. Please log out and log in again.');
      } else {
         setFetchError('Failed to fetch menu items from database.');
      }
    } finally {
      setLoading(false);
    }
  };

  // Add Item to Cart
  const addToCart = (product) => {
    setSaleError('');
    setSuccessMsg('');
    
    setCart(prev => {
      const existing = prev.find(item => item.productId === product.id);
      
      // Stock check on UI (can't add more than available stock)
      const currentQty = existing ? existing.quantity : 0;
      if (currentQty >= product.stock) {
        setSaleError(`Cannot add more ${product.name}. Out of stock!`);
        return prev;
      }

      if (existing) {
        return prev.map(item => 
          item.productId === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { productId: product.id, name: product.name, price: Number(product.price), quantity: 1, stock: product.stock }];
    });
  };

  // Modify Cart Quantity
  const updateCartQuantity = (id, delta) => {
    setSaleError('');
    setSuccessMsg('');

    setCart(prev => prev.map(item => {
      if (item.productId === id) {
        const newQty = item.quantity + delta;
        if (newQty > item.stock) {
           setSaleError(`Cannot add more ${item.name}. Out of stock!`);
           return item;
        }
        return { ...item, quantity: Math.max(1, newQty) };
      }
      return item;
    }));
  };

  const removeFromCart = (id) => {
    setCart(prev => prev.filter(item => item.productId !== id));
  };

  const clearCart = () => {
    setCart([]);
    setSaleError('');
    setSuccessMsg('');
    setPaymentMethod('');
    setTableNo('');
  };

  const processSale = async () => {
    setSaleError('');
    setSuccessMsg('');
    if (cart.length === 0) return;

    setIsProcessing(true);
    try {
      const payload = {
        items: cart.map(item => ({ productId: item.productId, quantity: item.quantity }))
      };
      
      const res = await API.post('/sales', payload);
      const saleId = res.data.saleId;
      
      setCart([]);
      setPaymentMethod('');
      setTableNo('');
      fetchProducts(); // Refresh stock immediately
      
      setSuccessMsg('Order finalized! Downloading Bill...');
      
      // Auto Download PDF
      try {
        const pdfRes = await API.get(`/sales/${saleId}/bill`, {
          responseType: 'blob'
        });
        
        const url = window.URL.createObjectURL(new Blob([pdfRes.data]));
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `Bill_Order_${saleId}.pdf`);
        document.body.appendChild(link);
        link.click();
        link.remove();
        
      } catch (pdfErr) {
        console.error("PDF Generate Error", pdfErr);
        setSaleError("Failed to download bill, but order was saved.");
      }

      setTimeout(() => setSuccessMsg(''), 5000);
      
    } catch (error) {
      setSaleError(error.response?.data?.message || 'Failed to process sale');
    } finally {
      setIsProcessing(false);
    }
  };

  const totalCartValue = cart.reduce((acc, item) => acc + (item.price * item.quantity), 0);
  const gstAmount = totalCartValue * 0.05;
  const grandTotal = totalCartValue + gstAmount;

  // Derived filtered products safely normalizing the strings
  const filteredProducts = products.filter(item => {
    const selected = activeCategory ? activeCategory.toLowerCase().trim() : 'all';
    
    // 3. Fallback: Show all items under 'All Menu'
    if (selected === 'all') return true;

    // 1 & 2. Ensure case-insensitive strict mapping
    const cat = item.category ? String(item.category).toLowerCase().trim() : '';

    // 4. Mismatches fall out into 'All' organically by returning false here!
    return cat === selected;
  });

  const isVeg = (name) => {
    const n = name.toLowerCase();
    return !n.includes('bacon') && !n.includes('pepperoni') && !n.includes('chicken') && !n.includes('beef') && !n.includes('meat');
  };

  const getPrepTime = (category) => {
    if (category === 'Drinks') return '5 mins';
    if (category === 'Desserts') return '10 mins';
    if (category === 'Pizza') return '20 mins';
    return '15 mins';
  };

  if (loading) return <div className="container" style={{display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh'}}><h2>Loading POS System...</h2></div>;

  return (
    <>
      <nav className="navbar">
        <div className="navbar-brand">Bistro POS</div>
        <button onClick={logout} className="btn" style={{ backgroundColor: 'transparent', color: 'var(--text-muted)' }}>
          <LogOut size={18} /> Exit POS
        </button>
      </nav>

      <div className="pos-layout">
        
        {/* LEFT: Categories Panel */}
        <div className="category-panel">
          {categories.map((cat) => {
            const Icon = cat.icon;
            return (
              <button 
                key={cat.name}
                className={`category-btn ${activeCategory === cat.name ? 'active' : ''}`}
                onClick={() => setActiveCategory(cat.name)}
              >
                <Icon size={24} />
                <span>{cat.name}</span>
              </button>
            )
          })}
        </div>

        {/* CENTER: Menu Items Grid */}
        <div className="menu-container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h2 className="title" style={{ margin: 0 }}>{activeCategory} Menu</h2>
            {successMsg && <span style={{ color: 'var(--success)', display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: '500' }}>
               <CheckCircle size={18} /> {successMsg}
            </span>}
            {saleError && <span style={{ color: 'var(--danger)', fontWeight: '500' }}>{saleError}</span>}
          </div>

          <div className="menu-grid">
            {fetchError && (
               <div style={{ gridColumn: '1 / -1', padding: '1rem', background: 'rgba(239, 68, 68, 0.1)', color: 'var(--danger)', borderRadius: '8px', textAlign: 'center', fontWeight: '500' }}>
                 {fetchError}
               </div>
            )}
            
            {!fetchError && filteredProducts.length === 0 ? (
               <div style={{ gridColumn: '1 / -1', textAlign: 'center', color: 'var(--text-muted)', marginTop: '2rem' }}>
                 No items found in this category.
               </div>
            ) : (
              filteredProducts.map(p => (
                <div 
                  key={p.id} 
                  className={`menu-item-card ${p.stock <= 0 ? 'disabled' : ''}`}
                  onClick={() => p.stock > 0 && addToCart(p)}
                  style={{ padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column', gap: 0, minHeight: '180px' }}
                >
                  <div style={{ height: '100px', width: '100%', overflow: 'hidden', position: 'relative' }}>
                    <img 
                      src={p.imageUrl} 
                      alt={p.name} 
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = 'http://localhost:5000/uploads/default.png';
                      }}
                    />
                    <div style={{ position: 'absolute', top: '8px', right: '8px', background: 'white', padding: '4px', borderRadius: '4px', display: 'flex' }}>
                       <div style={{ width: '12px', height: '12px', borderRadius: '50%', border: '1px solid', borderColor: isVeg(p.name) ? 'green' : 'red', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                         <div style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: isVeg(p.name) ? 'green' : 'red' }}></div>
                       </div>
                    </div>
                  </div>
                  <div style={{ padding: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.25rem', flexGrow: 1, backgroundColor: 'var(--bg-card)' }}>
                    <div className="item-name" style={{ fontSize: '1rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</div>
                    
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div className="item-price" style={{ fontSize: '1.1rem' }}>${Number(p.price).toFixed(2)}</div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.2rem', color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                        <Clock size={12} /> {getPrepTime(p.category)}
                      </div>
                    </div>

                    {p.stock <= 0 ? (
                      <div className="item-stock" style={{ color: 'var(--danger)', background: 'rgba(239, 68, 68, 0.1)', marginTop: 'auto' }}>Out of Stock</div>
                    ) : (
                      <div className="item-stock" style={{ marginTop: 'auto' }}>{p.stock} Available</div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* RIGHT: Order Panel (Cart) */}
        <div className="cart-panel">
          <div className="cart-header" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 className="title" style={{ margin: 0 }}>Current Order</h3>
              <span style={{ backgroundColor: 'var(--primary)', color: 'white', padding: '0.2rem 0.6rem', borderRadius: '20px', fontSize: '0.9rem', fontWeight: 'bold' }}>
                {cart.reduce((acc, item) => acc + item.quantity, 0)} Items
              </span>
            </div>

            {/* Order Type Selector */}
            <div style={{ display: 'flex', gap: '0.5rem', background: 'var(--bg-dark)', padding: '0.25rem', borderRadius: '8px' }}>
              {['DINE IN', 'TAKEAWAY', 'DELIVERY'].map(type => (
                <button
                  key={type}
                  onClick={() => setOrderType(type)}
                  style={{
                    flex: 1, padding: '0.5rem', border: 'none', borderRadius: '6px', fontWeight: '500', fontSize: '0.8rem', cursor: 'pointer', transition: 'all 0.2s',
                    backgroundColor: orderType === type ? 'var(--primary)' : 'transparent',
                    color: orderType === type ? 'white' : 'var(--text-muted)'
                  }}
                >
                  {type}
                </button>
              ))}
            </div>

            {orderType === 'DINE IN' && (
              <div className="form-group" style={{ marginBottom: 0 }}>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="Enter Table Number (e.g. T-12)" 
                  value={tableNo}
                  onChange={(e) => setTableNo(e.target.value)}
                  style={{ padding: '0.5rem 1rem' }}
                />
              </div>
            )}
            
          </div>
          
          <div className="cart-items">
            {cart.length === 0 ? (
              <div className="empty-state">
                <ShoppingCart size={48} opacity={0.5} />
                <div>Tap items from the menu to add them to the order.</div>
              </div>
            ) : (
              cart.map(item => (
                <div key={item.productId} className="cart-item">
                  <div className="cart-item-details">
                    <div className="cart-item-title">{item.name}</div>
                    <div className="cart-item-price">${item.price.toFixed(2)}</div>
                  </div>
                  
                  <div className="qty-controls">
                    <button className="qty-btn" onClick={(e) => { e.stopPropagation(); updateCartQuantity(item.productId, -1); }}>-</button>
                    <div className="qty-display">{item.quantity}</div>
                    <button className="qty-btn" onClick={(e) => { e.stopPropagation(); updateCartQuantity(item.productId, 1); }}>+</button>
                  </div>
                  
                  <div style={{ fontWeight: '600', width: '60px', textAlign: 'right' }}>
                    ${(item.price * item.quantity).toFixed(2)}
                  </div>

                  <button 
                    className="btn btn-danger" 
                    style={{ padding: '0.4rem', marginLeft: '0.75rem', borderRadius: '6px' }}
                    onClick={() => removeFromCart(item.productId)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))
            )}
          </div>
          
          <div className="cart-footer">
            
            {/* Payment Methods */}
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
              {['Cash', 'UPI', 'Card'].map(method => (
                <button
                  key={method}
                  onClick={() => setPaymentMethod(method)}
                  style={{
                    flex: 1, padding: '0.5rem', border: '1px solid', borderRadius: '6px', fontWeight: '500', cursor: 'pointer', transition: 'all 0.2s',
                    borderColor: paymentMethod === method ? 'var(--primary)' : 'var(--border)',
                    backgroundColor: paymentMethod === method ? 'rgba(79, 70, 229, 0.1)' : 'transparent',
                    color: paymentMethod === method ? 'var(--primary)' : 'var(--text-main)'
                  }}
                >
                  {method}
                </button>
              ))}
            </div>

            {/* GST Breakdown */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', marginBottom: '1rem', borderTop: '1px solid var(--border)', paddingTop: '0.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                <span>Subtotal</span>
                <span>${totalCartValue.toFixed(2)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                <span>GST (5%)</span>
                <span>${gstAmount.toFixed(2)}</span>
              </div>
            </div>

            <div className="total-row">
              <span style={{ color: 'var(--text-muted)' }}>Grand Total</span>
              <span style={{ color: 'var(--success)' }}>${grandTotal.toFixed(2)}</span>
            </div>
            
            <div className="action-buttons">
              <button 
                onClick={clearCart} 
                className="btn" 
                style={{ backgroundColor: 'var(--bg-dark)', color: 'var(--text-main)', border: '1px solid var(--border)' }}
                disabled={cart.length === 0 || isProcessing}
              >
                Clear
              </button>
              <button 
                onClick={processSale} 
                className="btn btn-primary" 
                style={{ fontSize: '1.1rem', height: '54px', opacity: (!paymentMethod || cart.length === 0) ? 0.5 : 1 }}
                disabled={cart.length === 0 || isProcessing || !paymentMethod}
              >
                {isProcessing ? 'Processing...' : 'Complete Order'}
              </button>
            </div>
          </div>
        </div>

      </div>
    </>
  );
};

export default Dashboard;
