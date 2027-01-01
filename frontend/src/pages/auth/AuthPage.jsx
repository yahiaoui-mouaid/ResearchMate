import { useState } from 'react';
import { LoginPage } from './LoginPage';
import { SignupPage } from './SignupPage';

export function AuthPage({ user, initialMode = 'login', onSignIn, onCancel }) {
  const [mode, setMode] = useState(initialMode);

  if (mode === 'signup') {
    return (
      <SignupPage
        user={user}
        onSignIn={onSignIn}
        onSwitchToLogin={() => setMode('login')}
        onCancel={onCancel}
      />
    );
  }

  return (
    <LoginPage
      user={user}
      onSignIn={onSignIn}
      onSwitchToSignup={() => setMode('signup')}
      onCancel={onCancel}
    />
  );
}
