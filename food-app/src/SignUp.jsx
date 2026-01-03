import { useState } from 'react'
import { supabase } from './lib/supabaseClient'

export default function SignUp() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [address, setAddress] = useState('')

  const handleSignUp = async (e) => {
    e.preventDefault()
    // 1. Register the user in Supabase Auth
    const { data, error } = await supabase.auth.signUp({ email, password })
    
    if (error) {
      alert(error.message)
    } else {
      // 2. Save the extra address info to your 'profiles' table
      const { error: profileError } = await supabase
        .from('profiles')
        .insert([{ id: data.user.id, email: email, address: address }])
      
      if (profileError) console.error(profileError)
      alert('Registration successful! Check your email for a link.')
    }
  }

  return (
    <div style={{ padding: '20px', maxWidth: '400px', margin: 'auto' }}>
      <h2>Create Account</h2>
      <form onSubmit={handleSignUp} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <input type="email" placeholder="Email" onChange={(e) => setEmail(e.target.value)} required />
        <input type="password" placeholder="Password" onChange={(e) => setPassword(e.target.value)} required />
        <input type="text" placeholder="Delivery Address" onChange={(e) => setAddress(e.target.value)} required />
        <button type="submit" style={{ padding: '10px', cursor: 'pointer' }}>Register</button>
      </form>
    </div>
  )
}