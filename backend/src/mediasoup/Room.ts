import { types as mediasoupTypes } from 'mediasoup';
import { workerManager } from './workerManager';
import { initialAvailableOutgoingBitrate, routerMediaCodecs, webRtcListenInfos } from './config';
import { logger } from '../utils/logger';

export interface PeerTransport {
  transport: mediasoupTypes.WebRtcTransport;
}

/** A single connected media peer (one browser tab). */
export class Peer {
  public readonly id: string; // socket id
  public readonly userId: string;
  public readonly displayName: string;
  public readonly role: string;
  public transports = new Map<string, mediasoupTypes.WebRtcTransport>();
  public producers = new Map<string, mediasoupTypes.Producer>();
  public consumers = new Map<string, mediasoupTypes.Consumer>();

  constructor(id: string, userId: string, displayName: string, role: string) {
    this.id = id;
    this.userId = userId;
    this.displayName = displayName;
    this.role = role;
  }

  close(): void {
    this.consumers.forEach((c) => c.close());
    this.producers.forEach((p) => p.close());
    this.transports.forEach((t) => t.close());
    this.transports.clear();
    this.producers.clear();
    this.consumers.clear();
  }
}

/**
 * A media room maps 1:1 to a support session. It owns a mediasoup Router and
 * all peers/producers exchanging media through the SFU.
 */
export class Room {
  public readonly sessionId: string;
  public router!: mediasoupTypes.Router;
  public peers = new Map<string, Peer>();

  private constructor(sessionId: string) {
    this.sessionId = sessionId;
  }

  static async create(sessionId: string): Promise<Room> {
    const room = new Room(sessionId);
    const worker = workerManager.getWorker();
    room.router = await worker.createRouter({ mediaCodecs: routerMediaCodecs });
    logger.info(`Room created for session ${sessionId}`);
    return room;
  }

  get rtpCapabilities(): mediasoupTypes.RtpCapabilities {
    return this.router.rtpCapabilities;
  }

  addPeer(peer: Peer): void {
    this.peers.set(peer.id, peer);
  }

  getPeer(peerId: string): Peer | undefined {
    return this.peers.get(peerId);
  }

  removePeer(peerId: string): void {
    const peer = this.peers.get(peerId);
    if (peer) {
      peer.close();
      this.peers.delete(peerId);
    }
  }

  async createWebRtcTransport(
    peerId: string,
    direction: 'send' | 'recv'
  ): Promise<{
    id: string;
    iceParameters: mediasoupTypes.IceParameters;
    iceCandidates: mediasoupTypes.IceCandidate[];
    dtlsParameters: mediasoupTypes.DtlsParameters;
  }> {
    const peer = this.peers.get(peerId);
    if (!peer) throw new Error('Peer not found in room');

    const transport = await this.router.createWebRtcTransport({
      listenInfos: webRtcListenInfos,
      enableUdp: true,
      enableTcp: true,
      preferUdp: true,
      initialAvailableOutgoingBitrate,
      appData: { peerId, direction },
    });

    transport.on('dtlsstatechange', (state) => {
      if (state === 'closed') transport.close();
    });

    peer.transports.set(transport.id, transport);

    return {
      id: transport.id,
      iceParameters: transport.iceParameters,
      iceCandidates: transport.iceCandidates,
      dtlsParameters: transport.dtlsParameters,
    };
  }

  /** Lists all producers in the room except those owned by `excludePeerId`. */
  listProducers(excludePeerId?: string): Array<{ producerId: string; peerId: string; kind: string; displayName: string }> {
    const result: Array<{ producerId: string; peerId: string; kind: string; displayName: string }> = [];
    this.peers.forEach((peer) => {
      if (peer.id === excludePeerId) return;
      peer.producers.forEach((producer) => {
        result.push({
          producerId: producer.id,
          peerId: peer.id,
          kind: producer.kind,
          displayName: peer.displayName,
        });
      });
    });
    return result;
  }

  get producerCount(): number {
    let n = 0;
    this.peers.forEach((p) => (n += p.producers.size));
    return n;
  }

  close(): void {
    this.peers.forEach((p) => p.close());
    this.peers.clear();
    this.router?.close();
    logger.info(`Room closed for session ${this.sessionId}`);
  }
}
