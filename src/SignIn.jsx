import { useState } from 'react';
import { auth } from '#backend';
import Logo from './Logo.jsx';

export default function SignIn() {
  const [state, setState] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setState('busy');
    try {
      await auth.signIn(form.get('email'), form.get('password'));
    } catch (err) {
      setState(err.status === 400 ? 'That email and password did not match.' : 'Could not reach the sign-in service. Try again.');
    }
  };
  return (
    <main className="signin">
      <h1><Logo /></h1>
      <form onSubmit={submit} onFocus={auth.warm}>
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="username" required />
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required />
        <button type="submit" disabled={state === 'busy'}>Sign in</button>
        <p role="alert">{state !== 'busy' && state}</p>
      </form>
    </main>
  );
}
