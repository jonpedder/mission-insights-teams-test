const gate = document.getElementById('authGate');
const content = document.getElementById('appContent');
const button = document.getElementById('authGateButton');
const error = document.getElementById('authGateError');

export function showSignedOut(message = '') {
  content.inert = true;
  gate.dataset.state = 'signed-out';
  gate.hidden = false;
  error.textContent = message;
}

export function showSignedIn() {
  error.textContent = '';
  content.inert = false;
  gate.hidden = true;
}

export function configureGate(signIn) {
  button.disabled = false;
  button.onclick = async () => {
    button.disabled = true;
    error.textContent = '';
    try { await signIn(); }
    catch { showSignedOut('Sign-in failed or was cancelled. Please try again.'); }
    finally { button.disabled = false; }
  };
}
