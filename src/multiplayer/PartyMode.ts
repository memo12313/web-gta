import * as THREE from 'three';
import type { NativeCharacter } from '../render/NativeCharacter';

type VehicleControls={steering:number;throttle:number;brake:number;handbrake:boolean};
type PlayerState = { x: number; y: number; z: number; heading: number; speed: number; sprinting: boolean; walking: boolean; grounded: boolean; crouched: boolean; vehicleId?:string; vehicleControls?:VehicleControls };
type RoomMember = { id: string; name: string; color: string; state: PlayerState };
type RemoteActor = { root: THREE.Group; character?: NativeCharacter; position: THREE.Vector3; target: THREE.Vector3; heading: number; state: PlayerState; lastFrameAt: number };
export type PartyNpcHit = { id:number; damage:number; weapon:number; direction:{x:number;z:number}; piece?:number };
export type PartyCarHit={amount:number;piece?:number;explosive:boolean;direction?:{x:number;y:number;z:number};kind?:'bullet'|'melee'|'fire';weapon?:number;byPlayer?:boolean;point?:{x:number;y:number;z:number}};
type PartyMessage =
  | { type: 'joined'; room: string; playerId: string; hostId: string; save?: string }
  | { type: 'room'; members: RoomMember[]; hostId: string; world?: unknown }
  | { type: 'npc-hit'; from: string; hit: PartyNpcHit }
  | { type: 'car-hit'; from:string; id:string; hit:PartyCarHit }
  | { type: 'shared-save'; save: string; from: string }
  | { type: 'error'; message: string };

type SharedSave = { read: () => string | undefined; write: (record: string) => boolean };
type WorldSync = { setAuthority?:(host:boolean)=>void; snapshot?:()=>unknown; applySnapshot?:(snapshot:unknown)=>void; applyNpcHit?:(hit:PartyNpcHit)=>void; applyCarHit?:(id:string,hit:PartyCarHit)=>void; applyDrivers?:(members:readonly RoomMember[])=>void };

/** Invite-only room presence and host-owned shared checkpoints for the browser game. */
export class PartyMode {
  private socket?: WebSocket;
  private readonly actors = new Map<string, RemoteActor>();
  private roomCode = '';
  private playerId = '';
  private lastSentAt = 0;
  private serverUrl: string;
  private codeInput: HTMLInputElement;
  private status: HTMLElement;
  private invite: HTMLInputElement;
  private openButton: HTMLButtonElement;
  private dialog: HTMLDialogElement;
  private host = false;
  private readonly roomReady: Promise<void>;
  private resolveRoomReady!: () => void;
  private autoJoining = false;

