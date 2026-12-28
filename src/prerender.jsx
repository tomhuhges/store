import { renderToString } from 'react-dom/server';
import Logo from './Logo.jsx';
import SignIn from './SignIn.jsx';

export const signIn = renderToString(<SignIn />);
export const shell = renderToString(<header><h1><Logo /></h1></header>);
