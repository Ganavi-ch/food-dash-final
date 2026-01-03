import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from './lib/supabaseClient';

export default function MenuView({ onAddToCart }) {
  const { id } = useParams();
  const [menuItems, setMenuItems] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // State for customization (special instructions)
  const [instructions, setInstructions] = useState({});

  useEffect(() => {
    async function fetchMenu() {
      const { data, error } = await supabase
        .from('menu_items')
        .select('*')
        .eq('restaurant_id', id);
      if (error) console.error('Error fetching menu:', error);
      else setMenuItems(data);
      setLoading(false);
    }
    fetchMenu();
  }, [id]);

  // Extract unique categories from the menu items
  const categories = [...new Set(menuItems.map(item => item.category))];

  const handleAddToCart = (item) => {
    // Combine item data with customization note
    const customizedItem = {
      ...item,
      specialInstructions: instructions[item.id] || "None"
    };
    onAddToCart(customizedItem);
    
    // Clear the instruction field for that item
    setInstructions(prev => ({ ...prev, [item.id]: '' }));
    alert(`${item.name} added with instructions: ${customizedItem.specialInstructions}`);
  };

  if (loading) return <div className="container">Loading menu...</div>;

  return (
    <div className="container">
      <Link to="/" style={{ color: 'var(--primary-red)', marginBottom: '20px', display: 'block', textDecoration: 'none' }}>← Back to Restaurants</Link>
      <h1 className="page-title">Menu</h1>

      {categories.map(cat => (
        <div key={cat} style={{ marginBottom: '40px' }}>
          <h2 style={{ 
            borderBottom: '2px solid var(--primary-red)', 
            display: 'inline-block', 
            marginBottom: '20px',
            textTransform: 'capitalize' 
          }}>
            {cat}
          </h2>
          
          <div className="restaurant-grid">
            {menuItems.filter(item => item.category === cat).map((item) => (
              <div key={item.id} className="card">
                <div className="card-content">
                  <div className="card-info">
                    <h3>{item.name}</h3>
                    <p style={{ fontWeight: 'bold', fontSize: '1.2rem', color: 'var(--primary-red)' }}>${item.price}</p>
                    
                    {/* Customization Field */}
                    <div style={{ marginTop: '10px' }}>
                      <label style={{ fontSize: '0.8rem', color: '#666' }}>Special Instructions:</label>
                      <input 
                        type="text"
                        className="search-input"
                        placeholder="e.g. Extra spicy, no salt..."
                        style={{ padding: '8px', fontSize: '0.85rem', marginTop: '5px' }}
                        value={instructions[item.id] || ''}
                        onChange={(e) => setInstructions({ ...instructions, [item.id]: e.target.value })}
                      />
                    </div>
                  </div>
                  
                  <button 
                    className="btn-primary" 
                    onClick={() => handleAddToCart(item)}
                  >
                    Add to Cart
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}