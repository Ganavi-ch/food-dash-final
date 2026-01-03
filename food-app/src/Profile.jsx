import { useEffect, useState } from 'react';
import { supabase } from './lib/supabaseClient';

export default function Profile() {
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [pref, setPref] = useState('Non-Veg'); 
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    async function getProfile() {
      // 1. Get the current authenticated user session
      const { data: { user } } = await supabase.auth.getUser();
      
      if (user) {
        setEmail(user.email); // Set email from Auth metadata as fallback

        // 2. Fetch from the 'profiles' table
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single();

        if (data) {
          setAddress(data.address || '');
          // If you haven't added preferences column yet, it will default to 'Non-Veg'
          if (data.preferences) setPref(data.preferences);
        }
      }
      setLoading(false);
    }
    getProfile();
  }, []);

  const handleUpdate = async () => {
    setUpdating(true);
    const { data: { user } } = await supabase.auth.getUser();

    // Upsert ensures that if the row doesn't exist, it creates it; if it does, it updates it.
    const { error } = await supabase.from('profiles').upsert({ 
      id: user.id, 
      email: user.email,
      address: address, 
      preferences: pref // This matches the User Task requirement
    });

    if (error) {
      alert("Error updating profile: " + error.message);
    } else {
      alert("Profile updated successfully!");
    }
    setUpdating(false);
  };

  if (loading) return <div className="container">Loading Profile...</div>;

  return (
    <div className="container" style={{ maxWidth: '500px' }}>
      <h1 className="page-title">User Profile</h1>
      <div className="card" style={{ padding: '30px' }}>
        
        <div style={{ marginBottom: '15px' }}>
          <label style={{ fontWeight: 'bold' }}>Email Address</label>
          <input 
            type="text" 
            className="search-input" 
            value={email} 
            disabled 
            style={{ width: '100%', marginTop: '5px', backgroundColor: '#eee', cursor: 'not-allowed' }}
          />
        </div>

        <div style={{ marginBottom: '15px' }}>
          <label style={{ fontWeight: 'bold' }}>Delivery Address</label>
          <textarea 
            className="search-input" 
            placeholder="Enter your full address..."
            style={{ width: '100%', height: '100px', margin: '5px 0', borderRadius: '12px' }}
            value={address} 
            onChange={(e) => setAddress(e.target.value)}
          />
        </div>

        <div style={{ marginBottom: '20px' }}>
          <label style={{ fontWeight: 'bold' }}>Food Preference</label>
          <select 
            className="search-input" 
            value={pref} 
            onChange={(e) => setPref(e.target.value)} 
            style={{ width: '100%', margin: '5px 0' }}
          >
            <option>Veg</option>
            <option>Non-Veg</option>
            <option>Vegan</option>
          </select>
        </div>

        <button 
          className="btn-primary" 
          onClick={handleUpdate} 
          disabled={updating}
        >
          {updating ? 'Saving Changes...' : 'Save Changes'}
        </button>
      </div>
    </div>
  );
}