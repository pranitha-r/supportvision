import { Device } from 'mediasoup-client';
import type {
  Transport,
  Producer,
  Consumer,
  TransportOptions,
  RtpCapabilities,
  RtpParameters,
  MediaKind,
} from 'mediasoup-client/types';
import { emitWithAck } from './socket';

/**
 * Thin wrapper around mediasoup-client that hides the transport/produce/consume
 * dance behind a handful of promise-based methods. One instance per call.
 */
export class MediasoupClient {
  private device: Device | null = null;
  private sendTransport: Transport | null = null;
  private recvTransport: Transport | null = null;
  public producers = new Map<string, Producer>();
  public consumers = new Map<string, Consumer>();

  async load(routerRtpCapabilities: RtpCapabilities): Promise<void> {
    this.device = new Device();
    await this.device.load({ routerRtpCapabilities });
  }

  get rtpCapabilities(): RtpCapabilities {
    if (!this.device) throw new Error('Device not loaded');
    return this.device.rtpCapabilities;
  }

  async createSendTransport(): Promise<void> {
    const { params } = await emitWithAck<{ params: TransportOptions }>('createWebRtcTransport', {
      direction: 'send',
    });
    this.sendTransport = this.device!.createSendTransport(params);

    this.sendTransport.on('connect', ({ dtlsParameters }, callback, errback) => {
      emitWithAck('connectTransport', { transportId: this.sendTransport!.id, dtlsParameters })
        .then(() => callback())
        .catch(errback);
    });

    this.sendTransport.on('produce', ({ kind, rtpParameters, appData }, callback, errback) => {
      emitWithAck<{ id: string }>('produce', {
        transportId: this.sendTransport!.id,
        kind,
        rtpParameters,
        appData,
      })
        .then(({ id }) => callback({ id }))
        .catch(errback);
    });
  }

  async createRecvTransport(): Promise<void> {
    const { params } = await emitWithAck<{ params: TransportOptions }>('createWebRtcTransport', {
      direction: 'recv',
    });
    this.recvTransport = this.device!.createRecvTransport(params);

    this.recvTransport.on('connect', ({ dtlsParameters }, callback, errback) => {
      emitWithAck('connectTransport', { transportId: this.recvTransport!.id, dtlsParameters })
        .then(() => callback())
        .catch(errback);
    });
  }

  async produce(track: MediaStreamTrack, appData: Record<string, unknown> = {}): Promise<Producer> {
    if (!this.sendTransport) throw new Error('Send transport not ready');
    const producer = await this.sendTransport.produce({ track, appData });
    this.producers.set(producer.id, producer);
    return producer;
  }

  async consume(producerId: string): Promise<Consumer> {
    if (!this.recvTransport) throw new Error('Recv transport not ready');
    const { params } = await emitWithAck<{ params: ConsumeParams }>('consume', {
      transportId: this.recvTransport.id,
      producerId,
      rtpCapabilities: this.rtpCapabilities,
    });
    const consumer = await this.recvTransport.consume({
      id: params.id,
      producerId: params.producerId,
      kind: params.kind,
      rtpParameters: params.rtpParameters,
    });
    this.consumers.set(consumer.id, consumer);
    await emitWithAck('resumeConsumer', { consumerId: consumer.id });
    return consumer;
  }

  closeProducer(producerId: string): void {
    const producer = this.producers.get(producerId);
    if (producer) {
      producer.close();
      this.producers.delete(producerId);
    }
  }

  close(): void {
    this.producers.forEach((p) => p.close());
    this.consumers.forEach((c) => c.close());
    this.producers.clear();
    this.consumers.clear();
    this.sendTransport?.close();
    this.recvTransport?.close();
    this.sendTransport = null;
    this.recvTransport = null;
    this.device = null;
  }
}

interface ConsumeParams {
  id: string;
  producerId: string;
  kind: MediaKind;
  rtpParameters: RtpParameters;
}
