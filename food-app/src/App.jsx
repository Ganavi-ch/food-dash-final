import { Routes, Route, Link, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { supabase } from './lib/supabaseClient';
import SignUp from './SignUp';
import Login from './Login';
import MenuView from './MenuView';
import MyOrders from './MyOrders';
import CartView from './CartView';
import Profile from './Profile';
import './index.css';

/**
 * Component to display and filter the list of restaurants.
 */
function RestaurantList({ restaurants, favorites, onToggleFavorite }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [sortBy, setSortBy] = useState('default');

  // DYNAMIC FILTERING: Extracts unique cuisine names directly from your Supabase data.
  // This ensures buttons like "Italian" only appear if "Italian" exists in your DB.
  const categories = ['All', ...new Set(restaurants.map(res => res.cuisine))];

  const filteredRestaurants = restaurants
    .filter(res => {
      // 1. Search Logic: Checks restaurant name and cuisine
      const matchesSearch = res.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            res.cuisine.toLowerCase().includes(searchTerm.toLowerCase());
      
      // 2. Category Logic: Matches the active button to the restaurant's cuisine string
      const matchesCategory = activeCategory === 'All' || res.cuisine === activeCategory;
      
      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => {
      if (sortBy === 'time') return a.delivery_time - b.delivery_time;
      if (sortBy === 'minOrder') return a.min_order - b.min_order;
      return 0;
    });

  return (
    <div className="container">
      <h1 className="page-title">Explore Restaurants</h1>
      
      {/* Modern Search Bar */}
      <div className="search-container">
        <input 
          type="text" 
          placeholder="Search for restaurants or cuisines..." 
          className="search-input"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {/* Category Filter Buttons (Generated Dynamically) */}
      <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', marginBottom: '30px', flexWrap: 'wrap' }}>
        {categories.map(cat => (
          <button 
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={activeCategory === cat ? "nav-button" : "cuisine-tag"}
            style={{ 
              cursor: 'pointer', 
              border: 'none', 
              padding: '10px 22px', 
              borderRadius: '12px',
              backgroundColor: activeCategory === cat ? 'var(--primary-coral)' : '#FFEBEB',
              color: activeCategory === cat ? 'white' : 'var(--primary-coral)',
              fontWeight: '600',
              transition: '0.3s'
            }}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Sorting Control */}
      <div style={{ marginBottom: '30px', textAlign: 'right', display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '10px' }}>
        <span style={{ fontWeight: '600', fontSize: '0.9rem' }}>Sort By:</span>
        <select 
          onChange={(e) => setSortBy(e.target.value)} 
          className="search-input" 
          style={{ width: 'auto', padding: '8px 15px', borderRadius: '12px', fontSize: '0.9rem' }}
        >
          <option value="default">Default</option>
          <option value="time">Fastest Delivery</option>
          <option value="minOrder">Lowest Minimum Order</option>
        </select>
      </div>

      {/* Restaurant Grid */}
      <div className="restaurant-grid">
        {filteredRestaurants.map((res) => (
          <div key={res.id} className="card" style={{ position: 'relative' }}>
            {/* Favorite Toggle Button */}
            <button 
              onClick={() => onToggleFavorite(res.id)}
              style={{ 
                position: 'absolute', top: '15px', right: '15px', 
                background: 'white', border: 'none', borderRadius: '50%', 
                width: '38px', height: '38px', cursor: 'pointer', 
                boxShadow: '0 4px 10px rgba(0,0,0,0.1)', zIndex: 2,
                fontSize: '1.2rem', display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}
            >
              {favorites.includes(res.id) ? '❤️' : '🤍'}
            </button>

            <div className="card-content">
              <div className="card-info">
                <h2>{res.name}</h2>
                <span className="cuisine-tag">{res.cuisine}</span>
                <div className="card-details">
                  <span>🕒 {res.delivery_time} mins</span>
                  <span>•</span>
                  <span>Min Order: ${res.min_order}</span>
                </div>
              </div>
              <Link to={`/restaurant/${res.id}`} className="btn-primary" style={{ textDecoration: 'none' }}>
                View Menu
              </Link>
            </div>
          </div>
        ))}
      </div>

      {/* Empty State */}
      {filteredRestaurants.length === 0 && (
        <div style={{ textAlign: 'center', marginTop: '60px' }}>
           <p style={{ color: 'var(--text-sub)', fontSize: '1.2rem' }}>No restaurants found. Try a different category!</p>
        </div>
      )}
    </div>
  );
}

/**
 * Main Application Component.
 * Manages global state for Cart, User, and Favorites.
 */
function App() {
  const [restaurants, setRestaurants] = useState([]);
  const [cart, setCart] = useState([]);
  const [user, setUser] = useState(null);
  const [favorites, setFavorites] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    // Optimized Fetch: Retrieves all restaurant data on mount
    async function getRestaurants() {
      const { data, error } = await supabase.from('restaurants').select('*');
      if (error) console.error('Error fetching restaurants:', error);
      else setRestaurants(data);
    }
    getRestaurants();

    // Auth Session Management
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleAddToCart = (item) => {
    setCart([...cart, item]);
  };

  const handleToggleFavorite = (resId) => {
    setFavorites(prev => 
      prev.includes(resId) ? prev.filter(id => id !== resId) : [...prev, resId]
    );
  };

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) alert(error.message);
    else {
      alert("Logged out successfully!");
      setCart([]); 
      navigate('/login');
    }
  };

  return (
    <>
      <nav className="navbar">
        <div className="nav-logo">FoodDash</div>
        <div className="nav-links">
          <Link to="/">Home</Link>
          <Link to="/cart" className="cart-link" style={{ position: 'relative', textDecoration: 'none', display: 'flex', alignItems: 'center' }}>
             <span style={{ fontSize: '1.4rem' }}>🛒</span>
             {cart.length > 0 && <span className="cart-badge" style={{ position: 'absolute', top: '-8px', right: '-12px', background: 'var(--primary-coral)', color: 'white', borderRadius: '50%', padding: '2px 8px', fontSize: '0.75rem', fontWeight: 'bold', boxShadow: '0 2px 4px rgba(0,0,0,0.2)' }}>{cart.length}</span>}
          </Link>
          {user ? (
            <>
              <Link to="/orders">My Orders</Link>
              <Link to="/profile">Profile</Link>
              <button onClick={handleLogout} className="nav-button" style={{ border: 'none', cursor: 'pointer' }}>Logout</button>
            </>
          ) : (
            <>
              <Link to="/login">Login</Link>
              <Link to="/signup" className="nav-button">SignUp</Link>
            </>
          )}
        </div>
      </nav>

      <Routes>
        <Route path="/" element={<RestaurantList restaurants={restaurants} favorites={favorites} onToggleFavorite={handleToggleFavorite} />} />
        <Route path="/signup" element={<SignUp />} />
        <Route path="/login" element={<Login />} />
        <Route path="/restaurant/:id" element={<MenuView onAddToCart={handleAddToCart} />} />
        <Route path="/orders" element={<MyOrders />} />
        <Route path="/cart" element={<CartView cart={cart} setCart={setCart} />} />
        <Route path="/profile" element={<Profile />} />
      </Routes>
    </>
  );
}

export default App;