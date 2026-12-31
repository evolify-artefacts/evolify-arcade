/* APLOMB — réglages de déploiement. Le jeu marche sans rien changer ici. */
window.APLOMB_CONFIG = {
  /* Adresse de la version web une fois en ligne, ex. 'https://evolify-artefacts.github.io/aplomb/'.
     Sert seulement à la proposer depuis l'artefact Claude. */
  site: 'https://evolify-artefacts.github.io/evolify-arcade/aplomb/',
  /* Adresse de l'artefact Claude : sert au lien du salon quand on joue dans Claude. */
  artifact: 'https://claude.ai/artifact/W842Ki5ixKHR145iq6HdkM',
  /* Relais publics chiffrés utilisés par défaut (aucun compte à créer). Ils tournent en parallèle : un seul suffit. */
  relays: ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'],
  /* Facultatif, pour ton propre service : Supabase > Project Settings > API. La clé « anon / publishable » est faite pour être publique. */
  supabase: { url: '', key: '' },
};
