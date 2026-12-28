import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { auth } from '#backend';
import App from './App.jsx';
import SignIn from './SignIn.jsx';
import './app.css';

function Gate() {
  const [user, setUser] = useState(undefined); // undefined until the saved session is read
  useEffect(() => auth.watch(setUser), []);
  if (user === undefined) return null;
  return user ? <App key={user} signOut={auth.signOut} /> : <SignIn />;
}

createRoot(document.getElementById('root')).render(auth ? <Gate /> : <App />);
