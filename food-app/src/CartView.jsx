import { useEffect, useState } from 'react';
import { supabase } from './lib/supabaseClient';
import { Link, useNavigate } from 'react-router-dom';

export default function CartView({ cart, setCart }) {
  const navigate = useNavigate();
  
  const [promo, setPromo] = useState('');
  const [discount, setDiscount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('Credit Card');
  const [userProfile, setUserProfile] = useState(null);

  useEffect(() => {
    async function getProfile() {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single();
        if (data) setUserProfile(data);
      }
    }
    getProfile();
  }, []);

  const subtotal = cart.reduce((sum, item) => sum + Number(item.price), 0);
  const discountAmount = subtotal * (discount / 100);
  const total = (subtotal - discountAmount).toFixed(2);

  const applyPromo = () => {
    if (promo.toUpperCase() === 'SAVE10') {
      setDiscount(10);
      alert("10% discount applied!");
    } else {
      alert("Invalid promo code");
      setDiscount(0);
    }
  };

  const handleCheckout = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      alert("Please login to place your order.");
      navigate('/login');
      return;
    }

    if (!userProfile?.address) {
      alert("Please add a delivery address in your Profile first!");
      navigate('/profile');
      return;
    }

    // 1. Insert into 'orders' table and get the returned ID
    const { data: orderData, error: orderError } = await supabase
      .from('orders')
      .insert([{ 
        user_id: user.id, 
        total: total, 
        address: userProfile.address,
        payment_method: paymentMethod,
        status: 'Preparing' 
      }])
      .select(); // Critical: Returns the created order so we get the ID

    if (orderError) {
      alert("Order Error: " + orderError.message);
      return;
    }

    if (orderData && orderData.length > 0) {
      const newOrderId = orderData[0].id;

      // 2. Prepare items for 'order_items' table
      const itemsToInsert = cart.map(item => ({
        order_id: newOrderId,
        menu_item_id: item.id,
        price_at_purchase: item.price,
        instructions: item.specialInstructions || ""
      }));

      // 3. Insert all items into 'order_items'
      const { error: itemsError } = await supabase
        .from('order_items')
        .insert(itemsToInsert);

      if (itemsError) {
        console.error("Error saving items:", itemsError.message);
        alert("Order placed, but items could not be saved details-wise.");
      } else {
        alert("Order placed successfully with all items!");
      }

      setCart([]); 
      navigate('/orders');
    }
  };

  return (
    <div className="container">
      <h1 className="page-title">Your Cart</h1>
      
      {cart.length === 0 ? (
        <div style={{ textAlign: 'center' }}>
          <p>Your cart is empty.</p>
          <Link to="/" className="btn-primary" style={{ display: 'inline-block', width: 'auto', padding: '10px 30px', textDecoration: 'none', marginTop: '20px' }}>
            Go to Restaurants
          </Link>
        </div>
      ) : (
        <div style={{ maxWidth: '800px', margin: '0 auto', display: 'grid', gridTemplateColumns: '1fr 320px', gap: '30px' }}>
          <div>
            {cart.map((item, index) => (
              <div key={index} className="card" style={{ marginBottom: '15px', minHeight: 'auto' }}>
                <div className="card-content" style={{ flexDirection: 'row', justifyContent: 'space-between', padding: '15px 25px' }}>
                  <div>
                    <span style={{ fontWeight: '600', display: 'block' }}>{item.name}</span>
                    <small style={{ color: '#666' }}>Note: {item.specialInstructions || 'None'}</small>
                  </div>
                  <span style={{ color: 'var(--primary-red)', fontWeight: 'bold' }}>${item.price}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="card" style={{ padding: '20px', height: 'fit-content' }}>
            <h3 style={{ marginBottom: '15px' }}>Order Summary</h3>
            <div style={{ fontSize: '0.9rem', marginBottom: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Subtotal:</span>
                <span>${subtotal.toFixed(2)}</span>
              </div>
              {discount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'green' }}>
                  <span>Discount (10%):</span>
                  <span>-${discountAmount.toFixed(2)}</span>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', gap: '5px', marginBottom: '20px' }}>
              <input 
                type="text" 
                placeholder="Promo Code" 
                className="search-input" 
                style={{ fontSize: '0.8rem', padding: '8px' }}
                onChange={(e) => setPromo(e.target.value)}
              />
              <button onClick={applyPromo} className="nav-button" style={{ padding: '0 10px', fontSize: '0.8rem' }}>Apply</button>
            </div>

            <div style={{ marginBottom: '20px' }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 'bold' }}>Payment Method</label>
              <select 
                className="search-input" 
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                style={{ marginTop: '5px', padding: '8px' }}
              >
                <option>Credit Card</option>
                <option>Cash on Delivery</option>
                <option>UPI</option>
              </select>
            </div>

            <div style={{ marginBottom: '20px' }}>
               <label style={{ fontSize: '0.8rem', fontWeight: 'bold' }}>Deliver To:</label>
               <p style={{ fontSize: '0.85rem', color: userProfile?.address ? '#333' : 'red', marginTop: '5px' }}>
                 {userProfile?.address || "No address found. Update profile!"}
               </p>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.2rem', marginBottom: '20px', borderTop: '1px solid #eee', paddingTop: '10px' }}>
              <strong>Total:</strong>
              <strong style={{ color: 'var(--primary-red)' }}>${total}</strong>
            </div>

            <button className="btn-primary" onClick={handleCheckout}>
              Place Order
            </button>
          </div>
        </div>
      )}
    </div>
  );
}