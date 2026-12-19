import {DrivableVehicle} from './VehiclePool';
import {applyScriptVehicleForce,type ScriptVehicleForceBasis} from './nativeScriptVehicleForce';
import {nativeSeatPosition,nativeCarSeatPose} from '../vehicle/nativeSeatPosition';
import {NativeClumpAlpha} from './nativeClumpAlpha';
import {createSwingingChassis,type NativeSwingingChassis} from './nativeSwingingChassis';
import {NativeMovingComponent,movingComponentSpec,movingComponentCollision,movingComponentPivot,stepCementDrum,applyMovingCollisionShapes,MOVING_COMPONENT_SURFACE} from './nativeMovingComponent';
import {crashShake} from '../engine/nativePadShakes';
import {physicalCanBeDamaged} from '../combat/nativePhysicalProofs';
import {blastBombTimerMs,firesExplodesOrShoots,notePlayerVehicleHarm,playerVehicleDamage,recordVehicleDamage} from './carDamageHost';
import {padSteeringAxis} from './nativeSteeringInput';
import {cullAirResistance} from './nativeAirResistance';
import {requireAsset} from '../assets/binary';
/** CMonsterTruck subclasses: Monster, Monster A and Monster B. */
const MONSTER_TRUCKS=new Set([444,556,557]);
import {randomSeed} from './nativeVehicleLights';
import {vehicleDestroyed} from './vehicleDestroyed';
import {surfaceAdhesiveLimit} from '../assets/surfaceAdhesion';
import {HANDLING_HYDRAULIC_GEOM,HANDLING_HYDRAULIC_NONE,NativeHydraulics,hydraulicLimits} from '../vehicle/nativeHydraulics';
import {sphereTouchingVehicle} from '../vehicle/sphereTouchingVehicle';
import {removeDriverFreebie,setDriverFreebie,type DriverFreebie} from '../vehicle/nativeFreebies';
import {nativeCoastBrake} from './nativeWheelResponse';
import {playCarHorn} from './nativeCarHorn';
/** cHandlingDataMgr::Initialise's fWheelFriction: with no gas and no brake, ProcessWheel brakes each wheel by it over the
 * mass every step, so a car let off the throttle slows and stops. MODEL_RCBANDIT brakes at a fifth. */
const WHEEL_FRICTION=.9,MODEL_RC_BANDIT=441,MODEL_TAXI=420,MODEL_CABBIE=438;
import {NATIVE_WHEELBASE_SURFACE} from '../assets/surfaceIds';
import {LAW_ENFORCEMENT_MODELS} from './nativeWanted';
import {CHEATS} from './nativeCheats';
import {initialCarCollisionLighting,nativeCarContactBrightness} from './nativeCarContactLighting';
import {nativeContactLightMultiplier} from './nativeContactLighting';
import type {NativePointLights} from '../world/nativePointLights';
import {NATIVE_CAR_WHEELS} from './nativeDriveContacts';
import {nativeSurfaceGrip,nativeWetGripByte} from './nativeSurfaceGrip';
import type {loadWorldRoadMaterials} from '../assets/worldRoadMaterials';
import RAPIER from '@dimforge/rapier3d-compat';
import {syncFrozenVehicle} from './nativeFrozenVehicle';
import {usesRecordingMotion} from './recordingBody';
import {Quaternion,Vector3,type Scene} from 'three';
import {placeAutomobileOnRoad} from './nativeAutomobileRoadPlacement';
import {sampleNativeChassis} from './nativeChassis';
import {applyNativeWheelDeltas} from './nativeWheelMotion';
import {nativeVehicleSuspension} from './nativeVehicleSuspension';
import {resolveCarWheelFrames} from '../assets/carWheelFrames';
import {BAGGAGE_TRAILERS,stepTrailerLegGrip,stepTrailerSupport,stepTrailerSupportExtension,trailerSupportLines,trailerWeightShare,type TrailerSupportLine} from './nativeTrailerSupport';
import type {WheelSurfaceInput} from './nativeWheelParameters';
import {MODEL as TOW_MODEL,TOW_LINK_SCAN_RANGE,TOWED_MOVING_SPEED_SQ,towBarPoint,towBarReachesHitch,towHitchPoint,towLinkHolds,tractorLinkImpulse,trailerLegReach,trailerLinkImpulse,type TowBody,type TowLinkPair,type TowModel} from './nativeTowLink';
import type {Simulation} from './Simulation';
import {configureVehicleCollider} from './solverGroups';
import {burstCompressionRandomUpper} from './nativeGroundCompression';
import {railTrackResistance,softGroundResistance} from './nativeSoftGround';
import {hoverWheelContact,hoverActive,type HoverWheelLine} from './nativeHoverSuspension';
import {hovercraftFlightReady,hovercraftInput,hovercraftPropeller} from './nativeHovercraftDrive';
import {FLIGHT_MODEL,heightAboveCeiling,planeFlyingControl,type FlyingInputs} from './nativeFlyingControl';
import type {CarWheel} from './nativeDriveContacts';
import type {WorldTrain} from './WorldTrain';
const MODEL_VORTEX=539;
/** What CAutomobile::BlowUpCarsInPath needs of a vehicle it touches. */
export interface CrushableVehicle {modelId:number;wrecked:boolean;blowUp():void;crimeKey:string}
/** eCarWheel indices of the native wheel names. */
const CAR_WHEEL_INDEX={frontLeft:0,rearLeft:1,frontRight:2,rearRight:3} as const;
/** CVehicle::ProcessWheel's fBurstTyreMod (0x8D34B4). */
const BURST_TYRE_MOD=.13;
/** CVehicle::InflictDamage (unreversed in gta-reversed; iOS 0x1004781b4): a round strictly within this of the petrolcap
 * dummy, in 3D, hits the tank, which then takes PETROL_TANK_DAMAGE (0x44898000) or what health is left. */
const PETROL_TANK_REACH=.25,PETROL_TANK_DAMAGE=1100;
import {VEHICLE_ELASTICITY,newObjectState,twoBodyCollision,vehicleHitsObject,vehicleUprootsObject} from './nativeObjectDamage';
import {fixedImpactFrame,strongestFixedImpact,readVehiclePairs,resolveVehicleProps,type VehicleContactImpact,type VehicleProp} from './vehiclePropContacts';
import {installNativeCar,type NativeCarAssets} from './installNativeCar';
import type {TakeVehicleExtraSlots} from '../vehicle/nativeVehicleExtras';
import type {NativeRaycastPlayerInput} from './NativeRaycastVehicle';
import type {NativeCollisionSource} from './nativeCollision';
import {CAR_DOOR_FRAMES,maximumPassengersFromDoors} from './nativeVehiclePassengers';
import {CAR_BURN_SECONDS,CAR_FIRE_HEALTH,COLLISION_COMPONENT,DAMSTATE,DOOR_FRAMES,PANEL_FRAMES,applyCollisionComponents,collisionHealthLoss,collisionHealthLossRaw,createCarDamage,type ComponentChange} from './nativeCarDamage';
import {carWindscreenFrame,findGlassTriangles} from './nativeGlass';
import {DOOR,MODEL_FLAG,createCarDoors,type CarAxes,type Vec} from './nativeDoor';
import {NativeBouncingPanel} from './nativeBouncingPanel';
import {FLYING,FlyingComponents} from './flyingComponents';
import {applyNativeBuoyancy,nativeBuoyancySplashEdges,nativeSplashParticles,type NativeBuoyancyBody,type NativeVec} from './nativeBuoyancy';
import {nativeDoorAnimRatio,type DoorAnimKind,type VehicleAnimGroupData} from '../assets/vehicleAnimGroups';
import {BOMB,activateBomb,bombDriverEntered,carBombEvents,stepBombTimer} from '../vehicle/nativeCarBomb';
export interface TrafficControls {throttle:number;brake:number;steering:number;handbrake:boolean;
 /** CCarCtrl::SteerAICarWithPhysics output, applied as the game applies it: steer angle in radians (positive
  * left), gas (negative reverses), brake and handbrake. Takes precedence over the pad-style fields. */
 native?:{steerAngle:number;gas:number;brake:number;handbrake:boolean;bmxPedalBurst?:10|15};}
/** Authored break-in alarm length. */
export const CAR_ALARM_SECONDS=8;
/** m_nAlarmState set by AddCollisionRecord: 15000 ms. */
export const ALARM_TRIGGER_SECONDS=15;
/** Count an alarm down; the horn pulses while time remains. */
export function tickAlarm(alarm:number,dt:number){return Math.max(0,alarm-Math.max(0,dt));}
/** handling.cfg `^ 0` (STDCARAMIMS) for cars loaded without their anim group rows. */
export const DEFAULT_VEHICLE_ANIM_GROUP:VehicleAnimGroupData={id:0,first:0,second:0,flags:0,special:0,times:{getIn:.5,jumpOut:0,getOut:-.5,jackedOut:-.3,fallOut:.3},openOut:[.41,.8],closeIn:[.3,.45],openIn:[.06,.43],closeOut:[.2,.43]};
type V3={x:number;y:number;z:number};
/** Browser (x, y up, z south) to native (x, y north, z up). */
const native=(v:V3):Vec=>[v.x,-v.z,v.y];
/** CVehicle::InflictDamage's chance, out of 128, that an AI ped's round on a car's body bursts a tyre (iOS jump table
 * 0x10047887c): 5 for the pistols, the shotgun, the Uzis, the MP5, the TEC-9 and a drive-by, 10 for the AK-47 and M4,
 * 64 for the Desert Eagle, none for anything else; at most 1 from a shooter on a motorbike. The player's never do. */
export function aiTyreBurstChance(weapon:number,shooterOnBike=false){
 const chance=weapon===22||weapon===23||weapon===25||weapon===28||weapon===29||weapon===32||weapon===52?5:weapon===30||weapon===31?10:weapon===24?64:0;
 return shooterOnBike?Math.min(chance,1):chance;
}
const rotate=(q:{x:number;y:number;z:number;w:number},v:V3)=>new Vector3(v.x,v.y,v.z).applyQuaternion(q as never);
const pointVelocity=(linear:V3,angular:V3,offset:V3):V3=>({
 x:linear.x+angular.y*offset.z-angular.z*offset.y,
 y:linear.y+angular.z*offset.x-angular.x*offset.z,
 z:linear.z+angular.x*offset.y-angular.y*offset.x,
});
/** Native car lifecycle in the streamed world. Entry and exit sequencing lives in CarEntry; `interact` is the direct seat warp. */
export type CarDamageKind='bullet'|'explosion'|'melee'|'fire';
/** Whether a car takes nothing from a blow. CAutomobile::BlowUpCar_Impl leaves at once without
 * vehicleFlags.bCanBeDamaged, and CPhysical::CanPhysicalBeDamaged refuses the weapon's own class: the explosion,
 * melee, fire (the flamethrower) or bullet proof. */
