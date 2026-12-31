/* Réglages facultatifs de la partie à distance. Le jeu sur un seul téléphone n'en dépend jamais.
   relays : relais de messages publics et gratuits (protocole MQTT), utilisés pour que les deux téléphones se trouvent.
            Tout ce qui y passe est chiffré avec le code de la partie. Tableau vide = seulement la liaison directe par deux QR codes.
   stun   : serveur public qui dit à un téléphone son adresse sur Internet. Tableau vide = même Wi-Fi uniquement. */
window.CHECKMATE_CONFIG = {
  relays: ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'],
  stun: ['stun:stun.l.google.com:19302'],
};
