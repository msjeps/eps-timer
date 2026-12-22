import { Component, type ReactNode } from 'react';

/** Une erreur d'affichage donne un message et un bouton, pas un écran blanc. */
export class CrashScreen extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="page" role="alert">
        <h1>Un problème est survenu</h1>
        <p>Vos programmes restent sur l’appareil.</p>
        <button
          type="button"
          className="bouton bouton-primaire"
          onClick={() => {
            window.location.hash = '#/';
            window.location.reload();
          }}
        >
          Recharger l’application
        </button>
      </div>
    );
  }
}
