/**
 * A second channel for positions beside the one of Trystero, which repeats everything that gets lost and lets the rest
 * wait until then. For positions that is wrong (RFC 8831, use case 1): the next one is worth more than the lost one.
 * Both sides open it by themselves (`negotiated`), so Trystero does not notice it.
 */
const OPTIONS: RTCDataChannelInit = { negotiated: true, id: 77, ordered: false, maxRetransmits: 0 };
/** More than this waiting means that the network is too slow: the message would be outdated on arrival. */
const FULL = 600;
interface Lane { connection: RTCPeerConnection; channel: RTCDataChannel; heard: boolean }

export class Lanes {
  private readonly lanes = new Map<string, Lane>();
  constructor(private readonly receive: (user: string, data: Uint8Array) => void) {}

  open(user: string, connection: RTCPeerConnection): void {
    const old = this.lanes.get(user);
    if (old?.connection === connection && old.channel.readyState !== 'closed') return;
    this.close(user);
    try {
      const lane: Lane = { connection, channel: connection.createDataChannel('pos', OPTIONS), heard: false };
      lane.channel.binaryType = 'arraybuffer';
      lane.channel.onmessage = ({ data }) => { lane.heard = true; if (data instanceof ArrayBuffer) this.receive(user, new Uint8Array(data)); };
      this.lanes.set(user, lane);
    } catch { /* closed just now */ }
  }
  /** Whether messages arrive there for sure. Until the first one from the other side the slow way is needed as well. */
  send(user: string, bytes: Uint8Array<ArrayBuffer>): boolean {
    const lane = this.lanes.get(user);
    if (lane?.channel.readyState !== 'open') return false;
    try { if (lane.channel.bufferedAmount < FULL) lane.channel.send(bytes); } catch { return false; }
    return lane.heard;
  }
  /** Whether what we send can get lost */
  has(user: string): boolean { const lane = this.lanes.get(user); return !!lane?.heard && lane.channel.readyState === 'open'; }
  close(user: string): void { this.lanes.get(user)?.channel.close(); this.lanes.delete(user); }
}
