import { useEffect, useLayoutEffect, useState } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { auth } from '#backend';
import App from './App.jsx';
import SignIn from './SignIn.jsx';
import './app.css';

// The built page already holds the sign-in form, and a bare header for someone signed in.
// The script in its head picks which one shows (see scripts/prerender.mjs).
function Gate({ start }) {
  const [user, setUser] = useState(start);
  useEffect(() => auth.watch(setUser), []);
  useLayoutEffect(() => {
    document.getElementById('shell')?.remove();
    document.documentElement.classList.remove('in');
  }, []);
  return user ? <App key={user} signOut={auth.signOut} /> : <SignIn />;
}

const root = document.getElementById('root');
const user = auth?.user();
if (!auth) createRoot(root).render(<App />);
else if (!user && root.querySelector('form')) hydrateRoot(root, <Gate start={null} />);
else createRoot(root).render(<Gate start={user} />);
