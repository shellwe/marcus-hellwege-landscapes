import { useAuth } from "@/contexts/AuthContext";
import { useState } from "react";
import type { ChangeEvent, SubmitEvent } from 'react'
import { useNavigate } from "react-router-dom";

function Login() {
  const [password, setPassword] = useState('');
  const { login } = useAuth()
  const navigate = useNavigate()

  const handlePassword = (e: ChangeEvent<HTMLInputElement>) => {
    setPassword(e.target.value)
  }

  const handleSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const success = await login(password)
    if (success) {
      navigate('/admin')
    } else {
      alert('Login failed. Please check your password and try again.')
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <label htmlFor="password">Password:</label>
      <input type="password" placeholder="Password" id="password" name="password" value={password} onChange={handlePassword} />
      <button type="submit">Login</button>
    </form>
  );
}

export default Login;