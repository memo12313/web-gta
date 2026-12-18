import * as THREE from 'three';

type PlayerState = { x: number; y: number; z: number; heading: number };
type RoomMember = { id: string; name: string; color: string; state: PlayerState };
type PartyMessage =
  | { type: 'joined'; room: string; playerId: string }
  | { type: 'room'; members: RoomMember[] }
  | { type: 'error'; message: string };

const PLAYER_COLORS = ['#75d49a', '#f5bd4f', '#7db9ff'];

/** Invite-only room presence for the browser game. Story scripts remain local to each player for now. */
export class PartyMode {
  private socket?: WebSocket;
  private readonly actors = new Map<string, { root: THREE.Group; target: THREE.Vector3; heading: number }>();
  private roomCode = '';
  private playerId = '';
  private lastSentAt = 0;
  private serverUrl: string;
  private codeInput: HTMLInputElement;
  private status: HTMLElement;
  private invite: HTMLInputElement;
  private openButton: HTMLButtonElement;
  private dialog: HTMLDialogElement;

  constructor(
    private readonly scene: THREE.Scene,
    private readonly getLocalState: () => PlayerState,
    private readonly root: ParentNode = document,
  ) {
    this.openButton = root.querySelector<HTMLButtonElement>('#party-open')!;
    this.dialog = root.querySelector<HTMLDialogElement>('#party-dialog')!;
    this.codeInput = root.querySelector<HTMLInputElement>('#party-code')!;
    this.status = root.querySelector<HTMLElement>('#party-status')!;
    this.invite = root.querySelector<HTMLInputElement>('#party-invite')!;
    const pageUrl = new URL(location.href);
    const defaultProtocol = location.protocol === 'https:' ? 'wss' : 'ws';
    const defaultServer = import.meta.env.DEV
      ? `${defaultProtocol}://${location.hostname}:8787/party`
      : `${defaultProtocol}://${location.host}/party`;
    const sharedServer = pageUrl.searchParams.get('partyServer');
    const configuredServer = import.meta.env.VITE_PARTY_SERVER;
    this.serverUrl = sharedServer && /^wss?:\/\//i.test(sharedServer) ? sharedServer
      : typeof configuredServer === 'string' && /^wss?:\/\//i.test(configuredServer) ? configuredServer : defaultServer;
    this.openButton.addEventListener('click', () => this.dialog.showModal());
    root.querySelector<HTMLButtonElement>('#party-create')!.addEventListener('click', () => this.start('create'));
    root.querySelector<HTMLButtonElement>('#party-join')!.addEventListener('click', () => this.start('join'));
    root.querySelector<HTMLButtonElement>('#party-copy-code')!.addEventListener('click', () => void this.copyCode());
    root.querySelector<HTMLButtonElement>('#party-copy')!.addEventListener('click', () => void this.copyInvite());
    root.querySelector<HTMLButtonElement>('#party-close')!.addEventListener('click', () => this.dialog.close());

    const code = pageUrl.searchParams.get('party');
    if (code) {
      this.codeInput.value = code.toUpperCase();
      this.dialog.showModal();
      void this.start('join');
    }
  }

  frame(now: number): void {
    const local = this.getLocalState();
    if (this.socket?.readyState === WebSocket.OPEN && now - this.lastSentAt >= 100) {
      this.socket.send(JSON.stringify({ type: 'state', state: local }));
      this.lastSentAt = now;
    }
    for (const actor of this.actors.values()) {
      actor.root.position.lerp(actor.target, 0.25);
      actor.root.rotation.y += angleDelta(actor.root.rotation.y, actor.heading) * 0.25;
    }
  }

  dispose(): void {
    this.socket?.close();
    this.clearActors();
  }