  constructor(
    private readonly scene: THREE.Scene,
    private readonly getLocalState: () => PlayerState,
    private readonly root: ParentNode = document,
    private readonly sharedSave?: SharedSave,
    private readonly createReplica?: () => NativeCharacter | undefined,
    private readonly worldSync?: WorldSync,
  ) {
    this.roomReady = new Promise(resolve => { this.resolveRoomReady = resolve; });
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
      this.autoJoining = true;
      this.codeInput.value = code.toUpperCase();
      this.dialog.showModal();
      void this.start('join');
    } else this.resolveRoomReady();
  }

  /** Invite links join before the campaign loads so the shared checkpoint is available in Load Game. */
  async waitForInitialJoin(timeoutMs = 90_000): Promise<void> {
    if (!this.autoJoining) return;
    await Promise.race([this.roomReady, new Promise<void>(resolve => setTimeout(resolve, timeoutMs))]);
  }

  get isHost(): boolean { return this.host; }
  get isJoined(): boolean { return !!this.roomCode; }

  publishSharedSave(record?: string): void {
    const save = record ?? this.sharedSave?.read();
    if (!this.host || this.socket?.readyState !== WebSocket.OPEN || !save) return;
    this.socket.send(JSON.stringify({ type: 'save', save }));
  }

  frame(now: number): void {
    const local = this.getLocalState();
    if (this.socket?.readyState === WebSocket.OPEN && now - this.lastSentAt >= 100) {
      const world=this.host?this.worldSync?.snapshot?.():undefined;
      this.socket.send(JSON.stringify({ type: 'state', state: local, ...(world!==undefined?{world}:{}) }));
      this.lastSentAt = now;
    }
    for (const actor of this.actors.values()) {
      const dt=Math.max(0,Math.min(0.05,(now-actor.lastFrameAt)/1000));
      actor.lastFrameAt=now;
      const blend=1-Math.exp(-dt*16);
      actor.position.lerp(actor.target,blend);
      actor.heading+=angleDelta(actor.heading,actor.state.heading)*blend;
      if(!actor.character){
        const replica=this.createReplica?.();
        if(replica){
          this.scene.remove(actor.root);
          actor.character=replica;
          actor.root=replica.root;
          actor.root.name='Online CJ';
          this.scene.add(actor.root);
        }
      }
      if(actor.character){
        const p={position:{x:actor.position.x,y:actor.position.y,z:actor.position.z},previous:{x:actor.position.x,y:actor.position.y,z:actor.position.z},heading:actor.heading,health:100,grounded:actor.state.grounded,crouched:actor.state.crouched,swimming:false,tilt:undefined};
        const moving=actor.state.speed>0.15;
        const pose={player:p} as Parameters<NativeCharacter['step']>[2];
        actor.character.step(dt,{x:0,y:moving?1:0,sprint:actor.state.sprinting,walk:actor.state.walking,jump:false,cameraYaw:0},pose);
        actor.character.update(pose,1);
      }
    }
  }

  sendNpcHit(hit:PartyNpcHit):void {
    if(this.host||this.socket?.readyState!==WebSocket.OPEN)return;
    this.socket.send(JSON.stringify({type:'npc-hit',hit}));
  }

  sendCarHit(id:string,hit:PartyCarHit):void {
    if(this.host||this.socket?.readyState!==WebSocket.OPEN||!/^car-\d+$/.test(id))return;
    this.socket.send(JSON.stringify({type:'car-hit',id,hit}));
  }

  dispose(): void {
    this.socket?.close();
    this.clearActors();
  }

  private async start(action: 'create' | 'join'): Promise<void> {
    const address = this.serverUrl.trim();
    const code = this.codeInput.value.trim().toUpperCase();
    if (!address) { this.setStatus('Enter the party server address.'); this.resolveRoomReady(); return; }
    if (action === 'join' && !/^[A-HJ-NP-Z2-9]{4,8}$/.test(code)) { this.setStatus('Enter a room code with 4–8 letters or numbers.'); this.resolveRoomReady(); return; }
    this.socket?.close();
    this.clearActors();
    this.roomCode = '';
    this.playerId = '';
    this.invite.value = '';
    this.setStatus('Connecting to the party server…');
    let socket: WebSocket;
    try { socket = new WebSocket(address); }
    catch (error) { this.setStatus(error instanceof Error ? error.message : 'Could not connect.'); this.resolveRoomReady(); return; }
    this.socket = socket;
    socket.addEventListener('open', () => {
      const save = this.sharedSave?.read();
      socket.send(JSON.stringify({ type: action, code, name: this.playerName(), ...(save ? { save } : {}) }));
    });
    socket.addEventListener('message', event => this.onMessage(socket, event.data));
    socket.addEventListener('error', () => {
      if (this.socket === socket) this.setStatus('Could not reach the party server. Check its address and that it is running.');
      this.resolveRoomReady();
    });
    socket.addEventListener('close', () => {
      if (this.socket !== socket) return;
      this.clearActors();
      this.setStatus(this.roomCode ? 'Disconnected from the room.' : 'Connection closed. Check the party server address.');
      this.roomCode = '';
      this.host = false;
      this.worldSync?.setAuthority?.(true);
      this.resolveRoomReady();
    });
  }

  private onMessage(socket: WebSocket, raw: unknown): void {
    if (this.socket !== socket || typeof raw !== 'string') return;
    let message: PartyMessage;
    try { message = JSON.parse(raw) as PartyMessage; } catch { return; }
    if (message.type === 'error') { this.setStatus(message.message); this.resolveRoomReady(); return; }
    if(message.type==='npc-hit'){
      if(this.host&&message.from!==this.playerId)this.worldSync?.applyNpcHit?.(message.hit);
      return;
    }
    if(message.type==='car-hit'){
      if(this.host&&message.from!==this.playerId)this.worldSync?.applyCarHit?.(message.id,message.hit);
      return;
    }
    if (message.type === 'joined') {
      this.roomCode = message.room;
      this.playerId = message.playerId;
      this.host = message.hostId === message.playerId;
      this.worldSync?.setAuthority?.(this.host);
      this.codeInput.value = message.room;
      if (message.save && !this.sharedSave?.write(message.save)) {
        this.setStatus('The room is connected, but the shared save could not be stored in this browser.');
      }
      const url = new URL(location.href);
      url.searchParams.set('party', message.room);
      url.searchParams.set('partyServer', this.serverUrl);
      this.invite.value = url.toString();
      this.setStatus(this.host
        ? `Room ${message.room} is open. Save at a safehouse to share the checkpoint with everyone.`
        : message.save
          ? this.autoJoining?'Shared checkpoint received. The campaign will start from the room save.':'Shared checkpoint received. Reload and choose Load Game → Shared room save to apply it.'
          : `Room ${message.room} joined. Waiting for the host's first shared checkpoint.`);
      this.resolveRoomReady();
      return;
    }
    if (message.type === 'shared-save') {
      if (!this.sharedSave?.write(message.save)) {
        this.setStatus('The shared checkpoint arrived, but browser storage could not save it.');
        return;
      }
      this.setStatus(this.host
        ? 'Shared checkpoint updated for everyone.'
        : 'The host updated the shared checkpoint. Reload and choose Load Game → Shared room save to apply it.');
      return;
    }
    if (message.type === 'room') {
      this.host = message.hostId === this.playerId;
      this.worldSync?.setAuthority?.(this.host);
      if(this.host)this.worldSync?.applyDrivers?.(message.members.filter(member=>member.id!==this.playerId));
      const members = message.members.filter(member => member.id !== this.playerId);
      if(!this.host&&message.world!==undefined)this.worldSync?.applySnapshot?.(message.world);
      const present = new Set(members.map(member => member.id));
      for (const [id, actor] of this.actors) if (!present.has(id)) { this.removeActor(actor.root); this.actors.delete(id); }
      for (const member of members) this.updateActor(member);
      this.setStatus(this.host
        ? `Room ${this.roomCode} · ${message.members.length}/4 connected · host saves are shared.`
        : `Room ${this.roomCode} · ${message.members.length}/4 connected · load the shared save to match progress.`);
    }
  }

  private updateActor(member: RoomMember): void {
    let actor = this.actors.get(member.id);
    if (!actor) {
      const root = new THREE.Group();
      root.visible=false;
      root.name = `Online CJ (${member.name})`;
      root.position.set(member.state.x, member.state.y, member.state.z);
      this.scene.add(root);
      actor = { root, position:new THREE.Vector3(member.state.x,member.state.y,member.state.z), target: new THREE.Vector3(member.state.x, member.state.y, member.state.z), heading: member.state.heading, state:member.state, lastFrameAt:performance.now() };
      this.actors.set(member.id, actor);
    }
    actor.target.set(member.state.x, member.state.y, member.state.z);
    actor.state=member.state;
    if(!actor.character)actor.heading=member.state.heading;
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
    for (const actor of this.actors.values()) {
      if(actor.character)actor.character.dispose();
      else this.removeActor(actor.root);
    }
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
