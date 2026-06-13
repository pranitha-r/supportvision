import { Room } from './Room';

/**
 * Tracks the live media rooms keyed by sessionId. Rooms are created lazily when
 * the first peer joins and destroyed when the session ends or empties out.
 */
class RoomManager {
  private rooms = new Map<string, Room>();

  async getOrCreateRoom(sessionId: string): Promise<Room> {
    let room = this.rooms.get(sessionId);
    if (!room) {
      room = await Room.create(sessionId);
      this.rooms.set(sessionId, room);
    }
    return room;
  }

  getRoom(sessionId: string): Room | undefined {
    return this.rooms.get(sessionId);
  }

  closeRoom(sessionId: string): void {
    const room = this.rooms.get(sessionId);
    if (room) {
      room.close();
      this.rooms.delete(sessionId);
    }
  }

  get activeRoomCount(): number {
    return this.rooms.size;
  }
}

export const roomManager = new RoomManager();
