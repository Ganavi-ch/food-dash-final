import { useEffect, useState } from 'react';
import { supabase } from './lib/supabaseClient';
import { Link } from 'react-router-dom';

export default function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchOrders = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      // 1. NESTED SELECT: Fetches the order, its items, and the menu item names in one query
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          order_items (
            price_at_purchase,
            instructions,
            menu_items ( name )
          )
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) console.error('Error fetching orders:', error);
      else setOrders(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchOrders();

    const channel = supabase
      .channel('order-status-updates')
      .on('postgres_changes', 
        { event: 'UPDATE', schema: 'public', table: 'orders' }, 
        (payload) => {
          setOrders(current => current.map(order => 
            order.id === payload.new.id ? { ...order, ...payload.new } : order
          ));
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  const handleCancel = async (orderId) => {
    if (window.confirm("Are you sure you want to cancel this order?")) {
      const { error } = await supabase
        .from('orders')
        .update({ status: 'Cancelled' })
        .eq('id', orderId);

      if (error) alert(error.message);
      else fetchOrders();
    }
  };

  const handleRate = async (orderId, stars) => {
    const { error } = await supabase
      .from('orders')
      .update({ rating: stars })
      .eq('id', orderId);

    if (error) alert(error.message);
    else {
      alert("Thank you for your rating!");
      fetchOrders();
    }
  };

  const getProgressWidth = (status) => {
    switch (status) {
      case 'Preparing': return '33%';
      case 'Out for Delivery': return '66%';
      case 'Delivered': return '100%';
      default: return '0%';
    }
  };

  if (loading) return <div className="container">Loading your orders...</div>;

  return (
    <div className="container">
      <h1 className="page-title">Order History & Tracking</h1>
      {orders.length === 0 ? (
        <div style={{ textAlign: 'center' }}>
          <p>You haven't placed any orders yet.</p>
          <Link to="/" className="btn-primary" style={{ display: 'inline-block', width: 'auto', textDecoration: 'none', marginTop: '20px' }}>
            Go Order Food!
          </Link>
        </div>
      ) : (
        <div className="order-list">
          {orders.map((order) => (
            <div key={order.id} className="card" style={{ marginBottom: '25px', borderLeft: `5px solid ${order.status === 'Delivered' ? '#4CAF50' : order.status === 'Cancelled' ? '#9e9e9e' : 'var(--primary-red)'}` }}>
              <div className="card-content" style={{ flexDirection: 'column', alignItems: 'flex-start', padding: '20px' }}>
                
                <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', marginBottom: '15px' }}>
                  <div>
                    <h3 style={{ margin: '0' }}>Order #{String(order.id).slice(0, 8)}</h3>
                    <p style={{ fontSize: '0.85rem', color: '#666' }}>{new Date(order.created_at).toLocaleString()}</p>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span className="cuisine-tag" style={{ 
                      background: order.status === 'Delivered' ? '#e8f5e9' : order.status === 'Cancelled' ? '#f5f5f5' : '#fff3e0',
                      color: order.status === 'Delivered' ? '#2e7d32' : order.status === 'Cancelled' ? '#616161' : '#ef6c00',
                      fontWeight: 'bold'
                    }}>
                      {order.status}
                    </span>
                  </div>
                </div>

                {/* --- 4.3 RE-ORDER ITEMS DISPLAY --- */}
                <div style={{ background: '#f9f9f9', width: '100%', padding: '15px', borderRadius: '8px', marginBottom: '15px', boxSizing: 'border-box' }}>
                  <h4 style={{ margin: '0 0 10px 0', fontSize: '0.9rem', color: '#666', borderBottom: '1px solid #ddd', paddingBottom: '5px' }}>Items Summary</h4>
                  {order.order_items?.map((item, idx) => (
                    <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginBottom: '8px' }}>
                      <span>
                        <strong style={{ color: '#333' }}>{item.menu_items?.name}</strong>
                        {item.instructions && <span style={{ color: 'var(--primary-red)', marginLeft: '10px', fontSize: '0.8rem' }}>• {item.instructions}</span>}
                      </span>
                      <span style={{ fontWeight: '600' }}>${item.price_at_purchase}</span>
                    </div>
                  ))}
                </div>

                {order.status !== 'Cancelled' && (
                  <div style={{ width: '100%', margin: '15px 0 25px 0' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: '#888', marginBottom: '8px' }}>
                      <span style={{ color: order.status === 'Preparing' ? 'var(--primary-red)' : '#888' }}>👨‍🍳 Preparing</span>
                      <span style={{ color: order.status === 'Out for Delivery' ? 'var(--primary-red)' : '#888' }}>🚴 Out for Delivery</span>
                      <span style={{ color: order.status === 'Delivered' ? 'var(--primary-red)' : '#888' }}>✅ Delivered</span>
                    </div>
                    <div style={{ width: '100%', height: '8px', background: '#eee', borderRadius: '4px', position: 'relative' }}>
                       <div style={{ 
                         width: getProgressWidth(order.status), 
                         height: '100%', 
                         background: 'var(--primary-red)', 
                         borderRadius: '4px',
                         transition: 'width 0.8s cubic-bezier(0.4, 0, 0.2, 1)'
                       }}></div>
                    </div>
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
                  <div>
                    <p style={{ fontWeight: 'bold', fontSize: '1.3rem', margin: '0' }}>Total: ${order.total}</p>
                    <p style={{ fontSize: '0.8rem', color: '#888' }}>Address: {order.address}</p>
                  </div>
                  
                  {order.status === 'Preparing' && (
                    <button onClick={() => handleCancel(order.id)} className="nav-button" style={{ background: '#f5f5f5', color: '#333', border: '1px solid #ddd' }}>
                      Cancel Order
                    </button>
                  )}
                </div>

                {order.status === 'Delivered' && (
                  <div style={{ marginTop: '20px', paddingTop: '15px', borderTop: '1px solid #eee', width: '100%' }}>
                    <p style={{ marginBottom: '10px', fontSize: '0.9rem', fontWeight: 'bold' }}>Rate your experience:</p>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          onClick={() => handleRate(order.id, star)}
                          style={{ fontSize: '1.8rem', background: 'none', border: 'none', cursor: 'pointer', color: star <= (order.rating || 0) ? '#FFD700' : '#ddd', transition: 'transform 0.2s' }}
                        >
                          ★
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}