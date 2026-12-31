/** Public Nostr relays that introduce the players to each other. The Content Security Policy allows no others. */
export const SIGNALING = [
  'wss://nos.lol', 'wss://relay.primal.net', 'wss://nostr.mom', 'wss://offchain.pub',
  'wss://nostr.bitcoiner.social', 'wss://nostr.sathoarder.com',
];
/** Statistics and leaderboards, defaults and spares of the Crypto Manager SDK */
export const STATISTICS = [
  'wss://nos.lol', 'wss://relay.primal.net', 'wss://nostr.mom', 'wss://offchain.pub',
  'wss://relay.snort.social', 'wss://nostr.bitcoiner.social', 'wss://purplerelay.com',
];
/** Pass on connections between networks that allow no direct one (Open Relay by Metered, 20 GB per month). Ports that nearly every network allows. */
export const TURN = [
  'turn:standard.relay.metered.ca:80', 'turn:standard.relay.metered.ca:80?transport=tcp',
  'turn:standard.relay.metered.ca:443', 'turns:standard.relay.metered.ca:443?transport=tcp',
];