  private async start(action: 'create' | 'join'): Promise<void> {
    const address = this.serverUrl.trim();
    const code = this.codeInput.value.trim().toUpperCase();
    if (!address) { this.setStatus('Enter the party server address.'); return; }
    if (action === 'join' && !/^[A-HJ-NP-Z2-9]{4,8}$/.test(code)) { this.setStatus('Enter a room code with 4–8 letters or numbers.'); return; }
    this.socket?.close();
    this.clearActors();
    this.roomCode = '';
    this.playerId = '';
    this.invite.value = '';
    this.setStatus('Connecting to the party server…');
    let socket: WebSocket;
    try { socket = new WebSocket(address); }
    catch (error) { this.setStatus(error instanceof Error ? error.message : 'Could not connect.'); return; }
    this.socket = socket;
    socket.addEventListener('open', () => socket.send(JSON.stringify({ type: action, code, name: this.playerName() })));
    socket.addEventListener('message', event => this.onMessage(socket, event.data));
    socket.addEventListener('error', () => { if (this.socket === socket) this.setStatus('Could not reach the party server. Check its address and that it is running.'); });
    socket.addEventListener('close', () => {
      if (this.socket !== socket) return;
      this.clearActors();
      this.setStatus(this.roomCode ? 'Disconnected from the room.' : 'Connection closed. Check the party server address.');
      this.roomCode = '';
    });
  }

  private onMessage(socket: WebSocket, raw: unknown): void {
    if (this.socket !== socket || typeof raw !== 'string') return;
    let message: PartyMessage;
    try { message = JSON.parse(raw) as PartyMessage; } catch { return; }
    if (message.type === 'error') { this.setStatus(message.message); return; }
    if (message.type === 'joined') {
      this.roomCode = message.room;
      this.playerId = message.playerId;
      this.codeInput.value = message.room;
      const url = new URL(location.href);
      url.searchParams.set('party', message.room);
      url.searchParams.set('partyServer', this.serverUrl);
      this.invite.value = url.toString();
      this.setStatus(`Room ${message.room} is open. Send the invite link to a friend.`);
      return;
    }
    if (message.type === 'room') {
      const members = message.members.filter(member => member.id !== this.playerId);
      const present = new Set(members.map(member => member.id));
      for (const [id, actor] of this.actors) if (!present.has(id)) { this.removeActor(actor.root); this.actors.delete(id); }
      for (const member of members) this.updateActor(member);
      this.setStatus(`Room ${this.roomCode} · ${message.members.length}/4 players connected.`);
    }
  }

  private updateActor(member: RoomMember): void {
    let actor = this.actors.get(member.id);
    if (!actor) {
      const root = new THREE.Group();
      const color = member.color || PLAYER_COLORS[0];
      const body = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.32, 0.72, 4, 8),
        new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.12 }),
      );
      body.position.y = 0.9;
      body.castShadow = false;
      body.receiveShadow = false;
      const marker = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
      marker.position.set(0, 1.78, 0);
      root.add(body, marker);
      root.name = `Online player ${member.name}`;
      root.position.set(member.state.x, member.state.y, member.state.z);
      this.scene.add(root);
      actor = { root, target: new THREE.Vector3(member.state.x, member.state.y, member.state.z), heading: member.state.heading };
      this.actors.set(member.id, actor);
    }
    actor.target.set(member.state.x, member.state.y, member.state.z);
    actor.heading = member.state.heading;
  }

  private playerName(): string {
    const preferred = rootName(this.root.querySelector<HTMLInputElement>('#party-name')?.value);
    return preferred || `Player ${Math.floor(Math.random() * 900 + 100)}`;
  }

  private async copyInvite(): Promise<void> {
    if (!this.invite.value) { this.setStatus('Create or join a room first.'); return; }
    try { await navigator.clipboard.writeText(this.invite.value); this.setStatus('Invite link copied.'); }
    catch { this.invite.select(); this.setStatus('Select and copy the invite link.'); }
  }

  private async copyCode(): Promise<void> {
    const code = this.roomCode || this.codeInput.value.trim().toUpperCase();
    if (!code) { this.setStatus('Create a room or enter a room code first.'); return; }
    try { await navigator.clipboard.writeText(code); this.setStatus(`Room code ${code} copied.`); }
    catch { this.codeInput.select(); this.setStatus('Select and copy the room code.'); }
  }

  private clearActors(): void {
    for (const actor of this.actors.values()) this.removeActor(actor.root);
    this.actors.clear();
  }

  private removeActor(root: THREE.Group): void {
    this.scene.remove(root);
    root.traverse(object => {
      if (!(object instanceof THREE.Mesh)) return;
      object.geometry.dispose();
      for (const material of Array.isArray(object.material) ? object.material : [object.material]) material.dispose();
    });
  }

  private setStatus(message: string): void { this.status.textContent = message; }
}

function rootName(name: string | undefined): string {
  return (name ?? '').trim().replace(/[^\p{L}\p{N} _-]/gu, '').slice(0, 18);
}

function angleDelta(from: number, to: number): number {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}