export const carRefusesDamage=(car:{canBeDamaged:boolean;proofs?:{bullet:boolean;explosion:boolean;melee?:boolean;fire?:boolean}},kind:CarDamageKind|boolean)=>{
 const k=kind===true?'explosion':kind===false?'bullet':kind;
 return !car.canBeDamaged||!!car.proofs?.[k];
};
/** Who hurt a car: the player's ped, another ped, or a vehicle. */
export type CarDamager={player?:true;ped?:unknown;car?:WorldCar|WorldTrain};
const WRECKED_CONTROLS={steerAngle:0,gas:0,brake:.05,handbrake:true} as const;
const FORCED_STOP_CONTROLS={steerAngle:0,gas:0,brake:1,handbrake:true} as const;
/** How far under a surface a waiting car's underside may be and still be set on it when its collision comes in. */
const WAITING_CAR_LIFT_LIMIT=1.5;
export class WorldCar extends DrivableVehicle {
 readonly car:ReturnType<typeof installNativeCar>;
 readonly movingComponent:NativeMovingComponent;
 readonly swingingChassis?:NativeSwingingChassis;
 widescreenOn=false;
 private swingingClock=0;
 private cementClock=0;
 cementDrumPhase=0;
 private previousSwingMotion?:{linear:{x:number;y:number;z:number};angular:{x:number;y:number;z:number}};
 private movingBounds?:{min:number[];max:number[]};
 readonly modelId:number;
 readonly name:string;
 /** Native vehicle health: 1000, burning below 250, then CAutomobile::BlowUpCar after 5000 ms. */
 health=1000;
 /** CPhysical::physicalFlags as SET_CAR_PROOFS grants them: a car proof against the kind of damage it is taking
  * loses no health, which is the response CPhysical decides by the weapon's class. */
 proofs?:{bullet:boolean;fire:boolean;explosion:boolean;collision:boolean;melee:boolean};
 /** vehicleFlags.bCanBeDamaged, which SET_VEHICLE_CAN_BE_DAMAGED clears. CAutomobile::BlowUpCar_Impl returns
  * at once without it, so a car that cannot be damaged cannot be blown up either. */
 canBeDamaged=true;
 /** autoFlags.bCanBeVisiblyDamaged, which SET_CAR_CAN_BE_VISIBLY_DAMAGED clears: CDamageManager::ApplyDamage
  * (0x6C24B0) then leaves every panel, door, wheel and light as it is, while the car still loses health. */
 canBeVisiblyDamaged=true;
 /** VehicleCreatedBy MISSION_VEHICLE: a car a script made, which the area clears leave alone until
  * MARK_CAR_AS_NO_LONGER_NEEDED (CTheScripts::CleanUpThisVehicle) makes it a random one. */
 missionCar=false;
 /** CVehicle::bConsideredByPlayer, which SET_VEHICLE_IS_CONSIDERED_BY_PLAYER clears: the player's enter search passes it over. */
 consideredByPlayer=true;
 /** SET_VEHICLE_AIR_RESISTANCE_MULTIPLIER: m_fAirResistance becomes GetDefaultAirResistance() times the scale. */
 setAirResistanceMultiplier(multiplier:number){requireAsset(Number.isFinite(multiplier)&&multiplier>=0,'Invalid air resistance multiplier.');this.input.airResistance!.multiplier=Math.fround(multiplier);}
 get airResistanceMultiplier(){return this.input.airResistance!.multiplier??1;}
 /** autoFlags.bDoesNotGetDamagedUpsideDown, which SET_UPSIDEDOWN_CAR_NOT_DAMAGED sets: CAutomobile::VehicleDamage
  * returns at once for such a car on its roof unless it is the player's. */
 noUpsideDownDamage=false;
 /** vehicleFlags.bUseCarCheats (IMPROVE_CAR_BY_CHEATING): CAutomobile::ProcessControl runs the car with
  * EXTRA_HANDLING_PERFECT, which the grip gives a car the player does not drive. */
 useCarCheats=false;
 /** vehicleFlags.bFreebies and the weapon model it streamed (nativeFreebies). */
 freebies=true;freebieModelRequested?:boolean;
 /** The player's pad as this car reads it this step: the car-gun button, looking left, right or behind, and a fresh
  * horn press. The host sets it for the player's car. */
 pad:{carGun:boolean;looking:boolean;hornJustDown:boolean;stick?:{leftRight:number;upDown:number};hydraulicJump?:boolean;
  /** GetSteeringUpDown (−1 pushed forward, +1 pulled back) and GetAccelerate, for the mid-air control. */
  steerUpDown?:number;accelerate?:boolean;
  /** The hovercraft's yoke and independent accelerator and brake buttons. */
  hovercraft?:{pitch:number;gas:number;brake:number}}={carGun:false,looking:false,hornJustDown:false};
 /** handlingFlags.bHydraulicInst's control, when the car is fitted with hydraulics. */
 hydraulics?:NativeHydraulics;
 private prevSpeed=0;
 private lastCompression?:Record<CarWheel,number>;
 /** Pays out CVehicle::SetDriver's and RemoveDriver's freebies to the player. */
 static onFreebie?:(car:WorldCar,freebie:DriverFreebie|{kind:'weapon';weapon:number;ammo:number})=>void;
 /** vehicleFlags.bTyresDontBurst, which SET_CAR_CAN_BURST_TYRES clears: a shot wheel keeps its air. */
 tyresDontBurst=false;
 /** CAutoPilot fields written by script commands. */
 autopilotFields?:{cruiseSpeed?:number;drivingStyle?:number;cantGoAgainstTraffic?:number;stayInSlowLane?:number;stayInFastLane?:number;avoidLevelTransitions?:number};
 /** CAutoPilot::m_ObstructingEntity: the last vehicle accepted by the current traffic scan. */
 obstructingEntity?:object;
 /** physicalFlags.bInvulnerable on a car, which SET_CAR_ONLY_DAMAGED_BY_PLAYER sets: a blow from anyone but
  * the player leaves it alone, which in this browser is a ped's gunfire. */
 onlyDamagedByPlayer=false;
 burnTimer=0;
 /** CAutomobile broadcasts EVENT_VEHICLE_ON_FIRE when its fire starts, independently of occupants. */
 onIgnition?:(car:WorldCar)=>void;
 wrecked=false;
 /** m_autoPilot.m_vehicleRecordingId, and the pedals a playback without car AI sets (CAutomobile::ProcessAI does
  * nothing then, so they drive the car). */
 recordingSlot=-1;recordingControls?:{steerAngle:number;gas:number;brake:number;handbrake:boolean};
 get body(){return this.car.body;}
 /** Set by BlowUpCar until the weapon system spawns its explosion. */
 pendingExplosion=false;
 /** The explosion is the player's: m_pWhoDetonatedMe of a bomb he set off. */
 explosionByPlayer=false;
 /** CVehicle::m_anUpgrades by eVehicleModSlot: the upgrade fitted in each slot (one a slot). */
 readonly upgrades=new Map<number,number>();
 /** vehicleFlags.bUpgradedStereo. */
 upgradedStereo=false;
 /** CVehicle::AddVehicleUpgrade's work that is not drawn (the iOS executable's, 0x100480908, and its special upgrades at
  * 0x100480b9c): the hydraulics fitted (handlingFlags.bHydraulicInst), the nitro an automobile is given (`boosts`),
  * the stereo marked (bUpgradedStereo); any upgrade takes its slot, the one there before coming back. */
 addUpgrade(model:number,slot:number,kind:'hydraulics'|'nitro'|'stereo'|'part',boosts=0){
  const replaced=this.upgrades.get(slot)??-1;
  if(kind==='hydraulics')this.fitHydraulics();
  else if(kind==='nitro')this.car.nitrousControl(boosts,0,0,undefined,false);
  else if(kind==='stereo')this.upgradedStereo=true;
  this.upgrades.set(slot,model);
  return replaced;
 }
 /** CVehicle::RemoveVehicleUpgrade: the slot emptied, and the hydraulics, nitro or stereo it gave taken back. */
 removeUpgrade(model:number,kind:'hydraulics'|'nitro'|'stereo'|'part'){
  for(const [slot,fitted] of this.upgrades)if(fitted===model)this.upgrades.delete(slot);
  if(kind==='hydraulics')this.removeHydraulics();
  else if(kind==='nitro')this.car.nitrousControl(-1,0,0,undefined,false);
  else if(kind==='stereo')this.upgradedStereo=false;
 }
 /** CVehicle::m_fWheelScale: 1, or the front wheel size while upgrade wheels are fitted. */
 wheelScale=1;
 /** CVehicle::GetRemapIndex: the paintjob of its model's it wears, -1 for none. */
 paintjob=-1;
 /** vehicleFlags.bEngineBroken (SET_CAR_ENGINE_BROKEN): the engine stays off and the car will not drive. */
 engineBroken=false;
 /** vehicleFlags.bImpounded: put back by a police impound. */
 impounded=false;
 /** m_nBombOnBoard (eBombState) and m_wBombTimer (ms), which a bomb shop fits and sets. */
 bombOnBoard=0;bombTimerMs=0;
 /** m_pWhoInstalledBombOnMe is the player, and m_pWhoDetonatedMe. */
 bombInstalledByPlayer=false;bombDetonatedByPlayer=false;
 /** vehicleFlags.bDriverLastFrame, and the car-gun button last frame (CPad::CarGunJustDown). */
 private driverLastFrame=false;private carGunLast=false;
 readonly damageState=createCarDamage();
 /** CAutomobile::m_doors in eDoors order. */
 readonly doors:ReturnType<typeof createCarDoors>;
 readonly modelFlags:number;
 readonly animGroup:VehicleAnimGroupData;
 readonly debris:FlyingComponents;
 /** m_fSteerAngle and m_GasPedal from the latest control step, for the player's driving poses. */
 steerAngle=0;gasPedal=0;
 /** CAutomobile::m_fContactSurfaceBrightness from the wheels' collision lighting. */
 contactBrightness(night:number){return nativeCarContactBrightness(this.collisionLighting,night);}
 collisionLightForWheel(wheel:number){return this.collisionLighting[NATIVE_CAR_WHEELS[wheel]];}
 /** cTransmission current gear (m_nCurrentGear). */
 gear=1;
 /** m_HornCounter/m_HornPattern and bSirenOrAlarm, read by CAEVehicleAudioEntity. */
 /** physicalFlags.bMakeMassTwiceAsBig, which SET_CAR_HEAVY sets: the suspension spring's damping limit ×0.75 and its
  * damping ×2 (ApplySpringCollisionAlt, ApplySpringDampening), and the water's drag ×1.5. */
 get heavy(){return this.input.suspension.makeMassTwiceAsBig;}
 set heavy(heavy:boolean){this.input.suspension.makeMassTwiceAsBig=heavy;}
 readonly horn={counter:0,pattern:0};siren=false;
 /** bIsLawEnforcer, set when the car is assigned to a police unit. */
 lawEnforcer=false;
 emergencyOnDuty=false;
 /** PlayCarHorn state (see nativeCarHorn.ts); the traffic controller raises the honk flags each step. */
 honkAtCar=false;honkAtPed=false;stoppedForLight=false;hornTimer=0;
 playCarHorn(){playCarHorn(this);}
 /** Per-step CAutomobile fields used by the vehicle audio entity: wheel states and counts, m_fWheelSpinForAudio,
  * drive wheels on ground, the last wheel contact surface, pedals and the player's pad bytes as 0..1. */
 readonly audio={states:['normal','normal','normal','normal'] as ('normal'|'spinning'|'skidding'|'fixed')[],counts:[0,0,0,0],contactWheels:0,driveOnGround:0,driveOnGroundLastFrame:0,spinForAudio:0,burst:[false,false,false,false],contactSurface:0,brakePedal:0,handbrake:false,accelerate:0,brake:0};
 /** CAutomobile::ProcessControlInputs: the exit button holds the handbrake until the driver's exit starts. */
 exitHandbrake=false;
 /** ProcessControlInputs' automaticallyHandBrake while the exit button is held or the driver is arrested. */
 exitHeld=false;
 arrestedDriver=false;
 /** A script-owned arrest also stops an NPC driver until their seated state is released. */
 scriptArrestedDriver?:{arrested?:boolean;health:number;gone:boolean};
 /** Seated driving input; cleared while a driver transition runs. */
 driverInput=true;
 /** A driving task a script gave the player (CTaskSimpleCarDrive as STATUS_PHYSICS): the car's autopilot drives with
  * him at the wheel, and his pad has no say until it is over. */
 scriptDriven=false;
 /** vehicleFlags.bTakeLessDamage (SET_CAR_STRONG). */
 takeLessDamage=false;
 /** CAutomobile::m_nNumContactWheels: the wheels whose suspension line touched something last step. */
 get wheelsOnGround(){const c=this.lastCompression;return c?Object.values(c).filter(x=>x<1).length:0;}
 /** m_fWheelsSuspensionCompressionPrev, front left, rear left, front right, rear right (1 off the ground). */
 get suspensionCompression():[number,number,number,number]{const c=this.lastCompression;return c?[c.frontLeft,c.rearLeft,c.frontRight,c.rearRight]:[1,1,1,1];}
 /** CPhysical::m_fDamageIntensity: the collision this step, 0 for none. */
 get collisionIntensity(){return this.damageIntensity;}
 onDoorEvent?:(event:'open'|'close',door:number)=>void;
 /** CPhysical::ApplyCollision audio reports: the other collider, the world contact point, the normal toward this car and the normal impulse per unit mass in native units per frame. */
 onCollision?:(report:{other:RAPIER.Collider;point:V3;normal:V3;impulse:number})=>void;
 camera?:()=>Vector3|undefined;
 private mass:number;private collisionDamageMultiplier:number;private boundsMaxX:number;
 private stepVelocity?:V3;
 private stepTurn?:V3;
 private turnMass=1;
 /** OBJECT.DAT props this car can damage: the prop's data and live state, and
  * a callback that removes the placement once it is smashed or broken. */
 propFor?:(other:RAPIER.Collider)=>VehicleProp|undefined;
 forkObjectFor?:(other:RAPIER.Collider)=>Pick<VehicleProp,'mass'|'turnMass'|'elasticity'|'uprootLimit'|'uproot'>|undefined;
 isForkObjectCollider?:(handle:number)=>boolean;
 private lastForkOffset=0;
 private forkSpeed=0;
 /** Props destroyed by this car, for diagnostics. */
 propsSmashed=0;propsUprooted=0;
 private previousMotion?:{linear:V3;angular:V3};
 private damageIntensity=0;
 private panels:NativeBouncingPanel[]=[];
 private visual:Record<string,number>={};
 /** The player's car, used for native rammed-by-player damage divisors. */
 playerVehicle?:()=>WorldCar|undefined;
 /** The body handle of the bike or quad the player rides: CAutomobile::VehicleDamage raises CEventVehicleDamageCollision
  * for any driven damager, so a ram from it is the player's as a car's is. */
 playerBikeBody?:()=>number|undefined;
  /** STATUS_PLAYER_REMOTE takes input independently of the actual driver/passenger. */
  remoteControlled=false;
  /** Stable host identity and kinematic state for a car copied into a co-op guest's world. */
  networkId?:string;
  networkReplica=false;
  networkDriver?:{steering:number;throttle:number;brake:number;handbrake:boolean};
  onNetworkDamage?:(hit:{amount:number;piece?:number;explosive:boolean;direction?:{x:number;y:number;z:number};kind?:Exclude<CarDamageKind,'explosion'>;weapon?:number;byPlayer?:boolean;point?:{x:number;y:number;z:number}})=>void;
  private localNetworkControls={steering:0,throttle:0,brake:0,handbrake:false};
  networkControlState(){return {...this.localNetworkControls};}
  get controlled(){return this.occupied||this.remoteControlled;}
  trafficOrigin=false;
  partOfConvoy?:boolean;
  forcedRandomRouteSeed?:number;
  /** The clump alpha (0 to 255): a generated car starts at 0 and CVehicle::UpdateClumpAlpha raises it 16 a frame. */
  private readonly clumpAlpha=new NativeClumpAlpha(alpha=>this.car.setAlpha(alpha));
  get alpha(){return this.clumpAlpha.value;}
  set alpha(value:number){this.clumpAlpha.set(value);}
  setClumpAlpha(value:number){this.alpha=value;}
  /** CarGenerator and CCarCtrl set a new car's clump alpha to 0 so it fades in. */
  fadeIn(){this.alpha=0;}
  /** pedgrp.dat gang (0 to 9) whose members drive this car; civilians drive when undefined. */
  gang?:number;
 /** CEntity::m_nRandomSeed, and its driver's (only its oddness is read). */
 readonly randomSeed=randomSeed();readonly driverSeedOdd=randomSeed()%2===1;
 /** The lamps are lit this frame (CVehicle::DoVehicleLights; the host decides). */
 lightsOn=false;
 /** vehicleFlags.bLightsOn, which DoVehicleLights keeps from frame to frame: a car without a driver keeps it until the
  * camera is far, and SET_CAR_LIGHTS_ON sets it. */
 lightsFlag=false;
 /** m_nOverrideLights (FORCE_CAR_LIGHTS): 0 the car's own rule, 1 forced off, 2 forced on. */
 overrideLights=0;
 /** m_fDirtLevel: CVehicle's constructor draws CGeneral::GetRandomNumber() % 15. MakeDirty's callers are unreversed, so
  * it stays put. */
 dirtLevel=randomSeed()%15;
  /** Set once dispose() freed the physics body: any handle kept by a scan or unit is stale after this. */
  disposed=false;
  /** Generator door locks (doorLockChance): locked cars refuse entry. */
  locked=false;
  /** Alarm horn, seconds remaining: 15 s when an armed alarm goes off (CPhysical::AddCollisionRecord on a vehicle
   * collision), 8 s for the authored break-in rattle; nearby foot officers investigate. */
  alarm=0;
  private surfaces:Map<number,{values:{glass:number;roughness?:number};adhesionGroup?:string}>;
  /** CGlass::CarWindscreenShatters when the windscreen panel reaches DAMSTATE_OPENED_DAMAGED: the pane's frame in
   * native world space (point, fwd, right, center) and the car's move speed in units a frame; unset, the panel flies
   * off as any other. */
  onWindscreenShatter?:(frame:{point:[number,number,number];fwd:[number,number,number];right:[number,number,number];center:[number,number,number]},moveSpeed:[number,number,number])=>void;
  /** The windscreen's glass quad in native world space from the collision's glass triangles and the car's matrix. */
  windscreenGlassFrame(){
   const glass=findGlassTriangles(this.assets.collision.mesh,material=>(this.surfaces.get(material)?.values.glass??0)!==0);
   if(!glass)return undefined;
   const q=this.car.body.rotation(),t=this.car.body.translation();
   // Model native (x, y, z) is scene (x, z, -y); rotate by the body, then back to native (x, -z, y).
   const rotate=(v:[number,number,number]):[number,number,number]=>{const x=v[0],y=v[2],z=-v[1];const ix=q.w*x+q.y*z-q.z*y,iy=q.w*y+q.z*x-q.x*z,iz=q.w*z+q.x*y-q.y*x,iw=-q.x*x-q.y*y-q.z*z;
    const rx=ix*q.w+iw*-q.x+iy*-q.z-iz*-q.y,ry=iy*q.w+iw*-q.y+iz*-q.x-ix*-q.z,rz=iz*q.w+iw*-q.z+ix*-q.y-iy*-q.x;return [rx,-rz,ry];};
   const vertices=glass.vertices.map(v=>{const r=rotate(v);return [r[0]+t.x,r[1]-t.z,r[2]+t.y] as [number,number,number];});
   return carWindscreenFrame(vertices,rotate(glass.normal),rotate([1,0,0]),rotate([0,0,1]));
  }
  /** m_nAlarmState -1: the generator fitted an alarm (alarmChance) that the next vehicle collision sets off. */
  alarmArmed=false;
  /** The fleet car owning a rigid body handle, for the collision record between vehicles. */
  otherCar?:(bodyHandle:number)=>WorldCar|undefined;
  otherTrain?:(bodyHandle:number)=>WorldTrain|undefined;
 private knownMaximumPassengers?:number;
 private knownScriptPassengerCapacity?:number;
 /** CVehicle::m_nMaxPassengers: capacity derived from the model's doors and seat layout. */
 get maximumPassengers(){
  if(this.knownMaximumPassengers!==undefined)return this.knownMaximumPassengers;
  let doors=0,rearSeat=false;
  for(const frame of this.assets.model.frames){
   const name=frame.name.toLowerCase();
   if(CAR_DOOR_FRAMES.has(name))doors++;
   if(name==='ped_backseat')rearSeat=true;
  }
  return this.knownMaximumPassengers=maximumPassengersFromDoors({modelId:this.modelId,type:this.assets.vehicle.type,doors,
   tandemSeats:!!(this.modelFlags&MODEL_FLAG.tandemSeats),rearSeat});
 }
 /** Passenger seats the car's current boarding and rendering paths support. */
 get scriptPassengerCapacity(){
  return this.knownScriptPassengerCapacity??=Math.min(this.maximumPassengers,this.car.nativeFramePosition('ped_backseat')?3:1);
 }
 /** CUpsideDownCarCheck::IsCarUpsideDown (0x463830)'s test of the car: up.z below 0.3 with fewer than four wheels on
  * the ground, or below zero. gta-reversed's reading makes the test only while CanPedStepOutCar(false) fails, while the
  * car still moves, which would leave a car at rest on its roof never counted and nobody crawling out of one; that
  * gate is left out. */
 upsideDownForCheck(){
  const q=this.car.body.rotation(),upY=1-2*(q.x*q.x+q.z*q.z);
  return upY<.3&&this.wheelGround.filter(Boolean).length<4||upY<0;
 }
 /** CVehicle::m_pLastDamageEntity: whoever last hurt the car, which CLEAR_CAR_LAST_DAMAGE_ENTITY forgets. */
 lastDamagedBy?:CarDamager;
 /** CVehicle::m_nLastWeaponDamageType: the eWeaponType that last hurt the car, -1 until one has. */
 lastWeaponDamage=-1;
  /** CAutomobile::VehicleDamage's collision: the health loss before divisors and whether the player's car did it
   * (CEventVehicleDamageCollision needs over 5 from a driven car). */
  onCollisionDamage?:(rawLoss:number,byPlayer:boolean)=>void;
  onHeadOnCollision?:()=>void;
  triggerArmedAlarm(){
   if(this.alarmArmed){this.alarmArmed=false;this.alarm=ALARM_TRIGGER_SECONDS;}
  }
  /** CPhysical::AddCollisionRecord for two vehicles: both armed alarms go off for 15 s. */
  private recordVehicleCollision(other:WorldCar){
   this.triggerArmedAlarm();other.triggerArmedAlarm();
  }
 autopilot?:TrafficControls;
 static hovercraftWindDir?:()=>V3;
 private hovercraftDrive?:{input:FlyingInputs;propeller:number};
 get hovercraftPropellerSpeed(){return this.hovercraftDrive?.propeller;}
 get hovercraftRudder(){return this.hovercraftDrive?.input.rudder;}
 private latch=false;
 private collisionLighting=initialCarCollisionLighting();
 /** m_wheelColPoint as the skidmarks read it: each wheel's ground contact in native world space and its COL
  * material, or null off the ground. */
 readonly wheelGround:({x:number;y:number;z:number;material:number}|null)[]=[null,null,null,null];
 /** m_wheelSkidmarkBloodState, in eCarWheel order. */
 readonly wheelBlood=[false,false,false,false];
 private lastRoad=new Map<string,{normal:{x:number;y:number;z:number};groundSpeed:{x:number;y:number;z:number}}>();
 /** The last ground surface each wheel stood on (a trailer's, for its legs' grip). */
 private readonly wheelSurfaces=new Map<string,WheelSurfaceInput>();
 private input:NativeRaycastPlayerInput;
 private sourceOwner?:ReadonlyMap<number,{source:NativeCollisionSource}>;
 private readonly sources={get:(handle:number)=>this.sourceOwner?.get(handle)?.source};
 constructor(private sim:Simulation,scene:Scene,readonly assets:NativeCarAssets,position:{x:number;y:number;z:number},road:Awaited<ReturnType<typeof loadWorldRoadMaterials>>,heading=0,takeComponents?:TakeVehicleExtraSlots){
  super();
  this.movingComponent=new NativeMovingComponent(assets.vehicle.id);
  this.modelId=assets.vehicle.id;this.name=assets.vehicle.id===492?'Greenwood':assets.vehicle.model;this.surfaces=road.records;
  if(assets.flyingHandling)this.hovercraftDrive={input:{accel:0,pitch:0,roll:0,rudder:0},propeller:0};
  this.car=installNativeCar(sim.world,scene,assets,{position,rotation:{x:0,y:Math.sin(heading/2),z:0,w:Math.cos(heading/2)}},{friction:.4,restitution:0},takeComponents);
  const self=this;
  const h=assets.handling.values;this.swingingChassis=createSwingingChassis(this.modelId,h.handlingFlags);this.mass=h.mass;this.turnMass=h.turnMass;this.collisionDamageMultiplier=h.collisionDamageMultiplier;this.boundsMaxX=Math.max(.5,assets.collision.bounds.max[0]);
  this.groupColliders();
  // CTrailer: a trailer other than the baggage ones stands on two support legs at its front while nothing tows it.
  if(assets.vehicle.type==='trailer'&&assets.vehicle.frontWheelSize!==undefined){
   const wheels=nativeVehicleSuspension(assets.vehicle,assets.handling,assets.model,assets.wheelFrames??resolveCarWheelFrames(assets.model));
   this.trailerHeightAboveRoad=trailerWeightShare(wheels,assets.collision.bounds,h.suspensionForce,assets.vehicle.frontWheelSize).heightAboveRoad;
   if(!BAGGAGE_TRAILERS.has(this.modelId))this.trailerLegs={lines:trailerSupportLines(wheels,assets.collision.bounds,h.suspensionForce,assets.vehicle.frontWheelSize),extension:1};
   // The legs' frame (TRAILER_MISC_A): its own y and the height SetupSuspensionLines reads off it (m_fHeight).
   const legs=assets.model.frames.findIndex(frame=>frame.name.toLowerCase()==='misc_a'),height=this.modelFramePoint('misc_a')?.z;
   if(this.trailerLegs&&legs>=0&&height!==undefined)this.trailerLegFrame={localY:assets.model.frames[legs].matrix[13],height};
  }
  // CAutomobile's constructor fits a car with hydraulic geometry with hydraulics one time in four.
  if(h.handlingFlags&HANDLING_HYDRAULIC_GEOM&&Math.floor(Math.random()*0x8000)%4===0)this.fitHydraulics();
  this.modelFlags=h.modelFlags;this.animGroup=assets.animGroup??DEFAULT_VEHICLE_ANIM_GROUP;this.doors=createCarDoors(h.modelFlags,this.modelId);this.debris=new FlyingComponents(sim.world,scene);
  // CAutomobile::SetupModelNodes: cars without doors have every side door not present.
  if(h.modelFlags&MODEL_FLAG.noDoors){for(const door of [DOOR.leftFront,DOOR.rightFront,DOOR.leftRear,DOOR.rightRear])this.damageState.doors[door]=DAMSTATE.notPresent;this.refreshVisuals(true);}
  this.input={gravity:{applyGravity:true,disableMoveForce:false,usesCollision:true},airResistance:{},
   pedals:{accelerate:0,brake:0,automaticallyHandbrake:false,handbrake:true,engineOn:true,drowning:false,driveByAim:false,rightShoulder:0,leftShoulder:0,unloadModel:false,forwardAllowed:true,reverseAllowed:true},
   steering:{steeringAxis:0,mouseDeltaX:0,mouseThirdPerson:false,mouseSteeringEnabled:false,vehicleMouseLook:false},// ProcessControlInputs' speed-sensitive steering lock reads GetAdhesiveLimit for the wheelbase on SURFACE_TARMAC.
   steeringControl:{playerStatus:true,tarmacAdhesion:surfaceAdhesiveLimit(road.rows,road.records.get(NATIVE_WHEELBASE_SURFACE)!,road.records.get(1)!)},
   // ProcessSuspension: the Vortex (and the unused CARS_ON_WATER cheat) springs along the car's down axis (ApplySpringCollision), other cars along the contact normal (Alt).
   suspension:{mode:assets.vehicle.id===MODEL_VORTEX?'direction':'normal',makeMassTwiceAsBig:false,frameLimit:1,springLimitMultiplier:2},
   tires:{velocityFrequency:1,playerControlled:true,vehicleGrip:{physicsStatus:false,get perfectHandling(){return CHEATS.isActive('perfectHandling');},extraPerfectHandling:false,extraHandlingNitros:false,isPlayerVehicle:true,vortex:assets.vehicle.id===MODEL_VORTEX,get vortexAccelerationBrakeStatus(){return self.hovercraftDrive?.input.accel??0;}},wheelParameters:{coastBrake:nativeCoastBrake(WHEEL_FRICTION,h.mass,assets.vehicle.id===MODEL_RC_BANDIT?'rcBandit':'car'),wheelDamageEffect:.5,playerCollisions:false}},
   // Exact native collision material and adhesion matrix. DoBurstAndSoftGroundRatios sinks non-Rhino wheels on SAND surfaces
   // (less as CWeather::WetRoads rises), and the player's wet multiplier comes from the road's SURFINFO.DAT wet grip.
   resolveWheel:(wheel,contact,planeMaterial)=>{
    const material=planeMaterial??contact?.surface?.material??0,record=road.records.get(material);
    // CDamageManager wheel status (0 ok, 1 burst, 2 missing) in eCarWheel order.
    const status=this.damageState.wheels[CAR_WHEEL_INDEX[wheel]],burst=status===1;
    const forwardSpeed=burst?this.forwardSpeedUnits():0;
    if(contact){this.lastRoad.set(wheel,{normal:{...contact.normal},groundSpeed:{...contact.groundSpeed}});this.audio.contactSurface=material;}
    const t=this.car.body.translation(),index=CAR_WHEEL_INDEX[wheel];
    this.wheelGround[index]=contact?{x:t.x+contact.point.x,y:-t.z+contact.point.y,z:t.y+contact.point.z,material}:null;
    const surface=nativeSurfaceGrip(material,road.records,road.rows,nativeWetGripByte(record?.wetGrip??0),this.wetRoads,{burst,burstNoise:burst?(Math.random()*2-1)*BURST_TYRE_MOD:undefined});
    // A trailer's legs borrow the front-left and rear-left wheels' ground (stepTrailerLegs).
    if(contact&&this.trailerLegs)this.wheelSurfaces.set(wheel,surface);
    return {ground:{status:status===2?'missing':burst?'burst':'normal',burstSample:burst?Math.floor(Math.random()*burstCompressionRandomUpper(forwardSpeed)):undefined,sandGroup:record?.adhesionGroup==='SAND',railTrack:material===178,rhino:this.modelId===432,wetRoads:this.wetRoads,rotation:0,wheelSpeed:0},suspension:this.suspensionTerms(wheel),surface,fallback:this.lastRoad.get(wheel)};
   }};
  // PC 0x6AD38A: only tine contacts against objects are omitted, and only once both poses are fully lowered.
  if(this.modelId===530)for(const [handle,source] of this.car.sources){
   if(source.kind==='mesh'?source.component==='moving':source.surface.material===MOVING_COMPONENT_SURFACE)
    this.disposers.push(sim.registerLoweredForkFilter(handle,other=>
     this.movingComponent.angle===0&&this.movingComponent.previous===0&&!!this.isForkObjectCollider?.(other)));
  }
 }
 /** Weapon damage: CVehicle::InflictDamage (unreversed in gta-reversed; iOS 0x1004781b4), the weapon's damage off the
  * health one for one (the player's own car takes 0.95 of it, 0.42 once progress reaches 100%), plus
  * CAutomobile::VehicleDamage's component progression for the hit COL piece. Returns true only when the car is
  * wrecked. */
 damage(amount:number,collider?:number,explosive=false,shotDir?:{x:number;y:number;z:number},options:{kind?:Exclude<CarDamageKind,'explosion'>;byPlayer?:boolean;weapon?:number;by?:CarDamager|null;point?:{x:number;y:number;z:number};piece?:number}={}){
  if(this.networkReplica&&this.onNetworkDamage){this.onNetworkDamage({amount,piece:options.piece??(collider===undefined?undefined:this.pieceOf(collider)),explosive,direction:shotDir,kind:options.kind,weapon:options.weapon,byPlayer:options.byPlayer,point:options.point});return false;}
  const kind:CarDamageKind=explosive?'explosion':options.kind??'bullet';
  if(this.wrecked||carRefusesDamage(this,kind)||options.weapon!==undefined&&!physicalCanBeDamaged(this.proofs,options.weapon))return false;
  // CVehicle::CanVehicleBeDamaged: a car only the player may damage (bInvulnerable) refuses anyone else's harm, and the
  // player's own car, once under 250 and burning, takes no more from blasts, bullets or the molotov (the weapons
  // CPhysical::CanPhysicalBeDamaged flags as fire, explosion or bullet; the flamethrower is not flagged).
  if(this.onlyDamagedByPlayer&&!this.occupied&&options.byPlayer===false)return false;
  if(this.occupied&&Math.fround(this.health)<250&&(explosive||(options.weapon!==undefined?firesExplodesOrShoots(options.weapon):kind==='bullet')))return false;
  // CVehicle::InflictDamage: a car with health left keeps the weapon and whoever used it. A blast is WEAPON_EXPLOSION
  // (51) and a fire WEAPON_FLAMETHROWER (37); the player's harm is his own ped's.
  recordVehicleDamage(this,options.weapon??(explosive?51:kind==='fire'?37:-1),options.byPlayer,options.by);
  // The player's own car (STATUS_PLAYER): 0.95 of the damage, 0.42 once CStats::GetPercentageProgress reaches 100. The
  // iOS build quarters it first while the most recently started script still running is strap3 (Management Issues):
  // strcmp of pActiveScripts' name with "strap3".
  if(this.occupied)amount=playerVehicleDamage(amount);
  // More than 10 of the player's harm (his ped's or his vehicle's) adds to STAT_COST_OF_PROPERTY_DAMAGED, whatever
  // health the car has left.
  notePlayerVehicleHarm(amount,options.byPlayer);
  // The petrol tank (vehicleFlags.bPetrolTankIsWeakPoint): a round the player's own ped fires that lands on the
  // petrolcap dummy deals min(health, 1100), so a car of 1100 or less blows up at once (BlowUpCar, no fire first) and
  // a sturdier one loses 1100 (SWEET2: "shoot the car's gas tank"). Other shooters' rounds treat it as any other spot.
  // The hit goes on to dent the panel like any other (CAutomobile::VehicleDamage runs apart from InflictDamage).
  if(kind==='bullet'&&options.point&&options.byPlayer===true&&this.petrolTankIsWeakPoint&&this.health>0&&this.hitsPetrolTank(options.point))
   amount=Math.min(this.health,PETROL_TANK_DAMAGE);
  // Only a car with health left takes the damage: one already at 0 waits out its fire or bomb timer. Damage that takes
  // the last of it destroys the car, which returns true. A blast (WEAPON_EXPLOSION) sets m_wBombTimer to
  // (rand() & 0x7FF) + 1000 ms with its damager as m_pWhoDetonatedMe, so ProcessDelayedExplosion blows the car up 1 to
  // 3 s later and blasts ripple through a row of cars. Any other weapon blows it up at once (BlowUpCar).
  const before=this.health;
  if(before>0)this.health=before>amount?before-amount:0;
  const piece=options.piece??(collider===undefined?undefined:this.pieceOf(collider));
  if(piece!==undefined&&amount>25&&this.canBeVisiblyDamaged)this.applyComponents(applyCollisionComponents(this.damageState,piece,amount,this.mass,{localDir:0,dirDotRight:0},Math.random,true),true);
  let destroyed=false;
  // A ped's weapon harm that the car survives raises CEventVehicleDamageWeapon (41) on its occupants, while it is
  // STATUS_PLAYER, SIMPLE or PHYSICS (driven, not abandoned): the driver's decision maker answers it as for a tyre shot.
  if(before>0&&this.health>0&&(options.byPlayer===true||options.by?.ped!==undefined)&&(this.occupied||!!this.autopilot&&!this.driverOut))
   this.onWeaponDamage?.(options.byPlayer===true?'player':'ped');
  if(before>0&&this.health===0){
   if(explosive){this.bombTimerMs=blastBombTimerMs();this.bombDetonatedByPlayer=options.byPlayer===true;}
   else this.blowUp();
   destroyed=true;
  }
  // The player's harm to a law enforcer (bIsLawEnforcer) gives him at least one star (SetWantedLevelNoDrop(1)),
  // whether or not the car had health left. A police car stands in for the flag as when he rams one, but not the one he
  // drives: dragging its cop out clears it.
  if(options.byPlayer===true&&!this.occupied&&LAW_ENFORCEMENT_MODELS.has(this.modelId)&&!this.abandoned)WorldCar.onPlayerDamagedLaw?.();
  return destroyed;
 }
 /** Whether a point (browser world axes) is within PETROL_TANK_REACH of the model's petrolcap dummy (DUMMY_GAS_CAP). */
 private hitsPetrolTank(point:{x:number;y:number;z:number}){
  const cap=this.car.nativeFramePosition('petrolcap');if(!cap)return false;
  const t=this.car.body.translation(),o=this.worldOffset(cap);
  // A model whose petrolcap dummy sits at its origin has no tank to hit.
  if(cap.x===0&&cap.y===0&&cap.z===0)return false;
  return Math.hypot(point.x-(t.x+o.x),point.y-(t.y+o.y),point.z-(t.z+o.z))<PETROL_TANK_REACH;
 }
 /** COL spheres and boxes carry the eVehicleCollisionComponent piece byte; mesh faces do not. */
 private pieceOf(handle:number){const source=this.car.sources.get(handle);return source&&source.kind!=='mesh'?source.surface.flags:undefined;}
 private axes():CarAxes{const q=this.car.body.rotation();return {right:native(rotate(q,{x:1,y:0,z:0})),forward:native(rotate(q,{x:0,y:0,z:-1})),up:native(rotate(q,{x:0,y:1,z:0}))};}
 /** Native component offset (car-space frame position) rotated into browser world axes. */
 private worldOffset(local:{x:number;y:number;z:number}){return rotate(this.car.body.rotation(),{x:local.x,y:local.z,z:-local.y});}
 private spawnFlying(frame:string,type:number){
  const source=this.car.cloneComponent(frame);if(!source)return undefined;
  const q=this.car.body.rotation();
  return this.debris.spawn(source,type,{position:this.car.body.translation(),velocity:this.car.body.linvel(),angularVelocity:this.car.body.angvel(),up:rotate(q,{x:0,y:1,z:0}),wrecked:this.wrecked,camera:this.camera?.()});
 }
 /** CAutomobile::ProcessOpenDoor's torn-off bonnet: flying component type 2 (the door collision), sent off at 0.4 of
  * the car's speed plus 0.1 units a frame to its right and half a unit a frame up or down at random, turned by
  * ApplyTurnForce(up x 10) at the front (the component's turn mass is 25). */
 private tearOffBonnet(){
  this.damageState.doors[DOOR.bonnet]=DAMSTATE.notPresent;
  const body=this.spawnFlying('bonnet_dummy',FLYING.door);this.refreshVisuals();
  if(!body)return;
  const q=this.car.body.rotation(),right=rotate(q,{x:1,y:0,z:0}),up=rotate(q,{x:0,y:1,z:0}),forward=rotate(q,{x:0,y:0,z:-1}),v=this.car.body.linvel(),sign=Math.random()<.5?1:-1;
  body.setLinvel({x:v.x*.4+right.x*.1*50+up.x*.5*50*sign,y:v.y*.4+right.y*.1*50+up.y*.5*50*sign,z:v.z*.4+right.z*.1*50+up.z*.5*50*sign},true);
  // Turn speed change (forward x up x 10) / 25 per frame, as radians a second.
  const turn={x:forward.y*up.z-forward.z*up.y,y:forward.z*up.x-forward.x*up.z,z:forward.x*up.y-forward.y*up.x},w=body.angvel(),k=10/25*50;
  body.setAngvel({x:w.x+turn.x*k,y:w.y+turn.y*k,z:w.z+turn.z*k},true);
 }
 /** CAutomobile::SetBumperDamage/SetPanelDamage/SetDoorDamage visual responses to component state changes. */
 private applyComponents(changes:readonly (ComponentChange|true)[],weapon=false,spawnDebris=true){
  if(!changes.length)return;
  for(const change of changes){
   if(change===true)continue;
   if(change.kind==='panel'){
    const frame=PANEL_FRAMES[change.index],node=`${frame}_dummy`;
    if(change.state===DAMSTATE.damaged&&!(this.modelFlags&MODEL_FLAG.bouncePanels)&&this.car.hasFrame(node)&&!this.panels.some(p=>p.frame===node)&&this.panels.length<3){
     // ApplyDamage sends the panel group (windscreen and bumpers) to SetBumperDamage, a type 0 bouncing panel, and
     // the wings to SetPanelDamage, type 1 for the rear two.
     if(change.index>=4)this.panels.push(new NativeBouncingPanel(node,0,-.5+Math.random()*.3));
     else if(change.index>1)this.panels.push(new NativeBouncingPanel(node,1,-.5+Math.random()*.3));
    }
    if(change.state===DAMSTATE.openedDamaged&&(this.visual[frame]??0)!==DAMSTATE.openedDamaged){
     // SetBumperDamage throws the windscreen and bumpers off as flying component type 0 (SpawnFlyingComponent gives
     // the windscreen the bonnet's collision); SetPanelDamage throws the wings as panels. A gunshot windscreen
     // (CVehicle::InflictDamage, unreversed) shatters into glass panes instead.
     const glass=weapon&&frame==='windscreen'&&this.onWindscreenShatter?this.windscreenGlassFrame():undefined;
     if(glass){const v=this.car.body.linvel();this.onWindscreenShatter!(glass,[v.x/50,-v.z/50,v.y/50]);}
     else this.spawnFlying(node,change.index>=4?FLYING.bumper:FLYING.panel);
    }
   }else if(change.kind==='door'){
    const door=this.doors[change.index],frame=DOOR_FRAMES[change.index];
    // CAutomobile::SetDoorDamage: a locked car's side doors (CanDoorsBeDamaged false) are never knocked open or off;
    // they close and stay merely damaged.
    if(change.index>=DOOR.leftFront&&this.locked&&(change.state===DAMSTATE.openedDamaged||change.state===DAMSTATE.notPresent)){
     this.damageState.doors[change.index]=DAMSTATE.damaged;door.angle=door.prevAngle=door.angVel=0;this.car.setDoorAngle(change.index,door.axis,0);continue;
    }
    if(change.state===DAMSTATE.damaged&&door.prevAngle!==0){door.angle=door.prevAngle=door.angVel=0;this.car.setDoorAngle(change.index,door.axis,0);this.onDoorEvent?.('close',change.index);}
    if(spawnDebris&&change.state===DAMSTATE.notPresent&&(this.visual[frame]??0)!==DAMSTATE.notPresent)this.spawnFlying(`${frame}_dummy`,change.index===DOOR.bonnet?FLYING.bonnet:change.index===DOOR.boot?FLYING.boot:FLYING.door);
    if((change.state===DAMSTATE.opened||change.state===DAMSTATE.openedDamaged)&&change.index===DOOR.bonnet)door.angVel=.2;
   }
  }
  this.refreshVisuals();
 }
 /** vehicleFlags.bIsDamaged (IS_CAR_VISIBLY_DAMAGED): CVehicle::SetComponentVisibility sets it whenever a component
  * shows its damaged atomic (SetPanelDamage at opened or damaged, SetBumperDamage at opened, SetDoorDamage at damaged),
  * and CAutomobile::Fix clears it. */
 visiblyDamaged=false;
 applyNetworkDamageState(state:{health:number;wrecked:boolean;panels:readonly number[];doors:readonly number[];wheels:readonly number[]}){
  this.health=Math.max(0,Math.min(1000,state.health));this.wrecked=state.wrecked;
  if(state.panels.length===this.damageState.panels.length)state.panels.forEach((v,i)=>this.damageState.panels[i]=v);
  if(state.doors.length===this.damageState.doors.length)state.doors.forEach((v,i)=>this.damageState.doors[i]=v);
  if(state.wheels.length===this.damageState.wheels.length)state.wheels.forEach((v,i)=>this.damageState.wheels[i]=v);
  this.engineRunning=!this.wrecked&&!this.engineBroken;this.refreshVisuals(true);
 }
 private refreshVisuals(all=false){
  const p=this.damageState.panels;
  if(p.some((s,i)=>PANEL_FRAMES[i].startsWith('bump_')?s===DAMSTATE.opened:s===DAMSTATE.opened||s===DAMSTATE.damaged)||this.damageState.doors.some(s=>s===DAMSTATE.damaged))this.visiblyDamaged=true;
  const states:Record<string,number>={...this.visual};
  PANEL_FRAMES.forEach((name,i)=>{if(all||this.damageState.panels[i]!==DAMSTATE.ok)states[name]=this.damageState.panels[i];});
  DOOR_FRAMES.forEach((name,i)=>{states[name]=this.damageState.doors[i];});
  this.visual=states;this.car.setComponentDamage(states);
 }
 /** CAutomobile::BlowUpCar: wrecked status, a 0.13-per-step upward jolt, CDamageManager::FuckCarCompletely and flying doors. */
 /** CEventVehicleDied: the car blew up with an NPC driver aboard (autopilot, not driven out, not the player's). */
 onBlowUp?:(driverAboard:boolean)=>void;
 /** CAutomobile::BlowUpCarsInPath: the Rhino (432) at 0.1 units a step or more blows up every car it touches
  * (not another Rhino, not a scorched wreck); the player's Rhino reports CRIME_EXPLOSION for each. */
 onCrushCar?:(other:CrushableVehicle)=>void;
 /** The crime victim key the wanted system knows this car by. */
 get crimeKey(){return `car:${this.car.body.handle}`;}
 /** Any other vehicle of the pool by body handle (bikes and boats), for the Rhino's path. */
 otherVehicle?:(bodyHandle:number)=>CrushableVehicle|undefined;
 private crushCarsInPath(){
  if(this.modelId!==432||this.wrecked||!this.car.body.isEnabled())return;
  const v=this.car.body.linvel();if(Math.hypot(v.x,v.y,v.z)<5)return;
  for(let i=0;i<this.car.body.numColliders();i++){const collider=this.car.body.collider(i);this.sim.world.contactPairsWith(collider,other=>{
   if(!other)return;const parent=other.parent();if(!parent||parent.isFixed())return;
   let touching=false;this.sim.world.contactPair(collider,other,manifold=>{if(manifold.numContacts()>0)touching=true;});if(!touching)return;
   const hit:CrushableVehicle|undefined=this.otherCar?.(parent.handle)??this.otherVehicle?.(parent.handle);if(!hit||hit===this||hit.modelId===432||hit.wrecked)return;
   hit.blowUp();this.onCrushCar?.(hit);
  });}
 }
 /** The Rhino's turret (misc_a about its Z) and barrel (misc_c about its X), CAutomobile::TankControl's doom angles. */
 setTurret(yaw:number,pitch:number){
  const c=Math.cos(yaw),s=Math.sin(yaw),pc=Math.cos(pitch),ps=Math.sin(pitch);
  this.car.setFrameBasis('misc_a',[[0,0,c],[0,1,s],[0,2,0],[1,0,-s],[1,1,c],[1,2,0],[2,0,0],[2,1,0],[2,2,1]]);
  this.car.setFrameBasis('misc_c',[[0,0,1],[0,1,0],[0,2,0],[1,0,0],[1,1,pc],[1,2,ps],[2,0,0],[2,1,-ps],[2,2,pc]]);
 }
 /** The barrel node's world position (renderer space), or undefined without the node. */
 muzzleWorld(){return this.car.frameWorldPosition('misc_c');}
 /** The Fire Truck / S.W.A.T. water cannon node (misc_a) turned to the aim's yaw. */
 setCannon(yaw:number){const c=Math.cos(yaw),s=Math.sin(yaw);this.car.setFrameBasis('misc_a',[[0,0,c],[0,1,s],[0,2,0],[1,0,-s],[1,1,c],[1,2,0],[2,0,0],[2,1,0],[2,2,1]]);}
 /** CAutomobile::BlowUpCarCutSceneNoExtras (0x6B3BB0), for EXPLODE_CAR_IN_CUTSCENE(_SHAKE_AND_BITS): wrecked and
  * scorched as BlowUpCar, with the peds inside killed, but its blast is EXPLOSION_MOLOTOV at the car (no push, no blast
  * damage: fire within six units), none at all without `explosion`, and no flying wheel without `bits`. */
 blowUpInCutscene(o:{shake:boolean;bits:boolean;explosion:boolean;sound:boolean}){
  if(this.wrecked||!this.canBeDamaged)return;
  this.cutsceneExplosion=o;this.blowUp();
 }
 /** SetTotalDamage(true): age the visible bodywork without applying health damage or throwing debris. */
 damageForGangRoadblock(random:()=>number){
  DOOR_FRAMES.forEach((frame,i)=>{
   if(this.car.hasFrame(`${frame}_dummy`)&&this.damageState.doors[i]===DAMSTATE.ok)this.damageState.doors[i]=random()<1/3?DAMSTATE.notPresent:DAMSTATE.damaged;
  });
  PANEL_FRAMES.forEach((frame,i)=>{
   if(i!==2&&i!==3&&this.car.hasFrame(`${frame}_dummy`)&&this.damageState.panels[i]===DAMSTATE.ok)this.damageState.panels[i]=random()<1/3?DAMSTATE.openedDamaged:DAMSTATE.opened;
  });
  this.refreshVisuals(true);
 }
 /** Set while blowUp runs for a cutscene: what BlowUpCarCutSceneNoExtras was asked for. */
 cutsceneExplosion?:{shake:boolean;bits:boolean;explosion:boolean;sound:boolean};
 /** CAutomobile::ProcessControl's bomb: the player's car-gun press in it arms it (ActivateBomb: GA_12), a driver
  * aboard who was not last frame sets off an armed ignition bomb (in 1 s, its installer's), and
  * ProcessCarOnFireAndExplode's ProcessDelayedExplosion counts the timer down to BlowUpCar. (FindPlayerVehicle is
  * also his car as a passenger; the passenger seat's pad does not reach the car here.) */
 private processBomb(seconds:number){
  const carGun=this.occupied&&this.pad.carGun,justDown=carGun&&!this.carGunLast;this.carGunLast=carGun;
  if(justDown&&activateBomb(this)){if(this.bombOnBoard===BOMB.timedActivated)this.bombDetonatedByPlayer=true;carBombEvents.armed?.();}
  const driver=this.occupied||!!this.autopilot&&!this.driverOut;
  if(driver&&!this.driverLastFrame&&bombDriverEntered(this))this.bombDetonatedByPlayer=this.bombInstalledByPlayer;
  this.driverLastFrame=driver;
  this.processDelayedExplosion(seconds);
 }
 /** ProcessDelayedExplosion: the timer counts down to BlowUpCar, crediting whoever set it off. It runs for a car out of
  * the active range too (CAutomobile::ProcessControl has no distance gate before it), so a blast's victim carried
  * away still goes up on time. (BlowUpCar declines a car that cannot be damaged, and then nothing is credited.) */
 private processDelayedExplosion(seconds:number){
  if(stepBombTimer(this,seconds*50)&&!this.wrecked&&this.canBeDamaged){this.explosionByPlayer=this.bombDetonatedByPlayer;this.blowUp();}
 }
 /** CAutomobile::ProcessCarOnFireAndExplode. */
 private processCarOnFireAndExplode(seconds:number){
  if(this.onFire){
   const ignited=this.burnTimer===0;
   this.burnTimer+=seconds;
   if(ignited)this.onIgnition?.(this);
   if(this.burnTimer>CAR_BURN_SECONDS)this.blowUp();
  }else this.burnTimer=0;
  this.processBomb(seconds);
 }
 blowUp(){
  if(this.wrecked||!this.canBeDamaged)return;const cutscene=this.cutsceneExplosion;
  // BlowUpCar: the bomb goes with the car.
  this.bombOnBoard=BOMB.none;this.bombTimerMs=0;
  const driverAboard=!!this.autopilot&&!this.driverOut&&!this.occupied;this.wrecked=true;this.engineRunning=false;this.health=0;this.autopilot=undefined;this.pendingExplosion=!cutscene||cutscene.explosion;this.onBlowUp?.(driverAboard);vehicleDestroyed.report?.('road',this,this.pendingExplosion);
  const doors:ComponentChange[]=[];
  for(let i=0;i<this.damageState.doors.length;i++){if(this.damageState.doors[i]!==DAMSTATE.notPresent){this.damageState.doors[i]=DAMSTATE.notPresent;doors.push({kind:'door',index:i,state:DAMSTATE.notPresent});}}
  // FuckCarCompletely resets every panel status to OK afterwards, so bumper and panel atomics keep their earlier damage.
  for(let i=0;i<this.damageState.panels.length;i++)this.damageState.panels[i]=DAMSTATE.ok;
  this.applyComponents(doors,false,cutscene?.bits??true);
  // CDamageManager::FuckCarCompletely detaches a random wheel (its corner drops), and BlowUpCar throws the left
  // front wheel off and stops drawing it.
  this.damageState.wheels[Math.floor(Math.random()*4)]=2;
  if(!cutscene||cutscene.bits)this.spawnFlying('wheel_lf_dummy',FLYING.wheel);
  if(!cutscene||cutscene.explosion)this.car.setWheelHidden('frontLeft',true);
  // bRenderScorched: the wreck is lit by a dim grey ambient alone.
  this.car.setScorched(true);
  if(!cutscene||cutscene.explosion){const v=this.car.body.linvel();this.car.body.setLinvel({x:v.x,y:v.y+.13*50,z:v.z},true);}
  this.killPlayerAboard();
  if(cutscene&&!cutscene.explosion)this.cutsceneExplosion=undefined;
 }
 /** KillPedsInVehicle: CEventVehicleDied reaches the driver and every passenger alike, and ComputeVehicleDiedResponse
  * sets their health to 0; the player dies in either seat. */
 private killPlayerAboard(){
  if(this.occupied){this.occupied=false;this.sim.cameraExcludedBody=undefined;this.sim.playerCollider.setEnabled(true);this.sim.vehicleOccupantDied();}
  else if(this.playerPassengerSeat)this.sim.vehicleOccupantDied();
 }
 /** CAutomobile::Fix (0x6A3440): every damage status back to OK, damaged atomics hidden, doors shut and bouncing panels
  * reset. The cheat that calls it sets health to 1000 and the burn timer to 0. */
 fix(){
  const d=this.damageState;d.panels.fill(DAMSTATE.ok);d.doors.fill(DAMSTATE.ok);d.lights.fill(false);d.wheels.fill(0);this.car.setWheelHidden('frontLeft',false);
  // A model without doors gets its side doors back as not present, as it was built.
  if(this.modelFlags&MODEL_FLAG.noDoors)for(const door of [DOOR.leftFront,DOOR.rightFront,DOOR.leftRear,DOOR.rightRear])d.doors[door]=DAMSTATE.notPresent;
  this.panels.length=0;
  this.doors.forEach((door,i)=>{if(door.angle!==0||door.prevAngle!==0){door.angle=door.prevAngle=door.angVel=0;this.car.setDoorAngle(i,door.axis,0);}});
  this.visual={};this.refreshVisuals(true);
  this.visiblyDamaged=false;
 }
 /** vehicleFlags.bPetrolTankIsWeakPoint, which CVehicle's constructor sets and SET_PETROL_TANK_WEAKPOINT clears: a
  * bullet on the petrol cap blows the car up (see damage). */
 petrolTankIsWeakPoint=true;
 /** CAutomobile::autoFlags.bTaxiLight (SET_TAXI_LIGHTS): the roof sign lit; CAutomobile's constructor leaves it off. */
 taxiLight=false;
 /** CAutomobile::PopDoor (0x6ADEF0): a door still there goes, thrown clear as a flying door when the effect shows. */
 popDoor(door:number,visible:boolean){
  if(this.damageState.doors[door]===DAMSTATE.notPresent)return;
  if(visible)this.spawnFlying(`${DOOR_FRAMES[door]}_dummy`,FLYING.door);
  this.damageState.doors[door]=DAMSTATE.notPresent;this.refreshVisuals();
 }
 /** CAutomobile::PopPanel (0x6ADF80): a panel not already off goes, thrown clear as a flying panel when shown. */
 popPanel(panel:number,visible:boolean){
  if(this.damageState.panels[panel]===DAMSTATE.openedDamaged)return;
  if(visible)this.spawnFlying(`${PANEL_FRAMES[panel]}_dummy`,FLYING.panel);
  this.damageState.panels[panel]=DAMSTATE.openedDamaged;this.visual[PANEL_FRAMES[panel]]=DAMSTATE.openedDamaged;this.refreshVisuals();
 }
 /** CAutomobile::FixDoor (0x6A35A0): shut and whole again, unless the model has no doors. */
 fixDoor(door:number){
  if(this.modelFlags&MODEL_FLAG.noDoors)return;
  const d=this.doors[door];d.angle=d.prevAngle=d.angVel=0;this.car.setDoorAngle(door,d.axis,0);
  this.damageState.doors[door]=DAMSTATE.ok;this.refreshVisuals();
 }
 /** CAutomobile::FixPanel (0x6A3670): whole again, and its bouncing panel stops. */
 fixPanel(panel:number){
  const frame=PANEL_FRAMES[panel];
  this.damageState.panels[panel]=DAMSTATE.ok;this.panels=this.panels.filter(p=>p.frame!==`${frame}_dummy`);
  this.visual[frame]=DAMSTATE.ok;this.refreshVisuals();
 }
 /** CAutomobile::FixTyre (0x6A3580). */
 fixTyre(wheel:number){this.damageState.wheels[wheel]=0;}
 /** CAutomobile::PopBoot (0x6AF910): a boot still shut springs fully open. */
 popBoot(){
  const state=this.damageState.doors[DOOR.boot];
  if(state===DAMSTATE.ok||state===DAMSTATE.damaged)this.openDoor(DOOR.boot,1);
 }
 /** DAMAGE_CAR_DOOR and DAMAGE_CAR_PANEL (unreversed): the component crumpled in place, a door shut, as
  * CDamageManager's first step of damage leaves it; a component already past that stays as it is. */
 damageDoor(door:number){
  const state=this.damageState.doors[door];if(state!==DAMSTATE.ok&&state!==DAMSTATE.opened)return;
  this.damageState.doors[door]=DAMSTATE.damaged;this.applyComponents([{kind:'door',index:door,state:DAMSTATE.damaged}]);
 }
 damagePanel(panel:number){
  if(this.damageState.panels[panel]!==DAMSTATE.ok)return;
  this.damageState.panels[panel]=DAMSTATE.damaged;this.applyComponents([{kind:'panel',index:panel,state:DAMSTATE.damaged}]);
 }
 /** CONTROL_CAR_DOOR (unreversed in gta-reversed; the iOS handler, 0x100201a28, confirms it): an angle of 0 or more
  * opens the door to that ratio (CDoor::Open), a negative one leaves it as it hangs; then
  * CDamageManager::SetDoorStatus with the script's status (DRIV6 takes a door from whole through crumpled and swinging
  * to gone) and CAutomobile::SetDoorDamage draw it: whole and shut again for OK, gone for not present. The handler's
  * door beyond the six (a seventh CDoor of the automobile) is not ported. */
 controlDoor(door:number,status:number,ratio:number){
  if(door<0||door>5||status<DAMSTATE.ok||status>DAMSTATE.notPresent)return;
  if(status===DAMSTATE.notPresent){this.popDoor(door,false);return;}
  if(status===DAMSTATE.ok)this.fixDoor(door);
  else if(this.damageState.doors[door]!==DAMSTATE.notPresent){this.damageState.doors[door]=status;this.applyComponents([{kind:'door',index:door,state:status}]);}
  if(ratio>=0)this.openDoor(door,ratio);
 }
 /** IS_CAR_TYRE_BURST: WHEEL_STATUS_BURST on the wheel, or on any wheel for 4. */
 tyreBurst(wheel:number){return wheel===4?this.damageState.wheels.some(w=>w===1):this.damageState.wheels[wheel]===1;}
 /** ProcessCarOnFireAndExplode: below 250 health a car burns, unless it is sinking (bIsDrowning). */
 get onFire(){return !this.wrecked&&this.health<CAR_FIRE_HEALTH&&!this.drowning;}
 distance(){const a=this.sim.player.position,b=this.car.body.translation();return Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);}
 /** CDamageManager door status helpers. */
 doorMissing(door:number){return this.damageState.doors[door]===DAMSTATE.notPresent;}
 setDoorOpen(door:number){const s=this.damageState.doors;if(s[door]===DAMSTATE.ok)s[door]=DAMSTATE.opened;else if(s[door]===DAMSTATE.damaged)s[door]=DAMSTATE.openedDamaged;}
 setDoorClosed(door:number){const s=this.damageState.doors;if(s[door]===DAMSTATE.opened)s[door]=DAMSTATE.ok;else if(s[door]===DAMSTATE.openedDamaged)s[door]=DAMSTATE.damaged;}
 /** CAutomobile::OpenDoor (0x6A2360 area): nothing for a door whose car node the model lacks. */
 openDoor(door:number,ratio:number){
  if(this.doorMissing(door)||!this.car.doorPosition(door))return;
  const d=this.doors[door],wasClosed=d.closed;d.open(ratio);
  const transition=wasClosed&&!d.closed?'open':!wasClosed&&ratio===0?'close':undefined;
  if(transition==='close')this.setDoorClosed(door);
  if(transition)this.onDoorEvent?.(transition,door);
  this.car.setDoorAngle(door,d.axis,d.angle);
  return transition;
 }
 animatePedDoor(door:number,kind:DoorAnimKind,time:number,group:number,onSound?:(level:number)=>void){
  if(this.doorMissing(door))return;
  const ratio=nativeDoorAnimRatio(this.animGroup,kind,time,this.doors[door].ratio,group);
  if(ratio===undefined)return;
  const transition=this.openDoor(door,ratio);
  // The pre-open reset is silent in ProcessOpenDoor.
  if(transition&&(kind!=='open'||ratio!==0))onSound?.(transition==='open'?60:120);
 }
 /** CAutomobile::IsDoorFullyOpen / IsDoorClosed with missing doors counted as fully open. */
 doorFullyOpen(door:number){return this.doors[door].fullyOpen||this.doorMissing(door);}
 /** Driver seat (`ped_frontseat` mirrored, GetSeatPositionInVehicle) or front passenger seat, in native car space. */
 seat(side:'left'|'right'){const p=this.car.nativeFramePosition('ped_frontseat');return p?{x:side==='left'?-Math.abs(p.x):Math.abs(p.x),y:p.y,z:p.z}:undefined;}
 /** CPed::GetSeatPositionInVehicle: script passenger indices are zero based, including both rear seats. */
 seatPosition(seat:'driver'|number){return nativeSeatPosition({front:this.car.nativeFramePosition('ped_frontseat'),back:this.car.nativeFramePosition('ped_backseat'),quad:this.assets.vehicle.type==='quad'},seat);}
 /** The seat dummy plus SetPedPositionInCar's van-specific position and facing. */
 seatPose(seat:'driver'|number){return nativeCarSeatPose(this.seatPosition(seat),seat,this.animGroup.id);}
 /** World position of a native car-space point. */
 worldPoint(local:{x:number;y:number;z:number}){const p=this.car.body.translation();return this.worldOffset(local).add(new Vector3(p.x,p.y,p.z));}
 /** Native heading of the car: the browser yaw used by the player controller. */
 heading(){const q=this.car.body.rotation();return Math.atan2(-2*(q.x*q.z+q.w*q.y),-(1-2*(q.x*q.x+q.y*q.y)));}
 /** CVehicle::CanPedStepOutCar: |v2D| ≤ 0.01, |vz| ≤ 0.05 units/frame and |ω|² ≤ 0.0004. */
 canStepOut(){const v=this.car.body.linvel(),w=this.car.body.angvel(),s=1/50;return Math.hypot(v.x,v.z)*s<=.01&&Math.abs(v.y)*s<=.05&&(w.x*w.x+w.y*w.y+w.z*w.z)*s*s<=.0004;}
 /** CVehicle::CanPedJumpOutCar (0x6D2030) for automobiles, in units per frame: 0.1 ≤ v2D² ≤ 0.5 unless the car is
  * tilted (up.z < 0.3) and hit something within the last second, when v2D² ≥ 0.1 is enough. A tilted car too slow for
  * that and still unable to step out is slowed: turn speed × 0.9, and move speed × 0.9 while |v|²/100 exceeds
  * (timeStep · 0.008)², else by 1 − timeStep / |v| · 0.016 (the original mutates the car here too). `seconds` is the
  * step the caller polls at. */
 canJumpOut(seconds=1/50){
  const v=this.car.body.linvel(),s=1/50,v2=(v.x*v.x+v.z*v.z)*s*s,up=rotate(this.car.body.rotation(),{x:0,y:1,z:0});
  if(!(up.y<.3&&this.collisionAge<=1))return v2>=.1&&v2<=.5;
  if(v2>=.1)return true;
  if(this.canStepOut())return false;
  // The tenth is taken once per game frame (30 fps), unscaled; the fixed branch is timestep-scaled.
  const tenth=Math.pow(.9,seconds*30),w=this.car.body.angvel();this.car.body.setAngvel({x:w.x*tenth,y:w.y*tenth,z:w.z*tenth},true);
  const timeStep=seconds*50,m2=(v.x*v.x+v.y*v.y+v.z*v.z)*s*s;
  const mult=m2/100>(timeStep*.008)**2?tenth:Math.max(0,1-timeStep/Math.sqrt(m2)*.016);
  this.car.body.setLinvel({x:v.x*mult,y:v.y*mult,z:v.z*mult},true);
  return false;
 }
 /** CVehicle::IsSphereTouchingVehicle against the collision bounding box. */
 sphereTouches(point:{x:number;y:number;z:number},radius:number){return sphereTouchingVehicle(this.car.body,this.assets.collision.bounds,point,radius);}
 /** Native 2D speed in units per frame. */
 speed2D(){const v=this.car.body.linvel();return Math.hypot(v.x,v.z)/50;}
 interact(){
  if(this.sim.player.health<=0)return '';
  if(this.occupied){
   if(this.car.body.linvel().x**2+this.car.body.linvel().z**2>4)return 'Stop the car before getting out.';
   const p=this.car.body.translation();
   for(const side of [-1,1]){
    const q=this.car.body.rotation(),local={x:side*2.3,y:0,z:0};
    const x=p.x+(1-2*(q.y*q.y+q.z*q.z))*local.x,z=p.z+2*(q.x*q.z-q.w*q.y)*local.x;
    const hit=this.sim.world.castRay(new RAPIER.Ray({x,y:p.y+3,z},{x:0,y:-1,z:0}),8,true,RAPIER.QueryFilterFlags.ONLY_FIXED);
    if(!hit)continue;const foot={x,y:p.y+3-hit.timeOfImpact+.03,z},center={...foot,y:foot.y+.9};
    if(this.sim.world.intersectionWithShape(center,{x:0,y:0,z:0,w:1},new RAPIER.Capsule(.6,.3),undefined,undefined,this.sim.playerCollider,this.car.body))continue;
    this.setPedOut(foot);return 'On foot';
   }return 'Both doors are blocked.';
  }
  if(this.wrecked)return 'This vehicle is destroyed.';
  if(this.distance()>4)return `Move closer to the ${this.name} to enter.`;
  if(Math.hypot(this.car.body.linvel().x,this.car.body.linvel().z)>2)return 'Wait for the car to stop before entering.';
  this.setPedInAsDriver();return `${this.name} · W/S drive · A/D steer · Space handbrake · F exit`;
 }
 /** CTaskSimpleCarSetPedInAsDriver: the player becomes the driver and loses on-foot collision. */
 setPedInAsDriver(){
  const freebie=setDriverFreebie(this);if(freebie)WorldCar.onFreebie?.(this,freebie);
  this.lawEnforcer=false;
  this.emergencyOnDuty=false;
  this.engineRunning=!this.wrecked&&!this.engineBroken;this.autopilot=undefined;this.driverless=false;this.holdForEntry=false;this.sim.setCrouched(false);this.occupied=true;this.driverInput=true;this.exitHandbrake=false;this.sim.cameraExcludedBody=this.car.body;this.sim.playerCollider.setEnabled(false);this.sim.player.moveBlend=0;this.sim.player.speed=0;this.sim.player.jumpMomentum={x:0,z:0};
  // A script can board and check the car's readiness on the same frame.
  if(this.waitingForCollision&&!this.collisionWait.evenOccupied&&this.collisionArrived(0,true)){
   this.waitingForCollision=false;
   this.car.body.setEnabled(true);
  }
  // Script commands can read the seated player before the next physics step.
  this.syncSeatedPlayer(true);
 }
 /** The player's passenger seat (CarEntry's numbering: 1 front right, 2 rear left, 3 rear right), 0 while he is not
  * a passenger here. The car goes on under whoever drives it; the player rides along. */
 playerPassengerSeat=0;
 /** FindPlayerVehicle: the car CJ is in, a passenger seat included (player->m_pVehicle whenever bInVehicle). */
 get playersVehicle(){return this.occupied||this.playerPassengerSeat>0;}
 /** CTaskSimpleCarSetPedInAsPassenger for the player: he takes the seat and loses his on-foot collision. */
 setPlayerInAsPassenger(seat:number){
  this.sim.setCrouched(false);this.playerPassengerSeat=seat;this.sim.cameraExcludedBody=this.car.body;this.sim.playerCollider.setEnabled(false);
  this.sim.player.moveBlend=0;
  // Another command can query or remove the passenger before the next physics step.
  this.syncSeatedPlayer(true);
 }
 private syncSeatedPlayer(snap:boolean){
  const body=this.car.body,position=body.translation(),rotation=body.rotation(),velocity=body.linvel(),player=this.sim.player;
  player.previous={...(snap?position:player.position)};
  player.position={...position};
  const {x,y,z,w}=rotation;
  player.heading=Math.atan2(-2*(x*z+w*y),-(1-2*(x*x+y*y)));
  player.speed=Math.hypot(velocity.x,velocity.z);
  player.grounded=true;
  const center={...position,y:position.y+.9};
  this.sim.playerBody.setTranslation(center,true);
  this.sim.playerBody.setNextKinematicTranslation(center);
 }
 /** CTaskSimpleCarSetPedOut for the passenger: he stands at `foot`. */
 setPlayerOutAsPassenger(foot:V3,heading=this.sim.player.heading){
  this.playerPassengerSeat=0;this.sim.cameraExcludedBody=undefined;this.sim.playerCollider.setEnabled(true);
  this.sim.player.moveBlend=0;this.sim.player.speed=0;this.sim.player.jumpMomentum={x:0,z:0};
  const center={...foot,y:foot.y+.9};this.sim.player.position={...foot};this.sim.player.previous={...foot};this.sim.player.heading=heading;
  this.sim.playerBody.setTranslation(center,true);this.sim.playerBody.setNextKinematicTranslation(center);this.sim.player.verticalSpeed=0;this.sim.player.grounded=true;
 }
 /** CTaskSimpleCarSetPedOut: the driver leaves the seat and stands at `foot`. */
 setPedOut(foot:V3,heading=this.sim.player.heading){
  if(this.occupied){const weapon=removeDriverFreebie(this);if(weapon)WorldCar.onFreebie?.(this,{kind:'weapon',...weapon});}
  this.occupied=false;this.scriptDriven=false;this.driverless=true;this.driverInput=true;this.exitHandbrake=false;this.sim.cameraExcludedBody=undefined;this.sim.playerCollider.setEnabled(true);
  // The ped stands still out of the car: the move blend from the run up to it must not walk him on after the door.
  this.sim.player.moveBlend=0;this.sim.player.speed=0;this.sim.player.jumpMomentum={x:0,z:0};
  const center={...foot,y:foot.y+.9};this.sim.player.position={...foot};this.sim.player.previous={...foot};this.sim.player.heading=heading;
  this.sim.playerBody.setTranslation(center,true);this.sim.playerBody.setNextKinematicTranslation(center);this.sim.player.speed=0;this.sim.player.verticalSpeed=0;this.sim.player.grounded=true;
 }
 private stepCementDrumVisual(seconds:number){
  if(this.modelId!==524||this.wrecked||!this.car.body.isEnabled())return;
  this.cementClock+=seconds;if(this.cementClock+1e-9<1/30)return;this.cementClock-=1/30;
  this.cementDrumPhase=stepCementDrum(this.cementDrumPhase,this.movingComponent.angle,50/30);
  const pitch=Math.fround(-Math.PI/18),cp=Math.cos(pitch),sp=Math.sin(pitch),c=Math.cos(this.cementDrumPhase),s=Math.sin(this.cementDrumPhase);
  this.car.setFrameBasis('misc_a',[[0,0,1],[0,1,0],[0,2,0],[1,0,0],[1,1,cp],[1,2,sp],[2,0,0],[2,1,-sp],[2,2,cp]]);
  // SetRotateYOnly(drum phase), then RotateX(support pitch, keep position).
  this.car.setFrameBasis('misc_b',[[0,0,c],[0,1,sp*s],[0,2,-cp*s],[1,0,0],[1,1,cp],[1,2,sp],[2,0,s],[2,1,-sp*c],[2,2,cp*c]]);
 }
 /** Despite its SCM name, GET_DOOR_ANGLE_RATIO reads the raw angle; index 6+ addresses the swinging chassis. */
 doorAngle(door:number){return Math.fround(door>=6?this.swingingChassis?.angle??0:this.doors[door]?.angle??0);}
 private stepSwingingChassis(seconds:number){
  const swing=this.swingingChassis,body=this.car.body;if(!swing)return;if(!body.isEnabled()){this.drawSwingingChassis();return;}
  this.swingingClock+=seconds;if(this.swingingClock+1e-9<1/30)return;this.swingingClock-=1/30;
  const linear={...body.linvel()},angular={...body.angvel()},previous=this.previousSwingMotion;this.previousSwingMotion={linear,angular};
  const frame=swing.kind==='firetruck'?'misc_b':'chassis',position=this.car.nativeFramePosition(frame);if(!position)return;
  if(previous){
   const offset=this.worldOffset(position),now=new Vector3(angular.x,angular.y,angular.z).cross(offset).add(linear as Vector3),old=new Vector3(previous.angular.x,previous.angular.y,previous.angular.z).cross(offset).add(previous.linear as Vector3);
   const delta=native({x:(now.x-old.x)/50,y:(now.y-old.y)/50,z:(now.z-old.z)/50});swing.step(delta,this.axes(),50/30,this.widescreenOn||this.wheelsOnGround===0);
  }
  this.drawSwingingChassis();
 }
 private drawSwingingChassis(){
  const swing=this.swingingChassis;if(!swing)return;const frame=swing.kind==='firetruck'?'misc_b':'chassis';
  // UpdateFrameMatrix about Z, followed by the fire ladder's moving-part pitch (PreRender, iOS 0x100449d20).
  const yaw=swing.angle,pitch=swing.kind==='firetruck'?Math.fround(this.movingComponent.angle*Math.fround(-.0001)):0,c=Math.cos(yaw),s=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  this.car.setFrameBasis(frame,[[0,0,c],[0,1,s*cp],[0,2,s*sp],[1,0,-s],[1,1,c*cp],[1,2,c*sp],[2,0,0],[2,1,-sp],[2,2,cp]]);
 }
 /** CONTROL_MOVABLE_VEHICLE_PART: UpdateMovingCollision's normalized script angle, not degrees. */
 controlMovingComponent(angle:number,timeStep=50/60){
  const state=this.movingComponent,old=state.angle;
  const geometry=state.update({angle,player:this.occupied,mission:this.missionCar,pad:this.controlsDisabled?0:this.pad.stick?.upDown??0,timeStep});
  if(state.angle===old)return;
  if(this.modelId===544){this.drawSwingingChassis();return;}
  const spec=movingComponentSpec(this.modelId);if(!spec)return;
  const pivot=movingComponentPivot(this.assets.model,spec.frame);if(!pivot)return;
  const offset=state.offset();
  if(spec.translation)this.car.setFrameBasis(spec.frame,[[3,2,Math.fround(pivot[2]+offset)]]);
  else{const c=Math.fround(Math.cos(offset)),s=Math.fround(Math.sin(offset));this.car.setFrameBasis(spec.frame,[[0,0,1],[0,1,0],[0,2,0],[1,0,0],[1,1,c],[1,2,s],[2,0,0],[2,1,-s],[2,2,c]]);}
  if(!geometry)return;
  const collision=movingComponentCollision(this.assets.collision,this.modelId,offset,pivot);this.movingBounds=collision.bounds;
  applyMovingCollisionShapes(this.sim.world,this.car.sources,collision);
  this.nativeBodyCache=undefined;this.car.body.wakeUp();
 }
 movingComponentOffset(){const spec=movingComponentSpec(this.modelId);return this.movingComponent.offset(!!spec&&!!movingComponentPivot(this.assets.model,spec.frame));}
  beforeStep(seconds:number,axes:{x:number;y:number;forward?:boolean;back?:boolean},handbrake:boolean,sources?:ReadonlyMap<number,{source:NativeCollisionSource}>){
   if(this.networkReplica){
    const body=this.car.body;
    if(body.bodyType()!==RAPIER.RigidBodyType.KinematicPositionBased)body.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased,true);
    if(this.occupied)this.localNetworkControls={steering:axes.x,throttle:(axes.forward??axes.y>0)?1:0,brake:(axes.back??axes.y<0)?1:0,handbrake};
    else this.localNetworkControls={steering:0,throttle:0,brake:0,handbrake:false};
    body.setEnabled(true);this.car.markStepStart();return;
   }
   // Both participants need the incoming motion until the last car has processed contacts.
   this.stepVelocity=this.stepTurn=undefined;
   const settlingGround=this.settleSpawnGround;
   const awaitingGround=settlingGround?.()===false;
   this.controlMovingComponent(-1,seconds*50);
   if(this.modelId===530){
    const offset=this.movingComponentOffset();
    // AddMovingCollisionSpeed doubles the fork's translation speed along the vehicle's up axis.
    this.forkSpeed=seconds>0?2*(offset-this.lastForkOffset)/seconds:0;
    this.lastForkOffset=offset;
   }
   this.collisionAge+=seconds;
   this.sourceOwner=sources;
   this.groupColliders();
   if(this.alarm>0)this.alarm=tickAlarm(this.alarm,seconds);
   // FREEZE_CAR_POSITION holds motion while keeping the collision body in the world.
   const body=this.car.body,frozen=syncFrozenVehicle(body,this.frozen);
   const nearby=this.inActiveRange();
   if(usesRecordingMotion(body,this.recordingSlot)){
    // CVehicleRecording owns the pose and pedals, even when a mission's camera is far from CJ.
    this.wasNearby=nearby;
    body.setEnabled(true);
    this.processCarOnFireAndExplode(seconds);
    this.car.markStepStart();
    const controls=this.recordingControls;
    if(controls){
     this.steerAngle=controls.steerAngle;this.gasPedal=controls.gas;
     this.input.pedals.brake=Math.round(controls.brake*255);this.input.pedals.handbrake=controls.handbrake;
     this.audio.brakePedal=controls.brake;this.audio.handbrake=controls.handbrake;
    }
    if(this.hovercraftDrive){
     const {forward,right}=this.axes(),move=native(body.linvel());
     const projected=(axis:Vec)=>(axis[0]*move[0]+axis[1]*move[1]+axis[2]*move[2])/50;
     this.stepHovercraftVisuals(Math.fround(seconds*50),controls?.gas??0,this.engineOn,projected(forward),projected(right));
    }
    return;
   }
   // A car coming back into the active range (CJ out of an interior, a long way back) was asleep where it stood, as a
   // car at rest is (CPhysical's IsStatic) until something moves it: it waits for the world's collision under it
   // before its body joins the world again, rather than falling through a spot whose collision is still streaming in.
   if(nearby&&!this.wasNearby&&!this.controlled&&!settlingGround)this.waitForCollision(false);
   this.wasNearby=nearby;
   if(this.waitingForCollision&&(this.controlled&&!this.collisionWait.evenOccupied||this.collisionArrived(seconds)))this.waitingForCollision=false;
   const ghostRoad=!awaitingGround&&!this.waitingForCollision&&!frozen&&!this.controlled&&!this.holdForEntry?this.scriptGhostRoad:undefined;
   body.setEnabled(ghostRoad===undefined&&nearby&&!awaitingGround&&!this.waitingForCollision);
   if(ghostRoad===undefined&&(!nearby||awaitingGround||this.waitingForCollision||frozen)){
    // The traffic step may already have captured the previous pose before moving this car along its rails.
    this.processDelayedExplosion(seconds);this.car.markStepStart(true);
    if(this.hovercraftDrive)this.stepHovercraftVisuals(Math.fround(seconds*50),0,this.engineOn);
    return;
   }
   this.input.airResistance!.extraMultiplier=cullAirResistance.multiplier;
  const driving=this.controlled&&this.driverInput&&!this.scriptDriven;
  // CEntity::TreatAsPlayerForCollisions (STATUS_PLAYER): wet grip, suspension load and off-road adhesion apply to the player's car only.
  this.input.tires.wheelParameters.playerCollisions=this.occupied;
  // PrepareVehicleForPedEnter stops the car's own autopilot while someone gets in (every mission, whichever system
  // drives it): a driver still aboard brakes and holds; one dragged out drives no more.
  // A car the player is getting into stands still under him: a driver still aboard brakes and holds, and one being
  // dragged out (or a parked car) is held on its brakes too, rather than coasting on as an abandoned car would while
  // CJ is pinned at its door.
  // The native pedals themselves: a full brake through the pad (ProcessControlInputs) turns into reverse once the car has
  // stopped, and backed it away from CJ at its door, or from the driver it had just set down.
  const holding=!this.controlled&&this.holdForEntry?{steering:0,throttle:0,brake:1,handbrake:true,native:{steerAngle:0,gas:0,brake:1,handbrake:true}} as TrafficControls:undefined;
  const network=this.networkDriver&&!this.controlsDisabled?this.networkDriver:undefined;
  const p=this.input.pedals,ai=this.controlled&&!this.scriptDriven?undefined:!this.controlled&&this.driverOut?holding:holding??this.autopilot;
  p.accelerate=network?Math.round(Math.max(0,Math.min(1,network.throttle))*255):driving?((axes.forward??axes.y>0)?255:0):Math.round((ai?.throttle??0)*255);
  p.brake=network?Math.round(Math.max(0,Math.min(1,network.brake))*255):driving?((axes.back??axes.y<0)?255:0):Math.round((ai?.brake??0)*255);
  p.handbrake=network?network.handbrake:this.controlled&&!this.scriptDriven?(driving&&handbrake)||this.exitHandbrake||this.exitHeld:ai?.handbrake??!this.abandoned;
  // ProcessControlInputs' automaticallyHandBrake: while the driver waits to slow down, is dragged out or holds exit,
  // the gas is 0 and the brake full, not the handbrake alone.
  p.automaticallyHandbrake=this.controlled&&(this.exitHandbrake||this.exitHeld);
  // CAutomobile::ProcessControl's STATUS_ABANDONED branch: no handbrake, gas or steering, and a 0.2 brake once
  // |v|² < 0.01 units/frame (0.5 on a physical object is not modelled), else none: a car left on a slope settles.
  // These are the native pedals themselves (the S key's brake-then-reverse must not drive an empty car backwards).
  const abandoned=!this.controlled&&!ai&&this.abandoned?(()=>{const v=this.car.body.linvel(),s=1/50;return {steerAngle:0,gas:0,brake:(v.x*v.x+v.y*v.y+v.z*v.z)*s*s<.01?.2:0,handbrake:false};})():undefined;
  if(abandoned){p.accelerate=0;p.brake=0;p.handbrake=false;}// CPad::GetSteeringLeftRight answers 0 while player controls are disabled.
  this.input.steering.steeringAxis=network?padSteeringAxis(network.steering):driving?(this.controlsDisabled?0:padSteeringAxis(axes.x)):padSteeringAxis(ai?.steering??0);
  if(this.wrecked){p.accelerate=0;p.brake=0;p.handbrake=true;}
  // CAutomobile::ProcessControlInputs: a broken engine gives no gas, a 0.05 brake and no handbrake.
  if(this.engineBroken){p.accelerate=0;p.brake=Math.round(.05*255);p.handbrake=false;}
  // BlowUpCar turns the engine off, and CalculateDriveAcceleration only runs with it on; SetEngineState keeps a broken
  // one off.
  this.processCarOnFireAndExplode(seconds);
  p.engineOn=this.engineOn;
  if(ghostRoad===undefined)this.crushCarsInPath();
  // With physics active, use the live autopilot pedals even after a recording seek restored a frame's controls.
  // STATUS_FORCED_STOP overrides the arresting driver's pad and any script autopilot.
  this.input.ai=this.wrecked?WRECKED_CONTROLS:this.arrestedDriver?FORCED_STOP_CONTROLS:ai?.native??abandoned;
  // CAutomobile::DoHoverSuspensionRatios: the Vortex rides its wheel lines on the water surface.
  const hover=this.modelId===MODEL_VORTEX&&this.waterLevel&&hoverActive(this.axes().up[2],this.drowning)
   ?(line:HoverWheelLine,groundContactZ:number|undefined)=>hoverWheelContact({...line,groundContactZ,waterLevel:this.waterLevel!(line.end.x,line.end.y,line.end.z,false)}):undefined;
  // CAutomobile::ProcessControlInputs: a drowning car's gas is cut (m_nStatus engine on, bDrowning).
  this.input.pedals.drowning=this.drowning;
  // STATUS_PLAYER only for the car the player drives: the speed-sensitive steering lock, the neutral-handling
  // exemption and the perfect-handling grip all tell the player's car from the rest.
  this.input.steeringControl.playerStatus=this.occupied;this.input.tires.playerControlled=this.controlled;this.input.tires.vehicleGrip.isPlayerVehicle=this.occupied;this.input.tires.vehicleGrip.extraPerfectHandling=this.useCarCheats;
  // ProcessControlInputs (0x6ADDCC): with the player's controls taken, the car is held on the handbrake and brake,
  // its gas cut and its speed capped at 0.28 units a frame.
  if(this.controlled&&this.controlsDisabled&&!this.arrestedDriver){
   this.input.pedals.accelerate=0;this.input.pedals.brake=255;this.input.pedals.handbrake=true;
   const v=this.car.body.linvel(),speed=Math.hypot(v.x,v.y,v.z)/50;
   if(speed>=.28){const k=.28/speed;this.car.body.setLinvel({x:v.x*k,y:v.y*k,z:v.z*k},true);}
  }
  // The taxi reward applies only while the player drives a Taxi or Cabbie (STATUS_PLAYER).
  const taxiBoost=driving&&this.occupied&&(this.modelId===MODEL_TAXI||this.modelId===MODEL_CABBIE)&&!!this.sim.taxiBoost?.();
  // ProcessControl's default branch: hydraulics take the horn and the stick, and otherwise the boost jump may.
  if(ghostRoad===undefined){
   if(this.hydraulics){this.hydraulicSettle(seconds);this.hydraulicControl(seconds);}else this.boostJumpControl(taxiBoost);
   if(!this.hovercraftDrive)this.airControl(seconds,axes.x,handbrake);
  }
  // CAutomobile::ProcessControl: the all-cars-nitro cheat fits every car with endless nitro each step, and a car
  // with nitro runs NitrousControl (STATUS_PHYSICS, a car the game drives, fires it without a pad).
  if(taxiBoost||CHEATS.isActive('allCarsNitro'))this.car.fitEndlessNitro();
  if(this.car.nitro.installed)this.car.nitrousControl(0,seconds*50,this.gasPedal,this.occupied?{fire:this.pad.carGun,looking:this.pad.looking}:undefined,!this.occupied&&!!this.autopilot);
  // SkipPhysics stops only the physics: damage, fire and the controls above still run.
  // A kinematic attachment takes its pose from the entity carrying it.
  if(this.skipPhysics(seconds)||!body.isDynamic()){
   this.car.markStepStart();
   if(this.hovercraftDrive)this.stepHovercraftVisuals(Math.fround(seconds*50),0,this.engineOn);
   return;
  }
  if(this.hovercraftDrive)this.stepHovercraftInput(seconds,driving,ai);
  let ghostYaw=0;
  if(ghostRoad!==undefined){
   const p=body.translation(),q=body.rotation(),v=body.linvel(),w=body.angvel();
   ghostYaw=Math.atan2(2*(q.x*q.z+q.w*q.y),1-2*(q.x*q.x+q.y*q.y));
   body.setTranslation({x:p.x,y:ghostRoad+this.car.roadPose.frontHeight,z:p.z},false);
   body.setRotation({x:0,y:Math.sin(ghostYaw/2),z:0,w:Math.cos(ghostYaw/2)},false);
   body.setLinvel({x:v.x,y:0,z:v.z},false);body.setAngvel({x:0,y:w.y,z:0},false);
  }
  {const v=body.linvel();this.prevSpeed=Math.hypot(v.x,v.y,v.z)/50;}
  const result=this.car.stepPlayer(seconds,this.input,this.latch,{sources:this.sources,filter:c=>c.handle!==this.sim.playerCollider.handle,hover,ghostRoadHeight:ghostRoad});this.latch=result.alreadySkidding;
  if(ghostRoad===undefined){
   this.stepTrailerLegs(seconds,result);
   const previous=this.lastCompression;this.lastCompression=result.sampled.compression;if(this.occupied&&previous)this.roadShake(previous,result.sampled.compression,seconds*50);
  }
  this.steerAngle=result.steeringInput.angle;this.gasPedal=result.pedals.gas;this.gear=result.state.drivetrain.transmission.gear;
  this.updateAudioState(seconds*50,result.state.drivetrain.contacts,result.state.wheels,result.pedals);
  if(this.hovercraftDrive)this.flyHovercraft(seconds,p.engineOn);
  if(ghostRoad!==undefined){
   // CPhysical::ProcessCollision locks the up axis to the synthetic road and applies horizontal speed and yaw.
   // The body stays outside Rapier's active set, so integrate that motion here.
   const p=body.translation(),v=body.linvel(),w=body.angvel(),yaw=ghostYaw+w.y*seconds;
   this.stepVelocity={x:v.x,y:0,z:v.z};this.stepTurn={x:0,y:w.y,z:0};
   body.setLinvel(this.stepVelocity,false);body.setAngvel(this.stepTurn,false);
   body.setTranslation({x:p.x+v.x*seconds,y:p.y,z:p.z+v.z*seconds},false);
   body.setRotation({x:0,y:Math.sin(yaw/2),z:0,w:Math.cos(yaw/2)},false);
   return;
  }
   for(const wheel of NATIVE_CAR_WHEELS){const lighting=result.sampled.geometry[wheel]?.surface?.light;if(lighting!==undefined)this.collisionLighting[wheel]=lighting;}
   this.softGround(seconds);
   this.rollOntoWheels(result.sampled.compression,seconds*30);
   this.gearChangeKick(result.pedals,result.state.drivetrain.contacts);
   this.comeToRest();this.wheelTouchedGround=Object.values(result.state.drivetrain.contacts).some(count=>count>0);
   this.stepVelocity={...this.car.body.linvel()};this.stepTurn={...this.car.body.angvel()};
   this.floatOnWater(seconds);
  }
 private stepHovercraftInput(seconds:number,driving:boolean,ai:TrafficControls|undefined){
  const state=this.hovercraftDrive!,pad=this.input.pedals,h=this.assets.handling.values;
  const {forwardSpeed,linear}=sampleNativeChassis(this.car.body),f=Math.fround;
  const speedSquared=f(f(f(linear.x*linear.x)+f(linear.y*linear.y))+f(linear.z*linear.z));
  const stopped=this.controlsDisabled&&this.controlled||this.arrestedDriver||this.holdForEntry||pad.automaticallyHandbrake;
  const allowed=!stopped&&pad.engineOn&&!this.drowning;
  const pilot=driving?this.pad.hovercraft:undefined,nativeAI=ai?.native;
  const gas=allowed?(nativeAI?Math.round(Math.max(0,nativeAI.gas)*255):pilot?.gas??pad.accelerate):0;
  const brake=allowed?(nativeAI?Math.round(Math.max(-nativeAI.gas,nativeAI.brake)*255):pilot?.brake??pad.brake):0;
  const leftRight=allowed?(nativeAI?padSteeringAxis(-nativeAI.steerAngle/(h.steeringLock*Math.PI/180)):this.input.steering.steeringAxis):0;
  const controls=hovercraftInput(state.input,{leftRight,upDown:allowed&&driving?padSteeringAxis(pilot?.pitch??this.pad.steerUpDown??0):0,
   gas,brake,handbrake:allowed&&driving&&pad.handbrake,hold:stopped,speedSquared,forwardSpeed,steeringLock:h.steeringLock,timeStep:seconds*50});
  state.input=controls;
  this.input.ai={gas:0,brake:controls.brake,handbrake:stopped,steerAngle:controls.steerAngle};
 }
 private flyHovercraft(seconds:number,engineOn:boolean){
  const state=this.hovercraftDrive!,body=this.car.body,time=Math.fround(seconds*50);
  let {accel,pitch,roll,rudder}=state.input;
  const position=native(body.translation());
  if(this.occupied){const above=heightAboveCeiling(position[2],FLIGHT_MODEL.plane);if(above>0)accel=Math.max(accel-above/25,-1);}
  const {linear,angular,right,forward,direction,centerOfMass,forwardSpeed,rightSpeed}=sampleNativeChassis(body),f=Math.fround;
  this.stepHovercraftVisuals(time,accel,engineOn,forwardSpeed,rightSpeed);
  if(!engineOn)return;
  const speedSquared=f(f(f(linear.x*linear.x)+f(linear.y*linear.y))+f(linear.z*linear.z));
  if(!hovercraftFlightReady(state.propeller,speedSquared))return;
  // The suspension adapter's direction points down along the wheel lines.
  const up:Vec=[-direction.x,-direction.y,-direction.z];
  // A damaged hull pulls to one side, as the fixed-wing wrapper does.
  if(this.occupied&&this.health<250){
   const bank=Math.atan2(right.z,up[2]<0?-Math.hypot(right.x,right.y):Math.hypot(right.x,right.y));
   if(Math.abs(bank)<3*Math.PI/4)roll+=.75;rudder+=.5;if(Math.abs(bank)>Math.PI/2)pitch+=.5;
  }
  const tuple=(v:V3):Vec=>[v.x,v.y,v.z];
  const flight=this.assets.flyingHandling!.values,weather=this.missionCar?undefined:WorldCar.hovercraftWindDir?.(),wind=weather?tuple(weather).map(value=>-value*flight.windMultiplier) as Vec:undefined;
  const flying={moveSpeed:tuple(linear),turnSpeed:tuple(angular),position,right:tuple(right),forward:tuple(forward),up,comWorld:tuple(centerOfMass),
   tailY:this.assets.collision.bounds.min[1],gearStatus:0,allWheelsInAir:false};
  planeFlyingControl(flying,flight,{accel,pitch,roll,rudder},FLIGHT_MODEL.plane,time,{vortex:true,wind});
  const [mx,my,mz]=flying.moveSpeed,[tx,ty,tz]=flying.turnSpeed;
  body.setLinvel({x:mx*50,y:mz*50,z:-my*50},true);body.setAngvel({x:tx*50,y:tz*50,z:-ty*50},true);
 }
 private stepHovercraftVisuals(time:number,accel:number,engineOn:boolean,forwardSpeed=0,rightSpeed=0){
  const state=this.hovercraftDrive!;
  state.propeller=hovercraftPropeller(state.propeller,accel,time,engineOn);
  this.car.stepHovercraftVisuals(state.propeller,time,forwardSpeed,rightSpeed);
 }
  /** CAutomobile::ProcessControl's fake physics (m_nFakePhysics, SkipPhysics) for an abandoned or wrecked car: its
   * move and turn speed, averaged into m_vecForce and m_vecTorque, stay within 0.003 and 0.0009 units a frame (0.006
   * and 0.0015 wrecked) times the timestep, and its speed under 0.005 (0.015), for more than 10 game frames, or it is
   * idle, and physics stops: the speeds are reset and the body sleeps (without gravity, as SkipPhysics keeps it where
   * it stands) until something touches or pushes it. A car being shoved by a ped keeps its physics. */
  private fakeForce={x:0,y:0,z:0};private fakeTorque={x:0,y:0,z:0};private fakeFrames=0;
  /** physicalFlags.bCarriedByRope: a crane's hook holds it. */
  carriedByRope=false;
  private skipPhysics(seconds:number){
   const body=this.car.body;
   // Parked and vacated cars are STATUS_ABANDONED; a car the game or the player drives never skips, nor one a script's
   // ped sits at the wheel of with no drive task (STATUS_PHYSICS): LOWR's and SWEET6's lowriders slept, and the
   // hydraulics CONTROL_CAR_HYDRAULICS worked moved lines under a body that did not step.
   // physicalFlags.bCarriedByRope: on a crane's hook it never rests. Natively the gravity ProcessControl adds is in the
   // speed the fake physics averages, before the rope takes it off; here the rope's speed is all the body has.
   if(this.occupied||this.autopilot||WorldCar.hasDriverPed?.(this)||this.carriedByRope){this.fakeFrames=0;if(body.isSleeping())body.wakeUp();return false;}
   if(body.isSleeping()){this.stepVelocity={x:0,y:0,z:0};this.stepTurn={x:0,y:0,z:0};return true;}
   const v=body.linvel(),w=body.angvel(),f=this.fakeForce,t=this.fakeTorque,ts=50/30;
   f.x=(f.x+v.x/50)/2;f.y=(f.y+v.y/50)/2;f.z=(f.z+v.z/50)/2;t.x=(t.x+w.x/50)/2;t.y=(t.y+w.y/50)/2;t.z=(t.z+w.z/50)/2;
   const [force,torque,moving]=this.wrecked?[.006,.0015,.015]:[.003,.0009,.005];
   const rest=(force*ts)**2>=f.x*f.x+f.y*f.y+f.z*f.z&&(torque*ts)**2>=t.x*t.x+t.y*t.y+t.z*t.z&&Math.hypot(v.x,v.y,v.z)/50<moving&&!this.inWater;
   if(!rest){this.fakeFrames=0;return false;}
   this.fakeFrames+=seconds*30;
   if(this.fakeFrames<=10)return false;
   this.fakeFrames=10;body.setLinvel({x:0,y:0,z:0},false);body.setAngvel({x:0,y:0,z:0},false);body.sleep();
   this.stepVelocity={x:0,y:0,z:0};this.stepTurn={x:0,y:0,z:0};return true;
  }
  /** The tail of CAutomobile::ProcessSuspension: nearly stopped (0.02 units a frame forward, 0.04 unless the player
   * drives) with both wheels of one side hanging and one on the other side down, and not lying too far over, the car
   * is tipped back onto its wheels by ApplyTurnForce(up x side x 0.0025 x turnMass) at the side of its bounds and
   * ApplyMoveForce(-flat right x side x 0.0025 x mass), both doubled for a car the player is not driving. */
  /** ProcessSuspension's spring and damping terms. Under 0.15 units a frame forward, a car with hydraulic geometry and
  * hydraulics fitted springs half as hard again, and one with hydraulics damps at no more than 0.1: the lowrider's
  * bounce. */
 private suspensionTerms(wheel:string){
  const h=this.assets.handling.values;
  let forceLevel=h.suspensionForce*this.hoverForceScale(),damping=h.suspensionDamping;
  if(this.hydraulics&&Math.abs(this.forwardSpeedUnits())<.15){
   if(h.handlingFlags&HANDLING_HYDRAULIC_GEOM)forceLevel*=1.5;
   if(damping>.1)damping=.1;
  }
  return {forceLevel,bias:wheel.startsWith('front')?h.suspensionBias:1-h.suspensionBias,damping};
 }
 /** AddVehicleUpgrade(MI_HYDRAULICS): handlingFlags.bHydraulicInst, with the limits HydraulicControl works out once. */
 fitHydraulics(){
  const h=this.assets.handling.values;if(this.hydraulics||h.handlingFlags&HANDLING_HYDRAULIC_NONE)return;
  const b=this.car.hydraulicBasis();
  this.hydraulics=new NativeHydraulics(hydraulicLimits(h.suspensionUpperLimit,h.suspensionLowerLimit,h.handlingFlags,b.lowestSphereZ,b.wheelZ.frontLeft,b.frontRadius),b.frontRadius);
 }
 /** RemoveVehicleUpgrade(MI_HYDRAULICS) (unreversed): the flag goes, and the suspension is the handling's again. */
 removeHydraulics(){if(!this.hydraulics)return;this.hydraulics=undefined;this.car.restoreSuspensionLines();}
 /** CVehicle::m_nHandlingFlags from the car's handling line. */
 get handlingFlags(){return this.assets.handling.values.handlingFlags;}
 /** CAutomobile::HydraulicControl for the player's car: the lines it asks for set over each wheel's rest height. */
 /** A hydraulic sound for the car's audio entity: AE_SUSPENSION_HYDRAULIC 107, _TRIGGER 109, _ON 110, _OFF 111. */
  onHydraulicSound?:(event:number)=>void;
 /** CONTROL_CAR_HYDRAULICS: hydraulicData.m_aWheelSuspension, each corner's change for the next HydraulicControl step. */
 hydraulicWheels:Record<CarWheel,number>={frontLeft:0,rearLeft:0,frontRight:0,rearRight:0};
 /** CONTROL_CAR_HYDRAULICS sets the corners; RESET_VEHICLE_HYDRAULICS ("makes it sit": the handler is not in the
  * reversed sources) clears them and m_wMiscComponentAngle, the idle stance. */
 setScriptHydraulics(wheels:Record<CarWheel,number>|null){
  if(wheels)requireAsset(Object.values(wheels).every(Number.isFinite),'Invalid hydraulic levels.');
  this.hydraulicWheels=wheels?{...wheels}:{frontLeft:0,rearLeft:0,frontRight:0,rearRight:0};
  if(!wheels&&this.hydraulics)this.hydraulics.angle=0;
 }
 /** CAutomobile::ProcessControl for a car with hydraulics moving under 0.2 units a frame: while the player holds the
  * stick sideways (|left-right| > 50, |up-down| < 50), or a scripted car has both corners of one side raised past
  * 0.5, the roll rate about the car's forward axis is damped each frame, tsf × (0.985^ts / (5 tsf² + 1))^ts − tsf,
  * as a turn force of −that × up × turn mass at a unit to the right (the centre of mass cancels). */
 private hydraulicSettle(dt:number){
  const v=this.car.body.linvel();if(Math.hypot(v.x,v.y,v.z)/50>=.2)return;
  let settle=false;
  if(this.occupied){const s=this.pad.stick;settle=!!s&&Math.abs(s.leftRight)>50&&Math.abs(s.upDown)<50;}
  else if(this.missionCar&&!this.driverless){const w=this.hydraulicWheels;settle=w.frontLeft>.5&&w.rearLeft>.5||w.frontRight>.5&&w.rearRight>.5;}
  if(!settle)return;
  const q=this.car.body.rotation(),forward=new Vector3(0,0,-1).applyQuaternion(new Quaternion(q.x,q.y,q.z,q.w)),w=this.car.body.angvel();
  const ts=dt*50,tsf=(w.x*forward.x+w.y*forward.y+w.z*forward.z)/50;
  const speed=Math.pow(Math.pow(.985,ts)/(tsf*tsf*5+1),ts)*tsf-tsf;
  // ApplyTurnForce(−speed × up × turnMass, right + com): right × up is −forward, so the turn gains speed × forward.
  this.car.body.setAngvel({x:w.x+forward.x*speed*50,y:w.y+forward.y*speed*50,z:w.z+forward.z*speed*50},true);
 }
 /** HydraulicControl runs once a 30 fps game frame (its counter steps per frame); a horn press is taken on its step. */
 private hydraulicClock=0;
 private hydraulicControl(dt:number){
  const hydraulics=this.hydraulics;if(!hydraulics)return;
  this.hydraulicClock+=dt;const due=this.hydraulicClock>=1/30;if(due)this.hydraulicClock%=1/30;
  if(!due&&!this.pad.hornJustDown)return;
  // STATUS_PHYSICS: a mission car a ped drives, whose corners the script sets; the step uses them up.
  const scripted=!this.occupied&&this.missionCar&&!this.driverless?{...this.hydraulicWheels}:undefined;
  if(scripted)this.hydraulicWheels={frontLeft:0,rearLeft:0,frontRight:0,rearRight:0};
  const out=hydraulics.step({player:this.occupied,hornJustDown:this.pad.hornJustDown,stick:this.pad.stick??{leftRight:0,upDown:0},prevSpeed:this.prevSpeed,gas:this.gasPedal,jump:!!this.pad.hydraulicJump,timeStep:50/30,scripted});
  for(const sound of out.sounds)this.onHydraulicSound?.({suspensionHydraulic:107,suspensionTrigger:109,suspensionOn:110,suspensionOff:111}[sound]);
  if(!out.lines)return;
  const b=this.car.hydraulicBasis();
  for(const wheel of NATIVE_CAR_WHEELS){const l=out.lines[wheel];this.car.setSuspensionLine(wheel,b.wheelZ[wheel]+l.upper,l.spring,l.spring+b.frontRadius);}
 }
 /** CAutomobile::BoostJumpControl (0x6A3A60) with perfect handling or the taxi reward, for the player's moving car (squared
  * speed over 0.04 units a frame): a fresh horn press with the front left wheel down lifts it by 0.15 of its mass and
  * pitches its nose up by a hundredth of its turn mass at a unit ahead. Hydraulics take priority. */
 private boostJumpControl(taxiBoost:boolean){
  if(!this.occupied||(!taxiBoost&&!CHEATS.isActive('perfectHandling'))||!this.pad.hornJustDown)return;
  const v=this.car.body.linvel();if((v.x*v.x+v.y*v.y+v.z*v.z)/2500<=.04)return;
  if(!((this.lastCompression?.frontLeft??1)<1))return;
  const r=this.car.body.rotation(),q=new Quaternion(r.x,r.y,r.z,r.w),forward=new Vector3(0,0,-1).applyQuaternion(q),up=new Vector3(0,1,0).applyQuaternion(q);
  // ApplyMoveForce(0, 0, 0.15 m): 0.15 units a frame up. ApplyTurnForce(up × m_fTurnMass/100, forward): the turn speed
  // gains forward × up / 100 radians a frame.
  this.car.body.setLinvel({x:v.x,y:v.y+.15*50,z:v.z},true);
  const w=this.car.body.angvel(),axis=new Vector3().crossVectors(forward,up).multiplyScalar(50/100);
  this.car.body.setAngvel({x:w.x+axis.x,y:w.y+axis.y,z:w.z+axis.z},true);
 }
 /** `frames`: the share of a 30 fps game frame this step covers; the push is once a frame, with no timestep. */
 /** CAutomobile::ProcessAI's mid-air control for the player's car (0x6B4F69): with no wheel touching, the stick turns the
  * car by ApplyTurnForce(dir × stick × k × timestep, CoM + lever), k = 0.0007 (0.0025 for a monster truck) ×
  * min(1, 3000 / turnMass) × turnMass. The handbrake and left/right yaw it about its up axis; left/right with the gas
  * off roll it about its forward axis; up/down with the gas off pitch it. Each stops once that turn speed passes
  * 0.02 a frame the same way. The driving-skill modifier (GetFatAndMuscleModifier) is a stub, taken as 1. */
 private airControl(seconds:number,steer:number,handbrake:boolean){
  if(!this.occupied||this.audio.contactWheels!==0)return;
  const k=(MONSTER_TRUCKS.has(this.modelId)?.0025:.0007)*Math.min(1,3000/this.turnMass)*this.turnMass,ts=seconds*50;
  const r=this.car.body.rotation(),q=new Quaternion(r.x,r.y,r.z,r.w);
  const right=new Vector3(1,0,0).applyQuaternion(q),forward=new Vector3(0,0,-1).applyQuaternion(q),up=new Vector3(0,1,0).applyQuaternion(q);
  const w=this.car.body.angvel(),turn=new Vector3(w.x/50,w.y/50,w.z/50),updown=this.pad.steerUpDown??0,accelerate=!!this.pad.accelerate;
  const apply=(lever:Vector3,force:Vector3)=>{const d=new Vector3().crossVectors(lever,force).divideScalar(this.turnMass);turn.add(d);};
  const pushes=(along:Vector3,stick:number)=>{const dot=turn.dot(along);return dot<.02&&stick<0||dot>-.02&&stick>0;};
  if(handbrake){if(pushes(up,steer))apply(forward,right.clone().multiplyScalar(steer*k*ts));}
  else if(!accelerate){if(pushes(forward,steer))apply(up,right.clone().multiplyScalar(steer*k*ts));}
  if(!accelerate&&pushes(right,updown))apply(forward,up.clone().multiplyScalar(updown*k*ts));
  this.car.body.setAngvel({x:turn.x*50,y:turn.y*50,z:turn.z*50},true);
 }
 private rollOntoWheels(compression:Record<CarWheel,number>,frames=1){
   const r=this.car.body.rotation(),q=new Quaternion(r.x,r.y,r.z,r.w),forward=new Vector3(0,0,-1).applyQuaternion(q),right=new Vector3(1,0,0).applyQuaternion(q),up=new Vector3(0,1,0).applyQuaternion(q);
   const v=this.car.body.linvel(),player=this.occupied,threshold=player?.02:.04,force=(player?.0025:.005)*frames;
   if(Math.abs(v.x*forward.x+v.y*forward.y+v.z*forward.z)/50>=threshold)return;
   const c=compression;let side=0;
   if(c.frontLeft===1&&c.rearLeft===1&&(c.frontRight<1||c.rearRight<1))side=1;
   else if(c.frontRight===1&&c.rearRight===1&&(c.frontLeft<1||c.rearLeft<1))side=-1;
   if(!side)return;
   // CrossProduct(GetForward(), (0, 0, 1)): the level right.
   const flatRight=new Vector3().crossVectors(forward,new Vector3(0,1,0));
   if(Math.abs(flatRight.dot(right))>=.6)return;
   const spin=new Vector3().crossVectors(right.clone().multiplyScalar(this.boundsMaxX),up.clone().multiplyScalar(side*force)),w=this.car.body.angvel();
   this.car.body.setAngvel({x:w.x+spin.x*50,y:w.y+spin.y*50,z:w.z+spin.z*50},true);
   this.car.body.setLinvel({x:v.x-flatRight.x*force*side*50,y:v.y-flatRight.y*force*side*50,z:v.z-flatRight.z*force*side*50},true);
  }
  /** CPad::DisablePlayerControls, which the host sets from the script's SET_PLAYER_CONTROL. */
  controlsDisabled=false;
  /** vehicleFlags.bAudioChangingGear, read from the engine sound (the host's hook) and cleared every step. */
  takeAudioChangingGear?:()=>boolean;
  /** Whether the camera is the first-person one, which the kick skips. */
  firstPersonCamera=false;
  /** CAutomobile::ProcessControl: the engine sound changing gear under more than 0.4 gas, under 0.1 brake and above 0.15
   * units a frame forward lifts the player's nose, ApplyTurnForce(up x -0.008 x min(turnMass, 2500)) one unit behind
   * the centre, while a front and a rear wheel are down. */
  private gearChangeKick(pedals:{gas:number;brake:number},contacts:Record<string,number>){
   const changing=this.takeAudioChangingGear?.()??false;
   if(!changing||!this.occupied||this.firstPersonCamera||pedals.gas<=.4||pedals.brake>=.1||this.forwardSpeedUnits()<=.15)return;
   if(!((contacts.frontLeft>0||contacts.frontRight>0)&&(contacts.rearLeft>0||contacts.rearRight>0)))return;
   const r=this.car.body.rotation(),q=new Quaternion(r.x,r.y,r.z,r.w),forward=new Vector3(0,0,-1).applyQuaternion(q),up=new Vector3(0,1,0).applyQuaternion(q);
   const k=-.008*Math.min(this.turnMass,2500)/this.turnMass,spin=new Vector3().crossVectors(forward.clone().multiplyScalar(-1),up.clone().multiplyScalar(k)),w=this.car.body.angvel();
   this.car.body.setAngvel({x:w.x+spin.x*50,y:w.y+spin.y*50,z:w.z+spin.z*50},true);
  }
  /** DidAnyWheelTouchGroundPrev: whether a wheel line touched last step. */
  private wheelTouchedGround=false;
  /** CAutomobile::ProcessControl (0x6B32EF): with no gas and every move-speed axis under 0.0045 units a frame, a car
   * that had a wheel down and is not afloat (the Vortex excepted) comes to rest, its yaw rate cleared. The reference
   * waits out damage from the player only; the browser keeps no damage source, so any fresh damage waits. */
  private comeToRest(){
   const v=this.car.body.linvel(),still=.0045*50;
   if(!(this.gasPedal===0||this.wrecked)||Math.abs(v.x)>=still||Math.abs(v.y)>=still||Math.abs(v.z)>=still)return;
   if(this.damageIntensity>0||this.inWater||!this.wheelTouchedGround||this.modelId===MODEL_VORTEX)return;
   const w=this.car.body.angvel();this.car.body.setLinvel({x:0,y:0,z:0},true);this.car.body.setAngvel({x:w.x,y:0,z:w.z},true);
  }
  /** CAutomobile::ProcessBuoyancy for cars over WATER.DAT surfaces. A car falls at native gravity (ApplyGravity's 0.008
   * a step, NativeVehicleForces), so the buoyancy is native too: scaled for 9.81 it held a car at half its lift and
   * sank it. */
  private floatOnWater(dt:number){
   // cBuoyancy asks GetWaterLevel at the body's own height with its bTouchingWater (iOS 0x10045f9f0), so
   // limited-depth water far over it, or water far under it, is none.
   const hook=this.waterLevel;if(!hook){this.inWater=this.drowning=false;return;}
   const waterHeight=this.car.body.translation().y,level=(x:number,y:number)=>hook(x,y,waterHeight,this.water.touching);
   if(!this.assets.handling||!this.assets.collision)return;
   const p=this.car.body.translation(),q=this.car.body.rotation(),v=this.car.body.linvel(),w=this.car.body.angvel(),h=this.assets.handling.values;
   if(this.assets.handling.buoyancy===undefined||this.water.buoyancy===0&&!this.water.touching)this.water.buoyancy=this.assets.handling.buoyancy??0;
   const axis=(x:number,y:number,z:number)=>{const a=rotate(q,{x,y,z});return native(a);};
   const b=this.assets.collision.bounds;
   const state:NativeBuoyancyBody={position:native(p),right:axis(1,0,0),forward:axis(0,0,-1),up:axis(0,1,0),boundsMin:[...b.min] as NativeVec,boundsMax:[...b.max] as NativeVec,modelId:this.modelId,heli:false,anyWheelOffGround:this.wheelGround.some(g=>!g),touchingWater:this.water.touching,mass:h.mass,turnMass:h.turnMass,centerOfMass:[h.centerOfMassX,h.centerOfMassY,h.centerOfMassZ],heavy:this.heavy,buoyancyConstant:this.water.buoyancy,moveSpeed:native({x:v.x/50,y:v.y/50,z:v.z/50}),turnSpeed:native({x:w.x/50,y:w.y/50,z:w.z/50})};
   state.drowning=this.drowning;state.hovers=this.modelId===MODEL_VORTEX&&this.occupied;
   const rotor:Parameters<typeof applyNativeBuoyancy>[3]={rotorSpeed:0,initialBuoyancy:this.assets.handling.buoyancy??0},moveSpeed=[...state.moveSpeed] as NativeVec;
   const result=applyNativeBuoyancy(state,level,dt*50,rotor,1);
   this.splashClock+=dt;
   if(rotor.sample&&this.splashClock>=1/30){
    this.splashClock%=1/30;
    for(const edge of nativeBuoyancySplashEdges(rotor.sample)){const particles=nativeSplashParticles({...state,moveSpeed},edge.from,edge.to);if(particles){this.splashes.push(...particles);this.splashReport=moveSpeed;}}
   }
   const hovering=!!state.hovers&&state.up[2]>.3;
   this.water.touching=state.touchingWater;this.water.buoyancy=state.buoyancyConstant;this.inWater=result.inWater;this.drowning=result.drowning;
   if(!result.inWater)return;
   if(result.drowning&&this.occupied&&this.sim.player.health>0)this.sim.handlePlayerBreath(dt);
   const [mx,my,mz]=state.moveSpeed,[tx,ty,tz]=state.turnSpeed;
   this.car.body.setLinvel({x:mx*50,y:mz*50,z:-my*50},true);this.car.body.setAngvel({x:tx*50,y:tz*50,z:-ty*50},true);
   if(result.blowUp&&this.health>0&&!hovering){this.health=0;this.blowUp();}
  }
 /** CAutomobile::ProcessControl wheel-spin audio rate. WHEELSPIN_* constants (0x8D3498-0x8D34A4) use reVC's 1, 10, 0.95 and 0.7. */
 private updateAudioState(timeStep:number,counts:Record<string,number>,states:Record<string,string>,pedals:{gas:number;brake:number;handbrake:boolean}){
  const a=this.audio,drive=this.assets.handling.values.driveType;let rate=0,contact=0,driveOnGround=0;
  NATIVE_CAR_WHEELS.forEach((wheel,i)=>{
   const front=wheel.startsWith('front'),count=counts[wheel]??0,driven=drive==='4'||front&&drive==='F'||!front&&drive==='R';
   a.counts[i]=count;a.states[i]=(states[wheel]??'normal') as typeof a.states[number];
   if(count>0){contact++;if(driven)driveOnGround++;}
   if(count<=0&&Math.abs(pedals.gas)>.5&&(front?drive!=='R':drive!=='F'))rate+=10;else if(a.states[i]==='spinning')rate+=1;
  });
  rate*=drive==='4'?.25:.5;
  const k=Math.pow(rate>=a.spinForAudio?.95:.7,timeStep);a.spinForAudio=a.spinForAudio*k+(1-k)*rate;
  a.driveOnGroundLastFrame=a.driveOnGround;a.driveOnGround=driveOnGround;a.contactWheels=contact;
  a.brakePedal=pedals.brake;a.handbrake=pedals.handbrake;a.accelerate=this.input.pedals.accelerate/255;a.brake=this.input.pedals.brake/255;
 }
  /** Physics and rendering stay active within this distance of the player. */
  activeRadius=100;
  /** A driver finishing a parking maneuver uses physics while the collision under the car is in memory. */
  parkingManeuver=false;
  /** The parking AI has shut down the engine and is waiting for the car to stop so its driver can get out. */
  parkingBrake=false;
  /** Native STATUS_GHOST uses the active autopilot link's road height while the car is outside the physics window. */
  scriptGhostRoad?:number;
  needsGhostRoad(){
   if(!this.missionCar||this.controlled||this.frozen||this.wrecked||this.waitingForCollision||this.settleSpawnGround||this.holdForEntry||this.driverOut||this.driverDead||!this.car.body.isDynamic())return false;
   const p=this.car.body.translation();
   return !this.inActiveRange()||this.sim.collisionLoaded?.(p.x,p.z)===false;
  }
  trainCollisionActive?:(car:WorldCar,position:{x:number;z:number})=>boolean;
  private beyondRange=false;
  /** Whether the last step found the car within its active range. */
  private wasNearby=true;
  /** The player's physics range with 5 units of hysteresis, or a train's loaded collision neighbourhood. */
  inActiveRange(){
   const p=this.sim.worldFocus,b=this.car.body.translation();
   if(this.sim.playerHeld&&this.sim.holdVehicleForScene?.(b,this.playersVehicle))return false;
   const d=Math.hypot(p.x-b.x,p.y-b.y,p.z-b.z);
   if(this.beyondRange){if(d<this.activeRadius-5)this.beyondRange=false;}else if(d>=this.activeRadius)this.beyondRange=true;
   return this.controlled||!this.beyondRange||(this.parkingManeuver&&(this.sim.collisionLoaded?.(b.x,b.z)??true))||this.trainCollisionActive?.(this,b)===true;
  }
  /** ProcessSuspension for the Vortex: the spring force level grows by a quarter of the throttle (CPlane's
   * m_fAccelerationBreakStatus); every other car keeps its handling value. */
  private hoverForceScale(){return 1+Math.abs(this.hovercraftDrive?.input.accel??0)*.25;}
  /** CWeather::WetRoads. */
  wetRoads=0;
  /** CVehicle::ms_fRailTrackResistance (nativeSoftGround's railTrackResistance). */
  get railTrackResistance(){return railTrackResistance.value;}
  /** CAutomobile autoFlags.bIsBoggedDownInSand and the EXTRA_HANDLING_WHEELS_TOUCHING_SAND flag of the last step. */
  boggedDownInSand=false;touchingSand=false;
  /** CAutomobile::DoSoftGroundResistance: sand drags the planar move speed down each step (rail tracks likewise). */
  private softGround(seconds:number){
   let sand=false,rail=false;
   for(const g of this.wheelGround){if(!g)continue;if(this.surfaces.get(g.material)?.adhesionGroup==='SAND')sand=true;else if(g.material===178)rail=true;}
   const v=this.car.body.linvel(),axes=this.axes();
   const r=softGroundResistance({moveSpeed:{x:v.x/50,y:-v.z/50,z:v.y/50},up:{x:axes.up[0],y:axes.up[1],z:axes.up[2]},modelId:this.modelId,handlingFlags:this.assets.handling.values.handlingFlags,wetRoads:this.wetRoads,timeStep:seconds*50,touchingSand:sand,touchingRailTrack:rail,railTrackResistance:this.railTrackResistance});
   this.boggedDownInSand=r.boggedDown;this.touchingSand=r.touchingSand;
   if(r.delta)this.car.body.setLinvel({x:v.x+r.delta.x*50,y:v.y+r.delta.z*50,z:v.z-r.delta.y*50},true);
  }
  /** Native-coordinate WATER.DAT height query (shared with aircraft). */
  waterLevel?:(x:number,y:number,z?:number,touchingWater?:boolean,normal?:number[])=>number|undefined;
  private water={touching:false,buoyancy:0};inWater=false;drowning=false;
  /** autoFlags.bWaterTight (SET_CAR_WATERTIGHT): the peds sat in it do not drown when it goes under; the player still does. */
  waterTight=false;
  /** cBuoyancy::AddSplashParticles spray waiting for the FX system, and the move speed of the last splash reported to the audio engine. */
  /** dmgDrawCarCollidingParticles' request from the last crash (browser frame): where it hit and how hard; WorldFx
   * drains it once. */
  collisionFx?:{position:V3;force:number};
  readonly splashes:{position:NativeVec;velocity:NativeVec}[]=[];splashReport?:NativeVec;private splashClock=0;
 /** The assigned bEngineOn value. Traffic and recorded hovercraft can start with an implicit engine state. */
 private engineState?:boolean;
 get engineRunning(){
  return this.engineState??(this.controlled||!!this.autopilot||
   !!this.hovercraftDrive&&usesRecordingMotion(this.car.body,this.recordingSlot));
 }
 set engineRunning(on:boolean){this.engineState=on;}
 /** Live engine state shared by propulsion and vehicle audio. */
 get engineOn(){return !this.wrecked&&!this.engineBroken&&!this.parkingBrake&&!(this.hovercraftDrive&&this.drowning)&&this.engineRunning;}
 /** FREEZE_CAR_POSITION: physicalFlags.bDontApplySpeed, the body held where it is. */
 frozen=false;
 /** APPLY_FORCE_TO_CAR uses the effective mass at the COM-relative application point. */
 applyScriptForce(force:{x:number;y:number;z:number},offset:{x:number;y:number;z:number},basis?:ScriptVehicleForceBasis){
  applyScriptVehicleForce(this.car.body,this.mass,this.turnMass,force,offset,basis);
 }
 /** m_bIsStaticWaitingForCollision: CreateCarForScript sets it on a mission car, which stands static until
  * CColStore::HasCollisionLoaded for its spot; here, until fixed ground (or water) is under it, asked twice a second.
  * `reground` puts it on the surface when the collision arrives (for example a remote-control spawn or an impound).
  * `from` starts that search at a specified height. A deferred CREATE_CAR uses its own full-column lookup. */
 waitingForCollision=false;
 settleSpawnGround?:()=>boolean;
 private collisionWait:{seconds:number;reground:boolean;evenOccupied:boolean;from?:number}={seconds:0,reground:false,evenOccupied:false};
 /** `evenOccupied`: the car waits with the player in it too (a script moved it); otherwise the player taking the
  * wheel ends the wait. */
 waitForCollision(reground:boolean,evenOccupied=false,from?:number){this.waitingForCollision=true;this.collisionWait={seconds:0,reground,evenOccupied,from};}
 private collisionArrived(seconds:number,checkNow=false){
  const w=this.collisionWait;w.seconds-=seconds;if(w.seconds>0&&!checkNow)return false;w.seconds=.5;
  const p=this.car.body.translation(),top=w.from??(w.reground?1000:p.y+2);
  // Its area's collision first (CColStore::HasCollisionLoaded): a fixed collider far under a spot not streamed in yet
  // (Sweet's car outside while CJ is in the pizza place's interior) is not the ground there.
  if(!(this.sim.collisionLoaded?.(p.x,p.z)??true))return false;
  const hit=this.sim.world.castRay(new RAPIER.Ray({x:p.x,y:top,z:p.z},{x:0,y:-1,z:0}),w.reground&&w.from===undefined?2000:500,true,RAPIER.QueryFilterFlags.ONLY_FIXED);
  const water=this.waterLevel?.(p.x,-p.z);
  if(!hit&&water===undefined)return false;
  if(w.reground){
   const ground=Math.max(hit?top-hit.timeOfImpact:-Infinity,water??-Infinity);
   this.car.body.setTranslation({x:p.x,y:ground-this.assets.collision.bounds.min[2],z:p.z},true);
   this.car.body.setLinvel({x:0,y:0,z:0},true);this.car.body.setAngvel({x:0,y:0,z:0},true);
  }else if(hit){
   // Set down with its underside a little under the surface (a script's point at a kerb), the game's suspension lines,
   // which start above the wheels, push it up; the browser's would start under the surface, so it is set on it.
   const ground=top-hit.timeOfImpact,bottom=p.y+this.assets.collision.bounds.min[2];
   if(ground>bottom&&ground-bottom<WAITING_CAR_LIFT_LIMIT)this.car.body.setTranslation({x:p.x,y:ground-this.assets.collision.bounds.min[2],z:p.z},true);
  }
  return true;
 }
 /** CVehicle::RemoveDriver's STATUS_ABANDONED: a car its driver left (stepped, jumped, crawled or was dragged out). */
 driverless=false;
 /** Whether a script's ped sits at the car's wheel, which the host knows (its riders). */
 static hasDriverPed?:(car:WorldCar)=>boolean;
 /** STATUS_ABANDONED: nobody drives it. CCarGenerator, CCheat::VehicleCheat and CCarCtrl::CreateCarForScript create cars
  * so, and CVehicle::RemoveDriver sets it whenever a driver gets out (driverless for the player's exits, driverOut for
  * a ped's). */
 get abandoned(){return this.driverless||this.driverOut&&!this.driverLeaving;}
 /** An NPC driver is still playing his get-out clip: CVehicle::RemoveDriver runs at CTaskSimpleCarSetPedOut, when he
  * is out, so until then the car is not abandoned. */
 driverLeaving=false;
 /** The AI driver in the seat has died there (CTaskComplexDieInCar's dead-in-seat branch): pulled out, he is a corpse. */
 driverDead=false;
 /** PrepareVehicleForPedEnter: the NPC driver stops while someone lines up with the car. */
 holdForEntry=false;
 /** The NPC driver was dragged out or left; the car keeps no autopilot. */
 driverOut=false;
 /** CAutomobile::VehicleDamage reads the strongest contact's record, including its source, point and COL piece. */
 private collisionDamage(impact:VehicleContactImpact|undefined){
  this.damageIntensity=impact?.intensity??0;
  if(!impact)return;
  // CAutomobile::VehicleDamage returns at once for a car that cannot be damaged, and a collision-proof one takes
  // nothing from a crash.
  if(!this.canBeDamaged||this.proofs?.collision)return;
  // The player's own car (STATUS_PLAYER): iOS ScalePlayerVehicleDamage (0x100477f94) takes the intensity to 0.95 (0.42
  // at 100% progress, a quarter of that in strap3) where PC halved it only at 100%, before the threshold, the shake,
  // the panels and the health loss all read it.
  const intensity=this.occupied?playerVehicleDamage(impact.intensity):impact.intensity;
  const q=this.car.body.rotation();
  if(this.noUpsideDownDamage&&!this.occupied&&1-2*(q.x*q.x+q.z*q.z)<0)return;
  if(intensity<=this.mass/1500*25)return;
  const v=this.car.body.linvel(),{point,normal:direction,collider,other}=impact;
  const up={x:2*(q.x*q.y-q.w*q.z),y:1-2*(q.x*q.x+q.z*q.z),z:2*(q.y*q.z+q.w*q.x)},right={x:1-2*(q.y*q.y+q.z*q.z),y:2*(q.x*q.y+q.w*q.z),z:2*(q.x*q.z-q.w*q.y)};
  const piece=this.pieceOf(collider.handle)??COLLISION_COMPONENT.default,parent=other.parent(),handle=parent?.handle;
  const player=this.playerVehicle?.(),playerBike=this.playerBikeBody?.();
  const damager=handle===undefined?undefined:this.otherCar?.(handle)??this.otherTrain?.(handle);
  const rammedByPlayer=handle!==undefined&&(player!==this&&handle===player?.car.body.handle||handle===playerBike);
  // VehicleDamage (iOS 0x10043f9f0–0x10043fa74) checks the incoming
  // normal even for a wall. Only a non-mission physics driver responds.
  if(this.onHeadOnCollision&&!this.missionCar&&!this.controlled&&!this.driverOut&&this.autopilot&&
   Math.fround(intensity/this.mass)>Math.fround(.1)){
   const forward=rotate(q,{x:0,y:0,z:-1});
   if(Math.fround(forward.dot(direction))<Math.fround(-.4))this.onHeadOnCollision();
  }
  // A crash with another vehicle leaves it as the damager, by WEAPON_RAMMEDBYCAR (49).
  const rammer=damager??(rammedByPlayer?player:undefined);
  if(rammer){this.lastWeaponDamage=49;this.lastDamagedBy={car:rammer};}
  // CPhysical::ApplyCollision: under the float-away cheat a vehicle the player's vehicle hits loses its gravity.
  if(rammedByPlayer&&CHEATS.isActive('carsFloatAway')&&this.input.gravity)this.input.gravity.applyGravity=false;
  // Hits from below by buildings (ground) do not damage: DotProduct(direction, up) > 0.6.
  if(!damager&&(!parent||parent.isFixed())&&direction.x*up.x+direction.y*up.y+direction.z*up.z>.6)return;
  // dmgDrawCarCollidingParticles: sparks, a puff of smoke and paint chips at the hit when the car moves faster than
  // √(0.02/50) units a frame.
  if((v.x**2+v.y**2+v.z**2)/2500>.02/50)this.collisionFx={position:{...point},force:intensity};
  const p=this.car.body.translation(),localDir=((point.x-p.x)*right.x+(point.y-p.y)*right.y+(point.z-p.z)*right.z)/this.boundsMaxX,dirDotRight=direction.x*right.x+direction.y*right.y+direction.z*right.z;
  // A cop car the player's car rams while going at least as fast, and faster than 0.1 units a frame, gives him a star.
  if(rammedByPlayer&&player&&LAW_ENFORCEMENT_MODELS.has(this.modelId)&&!this.abandoned){
   const pv=player.car.body.linvel(),mine=v,theirs=(pv.x**2+pv.y**2+pv.z**2)/2500;
   if(theirs>=(mine.x**2+mine.y**2+mine.z**2)/2500&&theirs>.01)WorldCar.onPlayerRammedLaw?.();
  }
  // 0x6A7A6E: the player's car shakes his pad over 50, at min(250, intensity / mass × 800 + 100) for 40000 over that
  // in ms, held off 2 s.
  {const shake=this.occupied?crashShake(intensity,this.mass):undefined;if(shake)WorldCar.onPlayerCarShake?.(shake.time,shake.frequency,shake.delayMs);}
  // Panels and doors take the hit unless the car is on its roof and moving slower than √0.3 units a frame.
  if(this.canBeVisiblyDamaged&&(up.y>0||(v.x**2+v.y**2+v.z**2)/2500>.3))this.applyComponents(applyCollisionComponents(this.damageState,piece,intensity,this.mass,{localDir,dirDotRight,van:!!(this.modelFlags&MODEL_FLAG.van)},Math.random));
  const previous=this.health;
  const models={modelId:this.modelId,damagerModelId:damager?.modelId};
  if(this.onCollisionDamage){const raw=collisionHealthLossRaw({intensity,mass:this.mass,collisionDamageMultiplier:this.collisionDamageMultiplier,...models,damagerIsPlayer:rammedByPlayer});if(raw>0)this.onCollisionDamage(raw,rammedByPlayer);}
  this.health=Math.max(0,this.health-collisionHealthLoss({intensity,mass:this.mass,collisionDamageMultiplier:this.collisionDamageMultiplier,playerVehicle:this.playersVehicle,hitByPlayerVehicle:rammedByPlayer,...models,takeLessDamage:this.takeLessDamage}));
  // CAutomobile::VehicleDamage: the smash n boom cheat blows up whatever the player's vehicle hits. Otherwise a
  // crash-killed car stays at 1 health to burn, unless any Rhino killed it and it is not the player's own car.
  if(CHEATS.isActive('smashNBoom')&&rammedByPlayer){this.blowUp();return;}
  // Only a car that had health left is held at 1; one already drained (on its roof, say) stays at nothing.
  if(this.health<=0&&Math.trunc(previous)>0){this.health=1;const rhino=rammedByPlayer?player?.modelId===432:damager?.modelId===432;if(rhino&&!this.occupied)this.blowUp();}
 }
 /** SetWantedLevelNoDrop(1) for the player, when his car rams a manned law car (the host wires the law). */
 static onPlayerRammedLaw?:()=>void;
 /** CVehicle::InflictDamage's end: the player's ped harmed a law enforcer. */
 static onPlayerDamagedLaw?:()=>void;
 /** CPad::StartShake for the player's pad from his car's crash: time (ms), frequency and the delay before a weaker one. */
 static onPlayerCarShake?:(time:number,frequency:number,delayMs:number)=>void;
 /** CAutomobile::ProcessControl's road shake inputs for the player's car (nativePadShakes' roadShake): the greatest
  * compression jump, the roughest touching wheel's roughness × 0.1, the speed (a frame), the mass and the frames. */
 static onRoadShake?:(suspension:number,roughness:number,speed:number,mass:number,timeStep:number)=>void;
 private roadShake(previous:Record<CarWheel,number>,compression:Record<CarWheel,number>,timeStep:number){
  if(!WorldCar.onRoadShake)return;
  const v=this.car.body.linvel(),speedSq=(v.x**2+v.y**2+v.z**2)/2500;let suspension=0,roughness=0;
  for(const wheel of NATIVE_CAR_WHEELS){const change=previous[wheel]-compression[wheel];if(change>.3&&!this.touchingSand&&speedSq>.04)suspension=Math.max(suspension,change);}
  for(const ground of this.wheelGround)if(ground)roughness=Math.max(roughness,(this.surfaces.get(ground.material)?.values.roughness??0)*.1);
  if(!this.touchingSand&&(suspension>0||roughness>0))WorldCar.onRoadShake(suspension,roughness,Math.sqrt(speedSq),this.mass,timeStep);
 }
 /** The player's flipped-car count (CPlayerInfo::m_nUpsideDownCounter) and its 32-frame clock. */
 upsideDownCounter=0;private upsideDownClock=0;
 /** A flipped car burns. CAutomobile::VehicleDamage takes 4 health per 1/50 s frame from any upside-down
  * car that is not the player's, so it catches fire and blows up. CPlayerInfo::Process, which handles the
  * player's own car, is a retail stub; its Vice City ancestor (reVC, PlayerInfo.cpp) checks every 32
  * frames at 30 fps, adds 2 for a car on its roof or 1 on its side while it is slower than 0.05 units per
  * frame and out of water, clears the count otherwise, and past 6 caps health at 249, just below burning. */
 private upsideDownDamage(seconds:number){
  if(this.wrecked||!this.car.body.isEnabled()||!this.canBeDamaged)return;
  const q=this.car.body.rotation(),upY=1-2*(q.x*q.x+q.z*q.z);
  if(!this.playersVehicle){this.upsideDownCounter=0;this.upsideDownClock=0;if(upY<0&&!this.noUpsideDownDamage)this.health=Math.max(0,this.health-4*seconds*50);return;}
  this.upsideDownClock+=seconds;if(this.upsideDownClock<32/30)return;this.upsideDownClock-=32/30;
  const v=this.car.body.linvel(),speed=Math.hypot(v.x,v.y,v.z)/50;
  if(upY<0&&speed<.05&&!this.inWater)this.upsideDownCounter+=upY<-.5?2:1;else this.upsideDownCounter=0;
  if(this.upsideDownCounter>6)this.health=Math.min(this.health,249);
 }
 /** CAutomobile::ProcessSwingingDoor and CBouncingPanel::ProcessPanel from the previous step's move and turn speeds. */
 private processComponents(seconds:number){
  const body=this.car.body,linear=body.linvel(),angular=body.angvel(),previous=this.previousMotion;
  this.previousMotion={linear:{...linear},angular:{...angular}};
  if(!previous||!body.isEnabled())return;
  const timeStep=seconds*50,axes=this.axes(),move=native(linear),forwardSpeed=(move[0]*axes.forward[0]+move[1]*axes.forward[1]+move[2]*axes.forward[2])/50;
  const pointDelta=(offset:Vector3):Vec=>{
   const now=new Vector3(angular.x,angular.y,angular.z).cross(offset).add(linear as Vector3),old=new Vector3(previous.angular.x,previous.angular.y,previous.angular.z).cross(offset).add(previous.linear as Vector3);
   return native({x:(now.x-old.x)/50,y:(now.y-old.y)/50,z:(now.z-old.z)/50});
  };
  for(let i=0;i<this.doors.length;i++){
   const position=this.car.doorPosition(i);if(!position||this.doorMissing(i))continue;
   const door=this.doors[i],state=this.damageState.doors[i],closedStatus=state===DAMSTATE.ok||state===DAMSTATE.damaged;
   // CAutomobile::ProcessOpenDoor: a shut door only swings open on a hard hit to the player's car or one under
   // physics (a driven car, not a parked or abandoned one), and never on a locked car (CanDoorsBeDamaged).
   const physics=this.occupied||!!this.autopilot&&!this.driverOut;
   if(closedStatus&&(this.damageIntensity<=100||i===DOOR.bonnet||!physics))continue;
   const delta=pointDelta(this.worldOffset(position));
   if(closedStatus&&!this.locked&&door.processImpact(delta,axes,Math.random))this.setDoorOpen(i);
   if(!(this.damageState.doors[i]===DAMSTATE.opened||this.damageState.doors[i]===DAMSTATE.openedDamaged))continue;
   if(i===DOOR.bonnet&&(door.dirn&0x0f)===1)door.angVel+=Math.sin(door.angle+.1)*.05*forwardSpeed*timeStep;
   if(door.process(delta,axes,timeStep)){this.setDoorClosed(i);this.onDoorEvent?.('close',i);}
   this.car.setDoorAngle(i,door.axis,door.angle);
   // A bonnet that hits its open stop while the car moves forward faster than 0.4 units/frame tears off.
   if(i===DOOR.bonnet&&door.hitOpenStop&&forwardSpeed>.4)this.tearOffBonnet();
  }
  for(const panel of this.panels){
   const position=this.car.nativeFramePosition(panel.frame);if(!position)continue;
   const delta=pointDelta(this.worldOffset(position)),local:Vec=[delta[0]*axes.right[0]+delta[1]*axes.right[1]+delta[2]*axes.right[2],delta[0]*axes.forward[0]+delta[1]*axes.forward[1]+delta[2]*axes.forward[2],delta[0]*axes.up[0]+delta[1]*axes.up[1]+delta[2]*axes.up[2]];
   this.car.setFrameBasis(panel.frame,panel.process(local,timeStep));
  }
 }
 /** CPhysical::m_nNumEntitiesCollided: entities this car touched during the last step, wheels included. */
 entitiesCollided=0;
 /** Seconds since the body last touched another entity (from CPhysical::m_nLastCollisionTime). */
 collisionAge=Infinity;
 /** Half the box the AI's ped scan used this frame: 14 when FindMaximumSpeedForThisCarInTraffic ran (else ScanForPedDanger's 11). */
 pedDangerScan?:number;
 /** CVehicle::InflictDamage's random tyre burst (iOS 0x1004781b4) for an AI ped's round on the body that came up
  * (aiTyreBurstChance): the tyre in the hit point's quadrant across the ground, front or rear by the car's forward
  * and left or right by its right, with BurstTyre's kick. `point` is in the renderer's frame. */
 burstTyreAt(point:V3){
  const t=this.car.body.translation(),d=native({x:point.x-t.x,y:point.y-t.y,z:point.z-t.z}),{right,forward}=this.axes();
  const ahead=d[0]*forward[0]+d[1]*forward[1],side=d[0]*right[0]+d[1]*right[1];
  // eCarWheel: front left 0, rear left 1, front right 2, rear right 3.
  return this.burstTyre(ahead>0?(side>0?2:0):(side>0?3:1),true,'ped');
 }
 /** CAutomobile::BurstTyre (0x6A32B0) for an eCarWheel index. */
 onTyreBurst?:()=>void;
 /** CWeapon::DoBulletImpact's CEventVehicleDamageWeapon: a ped's bullet burst a tyre (the occupants hear it). */
 onTyreShot?:(shooter:'player'|'ped')=>void;
 /** CVehicle::InflictDamage's CEventVehicleDamageWeapon on the occupants of a car a ped's weapon harmed and left with health. */
 onWeaponDamage?:(shooter:'player'|'ped')=>void;
 burstTyre(wheel:number,physicalEffect=true,shotBy?:'player'|'ped'){
  if(this.modelId===432||this.wrecked||this.tyresDontBurst)return false;
  if(this.damageState.wheels[wheel])return false;
  this.damageState.wheels[wheel]=1;this.onTyreBurst?.();if(shotBy)this.onTyreShot?.(shotBy);
  if(physicalEffect){
   // ApplyMoveForce(right x rand(-0.03, 0.03) x mass), ApplyTurnForce(right x rand(-0.03, 0.03) x turnMass, forward).
   const body=this.car.body,r=body.rotation(),q=new Quaternion(r.x,r.y,r.z,r.w);
   const right=new Vector3(1,0,0).applyQuaternion(q),forward=new Vector3(0,0,-1).applyQuaternion(q);
   const move=(Math.random()*2-1)*.03,turn=(Math.random()*2-1)*.03;
   const v=body.linvel(),w=body.angvel(),spin=new Vector3().crossVectors(forward,right.clone().multiplyScalar(turn));
   body.setLinvel({x:v.x+right.x*move*50,y:v.y+right.y*move*50,z:v.z+right.z*move*50},true);
   body.setAngvel({x:w.x+spin.x*50,y:w.y+spin.y*50,z:w.z+spin.z*50},true);
  }
  return true;
 }
 /** Speed along the car's forward axis in native units per frame. */
 private forwardSpeedUnits(){
  const r=this.car.body.rotation(),forward=new Vector3(0,0,-1).applyQuaternion(new Quaternion(r.x,r.y,r.z,r.w)),v=this.car.body.linvel();
  return (v.x*forward.x+v.y*forward.y+v.z*forward.z)/50;
 }
 /** CAutomobile::SetUpWheelColModel (0x6A3060): a sphere of half the IDE wheel size at each wheel
  * frame, with the wheel piece; bullets test these so tyres can be shot. Renderer frame. */
 wheelSpheres(){
  const out:{wheel:number;center:Vector3;radius:number}[]=[];
  const front=(this.assets.vehicle.frontWheelSize??.7)/2,rear=(this.assets.vehicle.rearWheelSize??.7)/2;
  for(const [name,wheel,radius] of [['wheel_lf_dummy',0,front],['wheel_lb_dummy',1,rear],['wheel_rf_dummy',2,front],['wheel_rb_dummy',3,rear]] as const){
   const center=this.car.frameWorldPosition(name);if(center)out.push({wheel,center,radius});
  }
  return out;
 }
 /** CTrailer's support legs (nativeTrailerSupport) and how far out they are (m_fTrailerTowedRatio); none on other
  * vehicles and the baggage trailers. */
 private trailerLegs?:{lines:[TrailerSupportLine,TrailerSupportLine];extension:number};
 /** CTrailer::ProcessControl's leg travel and ProcessSuspension's support springs, after the wheels' own pass. A leg's
  * line meets only the map and its fixed objects (CTrailer::ProcessEntityCollision drops the lines against peds and
  * vehicles). */
 private stepTrailerLegs(seconds:number,wheels:ReturnType<WorldCar['car']['stepPlayer']>){
  const legs=this.trailerLegs;if(!legs)return;
  const timeStep=seconds*50,towed=!!this.towingVehicle;legs.extension=stepTrailerSupportExtension(legs.extension,towed,timeStep);
  const body=this.car.body,p=body.translation(),r=body.rotation(),q=new Quaternion(r.x,r.y,r.z,r.w),chassis=sampleNativeChassis(body);
  const world=(v:{x:number;y:number;z:number})=>new Vector3(v.x,v.z,-v.y).applyQuaternion(q).add(p as Vector3);
  const native=(v:{x:number;y:number;z:number})=>({x:Math.fround(v.x),y:Math.fround(-v.z),z:Math.fround(v.y)});
  const contacts=legs.lines.map(line=>{
   const a=world(line.start),b=world(line.end),length=a.distanceTo(b);if(!(length>0))return undefined;
   const d=b.clone().sub(a).divideScalar(length);
   const hit=this.sim.world.castRayAndGetNormal(new RAPIER.Ray(a,d),length,true,RAPIER.QueryFilterFlags.ONLY_FIXED|RAPIER.QueryFilterFlags.EXCLUDE_SENSORS);
   if(!hit)return undefined;
   const at=a.clone().addScaledVector(d,hit.timeOfImpact);
   return {share:hit.timeOfImpact/length,point:native({x:at.x-p.x,y:at.y-p.y,z:at.z-p.z}),normal:native(hit.normal)};
  });
  const reach=trailerLegReach(legs.extension,towed);
  applyNativeWheelDeltas(body,stepTrailerSupport({linear:chassis.linear,angular:chassis.angular,centerOfMass:chassis.centerOfMass,mass:this.mass,turnMass:this.turnMass,
   down:chassis.direction,timeStep,reach,contacts,frameLimit:this.input.suspension.frameLimit,springLimitMultiplier:this.input.suspension.springLimitMultiplier}));
  // CTrailer::PreRender (0x6CFAC0): the legs' frame drawn down by the legs' extension, no further than where they meet
  // the ground (m_supportRatios: a leg's contact share, or its reach), taken in the proportion the frame stands along
  // the legs' line from the front height above the road, and never over the height it was modelled at.
  // ProcessSuspension's tail, untowed: the legs' grip, a braked pair of wheels at their contacts (stepTrailerLegGrip).
  if(!towed){
   const after=sampleNativeChassis(body),state=wheels.state,surface=(w:CarWheel)=>this.wheelSurfaces.get(w),road=(w:CarWheel)=>this.lastRoad.get(w)?.normal;
   const legWheel=(w:CarWheel)=>({counted:state.drivetrain.contacts[w]>0,normal:road(w),surface:surface(w),state:state.wheels[w]});
   const grip=stepTrailerLegGrip({forward:after.forward,linear:after.linear,angular:after.angular,centerOfMass:after.centerOfMass,mass:this.mass,turnMass:this.turnMass,timeStep,
    reach,contacts,wheels:[legWheel('frontLeft'),legWheel('rearLeft')],contactWheels:wheels.tires.contactCount,alreadySkidding:this.latch,handling:this.assets.handling.values});
   applyNativeWheelDeltas(body,grip.motions);
  }
  const frame=this.trailerLegFrame;
  if(frame){
   const line=legs.lines[0],ratios=contacts.map(c=>c?Math.min(c.share,reach):reach),k=frame.localY/line.start.y;
   const travel=Math.min((ratios[0]+ratios[1])*.5,legs.extension)*(line.end.z-line.start.z);
   const z=Math.fround(Math.min((travel+line.start.z)*k-(1-k)*(this.trailerHeightAboveRoad??0),frame.height));
   if(z!==frame.drawn){frame.drawn=z;this.car.setFrameBasis('misc_a',[[3,2,z]]);}
  }
 }
 /** CTrailer::PreRender's drawn legs: the misc_a frame's own y, its height in the model, and the height it is drawn at. */
 private trailerLegFrame?:{localY:number;height:number;drawn?:number};
 /** The drawn legs' height (the misc_a frame's z), for the specs. */
 get trailerLegDrawnHeight(){return this.trailerLegFrame?.drawn;}
 /** CTrailer's m_fFrontHeightAboveRoad and m_fRearHeightAboveRoad, from SetupSuspensionLines' weight share. */
 private trailerHeightAboveRoad?:number;
 /** CVehicle::m_pTowingVehicle: what tows this trailer. */
 towingVehicle?:WorldCar;
 /** CVehicle::m_pVehicleBeingTowed: the trailer this vehicle tows. */
 towedVehicle?:WorldCar;
 get isTrailer(){return this.assets.vehicle.type==='trailer';}
 /** A model frame's point in the model's space (native axes), carried up through its parents to the clump's root, as
  * CVehicleModelInfo's dummy positions are. */
 modelFramePoint(name:string){
  const frames=this.assets.model.frames,lower=name.toLowerCase();let i=frames.findIndex(frame=>frame.name.toLowerCase()===lower);
  if(i<0)return undefined;
  let x=0,y=0,z=0;
  // The root frame's own matrix is the entity's.
  for(;i>=0&&frames[i].parent>=0;i=frames[i].parent){
   const m=frames[i].matrix;[x,y,z]=[m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]];
  }
  return {x:Math.fround(x),y:Math.fround(y),z:Math.fround(z)};
 }
 private towModelCache?:TowModel;
 /** What the tow points are made from: the bounds, the height above the road and the hookup and misc_a frames. */
 get towModel():TowModel{
  if(!this.towModelCache){
   const b=this.assets.collision.bounds;
   this.towModelCache={model:this.modelId,trailer:this.isTrailer,boundsMin:b.min,boundsMax:b.max,frontHeightAboveRoad:this.trailerHeightAboveRoad??this.car.roadPose.frontHeight,
    hookup:this.isTrailer?this.modelFramePoint('hookup'):undefined,miscA:this.modelFramePoint('misc_a')};
  }
  return this.towModelCache;
 }
 /** A point of the model's (native axes) in the world's native axes. */
 private nativeWorldPoint(local:{x:number;y:number;z:number}){const w=this.worldPoint(local);return {x:w.x,y:-w.z,z:w.y};}
 /** GetTowHitchPos and GetTowBarPos: the point in the world (native axes), or none. */
 towHitchPos(checkModelInfo:boolean,other?:WorldCar){const p=towHitchPoint(this.towModel,checkModelInfo,other?.towModel);return p&&this.nativeWorldPoint(p);}
 towBarPos(checkModelInfo:boolean,other?:WorldCar){const p=towBarPoint(this.towModel,checkModelInfo,other?.towModel);return p&&this.nativeWorldPoint(p);}
 /** The body as the tow link reads it (native axes and speeds). */
 private towBody():TowBody{
  const body=this.car.body,c=sampleNativeChassis(body),p=body.translation();
  return {position:{x:p.x,y:-p.z,z:p.y},forward:c.forward,up:{x:-c.direction.x,y:-c.direction.y,z:-c.direction.z},linear:c.linear,angular:c.angular,centerOfMass:c.centerOfMass,mass:this.mass,turnMass:this.turnMass};
 }
 /** CTrailer::SetTowLink (iOS 0x100470334): the trailer is linked to `tractor`. Hitched where it stands, the tractor
  * takes the jolt of the trailer's speed at its bar (UpdateTractorLink(true, false), on the tractor, not the trailer as
  * gta-reversed has it); put on the bar (ATTACH_TRAILER_TO_CAB), the legs are up at once, it is turned to the
  * tractor's heading, moved so its hitch is on the bar, given the tractor's speed and set on the road. */
 setTowLink(tractor:WorldCar,setMyPosToTowBar:boolean){
  if(!this.isTrailer||tractor===this||this.wrecked||this.disposed||tractor.disposed)return false;
  if(this.towingVehicle&&this.towingVehicle.towedVehicle===this)this.towingVehicle.towedVehicle=undefined;
  this.towingVehicle=tractor;tractor.towedVehicle=this;this.sim.setTowPair(this.car,tractor.car,true);
  if(!setMyPosToTowBar){
   const pair=this.towPair();
   if(pair&&tractor.car.body.isDynamic())applyNativeWheelDeltas(tractor.car.body,[tractorLinkImpulse(pair,true,false)]);
   return true;
  }
  if(this.trailerLegs)this.trailerLegs.extension=0;
  const body=this.car.body,f=tractor.worldOffset({x:0,y:1,z:0}),yaw=Math.atan2(-f.x,-f.z);
  body.setRotation({x:0,y:Math.sin(yaw/2),z:0,w:Math.cos(yaw/2)},true);
  const hitch=this.towHitchPos(true,this),bar=tractor.towBarPos(true,this);if(!hitch||!bar)return false;
  const p=body.translation();
  body.setTranslation({x:bar.x-(hitch.x-p.x),y:bar.z-(hitch.z-p.y),z:-(bar.y-(hitch.y+p.z))},true);
  body.setLinvel(tractor.car.body.linvel(),true);
  this.placeOnRoadProperly();
  return true;
 }
 /** CTrailer::BreakTowLink: the trailer is free (STATUS_ABANDONED). */
 breakTowLink(){
  const tractor=this.towingVehicle;if(!tractor)return false;
  if(tractor.towedVehicle===this)tractor.towedVehicle=undefined;
  this.towingVehicle=undefined;this.sim.setTowPair(this.car,tractor.car,false);
  return true;
 }
 /** The two tow points and both bodies, or none when either point is missing. */
 private towPair(points?:{hitch:{x:number;y:number;z:number};bar:{x:number;y:number;z:number}}):TowLinkPair|undefined{
  const tractor=this.towingVehicle;if(!tractor)return undefined;
  const hitch=points?.hitch??this.towHitchPos(true,tractor),bar=points?.bar??tractor.towBarPos(true,this);if(!hitch||!bar)return undefined;
  return {trailer:this.towBody(),tractor:tractor.towBody(),hitch,bar,baggage:BAGGAGE_TRAILERS.has(this.modelId),timeStep:0};
 }
 /** A towed trailer's part of CAutomobile::ProcessControl (iOS 0x1004440dc): while either moves the tractor's half of
  * the speed, then the trailer's whole; then the pull that closes the gap, the tractor's then the trailer's. A wrecked
  * trailer, a link that no longer holds or a tow point gone breaks it. */
 stepTowLink(seconds:number){
  const tractor=this.towingVehicle;if(!tractor)return;
  if(this.wrecked||this.disposed||tractor.disposed){this.breakTowLink();return;}
  const body=this.car.body,cab=tractor.car.body;
  if(!body.isEnabled()||!cab.isEnabled()||!body.isDynamic())return;
  const hitch=this.towHitchPos(true,tractor),bar=tractor.towBarPos(true,this);
  if(!hitch||!bar){this.breakTowLink();return;}
  const timeStep=seconds*50,pair=()=>({...this.towPair({hitch,bar})!,timeStep});
  const v=cab.linvel(),w=body.linvel(),moving=v.x!==0||v.y!==0||v.z!==0||(w.x*w.x+w.y*w.y+w.z*w.z)/2500>TOWED_MOVING_SPEED_SQ;
  const towCab=cab.isDynamic()&&moving;
  for(const pull of [false,true]){
   if(towCab)applyNativeWheelDeltas(cab,[tractorLinkImpulse(pair(),false,pull)]);
   const p=pair();if(!towLinkHolds(p)){this.breakTowLink();return;}
   applyNativeWheelDeltas(body,[trailerLinkImpulse(p,false,pull)]);
  }
 }
 /** CTrailer::ProcessAI's ScanForTowLink, for a trailer standing free with its legs over half out (or a baggage cart):
  * the first vehicle within ten units of its hitch whose tow bar is within 0.4 across and a unit up or down of it
  * takes it. Not while a recording plays it, and never the farm trailer. */
 scanForTowLink(vehicles:Iterable<WorldCar>){
  if(this.towingVehicle||!this.isTrailer||this.wrecked||this.disposed||this.recordingSlot>=0||this.modelId===TOW_MODEL.farmtr1)return;
  if(!(BAGGAGE_TRAILERS.has(this.modelId)||(this.trailerLegs?.extension??0)>.5)||!this.car.body.isEnabled())return;
  const hitch=this.towHitchPos(false,this);if(!hitch)return;
  let found=0;
  for(const other of vehicles){
   if(other===this||other.disposed||!other.car.body.isEnabled())continue;
   const p=other.car.body.translation();if(Math.hypot(p.x-hitch.x,-p.z-hitch.y)>=TOW_LINK_SCAN_RANGE)continue;
   // CWorld::FindObjectsInRange hands back at most sixteen.
   if(++found>16)return;
   const bar=other.towBarPos(false,this);
   if(bar&&towBarReachesHitch(bar,hitch)){this.setTowLink(other,false);return;}
  }
 }
 /** CAutomobile::PlaceOnRoadProperly (0x6AF420): the ground under the front and rear wheel lines (the nearer of what
  * lies within five units above and below each), the car stood on it at its heights above the road, its heading kept. */
 placeOnRoadProperly(building?:(collider:RAPIER.Collider)=>boolean){
  const pose=this.car.roadPose,height=this.trailerHeightAboveRoad;
  placeAutomobileOnRoad(this.sim.world,this.car.body,height===undefined?pose:{...pose,frontHeight:height,rearHeight:height},building);
 }
 /** Car colliders skip solver contact with pedestrians, whose impacts are native. */
 private groupedColliders=0;
 private groupColliders(){
  const body=this.car.body,n=body.numColliders();if(n===this.groupedColliders)return;
  for(let i=0;i<n;i++){const c=body.collider(i);configureVehicleCollider(c);}
  this.groupedColliders=n;
 }
 /** Handling mass and turn mass with the collision model's bounds (native units). */
 private nativeBodyCache?:{mass:number;turnMass:number;boundsMin:{x:number;y:number;z:number};boundsMax:{x:number;y:number;z:number}};
 /** Mass, turn mass and the collision model's bounds, built once: hot per-ped checks read it every step. */
 get nativeBody(){if(!this.nativeBodyCache){const b=this.movingBounds??this.assets.collision.bounds;this.nativeBodyCache={mass:this.mass,turnMass:this.turnMass,boundsMin:{x:b.min[0],y:b.min[1],z:b.min[2]},boundsMax:{x:b.max[0],y:b.max[1],z:b.max[2]}};}return this.nativeBodyCache;}
 /** Distance from the car's origin to the farthest corner of its collision bounds, for cheap range culls. */
 get boundRadius(){const b=this.assets.collision.bounds;return Math.hypot(Math.max(-b.min[0],b.max[0]),Math.max(-b.min[1],b.max[1]),Math.max(-b.min[2],b.max[2]));}
 /** CPhysical::ApplyCollision's static-object branch for the props this car touched (vehiclePropContacts). */
 private resolveProps(){
  if(this.car.body.isSleeping())return;
  const out=resolveVehicleProps({world:this.sim.world,body:this.car.body,playerColliderHandle:this.sim.playerCollider.handle,pre:this.stepVelocity,preTurn:this.stepTurn,
   mass:this.mass,turnMass:this.turnMass,occupied:this.occupied,wrecked:this.wrecked,propFor:this.propFor,pairs:this.stepPairs});
  this.propsSmashed+=out.smashed;this.propsUprooted+=out.uprooted;
  return out.impactOverrides;
 }
 /** CPhysical::ApplyCollision uses each car's incoming velocity at the common contact point.
  * World axes are sufficient here since both motions and the normal use the same basis. */
 private impactMotion(center:V3,move:V3,turn:V3){
  const perFrame=(v:V3)=>({x:v.x/50,y:v.y/50,z:v.z/50});
  const moveSpeed=perFrame(move),turnSpeed=perFrame(turn);
  return (p:V3)=>({mass:this.mass,turnMass:this.turnMass,elasticity:VEHICLE_ELASTICITY,
   offset:{x:p.x-center.x,y:p.y-center.y,z:p.z-center.z},moveSpeed,turnSpeed});
 }
 /** SetDamagedPieceRecord (0x5428C0): a strictly larger impact replaces the entire previous record.
  * Fixed contacts use ApplyCollisionAlt. Ordinary car pairs share a point and use ApplyCollision.
  * Other dynamic bodies retain solver impulses unless the prop pass supplied a replacement. */
 private collisions(overrides:ReadonlyMap<number,VehicleContactImpact|null>|undefined){
  this.stepBodyContacts.clear();this.frontBlocked=false;
  const body=this.car.body;if(!body.isEnabled()){this.entitiesCollided=0;return;}
  const touched=this.touchedScratch;touched.clear();
  // Rapier retains the last solved impulse on sleeping bodies.
  const pre=this.stepVelocity,preTurn=this.stepTurn,record=!!pre&&!this.wrecked&&!body.isSleeping();
  let fixedFrame:ReturnType<typeof fixedImpactFrame>|undefined,forward:V3|undefined;
  let strongest:VehicleContactImpact|undefined;
  // A prop the props pass removed has left the world with its contacts.
  for(const [collider,other] of this.stepPairs){if((other as {removed?:boolean}).removed)continue;
   const otherBody=other.parent(),owner=otherBody?.handle;
   if(other.isSensor()||other.handle===this.sim.playerCollider.handle||owner===body.handle)continue;
   const replacement=record&&owner!==undefined?overrides?.get(owner):undefined;
   const forDamage=record&&replacement===undefined;
   const fixed=(!otherBody||otherBody.isFixed())&&pre!==undefined&&preTurn!==undefined;
   if(replacement&&replacement.collider.handle===collider.handle&&replacement.other.handle===other.handle&&replacement.intensity>(strongest?.intensity??0))strongest=replacement;
   this.sim.world.contactPair(collider,other,(manifold,flipped)=>{
    const count=manifold.numContacts();
    if(count>0){touched.add(owner??other.handle);if(owner!==undefined)this.stepBodyContacts.add(owner);}
    if(!manifold.numSolverContacts()||!forDamage&&!this.onCollision)return;
    const n=manifold.normal(),normal=flipped?n:{x:-n.x,y:-n.y,z:-n.z};
    if(forDamage&&fixed){
     fixedFrame??=fixedImpactFrame(body,pre,preTurn,this.mass,this.turnMass,this.sim.world.timestep,this.drowning);
     // Only solid, upright surfaces opposing forward travel qualify. A
     // wheel touching the road or a parked car cannot trigger this.
     if(this.autopilot&&!this.frontBlocked&&Math.abs(normal.y)<.5){
      const f=forward??=rotate(fixedFrame.rotation,{x:0,y:0,z:-1});
      this.frontBlocked=f.x*normal.x+f.z*normal.z<-.65;
     }
     strongest=strongestFixedImpact(fixedFrame,collider,other,manifold,flipped,normal,strongest?.intensity??0)??strongest;
     if(!this.onCollision)return;
    }
    let impulse=0,best=0,index=-1;
    for(let i=0;i<count;i++){
     const value=manifold.contactImpulse(i);impulse+=value;
     if(value>best){best=value;index=i;}
    }
    if(best<=0)return;
    const intensity=best/50;
    if(forDamage&&!fixed){
     // Alarms belong to the touching cars, independently of another contact winning the damage record.
     const hit=owner!==undefined?this.otherCar?.(owner):undefined;
     if(hit&&hit!==this&&(this.alarmArmed||hit.alarmArmed))this.recordVehicleCollision(hit);
     // The solver distributes its impulse across a manifold. Its largest individual
     // impulse can vary with contact count and includes overlap correction.
     if(hit?.stepVelocity&&hit.stepTurn&&pre&&preTurn&&body.isDynamic()&&otherBody?.isDynamic()&&!this.towedVehicle&&!hit.towedVehicle){
      const a=this.impactMotion(body.worldCom(),pre,preTurn);
      const b=hit.impactMotion(otherBody.worldCom(),hit.stepVelocity,hit.stepTurn);
      for(let i=0;i<manifold.numSolverContacts();i++){
       const point=manifold.solverContactPoint(i);if(!point)continue;
       const pair=twoBodyCollision(a(point),b(point),normal);
       if(pair&&pair.intensityA>(strongest?.intensity??0))strongest={collider,other,point,normal,intensity:pair.intensityA};
      }
     }else if(intensity>(strongest?.intensity??0)){
      const local=flipped?manifold.localContactPoint2(index):manifold.localContactPoint1(index);
      if(local){
       const point=rotate(collider.rotation(),local).add(collider.translation());
       strongest={collider,other,point:{x:point.x,y:point.y,z:point.z},normal,intensity};
      }
     }
    }
    if(!this.onCollision)return;
    const point=manifold.solverContactPoint(0);if(impulse<=0||!point)return;
    // ApplyCollision only runs for bodies closing on each other; resting contacts are not reported.
    if(pre&&pre.x*normal.x+pre.y*normal.y+pre.z*normal.z>=0)return;
    this.onCollision({other,point:{x:point.x,y:point.y,z:point.z},normal,impulse:impulse/this.mass/50});
   });
  }
  // Wheel line contacts record the entity they rest on, which for the road is the world.
  this.entitiesCollided=touched.size+(this.audio.contactWheels>0&&!touched.size?1:0);
  // CAutomobile::ProcessEntityCollision records a collision (m_nLastCollisionTime) for any contact point or wheel on
  // the ground, so a car standing on the road has always just collided.
  if(touched.size||this.audio.contactWheels>0)this.collisionAge=0;
  return strongest;
 }
 private touchedScratch=new Set<number>();
 private stepBodyContacts=new Set<number>();
 frontBlocked=false;
 /** Check the space directly behind the rear bumper, above the road. */
 reverseClear(distance:number){
  const body=this.car.body,q=body.rotation(),b=this.nativeBody;
  const center=rotate(q,{x:0,y:.15,z:-b.boundsMin.y+distance/2}).add(body.translation());
  const box=new RAPIER.Cuboid(this.boundsMaxX+.25,.45,distance/2);
  return !this.sim.world.intersectionWithShape(center,q,box,RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,undefined,undefined,body);
 }
 /** The last physics step recorded a chassis contact, independent of which impact caused damage. */
 hasBodyContact(other:{car:{body:RAPIER.RigidBody}}){return this.stepBodyContacts.has(other.car.body.handle);}
 /** The car's collider pairs in contact this step, read once (World.contactPairsWith) for the props and the collisions:
  * the two passes were a car's largest calls into Rapier after the step itself. */
 private stepPairs:(readonly [RAPIER.Collider,RAPIER.Collider])[]=[];
 /** Rapier changes the tine mesh in place, so the solver does not see its velocity. Use the
  * surface-65 contact to wake a settled script object before it can be supported by the moving mesh. */
 private activateForkLoads(seconds:number){
  const lookup=this.forkObjectFor,body=this.body;
  if(!lookup||this.wrecked)return;
  const pre=this.stepVelocity??body.linvel(),turn=this.stepTurn??body.angvel();
  const up=rotate(body.rotation(),{x:0,y:1,z:0}),fork=up.clone().multiplyScalar(this.forkSpeed),com=body.worldCom();
  const moveSpeed={x:(pre.x+fork.x)/50,y:(pre.y+fork.y)/50,z:(pre.z+fork.z)/50};
  const turnSpeed={x:turn.x/50,y:turn.y/50,z:turn.z/50},zero={x:0,y:0,z:0};
  const handled=new Set<number>();
  for(const [collider,other] of this.stepPairs){
   const source=this.car.sources.get(collider.handle),load=other.parent();
   if(!source||!load||handled.has(load.handle)||other.isSensor())continue;
   const settled=load.isKinematic();
   if(settled&&!this.forkSpeed)continue;
   const object=lookup(other);if(!object)continue;
   const at=load.worldCom(),velocity=load.linvel(),spin=load.angvel();
   let best:{point:V3;offset:V3;impulse:V3;intensity:number;normal:V3;depth:number;uprootIntensity:number}|undefined;
   let support:{point:V3;normal:V3;normalImpulse:number}|undefined;
   this.sim.world.contactPair(collider,other,(manifold,flipped)=>{
    const material=source.kind==='mesh'?source.mesh.materials[flipped?manifold.subshape2():manifold.subshape1()]:source.surface.material;
    if(material!==MOVING_COMPONENT_SURFACE)return;
    const solverContact=manifold.numSolverContacts()>0;
    const n=manifold.normal(),normal=flipped?n:{x:-n.x,y:-n.y,z:-n.z};
    if(up.dot(normal)>(settled&&this.modelId===530?-.98:-.7))return;
    for(let i=0;i<manifold.numContacts();i++){
     const depth=-manifold.contactDist(i);if(depth<-.02)continue;
     const local=flipped?manifold.localContactPoint2(i):manifold.localContactPoint1(i);
     if(!local)continue;
     const point=rotate(collider.rotation(),local).add(collider.translation());
     const normalImpulse=solverContact?manifold.contactImpulse(i):0;
     if(this.modelId===530&&!settled&&up.dot(normal)<-.98&&(!support||normalImpulse>support.normalImpulse))support={point,normal,normalImpulse};
     const offset={x:point.x-com.x,y:point.y-com.y,z:point.z-com.z};
     const car={mass:this.mass,turnMass:this.turnMass,elasticity:VEHICLE_ELASTICITY,offset,moveSpeed,turnSpeed};
     const staticHit=settled?vehicleHitsObject({...car,normal},newObjectState(),
      {mass:object.mass,uprootLimit:object.uprootLimit,effect:0,colDamageMultiplier:1}):undefined;
     if(settled&&!staticHit?.uprooted)continue;
     const arm={x:point.x-at.x,y:point.y-at.y,z:point.z-at.z};
     const carrier=solverContact?{...car,moveSpeed:{x:fork.x/50,y:fork.y/50,z:fork.z/50},turnSpeed:zero}:car;
     const hit=settled?undefined:twoBodyCollision(carrier,{mass:object.mass,turnMass:object.turnMass,elasticity:object.elasticity,offset:arm,
      moveSpeed:{x:velocity.x/50,y:velocity.y/50,z:velocity.z/50},turnSpeed:{x:spin.x/50,y:spin.y/50,z:spin.z/50}},normal);
     if(up.dot({x:at.x-point.x,y:at.y-point.y,z:at.z-point.z})<=0)continue;
     const intensity=settled?staticHit?.intensity:hit?.intensityB??(solverContact?0:undefined);
     if(intensity!==undefined&&(!best||intensity>best.intensity))best={point,offset,impulse:hit?.entity??zero,intensity,normal,depth,
      uprootIntensity:staticHit?.intensity??0};
    }
   });
   if(!best&&!support)continue;
   handled.add(load.handle);
   if(best&&settled){
    const {point,offset,normal}=best;
    const toNative=(v:V3):V3=>({x:v.x,y:-v.z,z:v.y}),fromNative=(v:V3):V3=>({x:v.x,y:v.z,z:-v.y});
    const position=body.translation(),objectAt=load.translation();
    const result=vehicleUprootsObject(
     {mass:this.mass,turnMass:this.turnMass,elasticity:VEHICLE_ELASTICITY,offset:toNative(offset),moveSpeed:toNative(moveSpeed),
      turnSpeed:toNative(turnSpeed),player:this.occupied,armFromPosition:toNative({x:point.x-position.x,y:point.y-position.y,z:point.z-position.z}),
      com:toNative({x:com.x-position.x,y:com.y-position.y,z:com.z-position.z})},
     {mass:object.mass,turnMass:object.turnMass,elasticity:object.elasticity,
      offset:toNative({x:point.x-objectAt.x,y:point.y-objectAt.y,z:point.z-objectAt.z}),moveSpeed:zero,turnSpeed:zero},
     toNative(normal),best.uprootIntensity,object.uprootLimit);
    const move=fromNative(result.object.move),turn=fromNative(result.object.turn);
    object.uproot({x:move.x*50,y:move.y*50,z:move.z*50},{x:turn.x*50,y:turn.y*50,z:turn.z*50});
   }else if(best){
    const {point,impulse,depth,normal}=best;
    load.applyImpulseAtPoint({x:impulse.x*50,y:impulse.y*50,z:impulse.z*50},point,true);
    // The collider's replacement has no solver position correction. Resolve penetration only
    // for a load supported above the tines, never for a side scrape or an object below them.
    if(depth>.004){
     const p=load.translation(),shift=(depth-.004)/-up.dot(normal);
     load.setTranslation({x:p.x+up.x*shift,y:p.y+up.y*shift,z:p.z+up.z*shift},true);
    }
   }
   if(!settled&&support&&seconds>0){
    const {point,normal,normalImpulse}=support,loadCom=load.worldCom();
    const objectOffset={x:point.x-loadCom.x,y:point.y-loadCom.y,z:point.z-loadCom.z};
    const carOffset={x:point.x-com.x,y:point.y-com.y,z:point.z-com.z};
    const carVelocity=pointVelocity({x:moveSpeed.x*50,y:moveSpeed.y*50,z:moveSpeed.z*50},
     {x:turnSpeed.x*50,y:turnSpeed.y*50,z:turnSpeed.z*50},carOffset);
    const objectVelocity=pointVelocity(load.linvel(),load.angvel(),objectOffset);
    const relative={x:carVelocity.x-objectVelocity.x,y:carVelocity.y-objectVelocity.y,z:carVelocity.z-objectVelocity.z};
    const along=relative.x*normal.x+relative.y*normal.y+relative.z*normal.z;
    const tangent={x:relative.x-normal.x*along,y:relative.y-normal.y*along,z:relative.z-normal.z*along};
    const speed=Math.hypot(tangent.x,tangent.y,tangent.z);
    if(speed>1e-4){
     // Rapier sees the replacement tine mesh as stationary; restore its missing tangential contact motion.
     const friction=(collider.friction()+other.friction())*.5;
     const normalLoad=Math.max(normalImpulse,object.mass*9.81*seconds*Math.abs(normal.y));
     const impulse=Math.min(object.mass*speed,friction*normalLoad),scale=impulse/speed;
     load.applyImpulseAtPoint({x:tangent.x*scale,y:tangent.y*scale,z:tangent.z*scale},point,true);
    }
   }
  }
 }
 afterStep(seconds=1/60){
  // CVehicle::UpdateClumpAlpha from CAutomobile::ProcessControl: 16 a frame, at the frame limiter's 30 fps.
  if(!this.disposed)this.clumpAlpha.step(seconds);
  readVehiclePairs(this.sim.world,this.car.body,this.stepPairs);
  this.activateForkLoads(seconds);this.collisionDamage(this.collisions(this.resolveProps()));this.upsideDownDamage(seconds);this.processComponents(seconds);this.stepSwingingChassis(seconds);this.stepCementDrumVisual(seconds);this.debris.step(seconds);this.debris.sync();
  // The player rides with the car, driving it or as a passenger.
  if(this.playersVehicle)this.syncSeatedPlayer(false);
 }
 setLighting(worldAmbient:readonly number[]|undefined,objectAmbient:readonly number[]|undefined,sunMultiplier:number,night:number,lights?:NativePointLights){
  const contact=worldAmbient?nativeContactLightMultiplier(worldAmbient,this.contactBrightness(night)):1;
  const darkening=this.car.setAmbient(objectAmbient,sunMultiplier*contact,contact,lights);
  // DoTailLightEffect: dynamic brake emission requires a driver, pedal pressure and no handbrake.
  this.car.setLightState(this.brakeLightsActive,this.lightsOn,this.damageState.lights);
  this.car.setDirtLevel(this.dirtLevel);
  // SetupLightingForEntity's multiplier feeds the car pipeline's reflection strength (gSpecIntensity).
  this.car.setReflection(contact*darkening);
 }
 get brakeLightsActive(){
  return this.input.pedals.brake>0&&!this.input.pedals.handbrake&&(this.occupied||!!this.autopilot&&!this.driverOut||!!WorldCar.hasDriverPed?.(this));
 }
 private readonly disposers:(()=>void)[]=[];
 /** Something held for this car (a paintjob's texture) let go with it. */
 whenDisposed(release:()=>void){if(this.disposed)release();else this.disposers.push(release);}
 dispose(){if(this.disposed)return;this.disposed=true;this.debris.dispose();this.car.dispose();for(const release of this.disposers.splice(0))release();}
}
